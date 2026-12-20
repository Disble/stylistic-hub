import { BUILT_CSP, BUILT_STYLE } from './built-document.constants'

/**
 * The document a view the agent built is shown as. The policy and the shared style come first, in the head, and the
 * agent's markup is the last thing in the body, so nothing it writes can put anything in the head or come before the
 * policy: a policy it adds only narrows this one, and the first `<base>` is the wrapper's, which sends every link
 * to a window the sandbox does not allow.
 */
export function builtDocument(html: string): string {
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${BUILT_CSP}">`,
    '<base target="_blank">',
    `<style>${BUILT_STYLE}</style></head><body>`,
    html,
    '</body></html>'
  ].join('')
}
