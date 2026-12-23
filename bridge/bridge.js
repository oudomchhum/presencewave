"use strict";
const http = require("http");
const net = require("net");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = 17321;
const configPath = path.join(__dirname, "config.json");
let config = { clientId: "" };
try { config = { ...config, ...JSON.parse(fs.readFileSync(configPath, "utf8")) }; } catch {}

function clip(value, max = 128) {
  const s = String(value || "").trim();
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}
function safeUrl(value) {
  try {
    const u = new URL(value);
    const hosts = ["www.youtube.com", "music.youtube.com", "www.twitch.tv"];
    return u.protocol === "https:" && hosts.includes(u.hostname) ? u.toString() : "";
  } catch { return ""; }
}
function buildActivity(data, now = Date.now()) {
  if (!data || data.clear || data.paused) return null;
  const details = clip(data.details);
  if (!details) return null;
  const activity = {
    type: [2, 3].includes(data.type) ? data.type : 3,
    details,
    state: clip(data.state || data.service || "PresenceWave"),
    assets: { large_text: clip(data.service || "PresenceWave", 64), small_image: "presencewave_icon", small_text: "PresenceWave" },
  };
  activity.assets.large_image = /^https:\/\//.test(data.image || "") ? data.image : "presencewave_icon";
  const duration = Number(data.duration) || 0;
  const current = Number(data.currentTime) || 0;
  if (duration > 0 && current >= 0 && current < duration) {
    activity.timestamps = {
      start: Math.floor((now - current * 1000) / 1000),
      end: Math.floor((now + (duration - current) * 1000) / 1000),
    };
  } else {
    activity.timestamps = { start: Math.floor(now / 1000) };
  }
  const url = safeUrl(data.url);
  if (url) activity.buttons = [{ label: clip(data.button || "Open", 32), url }];
  return activity;
}
function encodeFrame(opcode, payload) {
  const body = Buffer.from(JSON.stringify(payload), "utf8");
  const head = Buffer.alloc(8);
  head.writeInt32LE(opcode, 0);
  head.writeInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}
function decodeFrames(buffer) {
  const frames = [];
  let offset = 0;
  while (buffer.length - offset >= 8) {
    const opcode = buffer.readInt32LE(offset);
    const length = buffer.readInt32LE(offset + 4);
    if (buffer.length - offset < 8 + length) break;
    const body = buffer.subarray(offset + 8, offset + 8 + length).toString("utf8");
    frames.push({ opcode, payload: JSON.parse(body) });
    offset += 8 + length;
  }
  return { frames, rest: buffer.subarray(offset) };
}

class DiscordIPC {
  constructor(clientId) {
    this.clientId = clientId;
    this.socket = null;
    this.connected = false;
    this.buffer = Buffer.alloc(0);
    this.pendingActivity = undefined;
    this.reconnectTimer = null;
  }
  connect(index = 0) {
    if (!this.clientId || index > 9) { this.scheduleReconnect(); return; }
    const pipe = process.platform === "win32"
      ? `\\\\.\\pipe\\discord-ipc-${index}`
      : `${process.env.XDG_RUNTIME_DIR || "/tmp"}/discord-ipc-${index}`;
    const socket = net.createConnection(pipe);
    this.socket = socket;
    socket.on("connect", () => {
      socket.write(encodeFrame(0, { v: 1, client_id: this.clientId }));
    });
    socket.on("data", (chunk) => {
      this.buffer = Buffer.concat([this.buffer, chunk]);
      const { frames, rest } = decodeFrames(this.buffer);
      this.buffer = rest;
      for (const frame of frames) {
        if (frame.payload && frame.payload.evt === "READY") {
          this.connected = true;
          console.log("Discord connected:", frame.payload.data?.user?.username || "ready");
          if (this.pendingActivity !== undefined) this.setActivity(this.pendingActivity);
        }
      }
    });
    socket.on("error", () => { this.connected = false; this.connect(index + 1); });
    socket.on("close", () => {
      if (this.connected) { this.connected = false; this.scheduleReconnect(); }
    });
  }
  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => { this.reconnectTimer = null; this.connect(0); }, 5000);
  }
  setActivity(activity) {
    this.pendingActivity = activity;
    if (!this.connected || !this.socket) return false;
    const payload = { cmd: "SET_ACTIVITY", args: { pid: process.pid, activity }, nonce: crypto.randomUUID() };
    this.socket.write(encodeFrame(1, payload));
    return true;
  }
}

function start() {
  const discord = new DiscordIPC(String(config.clientId || "").trim());
  if (discord.clientId) discord.connect(0);
  else console.log("No Discord App ID yet. Put it in bridge/config.json, then restart the bridge.");
  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Content-Type", "application/json");
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    if (req.method === "GET" && req.url === "/health") {
      return res.end(JSON.stringify({ ok: true, clientIdSet: Boolean(discord.clientId), discordConnected: discord.connected }));
    }
    if (req.method === "POST" && req.url === "/presence") {
      let body = "";
      req.on("data", (c) => { body += c; if (body.length > 20000) req.destroy(); });
      req.on("end", () => {
        let data;
        try { data = JSON.parse(body || "{}"); } catch { res.writeHead(400); return res.end('{"ok":false}'); }
        const activity = buildActivity(data);
        const sent = discord.setActivity(activity);
        console.log(activity ? `Presence: ${activity.details}` : "Presence cleared");
        res.end(JSON.stringify({ ok: true, sent, cleared: !activity }));
      });
      return;
    }
    res.writeHead(404); res.end('{"ok":false}');
  });
  server.listen(PORT, "127.0.0.1", () => console.log(`PresenceWave bridge: http://127.0.0.1:${PORT}`));
  return server;
}
if (require.main === module) start();
module.exports = { buildActivity, encodeFrame, decodeFrames, safeUrl };
