# Running locally (Lavalink 4 protocol)

This checkout runs the v5 bot against a Lavalink v4-compatible audio server. The Docker pack uses NodeLink on Bun; the non-Docker scripts use the official Lavalink 4.2.2 with its YouTube plugin. Tested 2026-12-11 on NixOS.

## Docker (recommended for a server)

```bash
cp .env.example .env          # fill in token, clientId, adminId
docker compose run --rm bot node deploy/deployGlobal.js   # register slash commands, once
docker compose up -d --build
```

There are two containers:

- `music-nodelink`: NodeLink v3.9.0 on Bun, built from `nodelink/Dockerfile` with `nodelink/config.ts`. It runs as a non-root user and publishes no port; only the bot reaches it, over the compose network.
- `discord-musicbot`: node:22-alpine.

Bot state (`db.json`, guild settings) lives in the `bot-data` volume. The dashboard/API server on port 4200 is turned off (`WEBSITE=""`).

Measured 2026-12-11 with `docker stats`:

| | Idle | After 16 tracks |
|---|---|---|
| NodeLink container | 25 MiB | 35 MiB |
| Bot container | 48 MiB | |

To use the official Lavalink instead (about 150 to 215 MiB), run `./lavalink/fetch.sh` once, then use `docker compose -f docker-compose.lavalink.yml` in place of `docker compose` in the commands above. Both servers speak the same protocol, so the bot doesn't change.

## Quick start without Docker

```bash
cp .env.example .env    # fill in token, clientId, adminId
./start.sh              # starts Lavalink, then the bot
```

`start.sh` and `lavalink/run.sh` use a Nix dev shell (`flake.nix`). Without Nix, install Node 22+ and Java 17+, run `./lavalink/fetch.sh`, start Lavalink with `java -Xmx160m -XX:+UseSerialGC -jar Lavalink.jar` inside `lavalink/`, then `npm install` and `node index.js`.

The first time, and whenever the bot's commands change, register the slash commands:

```bash
nix develop path:. -c npm run deploy
```

Global commands can take a while to show up in Discord. `npm run guild` registers them on one server right away.

Invite link (replace CLIENT_ID):
`https://discord.com/oauth2/authorize?client_id=CLIENT_ID&permissions=277083450689&scope=bot%20applications.commands`

## Why the old Lavalink setup stopped working

Two separate things broke.

1. **Discord voice.** Since March 2026 Discord only accepts voice connections that support DAVE (end-to-end encrypted voice) and closes the rest with code 4017. Lavalink v3, including the `fredboat/lavalink:3.7.12` image in `docker-compose.yml`, has no DAVE and can never join a voice channel again. DAVE arrived in Lavalink 4.2.0.
2. **The client library.** The bot uses `erela.js` 2.4, which only speaks the v3 protocol. Lavalink 4 removed that protocol. `lib/erela-v4-compat.js` patches erela's `Node` class so it talks to Lavalink 4: websocket at `/v4/websocket`, player changes as REST calls, `channelId` in the voice update (required for DAVE). It also converts every reply back to the v3 format, so the commands and the erela plugins work unchanged. It is loaded at the top of `lib/DiscordMusicBot.js`.

YouTube also needs more than the plugin version pinned in the repo:

- The plugin cannot decipher YouTube's current player script on its own ("Must find sig function"). `application.yml` sends that work to the public [yt-cipher](https://github.com/kikkia/yt-cipher) server at `https://cipher.kikkia.dev/`.
- Without a Google login, only the `MWEB` and `IOS` clients returned playable audio (15 of 16 test tracks). They are listed first in `application.yml`.

## Files

| File | What it is |
|---|---|
| `flake.nix` | Nix dev shell with Node 22 and Java 17, used by `start.sh` and `lavalink/run.sh` |
| `docker-compose.yml`, `Dockerfile`, `docker/entrypoint.sh` | The Docker pack (bot + NodeLink) |
| `nodelink/Dockerfile`, `nodelink/config.ts` | NodeLink on Bun: image and tuned config |
| `docker-compose.lavalink.yml` | Alternative pack with the official Lavalink |
| `start.sh` | Starts Lavalink if it is not running, then the bot |
| `.env` | Bot token and IDs (copy from `.env.example`) |
| `config.js` | Bot settings. The Lavalink/NodeLink node, `adminId` and the dashboard switch come from `.env` (`LAVALINK_HOST`, `LAVALINK_PORT`, `LAVALINK_PASSWORD`, `adminId`, `WEBSITE`); the defaults point at `127.0.0.1:2333` |
| `lib/erela-v4-compat.js` | The erela.js to Lavalink 4 adapter |
| `lavalink/application.yml` | Lavalink config (port 2333, password `youshallnotpass`) |
| `lavalink/fetch.sh` | Downloads `Lavalink.jar` and the YouTube plugin jar |
| `lavalink/run.sh` | Runs Lavalink alone |

## When YouTube breaks again

YouTube changes something every few weeks. In order:

1. **Update the plugin.** Take the newest commit hash from [youtube-source commits](https://github.com/lavalink-devs/youtube-source/commits/main) and run `YT_PLUGIN=<hash> ./lavalink/fetch.sh`, then restart Lavalink. Releases (for example `YT_PLUGIN=1.18.2`) lag far behind the snapshots.
2. **Check which clients still play.** With Lavalink running:
   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' -H 'Authorization: youshallnotpass' \
     'http://127.0.0.1:2333/youtube/stream/dQw4w9WgXcQ?withClient=MWEB'
   ```
   200 means that client works. Reorder `plugins.youtube.clients` so the working ones come first.
3. **Use OAuth** if every client answers "Sign in to confirm you're not a bot". Use a throwaway Google account, because YouTube can terminate accounts used this way. In `application.yml` add:
   ```yaml
   plugins:
     youtube:
       oauth:
         enabled: true
   ```
   Then add `TV` to `clients`, start Lavalink, and follow the google.com/device link and code it prints in `lavalink/lavalink.out`. After you log in it prints a refresh token. Put that under `oauth.tv.refreshToken` with `skipInitialization: true` so it does not ask again.

## Self-hosting yt-cipher

The public cipher server is rate limited to 10 requests per second and has no uptime guarantee. To run your own, see its README (Docker or Deno, port 8001), then change `remoteCipher.url` to `http://127.0.0.1:8001` and set `password` to its `API_TOKEN`.

## Keeping Lavalink light

- **Memory.** Most of it is the JVM's defaults: a heap of a quarter of host RAM and parallel GC threads. `_JAVA_OPTIONS` in `docker-compose.yml` (and `JAVA_OPTS` in `lavalink/run.sh`) caps the heap at 160 MB with the serial collector. Each playing guild needs a few MB of heap; raise `-Xmx` if the log shows `OutOfMemoryError`. `-XX:TieredStopAtLevel=1` skips the optimizing JIT, which saves memory and startup CPU at a small cost in peak throughput.
- **CPU.** The expensive part is transcoding. With an Opus source, volume 100 and no filters, Lavalink passes YouTube's Opus frames straight to Discord. A volume other than 100, any filter (nightcore, bassboost and so on), or a client without Opus formats (IOS) makes it decode and re-encode every frame. Leave `defaultVolume` at 100, keep `MWEB` (Opus) ahead of `IOS`, and use filters only when wanted. `opusEncodingQuality` (0 to 10) only matters while transcoding; lowering it saves some CPU at some cost in quality.
- **Smaller settings.** `application.yml` has a 2 s per-player buffer (`frameBufferDurationMs`, default 5 s), request logging off, and unused sources (Bandcamp, Twitch, Vimeo, SoundCloud) off.

## NodeLink on Bun (lighter alternative)

[NodeLink](https://github.com/PerformanC/NodeLink) (PerformanC) is a JavaScript audio server that speaks the same v4 protocol as Lavalink and supports DAVE, so this bot works with it unchanged. `nodelink/Dockerfile` builds v3.9.0 on Bun 1.4.2 (Alpine), and `nodelink/config.ts` is its tuned config.

Measured 2026-12-11 with the same 16 YouTube tracks:

| Server | Idle | After 16 tracks | Played | Image |
|---|---|---|---|---|
| Lavalink 4.2.2 container, tuned JVM | 148 MiB | 215 MiB | 15/16 | 475 MB |
| NodeLink, Node 24, default config (3 processes) | ~520 MB | | 16/16 | |
| NodeLink, Node 24, trimmed config + small V8 heap | 139 MB | 167 MB | 16/16 | |
| NodeLink container, Bun `--smol`, trimmed config | 24 MiB | 35 MiB | 16/16 | 224 MB |

Container figures are `docker stats`, the cgroup's own count, for both servers. NodeLink's advertised "24 MB" is the JavaScript heap (`heapUsed`); under Node the process around it is much larger, because Node alone starts at about 52 MB. Bun has a smaller runtime, and that's where most of the saving comes from.

What the tuning does:

- one process: `cluster.enabled: false` and `specializedSourceWorker.enabled: false` (the default runs a cluster plus a source worker);
- every source except YouTube, SoundCloud and HTTP off, and lyrics, meanings, metrics and mix off;
- `resamplingQuality: 'fastest'`;
- Bun with `--smol`, so its garbage collector runs more often.

The image also removes two startup routines. NodeLink checks git and npm on every start, installs newer versions of its own packages, and restarts itself. A pinned image shouldn't change itself at runtime.

Things to know:

- NodeLink only starts under Bun with `useBunServer: true`, which it labels experimental.
- It is a smaller project than Lavalink, and it has its own YouTube code, not lavalink-devs' plugin.
- `fetch.sh` doesn't apply to it. To update, change `NODELINK_REF` in `nodelink/Dockerfile` and rebuild.
- V8's `--lite-mode` does not work, because it turns off the WebAssembly that NodeLink's decoders need.

## Known limits

- **SoundCloud** search fails inside Lavalink 4.2.2 itself ("Did not detect any supported formats"). It has nothing to do with the bot.
- **Spotify links** need API credentials (`SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in `.env`, from developer.spotify.com). Without them the plugin is not loaded; it used to retry an anonymous token that no longer exists every 10 seconds.
- **Blocked Maven.** Some DNS ad blockers block `maven.lavalink.dev`, where the YouTube plugin is published. That's why `fetch.sh` downloads the plugin jar (asking a public resolver if the local one returns 0.0.0.0), and the jar is not declared under `lavalink.plugins`.
- **Other machines.** The Docker setup carries everything. Without Docker you need Lavalink 4.2.2 or newer, this `application.yml`, the plugin jar in `plugins/`, and `lib/erela-v4-compat.js` in the bot.
