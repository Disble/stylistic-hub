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
- S4 Screens name a Word by year, not by version number; the build goes in the details. The user: "antes de
  poner 2016, pues yo pondría anterior a tal año", "pedirle al usuario que tal compilación se va a abrumar,
  entonces pues mejor decirle anterior a tal año", "puedes poner en el detalle la compilación". The bound
  `16.0.16731.20234` (version 2308, August 2023) is named by the year 2024: Office 2024 is the first yearly
  edition above it and 2016, 2019 and 2021 are below it. Wordings (`worksWith`): only `before` that bound:
  "Word before 2024"; only `from` that bound, and a module that declares nothing: "Word 2024 or later, and
  Microsoft 365"; any other bound keeps "build <n>". These replace "Word before version 2308" and "Word
  version 2308 or later" everywhere they show (Home card caption, Word screen "Works with", Library card
  title "Stylistic for Word before 2024", the disabled card of S3).
- S5 The build range shows as a detail: the Word screen's Details list gets a row "Word build" and each
  Library card of a Word module gets a detail row "Word build", with "before 16.0.16731.20234",
  "16.0.16731.20234 or later" or "<from> up to <before>" from the declaration (a module that declares
  nothing: "16.0.16731.20234 or later"). The main process words it; the renderer only shows it.
- S6 The warning of S1 on the Home card stays inside the card: today its box is wider than the card and is
  cut at the right edge (seen in the VM at 1024x768).

Out of scope: switching automatically with no click, any change to which module is chosen, the catalog and
the modules themselves, new screens.

## Tasks

- [x] T1 S1-S3 delegated (context backstop, in parallel with odd/tasks/update-notices.md on its own branch).
- [x] T2 S4-S6 delegated (same writer, continued). The error box got the same wrapper as the warning (parent).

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
- L3 (2026-12-16, evidence) VM, Word 16.0.9126 with `stylistic-word-addin` 1.4.2 installed and registered (this
  morning's case), combined test build: the Home card showed the sentence and, once the catalog listed the
  module for old Word on stable (0.1.0, catalog PR #101), the button. Pressing it left the state with only
  `stylistic-word-addin-legacy` 0.1.0, one registry value under its own Office id, the card "Added". Defect
  seen: the warning box is cut at the card's right edge (S6).
- L4 (2026-12-16, user) After seeing "Word before version 2308": "el usuario de a pie no entiende eso, el entiende
  el Word por años. 2016, 2019, 2023, etc. ... te pido que lo cambien por años"; then, told that a store
  Word 2016 keeps updating past the bound: "antes de poner 2016, pues yo pondría anterior a tal año ... como
  en teoría tenemos detección automática, creo que no debería haber mucho problema. Igual puedes poner en el
  detalle la compilación". Year chosen by me: 2024 (Microsoft's update history: Office LTSC 2021 is version
  2108 build 14332, Office LTSC 2024 is version 2408 build 17932; the bound 16731 lies between). S4-S6 added.
- L5 (2026-12-16, evidence) VM, Word 16.0.9126, combined test build after T2: Home card "Word before 2024, on
  Windows"; Word screen details "Works with: Word before 2024" and "Word build: before 16.0.16731.20234";
  Library: the card "Stylistic for Word" says "Not for the Word on this computer" and "Works with Word 2024 or
  later, and Microsoft 365" with Install disabled, and the old-Word card is titled "Stylistic for Word before
  2024". Not seen in the VM: the switch warning after the width fix (measured in a browser by the writer),
  and any screen on a current Word.
