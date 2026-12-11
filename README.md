<h1 align="center"><img src="./assets/logo.gif" width="30px"> Discord Music Bot (revived) <img src="./assets/logo.gif" width="30px"></h1>

A fork of [ItzSudhan/Discord-MusicBot](https://github.com/ItzSudhan/Discord-MusicBot) v5, made to play music again. The original project was archived in 2026, and since March 2026 its music playback no longer works at all.

## Why the original stopped working

Discord now only accepts voice connections that support DAVE, its end-to-end encrypted voice protocol. The bot plays audio through a Lavalink server, and Lavalink v3, which the original was built for, has no DAVE support, so it can't join voice channels anymore. DAVE arrived in Lavalink 4.2.0, but the bot's Lavalink library (erela.js 2.4) only speaks the v3 protocol, which Lavalink 4 removed.

This fork fixes that:

- `lib/erela-v4-compat.js` patches erela.js to use the Lavalink v4 protocol and to send the voice channel ID that DAVE needs. It converts the replies back to the old format, so the commands and the erela plugins work unchanged.
- The Docker setup runs the bot with [NodeLink](https://github.com/PerformanC/NodeLink), a lightweight Lavalink v4-compatible server, on Bun. The official Lavalink 4.2.2 is included as an alternative.
- YouTube playback uses a current YouTube source and a remote signature decipher ([yt-cipher](https://github.com/kikkia/yt-cipher)), because YouTube's own player code changes too often for the built-in one.

The music commands are the same as before: `/play`, `/search`, `/queue`, `/skip`, `/loop`, `/shuffle`, `/filters`, `/lyrics`, `/247` and the rest (`/help` lists them all).

## Requirements

- A Discord application with a bot token, from the [Developer Portal](https://discord.com/developers/applications)
- Docker with Compose, or Node.js 22+ and a Lavalink v4 server (Lavalink 4.2.0 or newer, or NodeLink)

## Setup with Docker

1. Copy `.env.example` to `.env` and fill in `token`, `clientId` and `adminId`. `adminId` is your numeric Discord user ID (enable Developer Mode, then right-click your name and pick Copy User ID).
2. Register the slash commands. You only need to do this once, and again when commands change:
   ```sh
   docker compose run --rm bot node deploy/deployGlobal.js
   ```
3. Build and start the bot and NodeLink:
   ```sh
   docker compose up -d --build
   ```
4. Invite the bot to your server (replace `CLIENT_ID`):
   `https://discord.com/oauth2/authorize?client_id=CLIENT_ID&permissions=277083450689&scope=bot%20applications.commands`

Global slash commands can take a while to appear. `docker compose run --rm bot node deploy/deployGuild.js` asks for a server ID and registers them on that server right away.

NodeLink publishes no port. Only the bot reaches it, over the compose network. The bot's saved data (`db.json` and per-server files) is kept in the `bot-data` volume.

To use the official Lavalink instead of NodeLink, run `./lavalink/fetch.sh` once to download Lavalink and its YouTube plugin, then use `docker compose -f docker-compose.lavalink.yml` wherever the steps above say `docker compose`.

### Coming from the original docker-compose

The bot's compose service is now called `bot`, but its container keeps the name `discord-musicbot`. If the container from the original setup still exists, `docker compose up` stops with a name conflict. Remove it first:

```sh
docker compose up -d --build --remove-orphans
```

The original `docker/application.yml` (Lavalink v3) is gone. Lavalink settings are in `lavalink/application.yml`, and NodeLink settings are in `nodelink/config.ts`.

## Setup without Docker

1. Fill in `.env` as in step 1 above. The bot connects to `127.0.0.1:2333` with password `youshallnotpass` by default; change that with `LAVALINK_HOST`, `LAVALINK_PORT` and `LAVALINK_PASSWORD`.
2. Start a Lavalink v4 server. `./lavalink/fetch.sh` downloads Lavalink 4.2.2 and the YouTube plugin into `lavalink/`, already configured. Start it from that folder with `java -Xmx160m -XX:+UseSerialGC -jar Lavalink.jar` (Java 17 or newer). On Nix, `./start.sh` starts Lavalink and the bot together.
3. Install, register the slash commands, and start the bot:
   ```sh
   npm install
   npm run deploy
   node index.js
   ```

## Resource use

Measured with `docker stats` while playing YouTube tracks:

| Container | Idle | Playing |
|---|---|---|
| NodeLink (Bun) | 25 MiB | 35 to 65 MiB, about 3% of one CPU core |
| Bot | 48 MiB | 62 MiB |
| Lavalink 4.2.2, tuned JVM (alternative) | 148 MiB | 215 MiB |

The Lavalink figure uses the JVM limits in `docker-compose.lavalink.yml`. With Java's defaults, Lavalink used about 590 MB at idle.

## Known limits

- YouTube changes things every few weeks. When playback breaks, update the YouTube source first. [README-LOCAL.md](README-LOCAL.md) has the steps for both servers.
- Spotify links need your own API credentials (`SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in `.env`, from the [Spotify developer dashboard](https://developer.spotify.com/dashboard)). Without them, the Spotify plugin isn't loaded.
- SoundCloud doesn't work in Lavalink 4.2.2.
- The web dashboard is turned off in the Docker setup (`WEBSITE=""`). It was never fully working in the original v5.

[README-LOCAL.md](README-LOCAL.md) has more detail: the tuning behind the numbers above, NodeLink versus Lavalink, and self-hosting yt-cipher.

## License and credits

The bot was written by [SudhanPlayz](https://github.com/SudhanPlayz), [DarrenOfficial](https://github.com/DarrenOfficial) and the [original contributors](https://github.com/ItzSudhan/Discord-MusicBot/graphs/contributors). Its [license](LICENSE.md) applies to this fork as well: private hosting and personal use only, with the credits left unchanged.

<a href="https://github.com/ItzSudhan/Discord-MusicBot/graphs/contributors">
  <img src="https://contributors-img.web.app/image?repo=SudhanPlayz/Discord-MusicBot" />
</a>

Built with [discord.js](https://discord.js.org/), [erela.js](https://github.com/MenuDocs/erela.js), [NodeLink](https://github.com/PerformanC/NodeLink), [Lavalink](https://github.com/lavalink-devs/Lavalink) and [Express](https://expressjs.com/).
