const test = require("node:test");
const assert = require("node:assert/strict");
const { buildActivity, encodeFrame, decodeFrames } = require("../bridge/bridge.js");

test("builds a watching activity with timestamps and button", () => {
  const a = buildActivity({ service: "YouTube", type: 3, details: "Song", state: "by Artist",
    currentTime: 30, duration: 90, paused: false, url: "https://www.youtube.com/watch?v=abc",
    image: "https://i.ytimg.com/vi/abc/hqdefault.jpg", button: "Watch Video" }, 100000);
  assert.equal(a.type, 3);
  assert.equal(a.timestamps.start, 70);
  assert.equal(a.timestamps.end, 160);
  assert.equal(a.buttons[0].label, "Watch Video");
});
test("paused or clear removes presence", () => {
  assert.equal(buildActivity({ details: "x", paused: true }), null);
  assert.equal(buildActivity({ clear: true }), null);
});
test("rejects unsafe button urls", () => {
  const a = buildActivity({ details: "x", url: "javascript:alert(1)" });
  assert.equal(a.buttons, undefined);
});
test("IPC frame round trip", () => {
  const frame = encodeFrame(1, { cmd: "SET_ACTIVITY" });
  const { frames, rest } = decodeFrames(frame);
  assert.equal(frames[0].opcode, 1);
  assert.equal(frames[0].payload.cmd, "SET_ACTIVITY");
  assert.equal(rest.length, 0);
});
