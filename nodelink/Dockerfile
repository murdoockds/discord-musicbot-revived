# NodeLink (Lavalink v4-compatible audio server) on Bun, pinned to a release.
FROM oven/bun:1.4.2-alpine
ARG NODELINK_REF=v3.9.0
# dotenv is imported by src/index.ts but only listed as a dev dependency, so it is
# moved to dependencies before a production install.
# NodeLink also checks git and npm at every start and installs newer packages into
# itself, then restarts. The image stays pinned, so both calls are removed.
RUN apk add --no-cache git \
 && git clone --depth 1 --branch "$NODELINK_REF" https://github.com/PerformanC/NodeLink.git /app \
 && cd /app \
 && bun -e 'const f="package.json",p=JSON.parse(require("fs").readFileSync(f));p.dependencies.dotenv=p.devDependencies.dotenv;require("fs").writeFileSync(f,JSON.stringify(p))' \
 && bun install --production --ignore-scripts \
 && sed -i -e 's/^    await checkForUpdates()$/    \/\/ update check removed (pinned image)/' \
           -e 's/^    await checkDependencyUpdates()$/    \/\/ dependency auto-update removed (pinned image)/' src/index.ts \
 && ! grep -qE '^    await check(ForUpdates|DependencyUpdates)\(\)$' src/index.ts \
 && rm -rf .git /root/.bun/install/cache \
 && chown -R bun:bun /app \
 && apk del git
WORKDIR /app
USER bun
# config.ts is mounted from ./nodelink/config.ts by docker-compose.yml.
# --smol makes Bun's garbage collector run more often (less memory, a bit more CPU).
CMD ["bun", "run", "--smol", "src/index.ts"]
