// Login Flash - content script.
// Finds sign-in prompts on the page and makes the tab flash faint yellow.
// Claude can also force it on/off from the page with:
//   window.postMessage({ type: 'login-flash', on: true }, '*')
(() => {
  // Skip if a live copy is already running. A copy left over from before an
  // extension reload is dead (chrome.runtime.id gone), so replace it.
  const prev = window.__loginFlash;
  if (prev && prev.alive()) return;
  if (prev) prev.kill();
  const self = { alive: () => { try { return !!chrome.runtime.id; } catch { return false; } }, kill: () => {} };
  window.__loginFlash = self;

  const TICK_MS = 1200;
  const KEY = '\u{1F511} '; // key emoji prefix
  const SIGNIN_URL = /(accounts\.google\.com\/(v3\/)?signin|\/(sign[-_]?in|log[-_]?in|auth|sso|oauth|2fa|mfa|verify|challenge|login.php|loginpage|reauth)(\/|\?|$|#))/i;

  const APPROVE_URL = /(\/(authori[sz]e|consent|approve|approval|grant)(\/|\?|$|#)|\/dialog\/oauth|\/oauth2?\/|[?&](client_id|response_type)=)/i;
  const APPROVE_TEXT = /^(approve|authori[sz]e|allow|grant( access)?|accept|confirm|continue as|connect)\b/i;

  let forced = null;      // true/false when Claude forced it, null = auto
  let dismissed = false;  // user clicked the toolbar button
  let active = false;
  let timer = null;
  let phase = false;
  let overlay = null;
  let origIcons = null;

  const YELLOW_ICON = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="3" fill="#ffd400" stroke="#b38f00"/></svg>');

  function visible(el) {
    if (!el || el.disabled || el.type === 'hidden') return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0';
  }

  let childLogin = false;  // a frame inside this page has a sign-in box

  function needsLogin() {
    if (forced !== null) return forced;
    if (childLogin) return true;
    const sel = [
      'input[type="password"]',
      'input[autocomplete="one-time-code"]',
      'input[autocomplete="current-password"]',
      'input[name*="otp" i]', 'input[id*="otp" i]',
      'input[name="totpPin"]', 'input[name*="passcode" i]'
    ].join(',');
    for (const el of document.querySelectorAll(sel)) if (visible(el)) return true;
    // Sign-in pages that ask for the email first (Google, Microsoft, etc.)
    if (SIGNIN_URL.test(location.href)) {
      const id = document.querySelector('input[type="email"], input[autocomplete="username"], input[name="identifier"], input[name="loginfmt"]');
      if (visible(id)) return true;
      if (/accounts\.google\.com/.test(location.host)) return true; // passkey / phone prompts
    }
    // Approve / Authorise screens (connecting an app, OAuth consent): an
    // approve-type address plus a visible Approve / Authorise / Allow button.
    if (APPROVE_URL.test(location.href)) {
      for (const b of document.querySelectorAll('button, input[type="submit"], [role="button"], a')) {
        const t = (b.innerText || b.value || '').trim();
        if (t.length < 40 && APPROVE_TEXT.test(t) && visible(b)) return true;
      }
    }
    return false;
  }

  function addOverlay() {
    if (overlay) return;
    const style = document.createElement('style');
    style.id = 'login-flash-style';
    style.textContent = `@keyframes loginFlashPulse{0%,100%{opacity:.15}50%{opacity:.75}}
#login-flash-glow{position:fixed;inset:0;pointer-events:none;z-index:2147483647;
box-shadow:inset 0 0 0 4px rgba(255,212,0,.55),inset 0 0 40px 10px rgba(255,212,0,.35);
animation:loginFlashPulse 2.4s ease-in-out infinite}`;
    overlay = document.createElement('div');
    overlay.id = 'login-flash-glow';
    (document.head || document.documentElement).appendChild(style);
    document.documentElement.appendChild(overlay);
  }

  function removeOverlay() {
    overlay?.remove(); overlay = null;
    document.getElementById('login-flash-style')?.remove();
  }

  function setIcon(yellow) {
    const head = document.head || document.documentElement;
    if (!origIcons) origIcons = [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.href);
    document.querySelectorAll('link[data-login-flash]').forEach(l => l.remove());
    if (yellow) {
      document.querySelectorAll('link[rel~="icon"]').forEach(l => { l.dataset.lfHref ??= l.href; l.href = YELLOW_ICON; });
      if (!document.querySelector('link[rel~="icon"]')) {
        const l = document.createElement('link');
        l.rel = 'icon'; l.href = YELLOW_ICON; l.dataset.loginFlash = '1';
        head.appendChild(l);
      }
    } else {
      document.querySelectorAll('link[rel~="icon"]').forEach(l => { if (l.dataset.lfHref) l.href = l.dataset.lfHref; });
    }
  }

  function setTitle(on) {
    const t = document.title || '';
    if (on && !t.startsWith(KEY)) document.title = KEY + t;
    if (!on && t.includes(KEY)) document.title = t.replace(KEY, '');
  }

  function send(on) {
    try { chrome.runtime.sendMessage({ type: 'login-flash', on }); } catch (e) { /* extension reloaded */ }
  }

  function tick() {
    phase = !phase;
    setIcon(phase);
    setTitle(true);
    send(true);
  }

  function start() {
    if (active) return;
    active = true;
    addOverlay();
    tick();
    timer = setInterval(tick, TICK_MS);
  }

  function stop() {
    if (!active) return;
    active = false;
    clearInterval(timer); timer = null;
    removeOverlay();
    setIcon(false);
    setTitle(false);
    send(false);
  }

  function check() {
    if (!dismissed && needsLogin()) start(); else stop();
  }

  let pending = null;
  const mo = new MutationObserver(() => {
    if (pending) return;
    pending = setTimeout(() => { pending = null; check(); }, 400);
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['type', 'style', 'class', 'hidden'] });

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data) return;
    if (e.data.type === 'login-flash-debug') {
      chrome.runtime.sendMessage({ type: 'login-flash-debug' })
        .then(r => { document.documentElement.dataset.loginFlashDebug = JSON.stringify(r); })
        .catch(err => { document.documentElement.dataset.loginFlashDebug = JSON.stringify({ error: String(err) }); });
      return;
    }
    if (e.data.type !== 'login-flash') return;
    forced = e.data.on === null || e.data.on === undefined ? null : !!e.data.on;
    dismissed = false;
    check();
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'login-flash-dismiss') { dismissed = true; stop(); }
    if (msg && msg.type === 'login-flash-child') { childLogin = !!msg.on; check(); }
  });

  window.addEventListener('pagehide', () => send(false));
  self.kill = () => { mo.disconnect(); stop(); };
  check();
})();
