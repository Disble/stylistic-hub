# Update notices

Objective: a hub update that waits for the user is visible without opening the Library. Branch
`feature/update-notices` (from `dev`). Delivery: ask-on-risk. Runner: `bun run test`, `bun run typecheck`,
`bun run lint`.

## Specs

"An update waits" means exactly: the hub's own update is downloaded and needs a restart
(`HubUpdateStatus.state === 'ready'`). The server and the modules update by themselves at each catalog check
and never wait for the user, so they raise none of these notices.

- S1 The user: "un badge en forma de color en punto en la parte del menú de library". While an update waits,
  the Library item of the navigation rail shows a small coloured dot; its accessible name says so ("Library,
  update ready"). No dot otherwise.
- S2 The user: "en el icono del try icon del background system del sistema operativo, que salga también allí
  un icono que diga que hay una actualización disponible". While an update waits, the tray shows
  `resources/icon-update.png` (already in this branch: the icon with a blue dot) and its tooltip reads
  "Stylistic Hub: update ready, restart to install <version>". Otherwise the icon and tooltip of today. The
  new file must be packed into the installed app like `resources/icon.png` is.
- S3 The user: "alguna notificación de OS que le diga que está disponible una nueva actualización". When the
  hub's update becomes ready, the hub shows one operating system notification: title "Stylistic Hub
  <version> is ready", body "Restart the hub to install it." One per version per run of the hub, not one per
  status change. Clicking it shows the hub window (the existing `showWindow`). Windows needs the app user
  model id for toasts: set it to the `appId` of `electron-builder.yml` (`com.disble.stylistic-hub`). Nothing
  is shown where the system does not support notifications.

Out of scope: notices for server or module updates, a notification history, settings to turn notices off,
opening a specific screen from the notification.

## Tasks

- [x] T1 S1-S3 delegated (context backstop, in parallel with odd/tasks/word-addin-switch.md on its own branch).

## Log

- L1 (2026-12-16, user) "con el proceso de actualizaciones, en este momento tienes que entrarte a la library
  para ver las últimas actualizaciones. Está un poco escondido eso para quien no está abriendo la aplicación
  todo el tiempo, así que necesito dos cosas para las actualizaciones, bueno, tal vez tres. La primera sería un
  badge en forma de color en punto en la parte del menú de library. La segunda es en el icono del try icon del
  background system del sistema operativo, que salga también allí un icono que diga que hay una actualización
  disponible. Y ya como último, que es alguna notificación de OS que le diga que está disponible una nueva
  actualización. Sé que la parte de actualizaciones y notificaciones pues ahorita no se le va a salir, pero de
  aquí en cara al futuro quiero que ya le salga."
- L2 (2026-12-16, analysis) Mapped first: `wanted()` installs the server and installed or requested modules at
  every check (engine.helpers.ts:41-53); only the hub's self-update waits, as `ready` (bridge.types.ts:96-99).
  The tray is created in app.ts:358-362 and its menu already offers "Restart and update to <v>" when ready
  (app.ts:147-157). No `Notification` and no `setAppUserModelId` exist today.
- L3 (2026-12-16, evidence) VM (Windows 10), a test build that calls itself 1.12.0 so the stable catalog offers
  1.12.1: once the update was ready the Library item showed the dot, the tray showed the icon with the dot,
  and Windows showed the toast "Stylistic Hub 1.12.1 is ready / Restart the hub to install it.", also listed
  in the notification centre under "Stylistic Hub". The toast shows again on each start of the hub while the
  update still waits (one per version per run, as specified). Not run: clicking the toast.
