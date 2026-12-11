#!/usr/bin/env bash
# Downloads Lavalink and the YouTube plugin into this folder.
#   ./fetch.sh                  Lavalink 4.2.2 + youtube-plugin snapshot below
#   YT_PLUGIN=1.18.2 ./fetch.sh a release instead of a snapshot
# A new youtube-plugin snapshot is the usual fix when YouTube playback breaks:
# take the newest commit hash from https://github.com/lavalink-devs/youtube-source/commits/main
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

LAVALINK_VERSION="${LAVALINK_VERSION:-4.2.2}"
YT_PLUGIN="${YT_PLUGIN:-7e11ffa8e378047f92cf6f61306be769d3bddb80}"
MAVEN=maven.lavalink.dev

# Some DNS ad blockers resolve maven.lavalink.dev to 0.0.0.0.
# If so, ask a public resolver for the real address.
resolve=()
if getent hosts "$MAVEN" | grep -qE '^(0\.0\.0\.0|::)\s'; then
	if command -v dig >/dev/null; then dig=(dig); else dig=(nix run nixpkgs#dig --); fi
	ip=$("${dig[@]}" +short "$MAVEN" @1.1.1.1 | grep -E '^[0-9.]+$' | head -1)
	echo "DNS blocks $MAVEN, using $ip"
	resolve=(--resolve "$MAVEN:443:$ip")
fi

if [ ! -f Lavalink.jar ] || [ "${FORCE:-0}" = 1 ]; then
	curl -fL -o Lavalink.jar "https://github.com/lavalink-devs/Lavalink/releases/download/$LAVALINK_VERSION/Lavalink.jar"
fi

if [[ "$YT_PLUGIN" =~ ^[0-9a-f]{40}$ ]]; then repo=snapshots; else repo=releases; fi
mkdir -p plugins
jar="plugins/youtube-plugin-$YT_PLUGIN.jar"
if [ ! -f "$jar" ]; then
	curl -fL "${resolve[@]}" -o "$jar.part" \
		"https://$MAVEN/$repo/dev/lavalink/youtube/youtube-plugin/$YT_PLUGIN/youtube-plugin-$YT_PLUGIN.jar"
	find plugins -name 'youtube-plugin-*.jar' ! -name "$(basename "$jar")" -delete
	mv "$jar.part" "$jar"
fi
ls -la Lavalink.jar plugins/
