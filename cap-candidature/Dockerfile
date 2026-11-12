FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app ./
RUN chown -R node:node /app
USER node
EXPOSE 3000
# Les migrations sont idempotentes : elles s'appliquent à chaque démarrage.
CMD ["sh", "-c", "npm run db:migrate && npm start"]
