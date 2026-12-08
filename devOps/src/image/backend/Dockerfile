FROM debian:bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    VIRTUAL_ENV=/opt/venv \
    PATH=/opt/venv/bin:$PATH

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
    python3 python3-pip python3-venv python3-dev gcc libpq-dev gosu \
 && mkdir -p /app && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/venv

WORKDIR /app


COPY backend/. /app/

RUN pip install --no-cache-dir -r requirements.txt \
 && pip install --no-cache-dir gunicorn

COPY devOps/src/image/backend/dir_script/script.sh /usr/local/bin/script.sh
RUN chmod +x /usr/local/bin/script.sh \
 && useradd -m appuser && chown -R appuser:appuser /app

EXPOSE 8000
ENTRYPOINT ["/usr/local/bin/script.sh"]
