
import json
import re
import time
import unicodedata
from pathlib import Path
from urllib.parse import urlparse

import requests

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from game.models import GeoLocation, LocationImage


API_URL = "https://commons.wikimedia.org/w/api.php"

HEADERS = {
    "User-Agent": "AngolaLocationsImporter/1.0 (Django project)"
}

ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

MAX_RESULTS = 8


class WikimediaImporter:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update(HEADERS)

    def request(self, params):
        response = self.session.get(
            API_URL,
            params=params,
            timeout=30,
        )
        response.raise_for_status()

        data = response.json()

        if "error" in data:
            raise RuntimeError(data["error"].get("info", "API error"))

        return data

    def extract_pages(self, data):
        pages = data.get("query", {}).get("pages", [])

        if isinstance(pages, dict):
            pages = list(pages.values())

        return pages

    def get_image_info(self, page):
        image_info = page.get("imageinfo", [])

        if not image_info:
            return None

        info = image_info[0]
        mime = info.get("mime")

        if mime not in ALLOWED_MIME_TYPES:
            return None

        if not info.get("url") or not info.get("thumburl"):
            return None

        return {
            "title": page.get("title", "Sem título"),
            "url": info["url"],
            "thumbnail": info["thumburl"],
            "description_url": info.get("descriptionurl", ""),
            "mime": mime,
            "metadata": info.get("extmetadata", {}),
        }

    def search_by_coordinates(self, location):
        params = {
            "action": "query",
            "format": "json",
            "formatversion": 2,
            "generator": "geosearch",
            "ggscoord": (
                f"{location.latitude}|{location.longitude}"
            ),
            "ggsradius": 10000,
            "ggsnamespace": 6,
            "ggslimit": 30,
            "prop": "imageinfo",
            "iiprop": "url|extmetadata|mime",
            "iiurlwidth": 700,
        }

        data = self.request(params)
        return self.extract_pages(data)

    def search_by_name(self, location):
        search_term = (
            f'"{location.name}" {location.province} Angola'
        )

        params = {
            "action": "query",
            "format": "json",
            "formatversion": 2,
            "generator": "search",
            "gsrsearch": search_term,
            "gsrnamespace": 6,
            "gsrlimit": 30,
            "prop": "imageinfo",
            "iiprop": "url|extmetadata|mime",
            "iiurlwidth": 700,
        }

        data = self.request(params)
        return self.extract_pages(data)

    def search(self, location):
        candidates = {}
        
        # Primeiro: imagens georreferenciadas.
        try:
            pages = self.search_by_coordinates(location)

            for page in pages:
                image = self.get_image_info(page)

                if image:
                    candidates[image["title"]] = image

        except requests.RequestException as error:
            print(f"Erro na pesquisa geográfica: {error}")

        # Segundo: pesquisa pelo nome do local.
        try:
            pages = self.search_by_name(location)

            for page in pages:
                image = self.get_image_info(page)

                if image:
                    candidates.setdefault(image["title"], image)

        except requests.RequestException as error:
            print(f"Erro na pesquisa textual: {error}")

        return list(candidates.values())[:MAX_RESULTS]


def clean_metadata(value):
    if not isinstance(value, dict):
        return str(value or "")

    value = value.get("value", "")

    value = re.sub(r"<[^>]+>", "", value)

    return (
        value.replace("&nbsp;", " ")
        .replace("&amp;", "&")
        .strip()
    )


def get_metadata(image, key):
    return clean_metadata(
        image["metadata"].get(key, {})
    )


def save_attribution(location, filename, image):
    media_root = Path(settings.MEDIA_ROOT)
    attribution_file = media_root / "locations" / "_attribution.json"

    attribution_file.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    if attribution_file.exists():
        with attribution_file.open("r", encoding="utf-8") as file:
            records = json.load(file)
    else:
        records = []

    records.append({
        "location_id": location.pk,
        "location": location.name,
        "province": location.province,
        "filename": filename,
        "source": image["description_url"],
        "author": get_metadata(image, "Artist"),
        "credit": get_metadata(image, "Credit"),
        "license": get_metadata(image, "LicenseShortName"),
        "license_url": get_metadata(image, "LicenseUrl"),
    })

    with attribution_file.open("w", encoding="utf-8") as file:
        json.dump(
            records,
            file,
            ensure_ascii=False,
            indent=4,
        )


class Command(BaseCommand):
    help = "Importa imagens do Wikimedia Commons para as localizações."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=None,
            help="Limita o número de localizações processadas.",
        )

    def handle(self, *args, **options):
        importer = WikimediaImporter()

        locations = GeoLocation.objects.filter(
            is_active=True
        ).order_by("pk")

        if options["limit"]:
            locations = locations[:options["limit"]]

        locations = list(locations)

        self.stdout.write(
            self.style.SUCCESS(
                f"\nLocalizações encontradas: {len(locations)}\n"
            )
        )

        created = 0
        skipped = 0

        for location in locations:
            self.stdout.write("\n" + "=" * 65)
            self.stdout.write(
                self.style.WARNING(
                    f"{location.name} - {location.province}"
                )
            )

            self.stdout.write(
                f"Coordenadas: {location.latitude}, "
                f"{location.longitude}"
            )

            # Evita duplicar imagens.
            if LocationImage.objects.filter(
                location=location
            ).exists():

                self.stdout.write(
                    self.style.WARNING(
                        "Esta localização já possui imagem. Ignorada."
                    )
                )
                skipped += 1
                continue

            self.stdout.write("\nA pesquisar no Wikimedia Commons...")

            try:
                candidates = importer.search(location)

            except requests.RequestException as error:
                self.stderr.write(f"Erro na API: {error}")
                skipped += 1
                continue

            if not candidates:
                self.stdout.write(
                    self.style.ERROR(
                        "Nenhuma imagem encontrada."
                    )
                )
                skipped += 1
                continue

            self.stdout.write(
                self.style.SUCCESS(
                    f"\nEncontradas {len(candidates)} imagens:\n"
                )
            )

            for index, image in enumerate(candidates, start=1):
                self.stdout.write(
                    f"\n[{index}] {image['title']}"
                )

                self.stdout.write(
                    f"    Autor: {get_metadata(image, 'Artist') or 'Não indicado'}"
                )

                self.stdout.write(
                    f"    Licença: {get_metadata(image, 'LicenseShortName') or 'Não indicada'}"
                )

                self.stdout.write(
                    f"    Pré-visualização: {image['thumbnail']}"
                )

                self.stdout.write(
                    f"    Fonte: {image['description_url']}"
                )

            self.stdout.write("\n[0] Ignorar esta localização")

            while True:
                choice = input(
                    "\nEscolhe a imagem (0 para ignorar): "
                ).strip()

                if choice.isdigit() and int(choice) <= len(candidates):
                    break

                print("Opção inválida.")

            if choice == "0":
                skipped += 1
                continue

            selected = candidates[int(choice) - 1]

            license_name = get_metadata(
                selected, "LicenseShortName"
            )

            self.stdout.write(
                f"\nImagem selecionada: {selected['title']}"
            )

            if not license_name:
                self.stdout.write(
                    self.style.WARNING(
                        "A licença não foi identificada. "
                        "Verifica a página de origem antes de utilizar."
                    )
                )

            confirm = input(
                "Confirmas o download e a associação? [s/N]: "
            ).strip().lower()

            if confirm != "s":
                skipped += 1
                continue

            try:
                response = importer.session.get(
                    selected["url"],
                    timeout=60,
                )
                response.raise_for_status()

                content = response.content

                if len(content) > 20 * 1024 * 1024:
                    raise ValueError("Imagem superior a 20 MB.")

                content_type = (
                    response.headers.get("Content-Type", "")
                    .split(";")[0].lower()
                )

                if content_type not in ALLOWED_MIME_TYPES:
                    raise ValueError(
                        f"Formato não permitido: {content_type}"
                    )

                extension = ALLOWED_MIME_TYPES[content_type]

                filename = (
                    f"{slugify(location.name)}-"
                    f"{location.pk}{extension}"
                )

                location_image = LocationImage(
                    location=location,
                    is_active=True,
                )

                location_image.image.save(
                    filename,
                    ContentFile(content),
                    save=True,
                )

                save_attribution(
                    location,
                    location_image.image.name,
                    selected,
                )

                created += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Imagem guardada: {location_image.image.name}"
                    )
                )

            except Exception as error:
                self.stderr.write(
                    self.style.ERROR(
                        f"Falha ao guardar imagem: {error}"
                    )
                )
                skipped += 1

            time.sleep(0.5)

        self.stdout.write("\n" + "=" * 65)

        self.stdout.write(
            self.style.SUCCESS(
                f"\nImagens associadas: {created}"
            )
        )

        self.stdout.write(
            f"Localizações ignoradas/falhadas: {skipped}"
        )

        self.stdout.write(
            f"Total processado: {created + skipped}"
        )
