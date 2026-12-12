import { fileURLToPath } from 'node:url'

/** The loader the hub supervises in every Word session. */
export const LOADER = fileURLToPath(new URL('../../resources/word/word-session.ps1', import.meta.url))

/** Asks PowerShell to parse the loader and to report every syntax error it finds. */
export const PARSE_SCRIPT = `
$errors = $null
$tokens = $null
[void][System.Management.Automation.Language.Parser]::ParseFile('${LOADER.replace(/'/g, "''")}', [ref]$tokens, [ref]$errors)
if ($errors.Count -gt 0) {
  $errors | ForEach-Object { Write-Output ('{0}:{1} {2}' -f $_.Extent.StartLineNumber, $_.Extent.StartColumnNumber, $_.Message) }
  exit 1
}
exit 0
`
