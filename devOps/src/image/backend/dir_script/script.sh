#!/bin/sh
set -e

[ -n "$POSTGRES_PASSWORD_FILE" ] && export POSTGRES_PASSWORD="$(cat "$POSTGRES_PASSWORD_FILE")"

SUPERUSER_PASSWORD_FILE="${DJANGO_SUPERUSER_PASSWORD_FILE:-/run/secrets/adminer_password}"
if [ -z "${DJANGO_SUPERUSER_PASSWORD:-}" ] && [ -f "$SUPERUSER_PASSWORD_FILE" ]; then
    export DJANGO_SUPERUSER_PASSWORD="$(cat "$SUPERUSER_PASSWORD_FILE")"
fi

echo ">> A aguardar o Postgres..."
until python -c "import socket; s=socket.socket(); s.settimeout(2); s.connect(('${POSTGRES_HOST:-postgres}', 5432))" 2>/dev/null; do
    sleep 2
done

echo ">> A aplicar migrações..."
python manage.py migrate --noinput

echo ">> A carregar dados iniciais..."
python manage.py loaddata \
    geo_locations_fixture.json \
    location_images_fixture.json

if [ -n "${DJANGO_SUPERUSER_USERNAME:-}" ] \
    && [ -n "${DJANGO_SUPERUSER_EMAIL:-}" ] \
    && [ -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]; then
    echo ">> A verificar o superutilizador..."
    if python manage.py shell -c '
from django.contrib.auth import get_user_model
import os

User = get_user_model()
raise SystemExit(
    0 if User.objects.filter(username=os.environ["DJANGO_SUPERUSER_USERNAME"]).exists()
    else 1
)
'; then
        echo ">> O superutilizador já existe."
    else
        echo ">> A criar o superutilizador..."
        python manage.py createsuperuser --noinput
    fi
else
    echo ">> Superutilizador não configurado; criação ignorada."
fi

if [ "$(id -u)" = "0" ]; then
    mkdir -p /app/staticfiles /app/media
    chown -R appuser:appuser /app/staticfiles /app/media
    exec gosu appuser "$0" "$@"
fi

echo ">> A recolher ficheiros estáticos..."
python manage.py collectstatic --noinput || true

echo ">> A arrancar Gunicorn..."
exec gunicorn "${DJANGO_WSGI_MODULE:-config.wsgi:application}" \
  --bind 0.0.0.0:"${BACKEND_PORT:-8000}" \
  --workers 3
