import type { HttpAppOptions } from './app.types'

/** The modules a shell serves at `/m/<id>/`: those without a `kind`, since a plugin only has a token. */
export function servedModules(modules: HttpAppOptions['modules']): HttpAppOptions['modules'] {
  return modules.filter(({ kind }) => kind === undefined)
}
