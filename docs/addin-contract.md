# Add-in contract

What an add-in build must give the hub, and what the hub does to it before Word sees it. `bun run addin:bundle [path]` enforces this contract (`scripts/bundle-addin.ts`, rules in `scripts/addin-bundle-contract/addin-bundle-contract.ts`); the default path is `../stylistic-addon`.

## What the build must provide

- A `package.json` with a `build:hub` script, or else a `build` script. The hub runs `bun run build:hub` when it exists and `bun run build` otherwise. Either may write any origin into the manifest.
- A `dist/` folder after the build, holding:
  - `manifest.xml` with the task pane page in `<DefaultSettings><SourceLocation DefaultValue="…"/>`, its origin spelled as a browser would (lower-case host, no default port), and the `<Id>` and `<Version>` every Office manifest has, which `Stylistic.docx` is made from;
  - `taskpane.html` with a `</head>`, where the hub puts the token.
- A task pane that reads the hub token from `<meta name="stylistic-hub-token">` and speaks [API v1](api.md). There is no sign-in.

A build that misses any of these fails the bundle with a message naming each missing piece, and the previous `resources/addin/` stays in place.

## What the hub does to the build

When bundling (`resources/addin/`, gitignored):

- Copies `dist/` without source maps.
- Takes the origin of the task pane `SourceLocation` and replaces it everywhere in `manifest.xml` with `https://localhost:41730`, the origin the hub serves the add-in from. A manifest that already names it is left as is.
- Writes `Stylistic.docx` next to the manifest: the document that makes Word load the sideloaded add-in.

When serving (`src/backend/adapters/http/addin-routes/addin-routes.ts`):

- Puts the hub token into `taskpane.html` as `<meta name="stylistic-hub-token">`.
- Adds each local file's modification time to every `src` and `href` in `taskpane.html` that names one without a query (`taskpane.js?v=…`), serves `taskpane.html` itself with `Cache-Control: no-store` and every other add-in file with `no-cache`, so Word never runs a stale copy of a rebuilt add-in and nobody has to clear Office's cache.

## Modules

The backend also serves each module named by the `STYLISTIC_MODULES` environment variable, JSON `{ "<id>": { "dir": "<absolute dir>", "scopes": ["<scope>", …] } }`, at `/m/<id>/` with the same serving steps (`src/backend/modules/modules.ts`), except the token: a module's `taskpane.html` receives that module's own token, not the hub token. The id follows the component id pattern (`^[a-z][a-z0-9-]{1,40}$`). `scopes` are the [API scopes](api.md#scopes) the module's token may call; the hub fills them from the module's `component.json`, `requires.scopes`, so a module release declares there every API route group its task pane uses (for example `"requires": { "hub": "…", "api": ["v1"], "scopes": ["status", "documents", "analyses", "feedback", "preferences", "modules", "diagnostics"] }`); any other route answers that token with `unauthorized`. An environment variable rather than a flag, because older servers parse their flags strictly and would exit on an unknown one. A value that is not that JSON stops the backend at startup with a message naming the problem, since that is the hub's mistake; a module's own mistake does not: an unknown scope is dropped from that module's token, and a module whose `manifest.xml` has no `<Version>` is not served, each with one log line naming why. Without the variable no module is served. A module's `taskpane.html` must name its own files with relative URLs (`taskpane.js`, not `/taskpane.js`) so they resolve under `/m/<id>/`. Anything else under `/m/` is a `not_found` problem. `GET /api/v1/modules` lists the modules served ([API v1](api.md#modules)).

A module release is a signed component (`kind: office-addin`, publisher `stylistic-addon`) whose zip holds `manifest.xml`, `taskpane.html` and its assets. Its manifest URLs point under `https://localhost:41730/m/<id>/` (`HUB_ORIGIN`, `src/shared/hub-origin/hub-origin.ts`; the port stays off the ones development servers default to). Modules published before the move name the former origin, `https://localhost:3000`: the stable manifest the hub registers in Word (`components/<id>/manifest.xml`, `src/main/module-switch/module-switch.ts`) is written with that origin replaced by the current one, while the signed copy in the version directory keeps its bytes. Until the production identity moves to the module release (roadmap M5, deferred) its `<Id>` stays the bundled production id: Word loads the add-in through `Stylistic.docx`, which is built for that id, so a module with another `<Id>` would be registered but never load. `requires.api` names the APIs it calls (`["v1"]`), checked against the installed server before download.

The add-in needs Word version 2308 (build 16.0.16731.20234) or later: its manifest requires the WordApi 1.6 requirement set, and an older Word refuses it with "This add-in is no longer available". The hub reads the build of the installed `WINWORD.EXE` and gives Word the module for it (`wordModuleIdFor`, `src/main/word-integration/word-integration.helpers.ts`): `stylistic-word-addin` at or above `MIN_WORD` (`src/main/word-integration/word-integration.constants.ts`) and for a build that cannot be read, `stylistic-word-addin-legacy` below it. The two modules share one Office `<Id>`, so Word is given the manifest of that one only, and the Library download for Word installs it; when it is not downloaded yet, connecting says so. When the manifest's requirement set changes, `MIN_WORD` changes with it.

## Development override

The backend serves the folder its `--addin <dir>` flag names (`src/backend/entry.ts`); without the flag it serves only the API. The Electron hub passes `resources/addin/` whenever that folder exists (in an installed hub, the `addin` folder of its resources). Starting the backend yourself with `--addin <dir>` serves another build, for example the add-in's own `dist/` while working on it. That folder gets the serving steps above but not the bundling ones, so its manifest must already name `https://localhost:41730`.

## Word trigger

The installer ships no add-in. `bun run dist` stages the Word directory with `bun scripts/stage-word.ts`
(default `out/word/`, gitignored): the session loader plus its trigger document, outside any content bundle.
The trigger carries the production add-in id below, which module releases kept, so the same trigger loads
them. Word also checks its version: a sideloaded add-in is refused ("This add-in is no longer available") when
the document's `<we:reference version>` is not the `<Version>` of the manifest registered for that id. So the
bundled trigger, which refers to `1.0.0.0`, is only the template: each time the hub registers a module version
it writes `components/<id>/Stylistic.docx` beside the stable manifest, referring to that version
(`src/main/word-trigger/word-trigger.ts`, called from `src/main/module-switch/module-switch.ts`; installs keep the file), and the loader
opens it, or the bundled trigger while no module trigger exists (`src/main/app/app.ts`). When the trigger for a new version cannot be written,
the one it had stays and the hub logs why: the registered version may not have changed, and removing it would
send the loader back to the bundled `1.0.0.0` trigger. `scripts/require-addin.ts` and `scripts/stage-prod-addin.ts` stay for the retired bundle staging and are
no longer part of `bun run dist`.

The production add-in id is `5d0c6b1e-7f2a-4c3e-9b8d-1a2f3e4c5d6e`
(`PRODUCTION_ADDIN_ID` in `scripts/addin-document/addin-document.ts`).
