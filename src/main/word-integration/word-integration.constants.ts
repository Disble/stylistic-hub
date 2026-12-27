/** Office's list of sideloaded add-ins for the current user: add-in id → manifest path. */
export const DEVELOPER_KEY = 'HKCU\\SOFTWARE\\Microsoft\\Office\\16.0\\Wef\\Developer'

/**
 * The oldest Word the add-in loads in: the first build with the WordApi 1.6 requirement set, which the add-in's
 * manifest requires (Microsoft's "Word JavaScript API requirement sets"). An older Word refuses the add-in with
 * "This add-in is no longer available", an error that says nothing about the version. Screens name it by the
 * year `name`: Office 2024 is the first yearly edition above this build (2016, 2019 and 2021 are below it).
 */
export const MIN_WORD = { name: '2024', build: '16.0.16731.20234' }

/** Upper bound for each noninteractive Windows command used by the Word integration. */
export const WORD_COMMAND_TIMEOUT_MS = 15_000

/** The kind of component a Word module is. */
export const WORD_MODULE_KIND = 'office-addin'

/** The `provides.role` of a module that corrects style inside Word, the only role the hub registers in Word. */
export const WORD_CORRECTOR_ROLE = 'word-corrector'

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
