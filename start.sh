#!/usr/bin/env bash
# Starts Lavalink (if it is not already up) and then the bot, in the Nix dev shell.
# Ctrl+C stops both.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

[ -f .env ] || { echo "Missing .env: cp .env.example .env and fill in token/clientId"; exit 1; }
[ -f lavalink/Lavalink.jar ] || ./lavalink/fetch.sh

port=$(grep -m1 -E '^\s*port:' lavalink/application.yml | awk '{print $2}')
up() { curl -s -o /dev/null "http://127.0.0.1:$port/version"; }

if ! up; then
	echo "Starting Lavalink on port $port (log: lavalink/lavalink.out)"
	./lavalink/run.sh > lavalink/lavalink.out 2>&1 &
	lavalink_pid=$!
	trap 'kill $lavalink_pid 2>/dev/null' EXIT
	for _ in $(seq 1 90); do up && break; sleep 1; done
	up || { echo "Lavalink did not start, see lavalink/lavalink.out"; exit 1; }
fi

[ -d node_modules ] || nix develop path:. -c npm install
nix develop path:. -c node index.js
