FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 tzdata ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY server/package*.json server/
RUN npm ci --prefix server --omit=dev --ignore-scripts --no-audit --no-fund
COPY server/login.mjs server/
COPY botg.py bridge.py ./
CMD ["python3", "-Bu", "botg.py"]
