# Word add-in switch

Objective: a computer that has the Word add-in that does not fit its Word can move to the one that does with
one button, and the Library does not offer a Word add-in that does not fit. Branch `feature/word-addin-switch`
(from `dev`). Delivery: ask-on-risk. Runner: `bun run test`, `bun run typecheck`, `bun run lint`.

## Specs

Terms: a Word module "fits" when its declared range holds the installed Word build (`wordModuleFor`,
`holds`/`declaredRange` in src/main/word-integration/word-integration.helpers.ts; a build that cannot be read
counts as a current Word). The "chosen" module is the one `wordModuleFor` returns.

- S1 The user: "necesito asegurarme de que quienes tenían instalado la versión incorrecta, que es el caso del
  ejemplo que sucedió esta mañana, se automigre al otro complemento, al otro plugin. Con que le salga un botón
  que diga pues que puede cambiarse, pues ya está". When a Word module that does not fit is installed and the
  chosen module is not installed, the Home Word card and the Word screen say so ("The add-in installed here
  does not work with this Word.") and, when the catalog offers the chosen module on its channel, show one
  button "Switch to the add-in for this Word". Pressing it requests the install of the chosen module and
  uninstalls the one that does not fit (the existing `library.install` and `library.uninstall`). When the
  chosen module is not offered, the sentence is shown without the button. Nothing of this shows when no
  misfit module is installed.
- S2 After the switch the hub registers the chosen module in Word and removes the other registration without
  another click, when Stylistic was already added to Word (the existing `sync()` does this once the chosen
  module is served; prove it with a test, change it only if the test fails).
- S3 The user: "si es que el complemento o el plugin de Word no es compatible, que la tarjeta salga
  deshabilitada, ni siquiera que se le habilite el botón de instalar". In the Library, the card of a Word
  module that does not fit the installed Word is shown disabled: it says "Not for the Word on this computer"
  and, when the module declares its range, which Word it works with (`worksWith`); its Install button and its
  channel select are disabled. A module that is already installed keeps a working Uninstall button. Cards of
  modules that fit, of other kinds, and every card while the Word build cannot be read, are as today.

Out of scope: switching automatically with no click, any change to which module is chosen, the catalog and
the modules themselves, new screens.

## Tasks

- [x] T1 S1-S3 delegated (context backstop, in parallel with odd/tasks/update-notices.md on its own branch).

## Log

- L1 (2026-12-16, user) "La primera es que necesito asegurarme de que quienes tenían instalado la versión
  incorrecta, que es el caso del ejemplo que sucedió esta mañana, se automigre al otro complemento, al otro
  plugin. Con que le salga un botón que diga pues que puede cambiarse, pues ya está. La segunda es que si es que
  el complemento o el plugin de Word no es compatible, que la tarjeta salga deshabilitada, ni siquiera que se le
  habilite el botón de instalar."
- L2 (2026-12-16, analysis) Today, on an old Word with only `stylistic-word-addin` installed: `targets()` is
  empty, so the status is not available and the screens offer "Install Stylistic for Word" for the chosen
  module, with no word about the installed one; the Library offers Install on every module card. The module
  for old Word exists only on the beta channel today, so on the stable channel it is "not offered" (a stable
  release of it is the user's pending decision).
