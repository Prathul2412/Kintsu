# Kintsu changes

Newest first. **Rule for every update:** add a new entry here, bump the cache name in `sw.js`
(e.g. `kintsu-v29` → `kintsu-v30`) and name the zip with the same number.
If a chat is ever lost, give Claude this file together with the zip.

## v29 (2026-12-19)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed: minimal, Obsidian-inspired look
- **Look**: flatter dark theme, one purple accent, sans-serif headings, line icons instead of emoji (main screens), no coloured tile edges.
- **Library**: simple list rows (icon, name, count). One round **+** button adds Paper, Folder, PDF, YouTube, Web page or Flashcard.
  Header has Search, Study and a **⋯** menu (Cards list, and for a folder: Move, Exam date, Rename, Delete).
- **Every item screen** (PDF, web page, video, paper, card): top bar = Back, then a few always-visible buttons, then **⋯**.
  The ⋯ menu holds the rest (zoom, theme, contents, find, bookmarks, highlight tool, read aloud, full screen, move, exam date, rename, delete).
- **Cards sidebar button stays in the top bar** of every resource (PDF, web page, video) and shows/hides the sidebar instantly
  (it is built once and just hidden/shown, no re-layout). It lights up while the sidebar is open.
- **Paper**: only the title and the text; Picture, Attach and Review this paper are in ⋯. Indent/Outdent live in the floating bar and move the outline level.
- **Decks**: header has Review all and a **⋯** menu (Exams, Custom study, New deck).
- **Bottom menu**: icons only on phones (labels kept on wide screens).
- Highlight mode shows a purple outline around the pages while it is on.

### Notes
- Emoji remain in a few secondary screens (card list, review screen, settings); they can be converted next.

## v28 (2026-12-19)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **Obsidian-style toolbar**: one floating, sideways-scrolling bar docked just above the keyboard
  (replaces the toolbars that sat inside the page). It appears when you tap a text box and is
  shared by papers, cards and pop-ups. Order: [cloze: New, Same, Hint, ✕ Cloze (cloze text boxes only)],
  undo, redo, bold, italic, underline, highlight, colour, bullets, numbers, indent, outdent, link,
  attach, then strike, highlight colour, code, code block, sup/sub, maths, line, abbr, align, clear
  formatting, remove link, record, help.
- Toolbar buttons now insert text in a way that keeps the browser's undo history, so Undo/Redo also work for them.

## v27 (2026-12-19)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **Compact editor toolbar**: the cloze buttons and the formatting toolbar are merged into one scrolling row.
  Cloze cards show `[…] New`, `[…] Same`, `Hint` first (Remove cloze is under ⋯); then Bold, Italic, Underline,
  colour, highlight, bullets, numbers, attach. Everything else (strike, sub/superscript, indent, align, code,
  links, record, maths, help) is under the **⋯** button. Card front box is a little shorter.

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
