/** Office's list of sideloaded add-ins for the current user: add-in id → manifest path. */
export const DEVELOPER_KEY = 'HKCU\\SOFTWARE\\Microsoft\\Office\\16.0\\Wef\\Developer'

/**
 * The oldest Word the add-in loads in: the first build with the WordApi 1.6 requirement set, which the add-in's
 * manifest requires (Microsoft's "Word JavaScript API requirement sets"). An older Word refuses the add-in with
 * "This add-in is no longer available", an error that says nothing about the version.
 */
export const MIN_WORD = { name: 'version 2308', build: '16.0.16731.20234' }

/**
 * The catalog component id of the add-in built for a Word older than `MIN_WORD` (version 2016 and later builds
 * without WordApi 1.6). It carries the same Office `<Id>` as `WORD_MODULE_ID`, so Word lists only one of the two.
 */
export const WORD_LEGACY_MODULE_ID = 'stylistic-word-addin-legacy'

/** Prints the file version of the installed WINWORD.EXE, which is Word's build for every kind of Office install. */
export const WORD_VERSION_SCRIPT =
  "(Get-Item (Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\Winword.exe').'(default)').VersionInfo.FileVersion"
