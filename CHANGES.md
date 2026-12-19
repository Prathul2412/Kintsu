# Kintsu changes

Newest first. **Rule for every update:** add a new entry here, bump the cache name in `sw.js`
(e.g. `kintsu-v26` → `kintsu-v27`) and name the zip with the same number.
If a chat is ever lost, give Claude this file together with the zip.

## v26 (2026-12-19)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md` (new), `README.txt`

### Added
- **Settings › Storage cleanup**
  - **Find unused files**: lists pictures, sounds and attachments that no paper, card, PDF or
    web page uses (anything created in the last 10 minutes is skipped). You tick what to delete.
  - **Free Drive space**: syncs first, then removes outdated files from the hidden Kintsu
    folder on Google Drive (copies of PDFs/media you deleted, and older versions). A Drive file
    is removed only if every item in it has a newer copy in another file, so the newest
    version of everything is always kept. Shows how much it frees and asks before deleting.
  - The app now remembers what each Drive file contains (`driveIndex` in IndexedDB), so only
    the first cleanup has to read old files; later ones are fast.
- **Cancel** button when you tap *Link to card* on selected text, so a wrong selection can be dropped.
- "Drive full" error now points to Storage cleanup.

### Fixed
- **Keyboard**: when the on-screen keyboard opens, the screen shrinks to the visible area and
  scrolls so the line you are typing on stays above the keyboard (also while typing, on
  Enter, and when moving the cursor). Bottom menu hides while the keyboard is open (phones).
  Pop-up windows also fit above the keyboard.

### Notes
- Backups and sync files still start with `leafline-`.
- Needs testing on a real phone (keyboard behaviour differs between iPhone Safari and Android Chrome).

## v25 and earlier
Not recorded (the chat history was lost). Features in v25, from the code:
- Folders, papers (outline notes with `Q >> A`, `Term <> Definition`, `{{cloze}}` lines), PDF reader
  (highlight, annotate, bookmarks, themes, zoom, read aloud), YouTube notes with timestamps,
  saved web pages (.html) reader.
- Cards: basic, reversed, type-answer, cloze, multiple choice, image occlusion, page review;
  rich text toolbar, maths, audio recording.
- FSRS scheduling, exam-date scheduler, custom study, gatekeeper, swipe and key shortcuts.
- Google Drive sync (hidden app folder), local backups, installable PWA, offline cache.
