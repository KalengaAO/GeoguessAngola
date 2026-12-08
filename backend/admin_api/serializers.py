from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.models import Permission
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from game.models import GeoLocation, LocationImage
from quiz.models import QuizOption, QuizQuestion


User = get_user_model()

ASSIGNABLE_PERMISSION_MODELS = {
    ("auth", "user"),
    ("game", "geolocation"),
    ("game", "locationimage"),
    ("quiz", "quizquestion"),
    ("quiz", "quizoption"),
}


def assignable_permissions():
    return Permission.objects.filter(
        content_type__app_label__in={
            app_label for app_label, _ in ASSIGNABLE_PERMISSION_MODELS
        },
        content_type__model__in={
            model for _, model in ASSIGNABLE_PERMISSION_MODELS
        },
    ).select_related("content_type").order_by(
        "content_type__app_label",
        "codename",
    )


def validate_permission_names(names, user):
    permissions = {
        f"{permission.content_type.app_label}.{permission.codename}": permission
        for permission in assignable_permissions()
    }
    unknown_names = sorted(set(names) - permissions.keys())
    if unknown_names:
        raise serializers.ValidationError(
            {"permissions": f"Unknown or unsupported permissions: {unknown_names}."}
        )

    if not user.is_superuser:
        ungrantable_names = sorted(
            name for name in set(names) if not user.has_perm(name)
        )
        if ungrantable_names:
            raise serializers.ValidationError(
                {
                    "permissions": (
                        "You cannot grant permissions you do not have: "
                        f"{ungrantable_names}."
                    )
                }
            )
    return [permissions[name] for name in names]


class AdminUserCreateSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)
    permissions = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=list,
    )

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_permissions(self, value):
        return validate_permission_names(value, self.context["request"].user)

    def validate(self, attrs):
        user = User(
            username=attrs["username"],
            email=attrs.get("email", ""),
        )
        try:
            validate_password(attrs["password"], user=user)
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                {"password": error.messages}
            ) from error
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        permissions = validated_data.pop("permissions")
        password = validated_data.pop("password")
        user = User.objects.create_user(
            **validated_data,
            password=password,
            is_staff=True,
        )
        user.user_permissions.set(permissions)
        return user


class AdminUserUpdateSerializer(serializers.Serializer):
    permissions = serializers.ListField(
        child=serializers.CharField(),
        required=False,
    )
    is_active = serializers.BooleanField(required=False)

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError("At least one field is required.")
        if "permissions" in attrs:
            attrs["permissions"] = validate_permission_names(
                attrs["permissions"],
                self.context["request"].user,
            )
        return attrs

    @transaction.atomic
    def update(self, instance, validated_data):
        permissions = validated_data.pop("permissions", None)
        if permissions is not None:
            instance.user_permissions.set(permissions)
        if "is_active" in validated_data:
            instance.is_active = validated_data["is_active"]
            instance.save(update_fields=["is_active"])
        return instance


class AdminGeoLocationSerializer(serializers.ModelSerializer):
    images = serializers.SerializerMethodField()

    class Meta:
        model = GeoLocation
        fields = [
            "id",
            "name",
            "province",
            "latitude",
            "longitude",
            "is_active",
            "created_at",
            "images",
        ]
        read_only_fields = ["id", "created_at", "images"]

    def get_images(self, location):
        request = self.context.get("request")
        if request and not (
            request.user.is_superuser
            or request.user.has_perm("game.view_locationimage")
        ):
            return []

        images = []
        for image in location.images.all():
            image_url = image.image.url
            if request:
                image_url = request.build_absolute_uri(image_url)
            images.append(
                {
                    "id": image.id,
                    "image": image_url,
                    "is_active": image.is_active,
                }
            )
        return images


class AdminLocationImageSerializer(serializers.ModelSerializer):
    image = serializers.ImageField()
    is_active = serializers.BooleanField(required=False, default=True)

    class Meta:
        model = LocationImage
        fields = ["id", "image", "is_active", "created_at"]
        read_only_fields = ["id", "created_at"]


class AdminLocationImageUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LocationImage
        fields = ["image", "is_active"]


class AdminQuizOptionInputSerializer(serializers.Serializer):
    text = serializers.CharField(max_length=255)
    is_correct = serializers.BooleanField()


class AdminQuizOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizOption
        fields = ["id", "text", "order", "is_correct"]
        read_only_fields = fields


class AdminQuizQuestionSerializer(serializers.ModelSerializer):
    options = AdminQuizOptionSerializer(many=True, read_only=True)

    class Meta:
        model = QuizQuestion
        fields = [
            "id",
            "question",
            "category",
            "province",
            "explanation",
            "is_active",
            "created_at",
            "options",
        ]
        read_only_fields = ["id", "created_at", "options"]


class AdminQuizQuestionWriteSerializer(serializers.ModelSerializer):
    options = AdminQuizOptionInputSerializer(
        many=True,
        required=True,
        min_length=4,
        max_length=4,
    )

    class Meta:
        model = QuizQuestion
        fields = [
            "question",
            "category",
            "province",
            "explanation",
            "is_active",
            "options",
        ]
        extra_kwargs = {
            "province": {"required": False, "allow_blank": True},
            "explanation": {"required": False, "allow_blank": True},
            "is_active": {"required": False},
        }

    def validate_options(self, options):
        if sum(option["is_correct"] for option in options) != 1:
            raise serializers.ValidationError(
                "Exactly one option must be marked correct."
            )
        return options

    @transaction.atomic
    def create(self, validated_data):
        options = validated_data.pop("options")
        question = QuizQuestion.objects.create(**validated_data)
        for order, option_data in enumerate(options, start=1):
            QuizOption.objects.create(
                question=question,
                order=order,
                **option_data,
            )
        return question

    @transaction.atomic
    def update(self, instance, validated_data):
        options = validated_data.pop("options", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if options is not None:
            existing_options = {
                option.order: option
                for option in instance.options.all()
            }
            instance.options.update(is_correct=False)
            for order, option_data in enumerate(options, start=1):
                option = existing_options.get(order)
                if option is None:
                    QuizOption.objects.create(
                        question=instance,
                        order=order,
                        **option_data,
                    )
                else:
                    option.text = option_data["text"]
                    option.is_correct = option_data["is_correct"]
                    option.save(update_fields=["text", "is_correct"])
        return instance
