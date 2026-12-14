---
name: show-me
description: After you design, build or change anything the person will want to see (a web page or section, a draft, a report page, an image), open it for them in the browser, on the changed spot, fully loaded and the newest version, then give a lasting link. Use every time a design is finished or updated, before saying "done" or asking for an OK. Never only describe it or only send screenshots.
---

# Show me (open the work, don't describe it)

Reading a long description of a design is slow and tiring. Seeing it takes one second.

## Steps
1. **Pick the right address.**
   - Web page (staging or live): its real URL. While you are still checking, add `?nc=<number>` so you skip the cache. Show the clean URL.
   - Draft in a site builder: make a fresh preview link. Many expire in minutes, so open it right away.
   - Local file (an HTML report or image): open it with a `file:///` URL or a local preview server.
2. **Open it** in the browser you control, and bring that tab to the front.
3. **Clear whatever covers the page.**
   - Age gates and pop-ups: close them.
   - Cookie or consent banners: pick the most private choice.

   Never fill a form or sign in for the person. Use the `yellow-box` skill for anything they have to do themselves.
4. **Go to the change.** Scroll the new section into view and leave it at the top of the window.
5. **Check it before you hand it over.** Take one small screenshot and confirm:
   - the page is fully loaded (no spinner, no blank images; scroll a little so lazy images load);
   - it is the right page and the NEW version, not a cached one;
   - nothing is covering it.

   If anything is wrong, fix it and look again. If the phone layout matters, switch to a phone-size window, reload, check it, then switch back.
6. **Give the lasting link in chat**, one line each: the live or staging URL, or the draft's permanent preview and edit links.

   Never give only a short-lived token link or only screenshots.

## What "done" looks like
The browser shows the changed spot of the newest version, with nothing covering it. The chat has the lasting link and one sentence on what changed.

## Gotchas
- Logged-out visitors can see something different from what a signed-in admin sees. Caching and speed plugins often run only for visitors. Before you show a page, also test it logged out with no query string.
- After a header or footer change, a page can show the old version until the site's caches are cleared.
