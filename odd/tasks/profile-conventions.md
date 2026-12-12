# Profile conventions

Objective: keep the author's own conventions consistent across the whole text through a learned `## CONVENCIONES` profile section.
Branch: feature/profile-conventions (worktree stylistic-hub-worktrees/profile-conventions, off dev c82acfa). Delivery: ask-on-risk. Runner: vitest (`bunx vitest run src/backend`), plus the real-model eval script.

## Specs

- S1. «para que esta consistencia pueda mantenerse a lo largo efectivamente de todo el texto, Lo que tocaría hacer es guardarlo en el perfil.» Decision (L2): «Ok, me parece. Convenciones entonces.»: a separate section `## CONVENCIONES`, never `## CRITERIOS DE INTERVENCIÓN`.
- S2. Weight: CRITERIOS (the author's explicit word) prevail over CONVENCIONES; CONVENCIONES prevail over PATRONES VIVOS (a pattern that marks the author's consistent choice as an error is wrong).
- S3. The corrector reports the conventions it observes in the text (new structured output field) and keeps the text consistent with the profile's conventions.
- S4. The profile agent stores conventions after each analysis. Only choices the norm leaves open; a rule the norm fixes in one form (dialogue dash punctuation, accents) is never a convention (quote style, italics vs quotes, numbers, capitals in titles or forms of address, alternative spellings, tú/usted/vos). A consistent error is a live pattern, never a convention. Assumption: no traffic light; a convention is replaced when the text shows it changed.
- S5. The author corrects a convention through a rejection with a comment in Word, like a live pattern (zero burden on the user).
- S6. Workflow runs persisted before this change replay: step outputs and inputs without the new field still work.
- S7. A new document's profile template includes the section; an existing profile gains it the first time a convention is stored.

## Tasks

- T1 (S3, S6, S7) inline: output field `conventions`, workflow plumbing with replay defaults, template, profile update prompt. Status: done (RED 6 tests observed, GREEN 340 backend tests).
- T2 (S2, S3, S4, S5) inline: corrector, profile agent and feedback agent prompts; architecture doc. Status: done (RED 3 prompt tests observed, GREEN 343 backend tests).
- T3 (S1–S5) inline: real-model eval: conventions learned, applied, refuted. Status: done (eval-conventions.ts: 2 runs ALL PASS; dash eval ALL PASS).

## Log

- L1 (2026-12-12, user): «2. Para que esta consistencia pueda mantenerse a lo largo efectivamente de todo el texto, Lo que tocaría hacer es guardarlo en el perfil. tenemos una sesión de criterios de intervención que … es básicamente un comodín … Podría ir allí fácilmente.»
- L2 (2026-12-12): I pushed back: CRITERIOS is the author's explicit word and prevails over everything, so model-inferred conventions there would carry the author's authority and recreate the hallucination loop. Proposed a separate `## CONVENCIONES`, filled by the profile agent, weighted below CRITERIOS, corrected through feedback. User: «Ok, me parece. Convenciones entonces.»
- L3: Risk item 1 (workflow step outputs persisted by OpenWorkflow are replayed; the profile markdown gains a section). Independent verifier at the end.
- L4: T1 committed d55e608 (one coverage-hook flake on the first attempt; passed on retry with hooks).
- L5: Eval (scratchpad eval-conventions.ts, real model, user's provider). Run 1: the corrector reported the dialogue dash punctuation as a convention. That rule is fixed by the norm; storing it could cement a repeated error the corrector missed. Added an exclusion to the corrector and the profile agent (S4). Two eval false alarms fixed in the script: a colon before a quote counted as a quote change; straight test quotes drew a curly-quote suggestion (Word writes curly quotes, so the texts now use them).
- L6: Runs 4 and 5 ALL PASS: corrector reports quotes, voseo, «vídeo»; suggests angular quotes (low) only where a passage strays, leaves nested English quotes; no swap under an English-quotes convention; a repeated «habían» is corrected, never a convention; profile stores conventions with no traffic light, an old profile gains the section in place, a convention the suggestions correct is not stored; «No, en este libro uso comillas inglesas.» becomes a criterion and removes the angular convention. Dash false-positive eval ALL PASS on this branch. DPD checked with dlexa: quote types (angulares recommended in print, others valid), «video»/«vídeo» both valid.
- L7: Independent verifier (sonnet): S1–S7 PASS, no blockers; typecheck, 343 backend tests, eslint clean. Its nit about untested replays of stored correct-text/save outputs is already covered by the it.each test 'learns from a part whose stored %s output has no conventions'. Other nits accepted: low severity is model compliance (eval evidence above); the Fase 4 replace rule is stricter than S4, on purpose.
