---
name: ui-review
description: >
  Review a UI change end to end before showing it to the user: real clicks, screenshots against the approved mockup,
  a fresh vision reviewer. Trigger: any change under src/renderer/ that alters what a screen looks like or does.
---

# UI review

Run this when a UI change is done and before telling the user it is. Each step exists because of a failure of 2026-12-13.

| Failure | Caught by step |
|---|---|
| The Workflow screen did not follow the approved mockup (the user rejected it). | 3, 4, 5, 6 |
| One click blanked the window; only real mouse input plus the app's own `index.html` showed it. | 2 |
| The dev hub ran the installed server, so the new screen never appeared. | 7 |

## Steps

1. **Start the harness.** `bun run ui:preview` in the background (port 5199). It mounts the real `App` over `fakeHub` with invented data and the page styles of `src/renderer/index.html`. Scenarios are query parameters (`tab`, `real=1`, `mix=none`, `scene=old|wait`, `card`, `edit=1`, `pick`), listed at the top of `scripts/ui-preview/preview.tsx`. A scenario the change needs and the harness lacks: add it there, with invented data only (the repo is public).
2. **Click everything.** For each touched screen and scenario, with `<shots>` a folder inside the system temp folder (the driver refuses any other):
   `bun run ui:review --out <shots>/<screen>-<scenario> --query "tab=<Screen>&<scenario>" --viewport <mockup viewport>`
   It clicks every control (including panels, comboboxes, switches that appear) with real mouse input, fails on a layer covering the app, an exception, a console error or blank content, and saves one screenshot per state. Any FAIL is a defect: fix it, rerun. Never weaken a check.
3. **Compare with the mockup.** Render the approved mockup at the same viewport, then for each state: `ffmpeg -y -i mockup.png -i shot.png -filter_complex hstack out.png` (mockup left, screenshot right). Crop or scale to equal height first when they differ.
4. **Fresh vision reviewer.** Launch a subagent with no prior context. Give it only the side-by-side images and the mockup's intent, not your opinion of the result. Ask it to list every difference: layout, spacing, sizes, icons, copy, emphasis, states (hover, selected, open, empty, waiting, error). Do not argue with findings; verify each.
5. **Fix and repeat** steps 2 to 4 until the reviewer finds no difference. A difference the user approved in writing is not a finding.
6. **Show the user.** Send the final screenshots (the side-by-sides) before calling the work done. Never report "matches the mockup" in words alone.
7. **Remind the user to try the real hub.** The preview is not the hub, and a plain dev hub runs the installed server, not this branch's. Tell them: `bun run build:server`, then `bunx electron-vite dev -- --server <worktree>/out/server`. Stop the preview when finished.
