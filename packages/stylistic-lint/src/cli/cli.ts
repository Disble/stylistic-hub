import { parseArgs } from 'node:util'
import { CLI_OPTIONS, USAGE, VERSION } from './cli.constants.js'
import { checkText, invalidOption, usageError } from './cli.helpers.js'
import type { CliIO } from './cli.types.js'

/** Runs the CLI and returns its exit code: 0 no findings, 1 findings, 2 usage or input error. */
export function runCli(argv: readonly string[], io: CliIO): number {
  let parsed
  try {
    parsed = parseArgs({ args: [...argv], allowPositionals: true, options: CLI_OPTIONS })
  } catch (error) {
    return usageError(io, (error as Error).message)
  }
  const { values, positionals } = parsed
  if (values.help) {
    io.stdout(USAGE)
    return 0
  }
  if (values.version) {
    io.stdout(`${VERSION}\n`)
    return 0
  }
  const [command, file, ...extra] = positionals
  if (command !== 'check' || extra.length > 0) {
    io.stderr(USAGE)
    return 2
  }
  const problem = invalidOption(values)
  return problem === undefined ? checkText(file, values, io) : usageError(io, problem)
}
