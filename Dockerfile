FROM node:22-alpine
WORKDIR /usr/src/app
ENV NODE_ENV=production

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY . .
# Bot state (db.json, dbList.json, .guild_dbs) lives in the /data volume.
RUN ln -s /data/db.json db.json \
 && ln -s /data/dbList.json dbList.json \
 && ln -s /data/guild_dbs .guild_dbs \
 && chmod +x docker/entrypoint.sh

# Slash commands are registered once with:
#   docker compose run --rm bot node deploy/deployGlobal.js
ENTRYPOINT ["docker/entrypoint.sh"]
CMD ["node", "--max-old-space-size=128", "index.js"]
