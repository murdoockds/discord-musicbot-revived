#!/bin/sh
# Creates the bot's JSON state files in the /data volume on first start.
set -e
mkdir -p /data/guild_dbs
[ -s /data/db.json ] || echo '{}' > /data/db.json
[ -s /data/dbList.json ] || echo '[]' > /data/dbList.json
exec "$@"
