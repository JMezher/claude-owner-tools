# Login Flash

A Chrome extension. When a tab needs you to sign in, it flashes faint yellow so you can find it fast.

It helps when you have many tabs open, or when an AI agent is working in your browser and stops at a sign-in page.

## What you see
- A soft yellow glow around the page.
- A blinking yellow square as the tab's icon.
- A key (🔑) in front of the tab's title.
- If the tab is in a tab group, the group's name gets the key and its color blinks yellow.

It stops by itself when the sign-in is done. Click the extension's toolbar button to stop it on one tab.

## What sets it off
- A visible password box or one-time code box.
- A sign-in page that asks for your email first (Google, Microsoft and others).
- An "Approve", "Authorize" or "Allow" screen when you connect an app.

## For AI agents
A script running in the page can turn the flash on or off:

```js
window.postMessage({ type: 'login-flash', on: true }, '*')   // flash this tab
window.postMessage({ type: 'login-flash', on: null }, '*')   // back to automatic
```

## Privacy
It runs only in your browser. It sends nothing anywhere. It does not read or save what you type.
It needs access to all sites so it can spot sign-in boxes on any page, and access to tabs and tab groups so it can mark them.

## Install
1. In Chrome, open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick this folder.
