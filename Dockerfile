FROM node:22-bookworm-slim

WORKDIR /app

ENV DOCUMENTS_DIR=/app/documents \
    INDEX_PATH=/app/data/vector-index.json \
    API_KEYS_CONFIG=/app/config/api_keys.yaml \
    TEAMS_CONFIG=/app/config/teams.yaml \
    MODELS_DIR=/app/models

COPY package.json package-lock.json tsconfig.json .npmrc ./
RUN npm ci

COPY src ./src
COPY scripts ./scripts
COPY mcp-server ./mcp-server
COPY config ./config
COPY documents ./documents
# Models are pre-downloaded on the host (npm run models:sync); the build never contacts the Hugging Face Hub.
COPY models ./models

# Build and index the corpus with the bundled models,
# then drop dev dependencies (TypeScript, vitest) from the runtime image.
RUN npm run build && node dist/scripts/ingest.js && npm prune --omit=dev && chown -R node:node /app/data

ENV NODE_ENV=production
USER node
EXPOSE 8000

CMD ["node", "dist/src/api/server.js"]
