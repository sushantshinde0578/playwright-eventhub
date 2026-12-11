# Official Playwright image: browsers + OS deps preinstalled, pinned to the same
# version as package.json so rendering matches CI.
FROM mcr.microsoft.com/playwright:v1.66.0-noble

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .

# Arguments after the image name are passed to `playwright test`, e.g.
#   docker compose run --rm tests --grep @smoke
ENTRYPOINT ["npx", "playwright", "test"]
