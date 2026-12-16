// Drives the UI preview like a person: clicks every visible control of a screen with real mouse input, and after each
// click fails on a covering layer, an uncaught exception, a console error or a blank screen. Saves one screenshot per state.
//
//   bun scripts/ui-preview/review.ts --out <dir> [--query "tab=Workflow&real=1"] [--viewport 1440x900] [--url http://localhost:5199/]
//
// Needs the preview running (`bun run ui:preview`) and Microsoft Edge installed.
import { runReview } from './review/index'

await runReview()
