/** Runs `go` with `args` and `env`; the build uses `execFileSync`, the tests pass a fake. */
export type GoRunner = (args: string[], env: NodeJS.ProcessEnv) => void
