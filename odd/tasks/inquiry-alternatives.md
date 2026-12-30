# Editorial inquiry: Spanish sources and structured alternatives

Branch `feature/inquiry-alternatives` in both repositories: Hub on `feature/inquiry-web-recovery` (0204e28), modules on `feature/editorial-fidelity` (928d486). This is the only document for both; paths starting with `packages/` or `plugins/` belong to `../stylistic-modules`.
Closes OpenSpec 3.1 and 3.2 of `editorial-inquiry`. Read-only: nothing here changes a suggestion or the document. Mockup 10 is the visual reference; it holds private text, so workers never open `design/`. Everything needed is below.

## Specs

S1. User: «cuando se busca en internet hay que buscar recursos para el lenguaje español. Un error común suele ser buscar en manuales "populares" de inglés, pero aunque se parezcan, realmente el español e inglés no son iguales y no siempre siguen las mismas reglas. Digamos, «Tía Bunny estaba borracha» le falta el articulo "La" al inicio para sonar natural en español.» Observed: the model searched «university writing center show don't tell example clenched fists emotion showing telling creative writing manual» and cited the Spanish translation of an English manual.
- With web permission, the model is told to write its queries in Spanish and to look for sources conceived for writing in Spanish (Spanish-speaking authors, publishers, universities, academies), not English manuals nor their translations.
- A foreign or translated source may only support a general narrative idea, and the answer says so; it never supports what is correct or sounds natural in Spanish, and its examples are never offered as models of Spanish.
- When the author's text or question is about another language, the same rule applies to that language.
- The web tool description says the same in one sentence, and the fixed objective sent to Exa and to Keenable asks for it. The objective is a constant: no author text in it.
- No language detector, domain list or result filter in code.

S2. OpenSpec: «GIVEN an answer proposes different wording, WHEN the author compares an alternative, THEN the plugin MUST show the original and initial suggestion without writing a replacement or reporting acceptance or rejection.» Observed: the answer proposed «lentamente fue cayendo en las garras de Morfeo» as running text.
- The reply may carry `alternatives: { title, options: [{ intent, text }] }` with one to three options. `text` is complete wording that could replace the card's passage as it is; `intent` is one short sentence saying what that option keeps or changes; `title` is a short heading.
- Examples that only explain something stay in the answer and are not alternatives. The answer does not repeat the text of the options.
- The model offers them when the author asks for options or when it recommends a different wording; otherwise the field is absent.
- The Hub drops an option that is blank, longer than 2,000 characters or equal to the card's original or suggested text, repeated options and those beyond the third. With none left the field is absent. A bad option never makes the answer fail.
- The options are stored with the turn and sent to the model in later questions of the conversation, so «la segunda» is understood.

S3. Compatibility. A client that cannot draw alternatives must not lose them.
- `GET /inquiries/availability` adds `alternatives: true`. A client sends `alternatives: true` with a question only when the Hub announced it, both in the first question and in follow-ups, exactly as it does with `progressId` and `model`.
- Without that field the Hub behaves as today: the model writes any wording inside the answer and the reply never carries `alternatives`.
- Only the literal `true` is accepted. The published request shapes `snapshot` and `followUp` stay as they are; the field goes in the extended ones. An older Hub that does not announce it receives nothing new.
- The client validates the field: a malformed one is ignored and the answer is shown.

S4. Panel, equal in Word, Obsidian and Word before 2024. Between the answer text and "Fuentes":
- A section with the title (h3) and a list with one box per option: `intent` in small text, then the full text in the green semibold style of a proposal, line breaks kept.
- Below, the toggle "Ver diferencias" with a chevron on the right that turns 90 degrees when open. It starts closed and opens under the option without hiding it.
- Open, it shows "Comparar con" and the chips "Original" and "Sugerencia inicial" (`aria-pressed`, "Sugerencia inicial" chosen first), then the text with what leaves struck through in red and what enters underlined in green.
- A chip appears only when the card has that text. A suggestion that deletes (empty suggested text) has no "Sugerencia inicial". With one base there is one chip, chosen; with none there is no toggle.
- Each option keeps its own open state and base while the conversation is on screen. Opening one or changing its base does not move the focus or the scroll and does not redraw the rest.
- Not built: "Usar esta alternativa" and the sentence about opening it in the card (delivery 2, they write), and everything the fidelity document lists as demo.

S5. Word changes, one function in `packages/core` shared by both panels.
- Tokens are words (letters with accents, digits) or single signs, each with the space before it; two tokens are equal when they match without that space, case included. The longest common sequence decides what stays. A run of equal text with fewer than two words between two changes joins them, so it reads in one go.
- It returns runs `{ equal, removed, added }`. Joining the text of equal runs and `added` gives the option exactly; equal runs and `removed` give the base words in order.
- Screen readers get "[se quita: …]" and "[se añade: …]" around each change.
- Own code because `diff` 10.0.1 is ES6 with `Array.from`: the Word before 2024 build does not lower dependencies and Internet Explorer 11 cannot run it. ES5 only: no `u` flag, no `\p{}`, no `Array.from`.

## Reference

```css
.answer section { display: grid; gap: 4px; width: 100%; }
.answer h3 { font-size: var(--fontSizeBase300); line-height: var(--lineHeightBase300); font-weight: var(--fontWeightSemibold); }
.answer .alts { gap: 8px; }
.alts ul { display: grid; gap: 12px; }
.alt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 12px; border: 1px solid var(--colorBrandStroke2); border-radius: var(--borderRadiusMedium); }
.small { font-size: var(--fontSizeBase200); line-height: var(--lineHeightBase200); color: var(--colorNeutralForeground3); }
.new { color: var(--colorPaletteGreenForeground1); font-weight: var(--fontWeightSemibold); white-space: pre-wrap; }
/* The toggle is .btn .subtle .wide .diff-toggle of the fidelity document; chevron 20px right, 90 degrees open, 100ms cubic-bezier(0.33, 0, 0.67, 1). */
.diff-toggle { justify-content: space-between; padding: 5px 8px; }
.diff-toggle[aria-expanded="true"] { background: transparent; color: var(--colorNeutralForeground2); }
.diff-toggle[aria-expanded="true"]:hover { background: var(--colorNeutralBackground1Hover); }
.diff { display: grid; gap: 8px; margin-top: 8px; padding-top: 12px; border-top: 1px solid var(--colorNeutralStroke2); }
.bases { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
.bases .small { width: 100%; }
.chip { min-height: 32px; padding: 2px 12px; border: 1px solid var(--colorNeutralStroke1); border-radius: var(--borderRadiusCircular); background: var(--colorNeutralBackground1); font-size: var(--fontSizeBase200); line-height: var(--lineHeightBase200); cursor: pointer; }
.chip:hover { background: var(--colorNeutralBackground1Hover); }
.chip[aria-pressed="true"] { border-color: var(--colorBrandBackground); background: var(--colorBrandBackground); color: var(--colorNeutralForegroundOnBrand); }
.diff-text { line-height: var(--lineHeightBase400); }
.diff del { color: var(--colorPaletteRedForeground1); text-decoration: line-through; }
.diff ins { color: var(--colorPaletteGreenForeground1); font-weight: var(--fontWeightSemibold); text-decoration: underline; text-underline-offset: 2px; }
```

Structure of one option: `li.alt > p.small + p.new + div(button.diff-toggle + div.diff(div.bases[role=group][aria-label="Comparar con"] + p.diff-text))`. Motion, reduced motion and tokens follow the fidelity document (`../stylistic-modules/odd/tasks/editorial-fidelity.md`, Reference).

## Tasks

- [x] T1 | S1 | worker, Hub | Search and cite sources conceived for Spanish | 8b0923fc6197149ee44c07e66b190c35d86c313f
- [x] T2 | S2, S3 | worker, Hub | Structured alternatives in the reply, stored and sent back | Risk: item 3 | 6970cded9684e131b51b46c546de81c383a07364, 5aa60b0
- [x] T3 | S3, S5 | worker, modules | Shared client, session and word changes | Risk: item 3 | ed4902c, 99cd6a7 (stylistic-modules)
- [x] T4 | S4 | two workers, modules | Panel of Word and Obsidian; panel of Word before 2024 | e171f2a
- [ ] T5 | S1-S5 | parent and verifier | Measure both panels against mockup 10, independent check, then the user's QA | measured and verified; the user's QA is pending

## Log

L1. «dale, entonces continua», after the user confirmed in Obsidian that web research works and the parent named what was left of delivery 1: Spanish sources, alternatives with visual comparison and the check in the three hosts.
L2. Parent's choices, open to change: at most three options, 2,000 characters each, `alternatives` announced and requested like `progressId`.
L3. T1: 3,477 tests; live Exa and Keenable with two generic Spanish queries returned 20 pages in Spanish, no translated English manual. What query a real model writes is still to be seen.
L4. T2: 3,499 tests; oasdiff 1.33.0 against server-v1.9.0-beta.2 found no breaking change, four additions. Independent check found three faults, fixed: an option equal to the anchor but not to the shown original was dropped; a word removed at the start of the text was drawn joined to the next one; an emoji change split its character. Left as they are: the client does not repeat the Hub's limits of three options and 2,000 characters; in Word and Obsidian the comparisons close when the author goes back to the card, as steps and sources do since beta.2.
L5. Modules at 99cd6a7: 2,230 tests in six packages. Both panels measured in Edge against mockup 10: only differences that cannot be seen; no overflow at 280, 320 and 420 px; opening a comparison keeps focus and scroll. The first fix of the leading space joined words added at the start («la» against «sí la»); it was never committed, and a property test over 2,000 pairs now covers it, besides 120,000 random pairs outside the suite. Native risk is medium in both repositories, no model review due.
L6. Pending: nothing of this branch or of feature/inquiry-web-recovery is published; what a real model writes (query in Spanish, when it offers alternatives) and Word, Word before 2024 and Obsidian on real hosts are for the user's QA. OpenSpec 3.1 and 3.2 can be checked after it.
