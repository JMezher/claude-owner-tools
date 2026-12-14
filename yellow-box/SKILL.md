---
name: yellow-box
description: Mark the spots the person must click, type or choose on a web page with numbered yellow boxes (one step at a time, Next/Back, Copy, Task done), then wait for their click and carry on. Use whenever a page you open for them needs them to act, such as a sign-in. Never clicks or types for them.
---

# Yellow box

Some steps belong to the person: signing in, typing a password, approving a payment.
Don't describe where to click. Draw a box on it.

## Steps
1. Open the page for them and bring the tab to the front.
2. Read `yellow-box.js` (next to this file) and run its text in the page with your browser's JavaScript tool.
3. In the same run, call:
   `yellowBox([{find: "<css>" | text: "<visible text>", label: "...", copy: "<value to paste, optional>"}, ...], {done: "<what Task done means>"})`
   - Labels are numbered in order: "① Click here", "② Type this, press Enter", "③ Then click Save".
   - Anything they must type or paste goes in `copy` (the label shows it with a Copy button). Give the same value in chat in its own code block.
4. What the script does by itself: draws the box, redraws it every second (pages redraw), shows only the current step, moves on when the step is done, gives Next and Back buttons, and a "Task done" button on the last step.
5. If the Login Flash extension is installed, the tab also flashes until the task is done.
6. Tell them in chat which tab it is in, and list the numbered steps.
7. Wait: run the waiting snippet at the top of `yellow-box.js` (each run waits up to 45 seconds). Repeat for up to 20 minutes. If the last click leaves the page, check the new page yourself. If they type "done" in chat, carry on too. Then check the result yourself and continue the task.

## Never
- Click, type or submit for them on that page. Only draw the boxes.
- Take a screenshot of a page that shows a password or a code.
