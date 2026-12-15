# Project: tt-setup

A web app for table tennis players to build, preview and share their racket setup
(blade + forehand rubber + backhand rubber), backed by a normalised equipment catalogue,
with "buy this setup" price comparison across EU shops later.

## Current state (always loaded)
@docs/HANDOVER.md

## How to work with the docs (rules for every session)
The `docs/` folder is the project's memory. Nothing important lives only in chat.

| File | What goes in it | How to edit |
|---|---|---|
| `docs/HANDOVER.md` | Current state, direction, next steps, blockers | **Rewrite** at the end of every session. Keep it under ~150 lines. |
| `docs/WORKLOG.md` | What was concretely done, by date | **Append only.** Newest entry at the top. |
| `docs/DECISIONS.md` | Decisions with reasons (D-001, D-002…) | **Append only.** To change a decision, add a new one that supersedes the old one, and mark the old one "Superseded by D-xxx". |
| `docs/REQUIREMENTS.md` | What the product must do (R-001…) with status | Edit in place. Never delete; set status to `dropped` with a reason. |
| `docs/OPEN_QUESTIONS.md` | Unanswered questions (Q-001…) | When answered, move to "Resolved" with the answer and a link to the decision. |

### Public repo: what never goes in here
This repository is public. Keep it to what's needed to build the product: code, technical decisions, requirements, a neutral handover.
**Never commit:** names or details of people, test groups or clubs; business analysis (competitors, monetisation, partners); outreach plans or drafts; research notes. Those live in the owner's private Claude project (project memory and project files). When in doubt, leave it out and ask.

### At the start of a session
1. HANDOVER.md is already loaded above. Read only the other docs it points you to.
2. If something in HANDOVER.md looks out of date against the code or git log, trust the code and fix the handover.

### During a session
- A choice was made → add a decision. A question came up → add an open question.
- Refer to items by ID (D-003, R-012, Q-004), never copy their text into another file.

### At the end of a session (or before a long pause)
1. Add a WORKLOG entry: date, what was done (files, PRs, commits), what was not finished.
2. Rewrite HANDOVER.md so a new person could continue with no other context.
3. Update "Last updated" at the top of each file you changed.
