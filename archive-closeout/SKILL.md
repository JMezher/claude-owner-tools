---
name: archive-closeout
description: Close out a chat before it is archived so nothing useful dies with it and the next session starts small. Checks for open work, writes a half-page handoff note, saves durable lessons to memory (no duplicates), cleans up what this session created, reports tokens, then archives. Use when the person says "archive this", "close this out", "wrap and archive", or before archiving any long session.
---

# archive-closeout

Goal: a new session should read one half-page note, not a huge history. Memory stays small. Nothing half-done is left live. Run the steps in order, keep every output short, and never ask the person to do anything you can do yourself.

## 1. Open-work check (stop and say so if something is live and half-done)
- Background tasks, scheduled tasks, loops and side sessions this session started. Say which are still running.
- Git: `git status`. List uncommitted changes. Commit only if asked.
- Unsent drafts, unpublished staging pages, test posts still on a site, preview servers and browser tabs still open.
- Anything waiting on the person's OK that nobody has carried out.

If anything is live and half-done, say so in one line and ask whether to finish, hand off, or roll back before archiving.

## 2. Handoff note
Write `reports/handoff-<YYYY-MM-DD>-<topic>.md` in the project folder. About 40 lines at most:
- **Done** (with proof: links, IDs, numbers with date)
- **Open** (what is unfinished and who owns it)
- **Next step** (the one exact next action)
- **Key IDs and paths** (page IDs, backup folders, files changed, URLs)
- **Gotchas hit** (one line each)

A fresh session must be able to continue from this file alone. No passwords, keys or customers' personal details.

## 3. Lessons into memory (only what the project can't record)
Save: the person's decisions and rules, non-obvious gotchas, facts they told you, what worked or failed with numbers.
Don't save: code structure, past fixes, anything already in git, a report or a skill, or things that only mattered in this chat.
- Check for an existing memory file first and update it instead of creating a duplicate. Delete memories this session proved wrong.
- One fact per file, plus a one-line pointer in the memory index. Keep the index line short.
- Convert relative dates ("next Friday") to real dates.

## 4. Spot repeats
If the person gave the same instruction twice, or the session repeated the same multi-step routine, name it and propose a skill (one line each). Don't build it unasked.

## 5. Clean up what THIS session created (and only that)
- Delete scratch and test files, test posts and staging drafts this session made. Look at each target before deleting. If you are not sure it is yours, leave it and list it.
- Close preview servers and browser tabs you opened.
- Keep backups and anything listed in the handoff. Say why in one line.
- Never delete anything from an earlier session, and never touch live content in this step.

## 6. Token report
Record in one line: approximate tokens and cost, and what drove them (big file reads, repeated fetches, long history, many sub-agents). Add one line: what to do differently next time. Append both to the handoff note.

## 7. Archive
Archive the session only after steps 1-6, and only if nothing live is half-done or the person said to go ahead.

## Final message (short)
- **Done:** 1-3 lines
- **Open:** anything still pending, with its owner
- **Saved:** memory files added or changed
- **Cleaned:** what was removed, what was kept and why
- **Handoff:** the file path and the tokens line
