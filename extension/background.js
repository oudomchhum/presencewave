const BRIDGE = "http://127.0.0.1:17321";
async function enabled() {
  const { pwEnabled = true } = await chrome.storage.local.get("pwEnabled");
  return pwEnabled;
}
async function send(data) {
  try {
    await fetch(`${BRIDGE}/presence`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data || { clear: true }) });
  } catch { /* bridge not running yet */ }
}
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.kind !== "presence") return;
  enabled().then((on) => send(on ? msg.data : null));
});
chrome.storage.onChanged.addListener((changes) => {
  if (changes.pwEnabled && changes.pwEnabled.newValue === false) send(null);
});
