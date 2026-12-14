---
name: lean-run
description: Do a task token-efficiently without cutting corners. Sizes the job first, picks the right model and agent, reads less, batches tool calls, keeps the session small, uses stop rules, and ends with a one-line token report. Use at the start of any sizeable job, or when the person says "do this cheaply" or "be efficient". Cheaper never means skipping proof or checks.
---

# lean-run

Why: giant sessions are the main waste of tokens. The aim is to cut waste, not corners.

## 1. Size it before starting
Estimate small / medium / large (rough tokens and the number of tool calls). For anything large, say the estimate and the cheapest route to the same result in two lines, then go. Don't wait for approval unless the cost is surprising.

## 2. Right model, right agent
- Read-only work (fetching, counting, searching, link and status checks, listing) goes to a cheaper model or a script.
- Keep the strongest model for design, writing, judgment and decisions.
- Give sub-agents a narrow brief with file names and what "done" looks like.

## 3. Read less
- Search first, then read only the matching lines or section. Never read a 500-line file to find one line.
- Don't re-fetch what is already in the session. Don't re-read a file you just edited.
- Use scripts to count, diff and crawl, and read only the summary. Write script output to a file and print the tail.
- Memory: read the index, then open only the one or two files that match.
- Browser: read pages as text. Screenshot only to see a design or layout, or when nothing else works. A screenshot costs about 1-2 thousand tokens.

## 4. Batch calls
Run independent tool calls in parallel in one message. Load all the tools you will need in one go. Batch browser steps you can predict.

## 5. Keep the session small
When the history gets long or the topic changes, run `archive-closeout` and continue in a fresh session from the handoff note. A session that wanders through five projects is the expensive kind.

## 6. Stop rules
- Stop searching once the answer is confirmed twice.
- Don't poll. Wait for the notification or the schedule.
- Don't re-verify what a script already proved. Don't paste long outputs back into chat.
- Keep replies short.

## 7. Never trade away
Proof, a second check on important work, the person's own rules, and showing them the result. If skipping a check is the only way to hit the budget, say so and ask.

## 8. Report (one line)
End the job with: tokens or cost used against the estimate, and what would make the next run cheaper.
