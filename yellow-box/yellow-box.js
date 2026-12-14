// Yellow box: mark the spot a person must click or type on a web page.
// Numbered steps, one box at a time, with Next / Back, a Copy button and a "Task done" button.
// As soon as the person does a step (clicks the marked spot, or fills the marked field and
// presses Enter or moves on), that box goes away and the next one appears.
//
// How an AI agent uses it (any browser tool that can run JavaScript in the page):
//   1. Run this file's text in the page, followed by a call like:
//        yellowBox([
//          { find: "button[aria-label='More options']", label: "Click these 3 dots" },
//          { text: "Disable", label: "Click Disable" },
//          { find: "#hostname", label: "Type this, then press Enter:", copy: "example.com" }
//        ], { done: "When it is disabled, click Task done and I will carry on." });
//      Each step needs `find` (a CSS selector) or `text` (visible text, aria-label or title).
//      A step counts as done on a click or, for a text field or dropdown, once it has a value
//      and the person presses Enter or leaves the field.
//      Override with `doneWhen: "click" | "fill" | "manual"`.
//   2. Wait for the finish by running this until it returns "done" (each run waits up to 45 seconds):
//        await new Promise(r => { const t = setInterval(() => { if (document.documentElement.dataset.yellowBoxDone === "1") { clearInterval(t); r("done"); } }, 500); setTimeout(() => { clearInterval(t); r("waiting"); }, 45000); })
//      If the last click leaves the page (a Log in or Save button), the flag goes with it:
//      check the new page yourself.
// It only draws on the page. It never clicks, types or submits anything.
// Works with the Login Flash extension if it is installed (the tab flashes until the task is done).
(function () {
  const ns = "ybx";
  function q(step) {
    if (step.find) { try { const e = document.querySelector(step.find); if (e) return e; } catch (e) {} }
    if (step.text) {
      const want = String(step.text).trim().toLowerCase();
      const all = document.querySelectorAll("button, a, [role=button], [role=menuitem], input, select, textarea, label, span, div");
      let best = null, bestLen = Infinity;   // the smallest visible element that matches (an exact match wins)
      for (const e of all) {
        if (e.offsetParent === null || (e.closest && e.closest("." + ns + "-label"))) continue;
        const own = ((e.getAttribute("aria-label") || "") + " " + (e.getAttribute("title") || "") + " " + (e.childElementCount < 3 ? e.textContent : "")).trim().toLowerCase();
        if (!own || !own.includes(want)) continue;
        const len = own === want ? -1 : own.length;
        if (len < bestLen) { best = e; bestLen = len; }
      }
      return best;
    }
    return null;
  }
  const isField = e => e && (/^(TEXTAREA|SELECT)$/.test(e.tagName) || (e.tagName === "INPUT" && !/^(button|submit|reset|checkbox|radio|image|file)$/i.test(e.type)));
  const doneMode = (s, e) => s.doneWhen || (isField(e) ? "fill" : "click");
  function unmark(e) { if (e && e.dataset && e.dataset[ns]) { e.style.outline = ""; e.style.outlineOffset = ""; e.style.boxShadow = ""; delete e.dataset[ns]; } }
  function mark(e) { e.style.outline = "5px solid #FFE600"; e.style.outlineOffset = "4px"; e.style.boxShadow = "0 0 0 12px rgba(255,230,0,.35)"; e.dataset[ns] = "1"; }

  window.yellowBox = function (steps, opts) {
    opts = opts || {};
    document.documentElement.dataset.yellowBoxDone = "0";
    // Login Flash extension: flash this tab (and its tab group header) yellow until the person is done
    window.postMessage({ type: "login-flash", on: true, sticky: true, note: (opts.note || "Follow the numbered yellow boxes on this page.\nClick ✔ Task done at the end and Claude carries on."), reason: "yellow-box" }, "*");
    if (window.__yellowBoxStop) window.__yellowBoxStop();
    document.querySelectorAll("." + ns + "-label").forEach(n => n.remove());
    document.querySelectorAll("[data-" + ns + "]").forEach(unmark);
    let cur = -1, finished = false;
    const circled = n => "①②③④⑤⑥⑦⑧⑨⑩"[n] || String(n + 1);
    const label = document.createElement("div");
    label.className = ns + "-label";
    label.style.cssText = "position:fixed;z-index:2147483647;max-width:340px;background:#FFE600;color:#111;font:600 14px/1.35 system-ui,Segoe UI,Arial;padding:10px 12px;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.35);";
    const btn = (t, f, strong) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "font:700 13px system-ui;padding:5px 10px;cursor:pointer;border:2px solid #111;border-radius:6px;background:" + (strong ? "#111;color:#FFE600" : "#fff;color:#111"); b.onclick = ev => { ev.stopPropagation(); f(); }; return b; };

    function fill(i) {   // the one label, showing step i
      const s = steps[i]; label.replaceChildren();
      const txt = document.createElement("div"); txt.textContent = circled(i) + " " + s.label + (steps.length > 1 ? "  (" + (i + 1) + " of " + steps.length + ")" : ""); label.append(txt);
      if (s.copy) {
        const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;margin-top:6px;align-items:center";
        const val = document.createElement("input"); val.value = s.copy; val.readOnly = true; val.style.cssText = "flex:1;font:13px monospace;padding:4px;border:1px solid #111;border-radius:4px;background:#fff;user-select:all";
        const cp = btn("Copy", () => { (navigator.clipboard ? navigator.clipboard.writeText(s.copy) : Promise.reject()).catch(() => { val.select(); document.execCommand("copy"); }); cp.textContent = "Copied ✔"; });
        row.append(val, cp); label.append(row);
      }
      const nav = document.createElement("div"); nav.style.cssText = "display:flex;gap:6px;margin-top:8px;flex-wrap:wrap";
      if (i > 0) nav.append(btn("← Back", () => go(i - 1)));
      if (i < steps.length - 1) nav.append(btn("Next →", () => go(i + 1)));
      else nav.append(btn("✔ Task done", finish, true));
      label.append(nav);
      if (i === steps.length - 1 && opts.done) { const d = document.createElement("div"); d.style.cssText = "font-weight:400;font-size:12px;margin-top:6px"; d.textContent = opts.done; label.append(d); }
    }
    function place() {
      if (finished || cur < 0) return;
      const e = q(steps[cur]);
      document.querySelectorAll("[data-" + ns + "]").forEach(x => { if (x !== e) unmark(x); });   // never more than one box
      if (!label.isConnected) document.body.append(label);
      if (!e) { label.style.display = "none"; return; }
      mark(e);
      const r = e.getBoundingClientRect();
      label.style.display = r.bottom < 0 || r.top > innerHeight ? "none" : "block";
      const w = label.offsetWidth || 300, h = label.offsetHeight || 80;
      // beside the box when there's room (so it never covers the next field), otherwise under it, otherwise over it
      let left, top;
      if (r.right + 22 + w < innerWidth - 8) { left = r.right + 22; top = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), innerHeight - h - 8); }
      else {
        left = Math.min(Math.max(8, r.left), innerWidth - w - 8); top = r.bottom + 14;
        if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 14);
      }
      label.style.left = left + "px"; label.style.top = top + "px";
    }
    function go(i) {
      // skip a field that already holds what it should (e.g. a username the browser filled in)
      while (i < steps.length - 1 && i > cur) {
        const e = q(steps[i]);
        if (doneMode(steps[i], e) === "fill" && e && e.value && (!steps[i].copy || e.value === steps[i].copy)) i++; else break;
      }
      cur = i; fill(i);
      const e = q(steps[i]);
      if (e) { e.scrollIntoView({ block: "center", behavior: "smooth" }); if (isField(e)) e.focus(); let n = 0; const f = setInterval(() => { if (e.dataset[ns]) e.style.outlineColor = n % 2 ? "#FFE600" : "#ff8a00"; if (++n > 5) clearInterval(f); }, 180); }
      place();
    }
    function stepDone() {   // this step's action happened: its box vanishes, the next one appears
      if (finished) return;
      unmark(q(steps[cur]));
      if (cur >= steps.length - 1) finish(); else go(cur + 1);
    }
    // watch what the person does on the page (capture phase, so the page's own handlers can't hide it from us)
    const onClick = ev => {
      if (finished || label.contains(ev.target)) return;
      const s = steps[cur], e = q(s);
      if (e && doneMode(s, e) === "click" && (e === ev.target || e.contains(ev.target))) setTimeout(stepDone, 0);
    };
    const onFill = ev => {
      if (finished) return;
      const s = steps[cur], e = q(s);
      if (!e || doneMode(s, e) !== "fill" || ev.target !== e) return;
      if (ev.type === "keydown" && ev.key !== "Enter") return;
      // leaving the field only counts when they moved on inside the page, not when they switched windows to look something up
      if (ev.type === "focusout") { setTimeout(() => { if (!finished && steps[cur] === s && document.hasFocus() && document.activeElement !== e && e.value) stepDone(); }, 60); return; }
      if (e.value) setTimeout(() => { if (steps[cur] === s) stepDone(); }, 0);
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("change", onFill, true);
    document.addEventListener("keydown", onFill, true);
    document.addEventListener("focusout", onFill, true);
    const timer = setInterval(place, 1000);
    window.__yellowBoxStop = () => {
      clearInterval(timer);
      document.removeEventListener("click", onClick, true); document.removeEventListener("change", onFill, true);
      document.removeEventListener("keydown", onFill, true); document.removeEventListener("focusout", onFill, true);
      document.querySelectorAll("[data-" + ns + "]").forEach(unmark);
      window.__yellowBoxStop = null;
    };

    function finish() {
      if (finished) return; finished = true;
      window.postMessage({ type: "login-flash", on: null }, "*");   // stop the tab flash (back to automatic)
      document.documentElement.dataset.yellowBoxDone = "1";
      document.title = "✅ Done · " + document.title.replace(/^✅ Done · /, "");
      window.__yellowBoxStop && window.__yellowBoxStop();
      // a short thank-you in the corner, then everything is gone
      label.replaceChildren(); label.style.display = "block"; label.style.left = ""; label.style.top = ""; label.style.right = "16px"; label.style.bottom = "16px";
      const t = document.createElement("div"); t.textContent = "✔ Done! Claude is carrying on."; label.append(t);
      if (!label.isConnected) document.body.append(label);
      setTimeout(() => label.remove(), 2500);
    }
    go(0);
    return "yellow box on step 1 of " + steps.length;
  };
})();
