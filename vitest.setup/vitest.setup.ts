import { configure } from '@testing-library/dom'
import { lengthenWaitFor } from './vitest.setup.helpers'

// The pre-commit hook runs the coverage gate beside the typecheck and the linters, so a test can wait
// several times longer than on an idle machine; the default second for findBy/waitFor is too tight there,
// and so were five seconds for mounting the profile editor. It stays under the 20 s test timeout.
// vi.waitFor gets the same 15 s here, and expect.poll in vitest.config.ts.
configure({ asyncUtilTimeout: 15_000 })
lengthenWaitFor(15_000)
