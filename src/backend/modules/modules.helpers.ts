import { z } from 'zod'
import { API_SCOPES, type ApiScope } from '../adapters/http/module-tokens'
import type { modulesSchema } from './modules.schema'

/** Whether `scope` is an API route group the backend knows. */
export function knownScope(scope: string): scope is ApiScope {
  return (API_SCOPES as readonly string[]).includes(scope)
}

/** A readable account of what is wrong with a `STYLISTIC_MODULES` value that parsed as JSON. */
export function describeModulesError(error: z.ZodError<z.infer<typeof modulesSchema>>): string {
  return z.prettifyError(error)
}
