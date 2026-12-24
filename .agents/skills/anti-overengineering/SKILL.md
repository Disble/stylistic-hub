---
name: anti-overengineering
description: "Trigger: before implementing, planning, writing specs or briefing a writer. Cut every proposed piece that no requirement or evidence demands."
license: Apache-2.0
metadata:
  author: "disble"
  version: "1.0"
---

## Activation Contract

Run this BEFORE any code is written or delegated. That covers:
- writing or changing specs (`S#`), tasks, or a plan;
- a writer or worker brief;
- accepting a verifier's, reviewer's or writer's "hardening" or extra;
- adding a follow-up task.

Running it after implementation is too late; the point is to stop the work, not to grade it.

## Hard Rules

- Every proposed piece must trace to one of three sources:
  - the user's words (quote them);
  - a failure that happened or was reproduced (cite it);
  - a measurement (cite the number).

  "It could happen", "for safety", "a later task may need it" and "it's cheap" are not sources.
- Before proposing a mechanism, search the code for one that already does it (grep the behavior, not the name). Reuse beats new code.
- Never build storage, logging, recording or UI for a consumer that does not exist yet.
- An extra that a writer "added without being asked" is cut, unless it passes the trace rule.
- Hardening that a verifier itself calls "practically safe" or "non-blocking" is not done.
- When unsure, defer it. A deferred piece costs nothing; a built one costs code, tests, review and maintenance.
- Required pieces stay even if large: security and integrity checks on external input, real crashes, and the user's explicit asks.

## Decision Gates

| Proposed piece | Verdict |
|---|---|
| Traces to user words, a reproduced failure or a measurement | KEEP |
| Existing code already does it | CUT, reuse the existing code |
| Hypothetical failure, cheap to add later | DEFER |
| Serves a future feature or consumer | DEFER |
| Unasked writer or verifier extra | CUT, unless it traces |

## Execution Steps

1. List every piece of the proposal: mechanisms, fields, options, retries, caches, guards, tasks, follow-ups.
2. For each one, write its trace, or "none".
3. Search the code once per mechanism-type piece, and cite `path:line` if it already exists.
4. Assign a verdict from the table.
5. Remove the CUT and DEFER pieces from the plan or brief before anything is written. Every writer brief carries this line: "Build only what is listed. Report any extra you think is needed instead of building it."

## Output Contract

Return a table of piece | trace | verdict, the trimmed scope, and a count of the pieces kept, cut and deferred. Tell the user in one line what was cut before work starts.
