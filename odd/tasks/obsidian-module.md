# Obsidian module — the hub installs a plugin into a vault

Objective: the hub installs the Obsidian plugin (`stylistic-obsidian`, built in the repository stylistic-modules, `plugins/obsidian`) into a vault the user chooses, hands it its token, and keeps it updated, the way it installs the Word add-ins in developer mode. Branch `feature/obsidian-module` (from `dev`). Delivery strategy: ask-on-risk.
Test runner: vitest (`bun run test`), type check `bun run typecheck`, the local gate `dharness check`.

## Specs

- **S1 — Like Word, developer mode.** "igual el plugin de Word no está desplegado realmente, o mejor dicho, no está publicado en una tienda [...] Lo que hemos hecho es un bypass del modo desarrollo para que el plugin se instale en modo desarrollo dentro de cada máquina. Plantéalo en principio de la misma forma con los siguientes plugins." A module of kind `obsidian-plugin` is downloaded and verified by the existing install pipeline, then copied into a vault: `manifest.json`, `main.js` and `styles.css` into `<vault>/.obsidian/plugins/<module id>/`, and the module id added to `<vault>/.obsidian/community-plugins.json`.
- **S2 — Token by file.** The plugin reads its token from `data.json` in its folder (observed: Obsidian calls `onExternalSettingsChange` when the hub writes it). The hub writes `{"token": "<the module's own token>"}` there: the module token, limited to the scopes the signed component declares in `requires.scopes`, never the hub token. The backend accepts that token for those scopes.
- **S3 — Onboarding.** "si es que el usuario tiene que activar lo de plugins de comunidad en la opción, pues podemos hacer un pequeño onboarding con Obsidian para que lo haga antes de instalarlo." Obsidian loads the plugin only after the author clicks "Trust author and enable plugins" in that vault (observed; the consent is not a file the hub can write). The hub tells the user that step. Screens need an approved mockup before they are built.
- **S4 — Stays current.** When a newer version of the module is installed, the hub copies it into every vault it was installed in. When the hub token changes, the hub rewrites each `data.json`.
- **S5 — Stores last.** "eso de las tiendas quiero dejarlo un poco para el último, no ahorita." Nothing here touches the Obsidian directory.

Facts the specs rest on (observed 2026-12-17, Obsidian 1.14.4): the vault list is in `%APPDATA%\obsidian\obsidian.json`, shape `{"vaults": {"<id>": {"path": "<absolute path>", "ts": <ms>, "open"?: true}}}`; a running Obsidian does not notice a new plugin folder, and a replaced `main.js` runs after the plugin is disabled and enabled or Obsidian restarts; `requestUrl` sends no `Origin` header.

Assumptions (mine, not the user's): the user picks a vault from that list; uninstalling the module removes `manifest.json`, `main.js`, `styles.css` and `data.json` from each vault and the id from `community-plugins.json`, and leaves the plugin's own files (the saved reviews) in place.

## Tasks

- [ ] T1 (S1, S2, S4) delegated — main process and backend: the kind, the copy into a vault, the token file, the backend accepting the module's token, update and uninstall, and the bridge the screens will call. No renderer work.
- [ ] T2 (S3) — mockup of the screens, then the renderer.
- [ ] T3 — docs: module contract for a module that is not an Office add-in.

## Log

- **L1 (2026-12-17):** User: "Haz todo lo demás entonces." after leaving Google Docs for later; the pending work named to them was the hub side of the Obsidian plugin (install into a vault, token, trust click), starting with a mockup of its screens.
- **L2 (2026-12-17):** Map of the hub (explorer): generic to any module are the schemas (`kind` is a free name), catalog check, download, verification, install into `components/<id>/<version>/`, state, history, uninstall, channels, the `requires.api` gate and the Library card. Welded to Word: only `office-addin` is served and given a token (`src/main/module-switch/module-switch.helpers.ts:28`); a module needs `manifest.xml` with `<Version>` (also in `src/backend/modules/modules.ts`); the health check asks for `manifest.xml` and `taskpane.html`; the token reaches a module only as a meta tag; the Word registration is the only step after an install; `prune` keeps Word file names; the Library names are Word's. `moduleToken` lives in the backend (`src/backend/adapters/http/module-tokens/module-tokens.ts`) and the main process may not import the backend.
