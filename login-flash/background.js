// Login Flash - background.
// Keeps track of which tabs need a sign-in. For a tab inside a tab group,
// adds a key to the group name, and when the group is collapsed, flashes
// the group header yellow. Restores the group when sign-in is done.
// The content script pings every ~1.2 s while flashing, which also keeps
// this service worker awake.

const KEY = '\u{1F511} ';
const PERIOD = 1200;

async function load() {
  const s = await chrome.storage.local.get(['loginTabs', 'groupOrig']);
  return { loginTabs: s.loginTabs || {}, groupOrig: s.groupOrig || {} };
}
async function save(state) {
  await chrome.storage.local.set(state);
}

function flashColor(orig) {
  const on = Math.floor(Date.now() / PERIOD) % 2 === 0;
  if (orig === 'yellow') return on ? 'yellow' : 'grey';
  return on ? 'yellow' : orig;
}

const errors = [];
let lastMsg = null;
function logErr(where, id, e) {
  errors.push({ t: new Date().toISOString(), where, id, msg: String(e && e.message || e) });
  if (errors.length > 20) errors.shift();
}

let busy = Promise.resolve();
function serial(fn) {
  const wrapped = () => Promise.resolve().then(fn).catch(e => logErr('serial', null, e));
  busy = busy.then(wrapped, wrapped);
  return busy;
}

async function refreshGroup(groupId, state) {
  if (groupId === undefined || groupId < 0) return;
  let group;
  try { group = await chrome.tabGroups.get(groupId); } catch { delete state.groupOrig[groupId]; return; }
  const tabs = await chrome.tabs.query({ groupId });
  const needs = tabs.some(t => state.loginTabs[t.id]);
  const orig = state.groupOrig[groupId];

  if (needs) {
    if (!orig) {
      const title = (group.title || '').startsWith(KEY) ? group.title.slice(KEY.length) : (group.title || '');
      state.groupOrig[groupId] = { title, color: group.color };
    }
    const o = state.groupOrig[groupId];
    const update = {};
    const wantTitle = KEY + (group.title || '').replace(KEY, '');   // keep Claude's own renames
    if (group.title !== wantTitle) update.title = wantTitle;
    // Flash whether or not the group looks collapsed: Chrome's vertical tab
    // list doesn't report its collapse state to extensions (group.collapsed
    // stays false), so waiting for "collapsed" meant it never flashed.
    const wantColor = flashColor(o.color);
    if (group.color !== wantColor) update.color = wantColor;
    if (Object.keys(update).length) await chrome.tabGroups.update(groupId, update).catch(e => logErr('update', groupId, e));
  } else if (orig) {
    // Keep any rename made meanwhile (Claude flips ? to ?): just drop our key.
    const title = (group.title || '').replace(KEY, '');
    const ok = await chrome.tabGroups.update(groupId, { title, color: orig.color }).then(() => true, e => { logErr('restore', groupId, e); return false; });
    if (ok) delete state.groupOrig[groupId];   // failed (e.g. a tab was being dragged): retry next tick
  }
}

async function refreshAll(state) {
  const ids = new Set(Object.keys(state.groupOrig).map(Number));
  for (const tabId of Object.keys(state.loginTabs)) {
    try { const t = await chrome.tabs.get(Number(tabId)); if (t.groupId >= 0) ids.add(t.groupId); }
    catch { delete state.loginTabs[tabId]; }
  }
  for (const g of ids) await refreshGroup(g, state);
}

// Own flash timer: background tabs get their timers slowed by Chrome,
// so the group header flash is driven from here. Each API call also
// keeps the service worker awake while something is flashing.
let ticker = null;
function ensureTicker(state) {
  const any = Object.keys(state.loginTabs).length > 0 || Object.keys(state.groupOrig).length > 0;
  if (any && !ticker) {
    ticker = setInterval(() => serial(async () => {
      const s = await load();
      await refreshAll(s);
      await save(s);
      ensureTicker(s);
    }), PERIOD / 2);
  } else if (!any && ticker) {
    clearInterval(ticker); ticker = null;
  }
}

// Debug readout for Claude: what the extension sees right now.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.type !== 'login-flash-debug') return;
  (async () => {
    const s = await load();
    const groups = await chrome.tabGroups.query({});
    const loginTabs = [];
    for (const id of Object.keys(s.loginTabs)) {
      try { const t = await chrome.tabs.get(Number(id)); loginTabs.push({ id: t.id, title: t.title, groupId: t.groupId, discarded: t.discarded }); }
      catch { loginTabs.push({ id, gone: true }); }
    }
    reply({ version: chrome.runtime.getManifest().version, ticker: !!ticker, lastMsg, errors, groupOrig: s.groupOrig, loginTabs,
      groups: groups.map(g => ({ id: g.id, title: g.title, color: g.color, collapsed: g.collapsed })) });
  })();
  return true;
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || msg.type !== 'login-flash' || !sender.tab) return;
  lastMsg = { t: new Date().toISOString(), tab: sender.tab.id, group: sender.tab.groupId, on: msg.on };
  const tabId = sender.tab.id;
  const frame = String(sender.frameId || 0);
  serial(async () => {
    const state = await load();
    // Track each frame on its own: a sign-in box can sit in an embedded frame,
    // and one frame going away must not clear another frame's prompt.
    let frames = state.loginTabs[tabId];
    if (!frames || typeof frames !== 'object') frames = {};
    delete frames.url; // the page itself now reports, so drop the address-only guess
    if (msg.on) frames[frame] = true; else delete frames[frame];
    if (Object.keys(frames).length) state.loginTabs[tabId] = frames; else delete state.loginTabs[tabId];
    // A sign-in box inside an embedded frame: make the main page glow too.
    if (frame !== '0') {
      const child = Object.keys(frames).some(k => k !== '0' && k !== 'url');
      chrome.tabs.sendMessage(tabId, { type: 'login-flash-child', on: child }, { frameId: 0 }).catch(() => {});
    }
    await refreshAll(state);
    await save(state);
    ensureTicker(state);
  });
});

// Tabs that were already open when the extension was installed, reloaded
// or Chrome started don't get the content script by themselves: add it.
// Tabs Chrome has put to sleep (discarded) can't run scripts, so for those
// go by the address alone.
const SIGNIN_URL = /(accounts\.google\.com\/(v3\/)?signin|\/(sign[-_]?in|log[-_]?in|auth|sso|oauth|2fa|mfa|verify|challenge|login.php|loginpage|reauth)(\/|\?|$|#))/i;
async function scanOpenTabs() {
  const tabs = await chrome.tabs.query({});
  const asleep = [];
  for (const t of tabs) {
    if (!/^https?:/.test(t.url || '')) continue;
    if (t.discarded || t.status === 'unloaded') { if (SIGNIN_URL.test(t.url)) asleep.push(t.id); continue; }
    chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, files: ['content.js'] })
      .catch(() => { if (SIGNIN_URL.test(t.url)) serial(async () => {
        const s = await load(); s.loginTabs[t.id] = { url: true }; await refreshAll(s); await save(s); ensureTicker(s);
      }); });
  }
  if (asleep.length) serial(async () => {
    const s = await load();
    for (const id of asleep) s.loginTabs[id] = { url: true };
    await refreshAll(s); await save(s); ensureTicker(s);
  });
}
// After an install/reload: strip a leftover key from any group name we no longer track.
async function tidyGroups() {
  const s = await load();
  for (const g of await chrome.tabGroups.query({})) {
    if ((g.title || '').includes(KEY) && !s.groupOrig[g.id]) await chrome.tabGroups.update(g.id, { title: g.title.replace(KEY, '') }).catch(e => logErr('tidy', g.id, e));
  }
}
chrome.runtime.onInstalled.addListener(() => serial(tidyGroups).then(scanOpenTabs));
// Chrome restarted: tab and group ids are new, so start clean.
chrome.runtime.onStartup.addListener(() => serial(async () => { await save({ loginTabs: {}, groupOrig: {} }); await tidyGroups(); }).then(scanOpenTabs));

// Worker restarted: pick the flashing back up.
serial(async () => { const s = await load(); await refreshAll(s); await save(s); ensureTicker(s); });

// A tab moved in/out of a group, closed, or navigated away.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  const navigated = info.status === 'loading' || 'url' in info;
  if (!('groupId' in info) && !navigated) return;
  serial(async () => {
    const s = await load();
    // New page (or a jump inside the same app): forget the old flag. If the new
    // page still needs the user, its content script reports again within ~1 s.
    // Without this, a sign-in that redirected away left the tab flagged forever.
    if (navigated) delete s.loginTabs[tabId];
    await refreshAll(s); await save(s);
  });
});
chrome.tabs.onRemoved.addListener((tabId) => {
  serial(async () => {
    const s = await load();
    delete s.loginTabs[tabId];
    await refreshAll(s);
    await save(s);
  });
});
// Group collapsed/expanded: stop or start the header flash right away.
chrome.tabGroups.onUpdated.addListener((group) => {
  serial(async () => {
    const s = await load();
    if (s.groupOrig[group.id]) { await refreshGroup(group.id, s); await save(s); }
  });
});

// Toolbar button: stop flashing on this tab.
chrome.action.onClicked.addListener((tab) => {
  chrome.tabs.sendMessage(tab.id, { type: 'login-flash-dismiss' }).catch(() => {});
});
