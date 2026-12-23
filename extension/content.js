(() => {
  let lastKey = ""; let ticks = 0;
  const text = (sel) => document.querySelector(sel)?.textContent?.trim() || "";
  function youtube() {
    const video = document.querySelector("video");
    if (!video) return null;
    let id = new URLSearchParams(location.search).get("v") || "";
    if (!id) { const c = document.querySelector('link[rel="canonical"]')?.href || ""; id = new URLSearchParams(new URL(c, location.href).search).get("v") || ""; }
    const title = text("h1.ytd-watch-metadata yt-formatted-string") || text("h1") || document.title.replace(/^\(\d+\) /, "").replace(/ - YouTube$/, "");
    const channel = text("ytd-video-owner-renderer #channel-name a") || text("#owner #channel-name a");
    if (!title) return null;
    return { service: "YouTube", type: 3, details: title, state: channel ? `by ${channel}` : "Watching",
      currentTime: video.currentTime, duration: Number.isFinite(video.duration) ? video.duration : 0,
      paused: video.paused, url: id ? `https://www.youtube.com/watch?v=${id}` : location.href,
      image: id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "", button: "Watch Video" };
  }
  function youtubeMusic() {
    const video = document.querySelector("video");
    const title = text("ytmusic-player-bar .title") || text(".title.ytmusic-player-bar");
    const artist = text("ytmusic-player-bar .byline") || text(".byline.ytmusic-player-bar");
    if (!video || !title) return null;
    const id = new URLSearchParams(location.search).get("v") || "";
    return { service: "YouTube Music", type: 2, details: title, state: artist || "Listening",
      currentTime: video.currentTime, duration: Number.isFinite(video.duration) ? video.duration : 0,
      paused: video.paused, url: id ? `https://music.youtube.com/watch?v=${id}` : "https://music.youtube.com",
      image: id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "", button: "Listen" };
  }
  function twitch() {
    const video = document.querySelector("video");
    const channel = location.pathname.split("/").filter(Boolean)[0] || "";
    const title = text('[data-a-target="stream-title"]') || document.title.replace(/ - Twitch$/, "");
    if (!video || !channel || ["directory","videos","settings"].includes(channel)) return null;
    return { service: "Twitch", type: 3, details: title || channel, state: `Live on ${channel}`,
      currentTime: 0, duration: 0, paused: video.paused,
      url: `https://www.twitch.tv/${channel}`, image: "", button: "Watch Stream" };
  }
  function collect() {
    if (location.hostname === "music.youtube.com") return youtubeMusic();
    if (location.hostname === "www.youtube.com") return youtube();
    if (location.hostname === "www.twitch.tv") return twitch();
    return null;
  }
  function tick() {
    const data = collect();
    const key = data ? [data.service, data.details, data.state, data.paused, Math.floor(data.currentTime/5)].join("|") : "none";
    ticks += 1; if (key === lastKey && ticks % 5 !== 0) return;
    lastKey = key;
    if (!chrome.runtime?.id) { clearInterval(timer); return; }
    try { chrome.runtime.sendMessage({ kind: "presence", data }).catch(() => {}); }
    catch { clearInterval(timer); }
  }
  const timer = setInterval(tick, 2000);
  tick();
})();
