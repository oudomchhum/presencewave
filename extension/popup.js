const btn = document.getElementById("toggle");
const status = document.getElementById("status");
async function render() {
  const { pwEnabled = true } = await chrome.storage.local.get("pwEnabled");
  btn.textContent = pwEnabled ? "Presence ON — tap to pause" : "Presence OFF — tap to start";
  try {
    const r = await fetch("http://127.0.0.1:17321/health");
    const j = await r.json();
    status.textContent = j.clientIdSet
      ? `Bridge running. Discord: ${j.discordConnected ? "connected" : "waiting — open Discord desktop app"}.`
      : "Bridge running, but Discord App ID is not set in bridge/config.json yet.";
  } catch { status.textContent = "Bridge not running. Start it with: node bridge/bridge.js"; }
}
btn.onclick = async () => {
  const { pwEnabled = true } = await chrome.storage.local.get("pwEnabled");
  await chrome.storage.local.set({ pwEnabled: !pwEnabled });
  render();
};
render();
