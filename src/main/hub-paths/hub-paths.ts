import { join } from 'node:path'
import type { HubPaths } from './hub-paths.types'

/** Resolves every hub path from Electron's `userData` folder. */
export function hubPaths(userData: string): HubPaths {
  return {
    piDir: join(userData, 'pi'),
    database: join(userData, 'stylistic.db'),
    certificates: join(userData, 'certs'),
    token: join(userData, 'hub-token'),
    agentToken: join(userData, 'agent-token'),
    caCert: join(userData, 'certs', 'ca.pem'),
    // The leaf filename is the backend's own (its certificates module writes localhost.pem).
    leafCert: join(userData, 'certs', 'localhost.pem'),
    voiceModels: join(userData, 'voice', 'models'),
    languageTool: join(userData, 'languagetool'),
    startup: join(userData, 'startup.json'),
    exaKey: join(userData, 'exa-key.json')
  }
}
