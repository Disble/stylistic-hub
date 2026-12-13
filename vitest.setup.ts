import { configure } from '@testing-library/dom'

// The pre-commit hook runs the coverage gate beside the typecheck and the linters, so a test can wait
// several times longer than on an idle machine; the default second for findBy/waitFor is too tight there,
// and so were five seconds for mounting the profile editor. It stays under the 20 s test timeout.
configure({ asyncUtilTimeout: 15_000 })
