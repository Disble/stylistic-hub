import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // The dictionary loads once per test file (about 0.7 s); keep files few and focused.
    testTimeout: 20_000
  }
})
