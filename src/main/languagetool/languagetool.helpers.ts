import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { DROPPED_JARS, KEPT_LANGUAGE, RESOURCE_PREFIX, WORD_LIST } from './languagetool.constants'
import type { LanguageToolPaths } from './languagetool.types'

/** Where the Java launcher and the LanguageTool server jar are inside an install folder. */
export function pathsIn(dir: string): LanguageToolPaths & { serverJar: string } {
  const languageTool = join(dir, 'languagetool')
  return {
    java: join(dir, 'jre', 'bin', 'java.exe'),
    languageTool,
    serverJar: join(languageTool, 'languagetool-server.jar')
  }
}

/** True when the launcher and the server jar are on disk (the install folder only exists once verified). */
export async function isInstalledIn(dir: string): Promise<boolean> {
  const { java, serverJar } = pathsIn(dir)
  try {
    return (await stat(java)).isFile() && (await stat(serverJar)).isFile()
  } catch {
    return false
  }
}

/**
 * Whether the Spanish-only build unpacks an entry of LanguageTool, by its name inside the top folder. It drops
 * the resources of every other language (the word list the language identifier reads at startup stays) and the
 * jars that only other languages use. Everything else, `org/languagetool/rules/` and `META-INF/` included,
 * stays, so a Spanish check gives the same output as the full build.
 */
export function isSpanishEntry(name: string): boolean {
  if (name.startsWith(RESOURCE_PREFIX)) {
    const [language, ...rest] = name.slice(RESOURCE_PREFIX.length).split('/')
    return language === KEPT_LANGUAGE || rest.join('/') === WORD_LIST
  }
  const jar = /^libs\/([^/]+)\.jar$/.exec(name)
  return !(jar && DROPPED_JARS.has(jar[1] as string))
}
