# Legacy Word module

Objective: on a computer whose Word is older than version 2308, the hub offers and registers the add-in built
for old Word (`stylistic-word-addin-legacy`) instead of refusing to connect. Branch `feature/legacy-word-module`
(from `dev`). Delivery: ask-on-risk. Runner: `bun run test` (vitest), `bun run typecheck`, `bun run lint`.

## Specs

- S1 Which module Word gets is decided by what each module declares, not by ids written in the hub. A module
  declares in its signed `component.json`: `provides.role` (`"word-corrector"`) and `requires.word`, an object
  with `from` (first Word build it supports) and/or `before` (first build it no longer supports), builds
  written like `16.0.16731.20234`. An `office-addin` module that declares neither counts as
  `role: word-corrector`, `word: { from: MIN_WORD.build }`: every version published so far. The hub picks,
  among the word-corrector modules it knows (the last verified catalog and the installed components), the one
  whose range holds the installed build; a build that cannot be read counts as a current Word (it fits a
  range with no `before`). When none fits, or none is known, the answer is `WORD_MODULE_ID` as before.
  A module with another role is never registered in Word by this rule and never chosen. The user: "también
  necesitamos un patrón tipo strategy para solo cambiar el plugin de addon", "hasta ahora solo debería haber
  un addon del tipo corrector de estilo para Word, luego podría hacer un addon tipo corrector para Google
  Docs, por ejemplo". No behaviour is built for any other role.
- S2 `connect()` no longer throws for an old Word. It registers only the chosen module's manifest and removes
  the registration of every other word-corrector module. Each Word module carries its own Office `<Id>`
  (docs/addin-contract.md states the rule), so two registered modules would show two Stylistic buttons.
  When the chosen module is not installed, the existing "not downloaded yet" error names it.
- S3 The trigger document (`Stylistic.docx`) and the document the Word session opens belong to the chosen
  module.
- S4 The hub's download action for Word (Home and Word screens) installs the chosen module; the renderer
  learns which one from the main process, not from a constant.
- S5 Nothing changes for a computer with a current Word: same module, same registration, same messages.
- S6 The trigger document written for a module refers to that module's own Office `<Id>` as well as its
  `<Version>`: both are read from its manifest. Today only the version is rewritten and the template carries
  `5d0c6b1e-7f2a-4c3e-9b8d-1a2f3e4c5d6e`, so Word would not load a module with another id from it.
- S7 `scripts/catalog/catalog-entry.ts` copies `provides` and `requires` from the component into the catalog
  entry when the component declares `provides.role`, so the hub knows which module to offer before anything
  is installed. An entry of a component without `provides.role` is byte-for-byte what it was.
- S8 No id of a Word module other than `WORD_MODULE_ID` (the default of S1) is written in `src/`:
  `WORD_LEGACY_MODULE_ID` is gone.
- S9 The hub's screens say which Word the module works with, from its declaration, instead of a fixed text. A
  Word module that declares `requires.word` is worded "Word before version 2308" (only `before`), "Word
  version 2308 or later" (only `from`) or "Word <from> up to <before>"; a build other than `MIN_WORD.build` is
  written "build <n>". The Home card caption and the Word screen's "Works with" show the chosen module's
  wording, and "Word version 2308 or later" when it declares none (unchanged). A Library card of a Word
  module the hub has no name for is titled "Stylistic for <wording>" with the description "The Stylistic pane
  in Word."; any other unknown module keeps its catalog id.

Out of scope: the catalog entry (added when the module's first beta is published), any new screen or text
beyond what S2 forces, choosing the module by hand.

## Tasks

- [x] T1 S1-S5 delegated (context backstop). Writer ran typecheck, lint and the full suite (1786 tests) green; parent re-ran word-integration (39 tests). Not yet run against a real old Word.
- [x] T2 S1, S2, S6-S8 delegated (context backstop): selection by declaration. Writer: 15 tests RED then green; typecheck, lint, 1796 tests green; parent re-ran 58 focused tests.
- [x] T3 S9 inline: 5 tests RED then green.

## Log

- L1 (2026-12-16) Context: a first external user had Word 2016 and could not load the add-in; hub 1.12.1 made
  the hub refuse such a Word with a message. The add-in for old Word now exists
  (github.com/Disble/stylistic-addon-legacy, proven in Word 16.0.9126 against a stand-in hub). User request for
  that add-in, verbatim: "tu nueva misión será hacerme un clon deL addon actual, de stilistic, pero usando
  tecnologías compatibles con el Word 2016."
- L2 (2026-12-16, map) `MIN_WORD` is compared only in `connect()` of
  `src/main/word-integration/word-integration.ts`; catalog, install engine, `/m/<id>/` serving and tokens are
  per module id; `WORD_MODULE_ID` is assumed in `src/main/app/app.ts` (trigger document and its template),
  `src/main/module-switch/module-switch.ts` (`wordTrigger`), `src/shared/bridge/bridge.constants.ts`,
  `src/renderer/hub-state/hub-state.constants.ts`, `hub-state.ts` (`wordModule()`),
  `src/renderer/word/use-word-download/use-word-download.ts`, `src/renderer/home/HomeScreen/HomeScreen.tsx`,
  `library-card.constants.ts`. `registerTargets` registers every installed office-addin today.
- L3 (2026-12-16, evidence from the test VM: Word 16.0.9126, Click-to-Run Office 2016) The hub could not read
  that Word's build: `App Paths\Winword.exe` exists with an empty default value in both registry views, so
  `WORD_VERSION_SCRIPT` failed, the build counted as unreadable and the hub chose the normal module (and hub
  1.12.1's refusal never fired on that machine). The script now also tries
  `Office\16.0\Word\InstallRoot` and the program of Word's COM class; it printed `16.0.9126.2116` in the VM
  and `16.0.20625.20206` on a current Word.
- L4 (2026-12-16, evidence, same VM) A local installer of this branch (1.12.2-beta.1 + these commits) with the
  published `stylistic-word-addin-legacy` 0.1.0-beta.1 placed in `components/` by hand (its signed
  `component.json`, envelope and zip; it is not in the catalog yet). The hub read the build, showed the Word
  card as Added with version 0.1.0.1, wrote that module's `manifest.xml` and `Stylistic.docx`, and replaced the
  registry value of the Office id (it pointed at the normal module's manifest) with the legacy manifest. Word
  16.0.9126 opened that trigger document with the "Stylistic (Word 2016)" pane, and Analizar got the hub's own
  answer over HTTPS: "Choose an AI provider and a model in the Stylistic Hub first." Not run: an analysis with a
  real provider (the VM has none), `connect()` from a clean registry (the value already existed from 1.12.0).
  Seen and not changed: the Home card still reads "Word version 2308 or later, on Windows" for the legacy
  module, and the Library has no name for it.
- L5 (2026-12-16, user) "Este identificador propio debería ser un patrón de diseño para todos los componentes, no?"
  then "Si, pero también necesitamos un patrón tipo strategy para solo cambiar el plugin de addon" / "Porque
  hasta ahora solo debería haber un addon del tipo corrector de estilo para Word, luego podría hacer un addon
  tipo corrector para Google Docs, por ejemplo", and "Ok" to: each add-in declares its type and the Word it
  supports, the hub reads it. S1 and S2 rewritten, S6-S8 added, T2 opened. Checked first: `component.json`
  `requires`/`provides` and catalog entries are loose objects (documents.schema.ts), so hubs already
  installed ignore the new fields. The legacy module gets its own Office id in its repository.
- L6 (2026-12-16, evidence) T2 on a real Word 16.0.9126 (VM), local installer of commit 50f6744, live catalog
  listing `stylistic-word-addin-legacy` 0.1.0-beta.4 (catalog PR #99) with its declaration
  (`provides.role: word-corrector`, `requires.word.before: 16.0.16731.20234`) and its own Office id
  `e28b042d-…`. From a state with no Word module and an empty sideload key: the Home card named the legacy
  module; the Library installed it from the catalog; "Add to Word" wrote one registry value, named after the
  module's own id; the trigger document carried that id and version `0.1.0.4`; the session loader logged
  "loaded Stylistic in Word (attempt 1)"; the Home-tab button opened the pane.
  Found: the module exists only on the beta channel, so with the default (stable) channel the Home card says
  "Download: Not offered" and the Library's Install stays at "Install requested" until the card is switched
  to Beta. Not a defect of this change: it needs a stable release of the module (the user's decision).
  Not run: a computer with a current Word and this build (covered by tests only).
- L7 (2026-12-16, user) "Puedes arreglar las dos cosas del hub antes?", about the two points I reported: the Home
  card and Word screen saying "Word version 2308 or later" for the old-Word module, and the Library showing its
  catalog id as its name. S9 added. Known limit: the Library reads declarations from the last verified
  catalog only, so before the first successful check an installed old-Word module still shows its id.
