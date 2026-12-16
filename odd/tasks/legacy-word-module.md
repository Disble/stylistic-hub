# Legacy Word module

Objective: on a computer whose Word is older than version 2308, the hub offers and registers the add-in built
for old Word (`stylistic-word-addin-legacy`) instead of refusing to connect. Branch `feature/legacy-word-module`
(from `dev`). Delivery: ask-on-risk. Runner: `bun run test` (vitest), `bun run typecheck`, `bun run lint`.

## Specs

- S1 Which module Word gets depends on the installed Word build. Build at or above `MIN_WORD`, or a build that
  cannot be read (unchanged behaviour): `stylistic-word-addin`. Build below `MIN_WORD`:
  `stylistic-word-addin-legacy`. The user's words: "no sería un add-on que se sirve por defecto como los
  normales. Siempre usaríamos el add-on de toda la vida, pero pues el legacy es para cosas legacy, como un
  Word de 2016".
- S2 `connect()` no longer throws for an old Word. It registers only the chosen module's manifest in Word and
  removes the registration of the other one: both manifests carry the same Office `<Id>`
  (`5d0c6b1e-7f2a-4c3e-9b8d-1a2f3e4c5d6e`), and the registry value is named after it, so two registered
  modules overwrite each other. When the chosen module is not installed, the existing "not downloaded yet"
  error applies to it.
- S3 The trigger document (`Stylistic.docx`) and the document the Word session opens belong to the chosen
  module.
- S4 The hub's download action for Word (Home and Word screens) installs the chosen module; the renderer
  learns which one from the main process, not from a constant.
- S5 Nothing changes for a computer with a current Word: same module, same registration, same messages.

Out of scope: the catalog entry (added when the module's first beta is published), any new screen or text
beyond what S2 forces, choosing the module by hand.

## Tasks

- [x] T1 S1-S5 delegated (context backstop). Writer ran typecheck, lint and the full suite (1786 tests) green; parent re-ran word-integration (39 tests). Not yet run against a real old Word.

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
