# Recall — phone-first flashcard app

This is a first working prototype of a private, local-first flashcard app.

## Features in this prototype
- Multiple decks
- Add and edit flashcards
- Reveal answers
- Again / Hard / Good / Easy review buttons
- Basic spaced-repetition scheduling
- Daily due-card count and review count
- JSON backup and restore
- Installable PWA shell and offline asset cache

## Important notes
- Data is stored in this browser on this device using `localStorage`.
- Clearing browser/site data can erase cards. Export JSON backups regularly.
- This first scheduler is deliberately simple and is **not yet FSRS**. It is a starting point; we should test it and then replace it with FSRS before relying on it long-term.
- For PWA installation and offline support, the app must be served over HTTPS (or localhost), not opened as a raw file.

## Easiest way to publish
1. Create a free GitHub account if you do not already have one.
2. Create a new repository and upload the contents of this folder.
3. Create a free Vercel account and import that GitHub repository.
4. Deploy it. Since this is a static app, no build command is required; set the output directory to the repository root if prompted.
5. Open the deployed HTTPS address in Chrome on Android.
6. Use Chrome's menu → **Add to Home screen** or **Install app**.

## Development
This is plain HTML, CSS and JavaScript. No npm packages or API keys are needed.
