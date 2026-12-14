import { defineConfig } from 'vitest/config'
// dharness:coverage-tiers-import begin — rewritten by `dharness sync`; edits here are lost.
import { fileURLToPath } from "node:url";
import { withCoverageTiers } from "./.dharness/coverage-tiers.mjs";
// dharness:coverage-tiers-import end

// dharness:coverage-tiers-export begin — rewritten by `dharness sync`; edits here are lost.
export default withCoverageTiers(
// dharness:coverage-tiers-input begin — the exported value below is dharness's input and is copied verbatim; the regions around it are rewritten by `dharness sync`.
defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts', 'packages/*/src/**/*.test.ts'],
    setupFiles: ['./vitest.setup/vitest.setup.ts'],
    // The pre-commit hook runs this suite beside the typecheck and the linters; the default five seconds
    // time out tests that take one on an idle machine.
    testTimeout: 20_000,
    hookTimeout: 20_000,
    // The same load makes a background step outlast the default second of expect.poll; vi.waitFor gets
    // the same 15 s in vitest.setup.ts, which findBy/waitFor already have.
    expect: { poll: { timeout: 15_000 } }
  }
})
// dharness:coverage-tiers-input end
, { repositoryRoot: fileURLToPath(new URL(".", import.meta.url)), sourceRoot: "." });
// dharness:coverage-tiers-export end

