FROM debian:bookworm

ARG NODE_MAJOR=22

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl tini ca-certificates gnupg \
 && curl -fsSL https://deb.nodesource.com/setup_${NODE_MAJOR}.x | bash - \
 && apt-get install -y --no-install-recommends nodejs \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY frontend/. /app/

RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY devOps/src/image/frontend/dir_script/script.sh /usr/local/bin/script.sh
RUN chmod +x /usr/local/bin/script.sh

EXPOSE 5173
ENTRYPOINT ["/usr/local/bin/script.sh"]
