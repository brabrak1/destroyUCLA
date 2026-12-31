# The game and its server in one image: builds the page, then runs server/index.mjs, which serves both
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server server
COPY src src
COPY scripts/world.mjs scripts/world.mjs
COPY public/data public/data
COPY --from=build /app/dist dist
EXPOSE 8080
# A Fly volume belongs to root, so it is handed over before the server starts as an ordinary user
CMD ["sh", "-c", "mkdir -p /data && chown -R node:node /data && exec setpriv --reuid=node --regid=node --init-groups node server/index.mjs"]
