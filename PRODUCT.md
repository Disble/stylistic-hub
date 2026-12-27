# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The hub is an Electron desktop app for Windows; its screens are web UI in the renderer.

## Users

Writers who work on their manuscripts in Microsoft Word: the maintainer, and other writers who install the hub themselves (confirmed 2026-12-11). They do not know how the system works inside, so every screen must explain itself. One hub per Windows user; there are no accounts.

## Product Purpose

Stylistic Hub installs the Stylistic add-in into Word and runs the local backend that analyzes a document with the model provider the writer signs in to. Suggestions arrive in Word as track changes and comments. Success: the writer gets corrections that respect their own voice and keep getting better as the hub learns from each document.

## Positioning

Corrections are guided by a living style profile per document, which the hub updates from each analysis and from the writer's feedback, so the tool learns how this manuscript is written instead of applying a generic norm. Everything runs on the writer's computer; the text goes only to the providers the writer's AI steps use.

## Operating Context

- The writer writes in Word; the add-in's task pane starts analyses and applies suggestions.
- The hub runs in the background on the same computer and has its own window for setup and status: home, provider sign-in, the local server, the Word connection, and the module library.
- Model calls go through Pi to the providers the writer signed in to; each AI step can use its own model.

## Capabilities and Constraints

- Genres: narrativa literaria, ensayo académico, periodismo cultural, general.
- Each document has a style profile in Markdown (live patterns by category, with a severity mark, and intervention criteria), stored in `stylistic.db` in the app folder. The hub updates it automatically after each analysis; this must stay as it is.
- Correction preferences are global, edited in the add-in's task pane, and also shape every analysis.
- Documents are identified by a key and shown by their Word name, or by the title the writer gives them in the hub.
- The Profiles screen shows and edits each document's profile, with Pi's help.

## Brand Commitments

- Name: Stylistic Hub. Logo: `src/renderer/assets/logo.png`.
- Writer-facing copy about manuscripts is in Spanish; the hub's own UI copy is in English today.

## Evidence on Hand

- Real profiles exist only in the writer's local database and contain their manuscript patterns: never commit them or put them in mockups; mockups use invented text.

## Product Principles

1. The writer's voice comes first: the profile informs corrections, it never imposes a norm.
2. Automatic by default, editable by hand: the writer can see and correct what the hub learned.
3. Local and private: nothing leaves the computer except the text sent to the providers the AI steps use.
4. Adopt before building: use existing tools before writing our own.
