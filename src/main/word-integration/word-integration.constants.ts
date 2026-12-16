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

/**
 * Prints the file version of the installed WINWORD.EXE, which is Word's build for every kind of Office install.
 * It looks for the program in three places, because a Click-to-Run Office 2016 leaves the App Paths value empty
 * (seen on Word 16.0.9126): App Paths, Word's install root, and the program Word's COM class starts. Exits 1
 * when none names a file.
 */
export const WORD_VERSION_SCRIPT = [
  "$c = @(); $r = 'HKLM:\\SOFTWARE\\'; $w = 'WOW6432Node\\'",
  "foreach ($v in '', $w) {",
  "  $c += (Get-ItemProperty ($r + $v + 'Microsoft\\Windows\\CurrentVersion\\App Paths\\Winword.exe') -ErrorAction SilentlyContinue).'(default)'",
  "  $root = (Get-ItemProperty ($r + $v + 'Microsoft\\Office\\16.0\\Word\\InstallRoot') -ErrorAction SilentlyContinue).Path",
  "  if ($root) { $c += Join-Path $root 'WINWORD.EXE' }",
  '}',
  "$com = (Get-ItemProperty 'Registry::HKEY_CLASSES_ROOT\\CLSID\\{000209FF-0000-0000-C000-000000000046}\\LocalServer32' -ErrorAction SilentlyContinue).'(default)'",
  // \\x22 is a double quote: a literal one would need escaping on its way to PowerShell.
  "if ($com -match '^\\x22?([^\\x22]+?\\.exe)') { $c += $Matches[1] }",
  '$exe = $c | Where-Object { $_ -and (Test-Path $_ -PathType Leaf) } | Select-Object -First 1',
  'if ($exe) { (Get-Item $exe).VersionInfo.FileVersion } else { exit 1 }'
].join('\n')
