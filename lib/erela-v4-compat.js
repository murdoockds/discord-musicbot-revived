/**
 * Lavalink v4 adapter for erela.js 2.4.
 *
 * erela.js only speaks the Lavalink v3 protocol (websocket ops, /loadtracks).
 * Lavalink v3 can no longer join Discord voice: since March 2026 Discord
 * requires DAVE (E2EE voice), which only Lavalink >= 4.2.0 supports.
 * Lavalink v4 dropped the v3 protocol, so this file patches erela's Node
 * to talk v4 and translates every response back to the v3 shapes that the
 * bot and the erela plugins (spotify, deezer, filters, ...) expect.
 *
 * What changes:
 *   - websocket at /v4/websocket; the "ready" op gives the session id
 *   - player ops (play, stop, pause, seek, volume, equalizer, filters,
 *     voiceUpdate, destroy) become PATCH/DELETE /v4/sessions/{id}/players/{guild}
 *   - voice updates carry channelId, which Lavalink 4.2 requires for DAVE
 *   - /loadtracks and /decodetrack(s) go to /v4 and are converted back to v3
 *   - v4 event payloads (lowercase end reasons, track objects) become v3 ones
 *
 * Require this file before creating the erela Manager.
 */
const WebSocket = require("ws");
const { Node } = require("erela.js");

const END_REASONS = {
	finished: "FINISHED",
	loadFailed: "LOAD_FAILED",
	stopped: "STOPPED",
	replaced: "REPLACED",
	cleanup: "CLEANUP",
};

/** Events erela.js knows how to handle. */
const KNOWN_EVENTS = new Set([
	"TrackStartEvent",
	"TrackEndEvent",
	"TrackStuckEvent",
	"TrackExceptionEvent",
	"WebSocketClosedEvent",
]);

const LOAD_TYPES = {
	track: "TRACK_LOADED",
	playlist: "PLAYLIST_LOADED",
	search: "SEARCH_RESULT",
	empty: "NO_MATCHES",
	error: "LOAD_FAILED",
};

/** v4 track {encoded, info} -> v3 track {track, info} */
const toV3Track = (t) => (t ? { track: t.encoded, info: t.info } : t);

/** v4 /loadtracks result -> v3 result */
function toV3LoadResult(res) {
	if (!res || typeof res !== "object" || !("loadType" in res)) return res;
	const out = {
		loadType: LOAD_TYPES[res.loadType] || res.loadType,
		playlistInfo: {},
		tracks: [],
	};
	switch (res.loadType) {
		case "track":
			out.tracks = [toV3Track(res.data)];
			break;
		case "playlist":
			out.tracks = res.data.tracks.map(toV3Track);
			out.playlistInfo = {
				name: res.data.info.name,
				selectedTrack: res.data.info.selectedTrack,
			};
			break;
		case "search":
			out.tracks = res.data.map(toV3Track);
			break;
		case "error":
			out.exception = res.data;
			break;
	}
	return out;
}

/** Rewrites a v3 REST path to v4. Returns [path, responseConverter]. */
function rewritePath(path) {
	if (path.startsWith("/v4/") || path.startsWith("/version")) return [path, (r) => r];
	if (path.startsWith("/loadtracks")) return ["/v4" + path, toV3LoadResult];
	if (path.startsWith("/decodetracks"))
		return ["/v4" + path, (r) => (Array.isArray(r) ? r.map(toV3Track) : r)];
	if (path.startsWith("/decodetrack"))
		return ["/v4" + path.replace("track=", "encodedTrack="), toV3Track];
	return ["/v4" + path, (r) => r];
}

/** Waits for the "ready" op so REST calls have a session id. */
Node.prototype._v4Ready = function () {
	if (this.sessionId) return Promise.resolve(this.sessionId);
	if (!this._v4ReadyWaiters) this._v4ReadyWaiters = [];
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error("Lavalink session not ready")), 30e3);
		this._v4ReadyWaiters.push((id) => {
			clearTimeout(timer);
			resolve(id);
		});
	});
};

Node.prototype.connect = function () {
	if (this.connected) return;
	const headers = {
		Authorization: this.options.password,
		"User-Id": this.manager.options.clientId,
		"Client-Name": this.manager.options.clientName,
	};
	this.sessionId = null;
	this.socket = new WebSocket(
		`ws${this.options.secure ? "s" : ""}://${this.address}/v4/websocket`,
		{ headers }
	);
	this.socket.on("open", this.open.bind(this));
	this.socket.on("close", this.close.bind(this));
	this.socket.on("message", this.message.bind(this));
	this.socket.on("error", this.error.bind(this));
};

const originalClose = Node.prototype.close;
Node.prototype.close = function (code, reason) {
	this.sessionId = null;
	return originalClose.call(this, code, reason);
};

Node.prototype.makeRequest = async function (endpoint, modify) {
	const [path, convert] = rewritePath(`/${endpoint.replace(/^\//gm, "")}`);
	const options = {
		path,
		method: "GET",
		headers: { Authorization: this.options.password },
		headersTimeout: this.options.requestTimeout,
	};
	modify?.(options);
	if (options.path !== path) options.path = rewritePath(options.path)[0];
	const request = await this.http.request(options);
	this.calls++;
	if (request.statusCode === 204) {
		await request.body.dump();
		return null;
	}
	return convert(await request.body.json());
};

/** PATCH/DELETE on /v4/sessions/{id}/players/{guild}. */
Node.prototype._v4Player = async function (guildId, method, body, query = "") {
	const sessionId = await this._v4Ready();
	const request = await this.http.request({
		path: `/v4/sessions/${sessionId}/players/${guildId}${query}`,
		method,
		headers: {
			Authorization: this.options.password,
			"Content-Type": "application/json",
		},
		body: body ? JSON.stringify(body) : undefined,
		headersTimeout: this.options.requestTimeout,
	});
	this.calls++;
	const text = await request.body.text();
	if (request.statusCode >= 400) {
		let message = text;
		try {
			message = JSON.parse(text).message || text;
		} catch {}
		throw new Error(`Lavalink ${method} player ${guildId}: ${request.statusCode} ${message}`);
	}
	return true;
};

/** Translates one v3 op into a v4 REST call. */
Node.prototype._v4Op = function (data) {
	const guildId = data.guildId;
	const player = this.manager.players.get(guildId);
	if (!this._v4Filters) this._v4Filters = new Map();
	const filters = this._v4Filters.get(guildId) || {};

	switch (data.op) {
		case "voiceUpdate": {
			const event = data.event || {};
			// Discord sends endpoint null while it moves the call; wait for the next one.
			if (!event.endpoint || !event.token || !data.sessionId) return Promise.resolve(false);
			const channelId = data.channelId || player?.voiceChannel;
			if (!channelId) return Promise.resolve(false);
			return this._v4Player(guildId, "PATCH", {
				voice: {
					token: event.token,
					endpoint: event.endpoint,
					sessionId: data.sessionId,
					channelId,
				},
			});
		}
		case "play": {
			const body = { track: { encoded: data.track } };
			if (data.startTime !== undefined) body.position = data.startTime;
			if (data.endTime !== undefined) body.endTime = data.endTime;
			if (data.pause !== undefined) body.paused = data.pause;
			if (data.volume !== undefined) body.volume = data.volume;
			return this._v4Player(guildId, "PATCH", body, `?noReplace=${data.noReplace === true}`);
		}
		case "stop":
			return this._v4Player(guildId, "PATCH", { track: { encoded: null } });
		case "pause":
			return this._v4Player(guildId, "PATCH", { paused: data.pause });
		case "seek":
			return this._v4Player(guildId, "PATCH", { position: data.position });
		case "volume":
			return this._v4Player(guildId, "PATCH", { volume: data.volume });
		case "equalizer": {
			const next = { ...filters, equalizer: data.bands };
			this._v4Filters.set(guildId, next);
			return this._v4Player(guildId, "PATCH", { filters: next });
		}
		case "filters": {
			// v3 "filters" replaced every filter, same as v4 PATCH filters.
			const { op, guildId: _g, ...next } = data;
			this._v4Filters.set(guildId, next);
			return this._v4Player(guildId, "PATCH", { filters: next });
		}
		case "destroy":
			this._v4Filters.delete(guildId);
			return this._v4Player(guildId, "DELETE");
		default:
			return Promise.reject(new Error(`erela-v4-compat: unsupported op "${data.op}"`));
	}
};

/**
 * erela calls send() fire-and-forget. Calls for one guild run in order, so a
 * "stop" never overtakes the "play" before it. Errors go to nodeError.
 */
Node.prototype.send = function (data) {
	if (!data || typeof data !== "object" || !data.op) return Promise.reject(false);
	if (!this._v4Queues) this._v4Queues = new Map();
	const key = data.guildId || "_";
	const prev = this._v4Queues.get(key) || Promise.resolve();
	const next = prev
		.catch(() => {})
		.then(() => this._v4Op(data))
		.catch((error) => {
			this.manager.emit("nodeError", this, error);
			return false;
		});
	this._v4Queues.set(key, next);
	next.finally(() => {
		if (this._v4Queues.get(key) === next) this._v4Queues.delete(key);
	});
	return next;
};

Node.prototype.message = function (d) {
	if (Array.isArray(d)) d = Buffer.concat(d);
	else if (d instanceof ArrayBuffer) d = Buffer.from(d);
	const payload = JSON.parse(d.toString());
	if (!payload.op) return;
	this.manager.emit("nodeRaw", payload);

	switch (payload.op) {
		case "ready": {
			this.sessionId = payload.sessionId;
			const waiters = this._v4ReadyWaiters || [];
			this._v4ReadyWaiters = [];
			waiters.forEach((resolve) => resolve(this.sessionId));
			break;
		}
		case "stats": {
			const { op, ...stats } = payload;
			this.stats = {
				...stats,
				frameStats: stats.frameStats || { sent: 0, nulled: 0, deficit: 0 },
			};
			break;
		}
		case "playerUpdate": {
			const player = this.manager.players.get(payload.guildId);
			if (player) player.position = payload.state.position || 0;
			break;
		}
		case "event": {
			// NodeLink adds its own events (PlayerCreatedEvent, VolumeChangedEvent,
			// PlayerConnectedEvent, FiltersChangedEvent, ...). erela would report each
			// as "unknown event"; they stay visible through nodeRaw only.
			if (!KNOWN_EVENTS.has(payload.type)) break;
			if (payload.track && typeof payload.track === "object") {
				payload.track = payload.track.encoded;
			}
			if (payload.type === "TrackEndEvent") {
				payload.reason = END_REASONS[payload.reason] || payload.reason;
			}
			if (payload.type === "TrackExceptionEvent" && payload.exception) {
				payload.error = payload.exception.message;
			}
			this.handleEvent(payload);
			break;
		}
		default:
			this.manager.emit(
				"nodeError",
				this,
				new Error(`Unexpected op "${payload.op}" with data: ${JSON.stringify(payload)}`)
			);
	}
};

module.exports = { toV3LoadResult, rewritePath };
