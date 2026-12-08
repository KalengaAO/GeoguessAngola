#!/bin/sh
set -e

PASSWORD_FILE="${ADMINER_PASSWORD_FILE:-/run/secrets/adminer_password}"
[ -r "$PASSWORD_FILE" ] || {
    echo "Secret $PASSWORD_FILE não encontrado ou não pode ser lido" >&2
    exit 1
}

exec tini -- php -S 0.0.0.0:"${ADMINER_PORT:-8080}" -t /var/www/html
