import { configure } from '@testing-library/dom'

// The pre-commit hook runs the coverage gate beside the typecheck and the linters, so a test can wait
// several times longer than on an idle machine; the default second for findBy/waitFor is too tight there.
configure({ asyncUtilTimeout: 5000 })
