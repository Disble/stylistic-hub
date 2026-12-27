# Plugin module contract

The hub installs an Obsidian plugin into vaults the writer selects. It uses the same signed component format as the server and Word add-ins, but the hub does not serve the plugin's files or register it with Office. `obsidian-plugin` is the supported non-Office kind; a different host needs its own installer integration.

## Package and publish

- Publish a signed component with `kind: "obsidian-plugin"` and an `id` that matches the plugin id in `manifest.json`. Include `manifest.json`, `main.js` and `styles.css` at the root of the ZIP, even if the CSS is empty. Do not ship `data.json` or credentials.
- Declare `local-v1` in `requires.api` and only the [API scopes](api.md#scopes) the plugin uses in `requires.scopes`. `local-v1` is the availability of the same v1 API on the plugin access, not a separate API version.
- Publish the archive and its signed component metadata, then submit a catalog entry for that release. The hub checks server compatibility, verifies the signature, hash and size, and extracts the archive before it offers to copy the plugin into a vault. See [Signed releases and catalog](signed-releases.md).

## Install, connect and remove

| Operation | Contract |
| --- | --- |
| Add to a vault | The writer picks a vault from Obsidian's own list. The hub copies the three packaged files to `.obsidian/plugins/<id>/`, puts the module bearer token in `data.json` under `token` (preserving other valid JSON settings), and adds the plugin id to `community-plugins.json`. The writer handles Obsidian's community-plugin trust prompt. |
| Call the hub | Use the literal `http://127.0.0.1:41732`, not `localhost`. Follow [Local access](api.md#local-access): verify a fresh `/hub-proof` response with the module token before sending that token, then call the API with a bearer header. If no valid proof is available, do not send the token. There is no CORS, Word token, or plugin file serving on this listener. |
| Update | The hub synchronizes the files for the vaults it recorded. A missing or inaccessible vault is reported and skipped; it does not prevent other vaults from being updated. |
| Remove | The hub removes the three packaged files and `data.json` and removes the id from `community-plugins.json`. Plugin-owned files other than those four are left alone. Data intended to survive removal must be kept outside `data.json`. |

Implementation: `src/main/obsidian-plugin/` manages the vaults, `src/main/module-switch/` reads the installed component's manifest and scopes, and [API v1](api.md#local-access) defines the token and listener behavior. This is separate from the [Word add-in contract](addin-contract.md).
