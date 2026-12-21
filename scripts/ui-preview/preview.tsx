// UI preview: the real hub renderer over invented data, for `bun run ui:review` and the ui-review skill.
// Scenarios, all query parameters: tab=<name>, real=1 (the real models list), mix=none (one model for every step),
// scene=old (a server without the workflow API), scene=wait (a server that never answers), scene=signed-out (no provider signed in, so no model), lt=absent|downloading|failed|ready (the spelling and grammar download; its Try again downloads, then is ready), scene=running (an analysis running: section 3 of 8), library=current|pending|failed (the Library after a check; its Check now runs for a moment), obsidian=off|vaults|none|gone (the Library with the Obsidian module not installed, or installed over two vaults, no vaults, or a vault whose folder is gone; invented paths), card=<text> (select a
// card), edit=1 (open its model picker), pick=<model name> (choose it), exp=list|planned|running|done|failed|closed|canvas|canvas-empty|report|tests|result|result-text|result-step|result-all (the Experiments
// screens over invented experiments: the list, or the page of the first one with its tests in that state), exp=start-suggestion|start-dialog|started (the hub's own start from a recorded suggestion: the Datasets suggestion screen, its naming dialog, and the experiment page it opens waiting for the agent), exp=planned-changes (mockup 6d: an experiment with its question and one planned test of three changes over two recorded prompts). Every name and instruction here is invented.
import { mountPreview } from './preview/index'

mountPreview()
