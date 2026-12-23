# PresenceWave — Discord Rich Presence MVP

Your own PreMiD-style clone. Clean-room code, own name. Shows YouTube, YouTube Music and Twitch activity on your Discord profile.

## How it works

Browser extension reads the page (title, channel, time, paused) → local bridge app on your PC (127.0.0.1:17321, nothing leaves your PC except to Discord) → Discord desktop app Rich Presence.

## Setup, one time

### 1. Create your Discord app (2 minutes)
1. Open https://discord.com/developers/applications and sign in.
2. New Application → name it **PresenceWave** (this name is what friends see).
3. Copy the **Application ID**.
4. Optional: Rich Presence → Art Assets → upload a 1024x1024 icon.

### 2. Put the ID in the bridge
Open `bridge/config.json` and paste:
```json
{ "clientId": "YOUR_APPLICATION_ID" }
```

### 3. Start the bridge
Double-click `start-bridge.bat`, or run:
```
node bridge/bridge.js
```
Keep this window open while you want presence. Open the **Discord desktop app** too, and turn on Discord Settings → Activity Privacy → Share your detected activities.

### 4. Load the extension in Chrome
1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. **Load unpacked** → select the `extension` folder
4. Pin PresenceWave, click it, check it says Bridge running / Discord connected

### 5. Test
Play a YouTube video. Your Discord profile should show Watching YouTube, video title, channel, progress and a Watch Video button. Pause the video or tap Presence OFF in the popup and it clears.

## Privacy
- Bridge listens only on 127.0.0.1, your own PC.
- No account, no server, no history saved.
- Popup toggle pauses instantly and clears presence.

## Limits
- Discord desktop app must be running. Discord in a browser tab alone cannot receive Rich Presence.
- Mobile YouTube does not show.
- YouTube page changes can break title reading; update `extension/content.js` selectors if that happens.

## Add a website later
Copy a collector function in `extension/content.js`, add the site to `manifest.json` matches, and allow its host in `bridge/bridge.js` safeUrl list.

## Tests
```
npm test
```
