import { join } from 'node:path'
import { checkProviders } from './check-providers/index'

// Entry of `bun run check:providers [piDir]`; the check itself lives in ./check-providers/.
process.exit(
  await checkProviders(process.argv[2] ?? join(process.env['APPDATA'] ?? '', 'stylistic-hub', 'pi'))
)
