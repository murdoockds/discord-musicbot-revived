#!/usr/bin/env bash
# Start the local Lavalink 4 node (port 2333) inside the repo's Nix dev shell.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
# Same slim JVM settings as docker-compose.yml (~150-220 MB instead of ~600 MB).
: "${JAVA_OPTS:=-Xms32m -Xmx160m -XX:+UseSerialGC -XX:MaxMetaspaceSize=128m -XX:ReservedCodeCacheSize=48m -XX:TieredStopAtLevel=1 -Xss512k}"
# shellcheck disable=SC2086
exec nix develop path:.. -c java $JAVA_OPTS -jar Lavalink.jar
