#!/usr/bin/env node
// Entry point of the `stylistic-lint` command and of the compiled binary (`bun run build:cli`): the CLI
// with the real process's input and output.
import { readFileSync } from 'node:fs'
import { runCli } from './cli.js'

process.exitCode = runCli(process.argv.slice(2), {
  readStdin: () => readFileSync(0, 'utf8'),
  readFile: (path) => readFileSync(path, 'utf8'),
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text)
})
