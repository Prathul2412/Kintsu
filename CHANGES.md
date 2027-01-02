# Kintsu changes

Newest first. **Rule for every update:** add a new entry here, bump `APP_VERSION` (top of `app.js`) and the cache name in `sw.js` together
(e.g. `kintsu-v192` → `kintsu-v193`) and name the zip with the same number.
If a chat is ever lost, give Claude this file together with the zip.
Before uploading, check that `sw.js` is not empty (it should be about 650 bytes).

## v192
- A table selected in a Paper keeps its rows when made into a card.

## v191
- Bold italic (`***text***`) no longer shows stray `*` marks, including in table headers.

## v190
- PDF, Word, PowerPoint and web pages: tapping a highlight's text in the Cards panel scrolls to it and flashes it, like in Papers.

## v189
- Papers: tapping a highlight in the Cards panel now scrolls the Paper to it and flashes it.

## v188
- Tapping a shaded area whose card is an occlusion now shows the icon as "Edit occlusion", including ones made from highlighted text. Cropped areas without one still offer "Occlude this part"; plain text selections don't (use Cloze).

## v187
- "Occlude this part" is now a small faded picture icon beside ＋ Add instead of a button.

## v186
- Tap a shaded area on a PDF page: "Occlude this part" opens the boxes on that same crop (or reopens the occlusion already made there).

## v185
- "From page" is now a small crop icon beside the eye inside Front and Back/Extra; the separate rows and previews are gone.

## v184
- PDF card window: "From page" under Front and Back/Extra crops a piece of the page into the card; the card links back to that spot.
- PDF keys (no selection needed): O = image occlusion from this page, P = card with a piece of the page on the front.

## v183
- PDF ⋮ menu: the separate Occlude tile is removed. Use Cards > Add > Image occlusion (or tap a picture on the page).

## v182
- Card windows with an occlusion picture (including a page taken from a file) now have a Crop button.
- Zooming a picture stays where you point and the view grows wider; drag with the middle or right button to move.
- PDF page: Cards > Add > Image occlusion opens the same crop and occlusion screens as the page menu.
- Crops from a PDF page are sharp.
- A part of a PDF page with an occlusion card is shaded; tap it to see its cards.

## v181
- Image occlusion: drag a box to move it, drag a corner of a selected box to resize it.
- Keys: Delete or Backspace removes, arrows move, Shift+arrows resize, Ctrl+A selects all.

## v180
- Move to folder has a search box: type, use the arrows, press Enter.

## v179
- Library works like a file manager: drag any item onto a folder (list and grid), with Undo. On touch, hold then drag.
- Select several (Ctrl/Shift click, or hold), then Move or Delete. Keys: Ctrl+A, Ctrl+X, Ctrl+V, Delete, F2, Esc.
- Right-click an item for its menu. Folder, Paper and drawing rows have a ⋮ menu instead of the drag handle.
- Drop files or whole folders from the computer onto a folder; .md and .txt become Papers.

## v178
- Papers: when you reword a sentence that has a card or note link, the link follows it. Heavily rewritten or deleted sentences are left alone.

## v177
- Bury related cards is now on by default, and never applies to a deck with an exam coming (today included).

## v176
- While "Card saved" is showing, E edits the card and Ctrl+Z undoes it. Ctrl+Z also works on other messages with Undo.

## v175
- The "to review" chip and count in a file now open every card they count, also new cards in a deck with an exam date (before, nothing could open).

## v174
- Review: the file/deck name line above the card is removed; the exam reminder stays.

## v173
- Papers: switching to edit no longer jumps to the end; the cursor starts where you were reading.

## v172
- Papers: [text](#heading) links show as links and jump to the heading.
- Code blocks have one even background, not a strip behind each line.
- A first heading that repeats the Paper's name is shown once.

## v171
- Full screen fills the whole screen for PDFs, web/Word/PowerPoint pages and videos.
- Buttons appear when you click the page (on video: the faint corner button) and fade again.

## v170
- Removed the in-app screenshot (card windows and video notes; Alt+S too).
- Paste a picture instead: Ctrl+V, or a Paste button, wherever pictures can be added.

## v169
- Video card window: Image occlusion is now in the card type list. On PC it captures the screen for you to crop.

## v168
- Fixed: the round + button could stay hidden after typing in a card window.

## v167
- Fixed: the Cards list in the PDF panel did not scroll with the mouse wheel or a swipe.

## v166
- Fixed: the book was cut off, with an empty band below, while typing in the card window.

## v165
- Deck review shows only the arrow in the card's corner, without the file name.

## v164
- The source link is now a small arrow in the card's bottom-right corner (with the file name in deck review).
- The review pop-up over a file no longer repeats the file's title.

## v163
- While making a card, the Cards panel lists the parts and cards closest to your selection first.

## v162
- The source line on a reviewed card shows the file name (and page); it opens the file at your selection.
- "Back to card" button (and Back) returns to the same card with its answer showing.
- "Show selected portion" removed.

## v161
- Image occlusion (and pictures during review) now fit on screen as a whole; before, the bottom was cut off. Zooming still works.

## v160
- Related cards (both sides of a reversed card, blanks of one cloze, two cards with front and back swapped) are spread out: all first sides come before any second side.
- New setting: Bury related cards (off by default). The other sides wait until the next study day.

## v159
- The review chip on a document now counts new (never studied) cards too, not only scheduled ones. It reads "N to review".

## v158
- Fixed: a card made from a PDF selection with Card / L did not save (tick and Ctrl+Enter did nothing).
- Fixed: the fields in the Edit card window were narrow.

## v157
- The browser tab now shows the Kintsu icon.

## v156
- Card type can be changed while editing (quick Edit card window, Cards panel, full editor). Text moves to fit the new type, the review schedule is kept, and switching back before saving restores the original wording. Image cards and lines inside papers keep their type.
- Papers: E switches from reading to edit mode; Ctrl+P switches both ways.

## v155
- A paper, PDF or document with due cards keeps a small count in its top bar (tap to review). The opening chip shrinks into it after 12 seconds or when hidden; the count disappears when the due cards are done.

## v154
- Review opened from the "due" chip now shows the source link and "Show selected portion" after the answer; the link closes the review and jumps there. Long file names no longer push the ⋮ button to a second line.

## v153
- Review opened from the "due" chip: E (edit), suspend and Ctrl+Delete now work there too.

## v152
- Link to note window: a bin (with Undo) on notes that hold only linked quotes. Notes with your own writing have none.
- Card, Cloze and note links from PDFs, documents, web pages and a paper's reading view take whole words when a selection cuts one in half. Copy stays exact. Not applied in a paper's edit mode.

## v151
- Image occlusion (card window and card editor, on a computer): a Screenshot button next to Choose image. It pauses the video, hides the card window for the shot, then opens the crop tool.

## v150
- Same card actions everywhere (Cards panel, deck card lists, review screen, Browse cards): pencil and bin icons outside, removed from the ⋮ menu. One-tap delete with Undo, including Ctrl+Delete in review. Cards that are lines inside a paper still ask before deleting.

## v149
- Card lists (the Cards panel in a paper or document, and deck card lists): delete with one tap on a trash icon, with an Undo bar instead of a confirmation. Removed Delete from the ⋮ menu there.

## v148
- Opening a paper, PDF or document with due linked cards shows a small "N due · Review" chip. Review opens only those cards over the page, so you return to the same place. New cards are not counted.

## v147
- The selection menu's "Blank" button is now "Cloze" (same C shortcut).

## v146
- Fixed a gap left at the bottom of screens after typing in a paper (the toolbar space now applies only while a writing box is on screen).
- Reader page number sits inside the reader, no longer over the sidebar buttons.

## v145
- Attach an existing card: search now lists every matching card. Already-linked ones show where they are linked, sit after the free ones, and ask before the link is moved.

## v144
- Focus timer: the "% complete" bar is hidden when the task has no attachments or subtasks to measure.

## v143
- Undo/redo (toolbar, Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y) in card and paper boxes is now Kintsu's own history, so it also undoes formatting, cloze, hint and other button changes.

## v142
- Linking a selection to a note adds it to that note as a quote ending in `[](kl:linkId)` (a link icon that opens the exact spot). Deleting the quote removes the underline; Remove link/Undo removes both.
- Linked references are collapsed into a small "N linked" button and no longer repeat the quotes.

## v141
- Paper % now shows where you are (like a PDF page), not the furthest point ever reached, which stayed at 100% after one visit to the end. Opening a paper through a link no longer changes it. Old values are discarded.

## v140
- Instant cloze: select text, press C (Alt+C while typing) or tap Blank; the sentence is saved as a card, with Undo/Edit.
- Link to note: select, press N (Alt+N while typing) or tap Note. Stored in the item's `links` list (files and Markdown are not changed); blue underline; tap to peek. In card boxes Alt+N writes [[Title|words]].
- [[links]] are tappable when reading and on the answer side. Renaming a note updates them.
- Linked references list notes, documents and cards, and jump to the exact place.
- "Existing card" in the card chooser attaches an unattached card to the selection.
- Browse cards: card type filter; arrows, Enter, Space, Delete.

## v139
- Anki-style shortcuts for every writing tool (formatting, cloze, lists, alignment, attach, record, maths, link, preview). All can be changed in Settings > Controls > Writing; Backspace clears one.
- Key conflicts ask first (swap or keep); doubles that arrive by sync are marked red.

## v138
- Ctrl+B, Ctrl+I, Ctrl+U in any card or paper box (press again to remove).
- Card window toolbar (mouse) is left aligned.

## v137
- Card window toolbar (mouse): no box, faded icons; full strength on hover or when text is selected.

## v136
- "Link to card" has its filled button look again and shows its key (L, or Alt+L while typing).
- Shortcut hints appear only on a computer, or on a phone/tablet after a connected keyboard is used.

## v135
- Papers: switching between reading and edit mode keeps your place (both directions) instead of jumping to the start.

## v134
- Papers: Markdown escapes no longer show the backslash (1\. now reads 1.). Lines of one quote share one continuous bar. The paper text itself is not changed.

## v133
- Keyboard: select text, press L (Alt+L while typing) to make a card, then 1 Basic, 2 Reversed, 3 Cloze, 4 Image, Esc cancel. Works in Papers, PDF and web/Word/PowerPoint. L can be changed in Settings > Controls.
- (Save needing two clicks on PC was already fixed in v125: the toolbar no longer collapses.)

## v132
- Focus timer has a "+ 5 min" button; it also works after the time is up (starts running again). Only time actually spent is logged.

## v131
- Papers show reading progress (furthest point reached, %) with a bar on Home and in the Library. Stored as a synced setting, not inside the paper.

## v130
- Task duration counts down across sessions: focused time is subtracted, the row shows "35 of 60 min left", and the next timer starts from there. Task window shows focused time with Reset.

## v129
- Settings > Controls redesigned as cards with key caps. Review, go-to, video and answering keys can be changed (click the key, press a new one; Esc cancels; a key already in use is swapped). Reset button.
- Task window: tap or click outside closes it.

## v128
- Video keys: S screenshot, P add a picture; Alt+S / Alt+P do the same while typing a note.

## v127
- Video keys: A card at this moment, N note at this moment, F full screen, C notes/cards, Space/K play-pause, ←/→ 5 s, J/L 10 s, [ ] speed, R loop 10 s, S picture. Focus is taken back from the YouTube frame after a click so keys keep working. Listed in Settings > Controls.
- Fixed: in full screen, tapping the Notes/Cards tabs (or anything in that panel) closed it.

## v126
- Edit card (from review): tap or click outside closes it, asking first if something changed. The window is only as tall as its content.

## v125
- Card box tidy-up: preview (eye) sits inside each field; with a mouse the toolbar is above the fields with Save/Cancel last; cloze buttons are quiet (only New coloured); line icons replace the emoji in the toolbar; the "New ·" label is gone.

## v124
- Editor toolbar with a mouse: one row (bold, italic, underline, highlight, bullets, numbers, attach) and a ⋯ button for the rest. A custom order in Settings > Editor puts your first seven in the row. Touch screens unchanged.
- Pomodoro lengths redesigned: a summary line that opens into four − / + steppers.

## v123
- Icon changed to the realistic flaming torch on a dark background.

## v122
- Pomodoro lengths can be set in the timer (focus, short break, long break, rounds before the long one).
- A Congratulations window, once a day, when every task due today or earlier is done.
- New realistic, minimal icon: a man on a ridge raising the stolen fire.

## v121
- Pomodoro in the task focus timer (button "Pomodoro", remembered): 25 min focus, 5 min break, 15 after every fourth. Beeps at each change; the break starts by itself, the next focus waits for Resume. Skip break button. Only focus time is logged on the task.

## v120
- New app icon: Prometheus leaping with the stolen fire, sun rays and a Greek key border.

## v119
- New logo: the fennel torch (stolen fire).
- Paste pictures (screenshot or copied image) into card and paper text boxes, and into the image occlusion card screen.
- Editor toolbar: with a mouse it wraps onto more rows, so every button is visible. Touch screens still swipe it.

## v118
- Focus timer: tap or click outside it to minimise. The timer window is now only as tall as its content, so there is room to tap around it on phones.

## v117
- Anki-style keyboard shortcuts. Review: E edit, @ suspend, Ctrl+Delete delete (Z / Ctrl+Z undo and 1–4 as before). Review and Decks: A add, B browse, D decks, T statistics, Y sync; S review all (Decks).
- Ctrl+Enter saves in the Add/Edit card screens. Editing on the answer side returns to the answer.
- Shortcut list in Settings > Controls.

## v116 — Papers resume where you left
- Each paper reopens at the same place and in the same mode (reading or editing). Empty papers open in edit mode.
- Opening from search or a card's source does not change the remembered place or mode. Kept per device.

## v115 — Timer survives a refresh
- After a refresh or reopening, the focus timer comes back with the same time left, paused or running, small or full. Time while the app is closed is not counted. Stays on this device (not synced).

## v114 — Quieter focus timer
- The minimised timer is a small faded pill in the corner showing minutes left (seconds only in the last minute). No task name or buttons.
- Tap it for the full timer with Pause and Stop.

## v113 — Search bar instead of a timed highlight
- Opening a search result (PDF, Word, web, slides, paper) shows a small bar with the word. The highlight follows what you type and goes when you erase it. Arrows move between matches; × closes. Nothing is saved.

## v112 — Search highlight in PDFs
- Opening a PDF result from search marks the word on the page for 6 seconds. Nothing is saved.

## v111 — Search everything
- The magnifier (Ctrl+K) now searches inside papers, flashcards, video notes, PDF pages, Word, web pages and slides, with a line of the matching text.
- A result opens at the match: PDF page, video time, slide or place in the text.
- PDF text is read once on each device and remembered there (not synced). Scanned PDFs have no text to search.

## v110 — Presentation mode
- PowerPoint: ⋮ > Present shows one slide at a time, full screen and sideways, starting at the slide on screen.
- Swipe or tap the sides to move (arrow keys on PC). Tap the middle for Close, slide number and speaker notes.

## v109 — Quieter PowerPoint pages
- No "Slide N" labels, "Notes" heading or divider lines. Speaker notes are small text under each slide.
- Applies to presentations already added.

## v108 — PowerPoint shown as slides
- Importing a .pptx now keeps each slide's layout, background, colours, text sizes, shapes, pictures and tables, with speaker notes underneath. Text is still selectable for cards.
- Charts and SmartArt are not drawn. Fonts that the device lacks are replaced.
- Presentations added earlier must be added again to get the new look.

## v107 — Image occlusion from the web page menu
- Web, Word and PowerPoint: ⋮ > Image occlusion takes the biggest picture on screen.
- If the picture cannot be read, you are offered "Use a screenshot" instead.

## v106 — Less clutter
- Removed the zoom and hand buttons; pinch with two fingers (mouse wheel on PC).
- Group, ungroup and delete appear only when boxes are selected.
- Title, extra and deck are folded under Details.
- Pen colours and thickness share one row.

## v105 — Pictures everywhere: edit, size, occlusion
- Every uploaded picture opens the crop and draw screen (Papers, cards, drawings, video notes), with a pen thickness slider.
- Papers, reading view: tap a picture for Image occlusion, Crop and draw, Size, or Remove.
- PDF: tap a picture for Image occlusion. For scanned pages or drawn diagrams use ⋮ > Occlude, then crop.
- Word, PowerPoint and web pages: tap a picture for Image occlusion. Video notes: tap a saved picture.
- Image occlusion: group boxes into one card (select boxes, tap Group), ungroup, delete.
- Tapping the same picture again reopens its boxes.

## v104 — Capture icon
- On PC, screen capture is now a single icon beside the picture icon, with no menu.

## v103 — Pictures in video notes
- New camera button under the video notes. On phone and tablet, pick a screenshot; on PC you can also capture the screen.
- Crop it and draw on it (icons for crop, pen, undo), then it sits under that time. Tap it to edit or delete.
- Custom study's "Forgotten today" now uses the same new-day hour.

## v102 — Faster Papers, new day starts at 4 am
- Switching between editing and reading a Paper is much faster when it has many cards.
- Reviews due on a day all show from 4 am that day, like Anki. Change the hour in Settings, next to Learning steps. Learning steps (minutes) are unchanged.
- Daily statistics and the streak use the same day boundary.

## v101 — Lists stack again
- Bulleted and numbered lists no longer sit side by side (cards and Papers).

## v100 — Cleaner new-card window
- Lighter title: small grey "New ·" with the card type in an outlined pill.
- Text boxes grow to fit what is in them (not in Firefox, which lacks this).
- On touch screens, Deck is hidden while you type.

## v99 — Change the card type while making it
- In a new card's title, tap the type (for example "Cloze deletion") to switch it. What you wrote is kept.

## v98 — A card for a word inside a shaded sentence
- Tapping the word opens its own card (PDF used to open the sentence's card).
- Papers: a repeated word is shaded where you selected it, not at its first appearance.

## v97
- Removed the Highlight button (PDF, web, Word, PowerPoint) and the Note button (Papers).
- Shading now means "a card was made from this". Delete the card and the shade goes. Older highlights without a card are kept in the list, unshaded.
- Papers reading view shades across bold text and lines.
- Selecting text that already has a card shows "Has 1 card"; tap it to see the card.
- Tapping shaded text opens its card.

## v96 — Highlights in the right order

- Fixed: in a Paper, highlights containing bold, italics, list or table text were listed out of order. They now follow the order of the document.

## v95 — Video page polish

- Video notes are a timeline: tap a time to jump, and the portion now playing is highlighted with a progress line. "＋ Note at m:ss" adds a note; "Edit" opens the plain text (Enter still adds a timestamped line). The current card is highlighted on the Cards tab too.
- Video bar: a labelled "Card" button, tools grouped on the right, a two-line title.
- The typing toolbar now shows for Basic, reversed and type-answer cards as well, and card pop-ups are only as tall as their contents.

## v94 — Cards window scrolls and follows your place

- In a Paper the Cards window is about five rows tall and scrolls through every highlight (no more "Show all").
- It opens at the highlights for the part of the document on screen, and follows as you scroll the Paper.

## v93 — Typing toolbar no longer covers ✓ and ✕

- In pop-up forms (card, cloze, notes) the ✓ / ✕ row now sits just above the typing toolbar, and the toolbar stays at the bottom of the form.

## v92 — Card source goes to the right place

- Fixed: the source button on a card made from a Paper showed "Invalid PDF structure". It now opens the Paper in reading view, scrolls to the text the card came from and outlines it briefly.
- Highlights of a Paper are listed in the order they appear in the text.

## v91 — Paper cards as a pop-up

- In a Paper the Cards panel is now a pop-up at the bottom of the screen instead of a box under the note, so opening it no longer jumps to the end. Tap outside to close.
- Saving a card made from marked text closes the pop-up and leaves you where you were reading.
- One compact row per highlight: the text, a card count (or ＋) and ⋮.

## v90 — Six declutter changes

- Browse cards: removed the repeated title and back arrow (use the tabs); the 8 filter chips are now one "Show" picker.
- The extra search icon is hidden wherever the sidebar search box is already on screen.
- Papers no longer show a "Note" button on highlights and cards.
- "Ctrl+Enter saves" is hidden on touch devices.
- Add menu: PDF, Web page and Word/PowerPoint are one "Import file".
- Sidebar: "Review" removed; use "Review all" on the Decks page.

## v89 — Shorter Cards panel, tables in reading view

- The Cards panel lists each highlight once (two lines, tap "1 card" to see its cards). Cards without a highlight show as one line each; tap to open. Long lists show 5, then "Show all".
- Markdown tables now display as tables in reading view and on cards.

## v88 — One "Paper" entry, moves show at once

- The Add menu has a single "Paper" entry. An empty Paper shows "Import from a text file" (the file name becomes the title); the Paper's ⋮ menu still has "Import text file".
- "Move to folder" now updates the Library straight away.

## v87 — Paper toolbar hides and shows with scrolling

- In a Paper the top toolbar slides away as you scroll down and returns as soon as you scroll up.
- Fixed a jump while typing in a long Paper (introduced in v85, when the box started growing with the text). The page now stays where it is.

## v86 — Import text into Papers, cleanup moved to Browse cards

- Add menu → "Paper from text file" makes a new Paper from a .txt / .md file. A Paper's ⋮ menu → "Import text file" inserts a file at the cursor. Use these for text too big to paste.
- "Unlinked cards" cleanup now lives in Browse cards (top right) instead of Settings → Import and export.
- Browse cards no longer prints a stray "falsefalse" under the list.

## v85 — No blank space under a Paper

- The Paper text box now grows with your text (no minimum screen-height, no resize handle), so the word count sits right under the last line.
- The empty linked-references/attachments area is hidden when there is nothing in it.

## v84 — Tap the paper to close the card pop-up

- In a Paper, after Highlight/Link to card, the "Make a card from this part" chooser now closes when you tap the paper (a real tap; scrolling or selecting text does not close it).
- The card form (Basic / Cloze …) closes when you tap outside it, as long as you haven't typed anything. Once you've typed, a tap outside keeps it so nothing is lost.

## v83 — Sync stays signed in longer
- Kintsu remembers which Google account you use, so quiet renewals no longer need the account chooser.
- It renews the sign-in about 9 minutes before it expires, while the app is open.
- Coming back to the app (or getting back online) tries a quiet renewal and syncs straight away, even if the 1-hour sign-in had already run out.

## v82 — Pop-up no longer touches the full screen buttons
- In reader full screen, the Notes/Cards panel and the Add card form now start below the floating buttons, so they no longer overlap them.

## v81 — Tap on a Word/web page closes the pop-up
- Tapping the page text of a Word, PowerPoint or web document now closes the Notes/Cards pop-up too. Before, taps inside the document were not seen by the pop-up, so only taps on the margins worked.

## v80 — Selecting text no longer freezes big documents
- Selecting text in Word, PowerPoint and web pages no longer rescans the whole document on every finger movement. The text context for Copy, Highlight and Card is worked out once, when you press the button.
- Selection checks in PDFs and web pages are also grouped, so dragging the selection handles stays smooth on long documents.

## v79 — Tap anywhere to close pop-ups
- Tapping the video, PDF, Word, PowerPoint or web page closes the Add card pop-up and the Notes/Cards panel. In video full screen a tap on the video itself now closes the panel too.
- In readers, only a real tap closes the panel. Scrolling, pinching or selecting text keeps it open.
- In normal (non pop-up) view, tapping outside the card form closes it only if it is empty, so nothing you typed is lost.

## v78 — Tap outside closes reader pop-ups
- In PDF, Word, PowerPoint and web readers, tapping the page closes the Notes/Cards pop-up (in full screen and for the Card pop-up), like the video. Tapping inside it, on its tabs, or on the toolbar buttons keeps it.

## v77 — Updates install themselves
- Updating now refreshes the browser's own copies of the app files first, then installs. If the new version does not take over within a few seconds it cleans up and restarts by itself, so Reinstall app files is no longer needed.
- If the app comes back still on the old version after an update, it repeats the clean reinstall once automatically.
- Reinstall app files stays under Troubleshooting for emergencies.

## v76 — Files stay in storage, not in memory
- Big PDF and web/Word/PowerPoint files (over about 150 KB) are no longer kept in memory. The app keeps a small stub; the file is read from the database only when opened (`fileData`), with the last two kept in a short cache.
- Startup loads items one by one and drops big files straight away, so memory stays low even with a large library.
- Saving, renaming, backup, restore and sync all still carry the full file (stubs are expanded when sending or backing up, and never overwrite the stored file).
- Pictures, audio and small files are unchanged (they are shown instantly, so they stay in memory).
- Nothing to migrate: the database format is the same, so you can go back to v75 safely.

## v75 — Lighter and quieter
- Background timers (sync, dock, wake lock, prefs, review check) now pause while the app is in the background.
- Faster item lookups (the main list scan no longer builds a copy first).
- Removed unused code (a duplicate Settings screen and three unused helpers) and CSS comments.

## v74 — Box highlights removed
- Removed the old box highlight feature from PDFs: the Draw highlight boxes switch is gone and existing boxes are cleared when a PDF opens. Text highlights are unchanged.

## v73 — Delete box highlights
- Tap a box highlight in a PDF: Make a card or Delete highlight. Before, deleting a box needed the Draw highlight boxes switch.

## v72 — Full screen hides the toolbar
- In reader full screen the top toolbar is hidden. A small floating pair at the top right opens Notes and cards or exits full screen.

## v71 — PDF zoom, rotation, toolbar
- Pinch zoom in the PDF zooms around your fingers and stays on the same page (it used to jump to the top of the page). Pinching outside the pages no longer zooms the whole app.
- Turning the phone keeps the page you were on and redraws the pages for the new width.
- Reader toolbar buttons are a little tighter on phones so Full screen and ⋮ always fit.

## v70 — Selection card pops up
- Select text in a PDF, Word, PowerPoint or web page and tap Card (or Make a card on a highlight): the card form opens as a small top-right pop-up, not a full-page panel. The ⋮ bookmarks/annotations/cards panel is unchanged.

## v69 — Reader full screen pop-ups
- In PDF, Word, PowerPoint and web full screen, the add-card window and the Notes/Cards/Bookmarks panel pop up at the top right (like the video) so the page stays visible.

## v69 — Reader full screen pop-ups
- In full screen in PDF, Word, PowerPoint and web readers, the Notes/Cards/Bookmarks panel and the Add card form pop up at the top right, like the video's full screen.

## v68 — Full screen for readers
- PDF, Word, PowerPoint and web pages have a Full screen button in the top bar. It hides the sidebar and uses the browser's full screen. Press it again, Esc, or leave the reader to come back.

## v67 — Sync runs by itself
- Automatic sync is on by default: on open, 10 seconds after you change anything, when you leave, and every minute.
- Sync page top card is now one status line ("Synced 2 min ago", "Syncing 40%", "Sign in needed") with a round sync button. The automatic-sync switch moved under Connection.
- Removed the unused text Sync now button.

## v66 — Pop-ups only in video full screen
- Normal video screen is back to the side panel and the centred card form. In video full screen, Notes and Cards and the Card at this moment form pop up at the top right so the video stays on screen. ✕ or a tap outside closes the panel.
- Save, Cancel and Close stay icon-only (green tick, red cross), with the word as a tooltip.

## v64 — Boards: attached arrows, full screen
- Arrows and lines now attach to shapes, notes, pictures and embeds. Draw from one object to another: the ends snap to the edge of each object (rectangle, diamond or ellipse outline) and follow when you move or resize them. Dragging the arrow itself detaches it.
- Board: a Full screen button in the top toolbar hides the sidebar and fills the screen (Esc to leave).
- Board: select a YouTube video and press the full-screen button to play it as large as possible. The video screen has the same full-screen button (top bar), and the + "Card at this moment" button stays on screen in that mode.

## v63 — Design polish, part 2
- Settings in the sidebar is a gear again (the sliders icon stays for reader settings).
- Save buttons now have a green tick and Close, Cancel and Dismiss a red cross.
- Word and PowerPoint files are named correctly (Word document, PowerPoint) instead of "Web page" in Home, tasks and search.
- Screens fade in, dialogs pop in gently (both respect "reduce motion").
- Contrast: darker muted text and status colours in light mode; exam, overdue and "up to date" colours share one set.
- Touch: bigger buttons on phones, tab rows scroll instead of wrapping.
- Empty Library folders now say what to do. The Tasks progress line is no longer shown in a box.

## v62 — Design polish, part 1
- Library: a list/grid switch next to search. Grid shows folders as coloured tiles with their item count, and files as cards with their thumbnail and a progress line. The ⋮ menu works on each tile. Your choice is remembered.
- Decks: a thin bar under every deck shows its new, learning and due cards at a glance, and rows highlight on hover.
- Review: the card area is centred and roomier, cards and answers fade in, the rating buttons are rounded cards with a tinted hover, and the whiteboard button has its own icon (it looked the same as Edit).
- Shared: one corner radius for cards everywhere, and buttons respond to a press.

## v61 — Wallpaper and smoother video start
- Appearance → Wallpaper: None, Daily photo (a free photo that changes every day, from Picsum, kept for offline use) or My picture (from your device). Overlay and Blur sliders keep text readable; the sidebar turns to frosted glass. Wallpaper images stay on the device and are not synced. (Shutterstock was not used: its photos are paid, watermarked previews and need a paid API key.)
- Video: the YouTube player now opens with the video's picture and a small spinner, then fades in when it is ready, instead of a black box. The page also connects to YouTube earlier so it starts faster.
- Library video rows lift slightly on hover.

## v60 — Streak, Continue card, task calendar
- Home: a "Continue where you left off" card for the last PDF, video or page you opened, with a thumbnail, the exact page or time and a Continue button. Recently visited no longer repeats it.
- Home: an Activity card with your day streak (best streak, reviews today) and a 17-week heatmap of reviews per day.
- Tasks: a Calendar tab. Tap a day to see its tasks and exams, type a task above to add it to that day, or press "Set exam" to pick a deck and set its exam date on that day. Dots show tasks (blue) and exams (red).

## v59 — Exam names
- An exam can now have a name ("Literature midterm") next to its date. The name shows on the review chip ("Literature midterm in 6 days"), in the Exams list and in the deck badge tooltip. It syncs with the date. Leaving it empty keeps the old look.

## v58 — Quieter source chip
- The source chip on review cards is now just the file icon and the spot ("Page 28", "3:25", "40%"). The file name shows when you hover or long-press. Cards with no page or time show the icon only.

## v57 — Settings list fix
- Fixed the Settings list: the rows (Study, Sync, Appearance…) were pushed to the far right because the new About and Sync pages reused the same style name. The new pages now use their own.

## v56 — Timer, source chip, exam chip, Home glide
- Focus timer: icons on Pause, Minimize and Stop, a round tick to complete the task, a progress bar with percentage (resources or subtasks), the subtasks (tick them off) and the task notes, right in the timer. The minimised pill uses icons too.
- Review: the exam countdown is now a coloured chip ("Exam in 6 days", amber within 7 days, red within 3). "Open source" is replaced by a small source chip: icon, file name and the exact spot (Page 28, 3:25 of a video, or percent of a page).
- Home: "Recently visited" glides automatically when the mouse rests on the left or right edge, with soft fades; sections and cards fade in one after another. Fixed the missing arrow icon.
- Fixed an empty tile with "undefined" in the reader ⋮ menu of web pages that have no original link.

## v55 — Home slider, video in cards, tidier About and Sync
- Home "Recently visited" slides smoothly with arrow buttons (desktop), swipe (touch) and a hover lift; the scrollbar is hidden and the thumbnails fill the card width.
- A card made from a video moment now plays the video at that moment inside the review card (any card type), not only the old moment cards.
- Removed the "Drop here for top level" text in Decks. The drop area only appears while you drag a deck.
- Sign-in: when Drive access expires Kintsu first tries to renew it silently. The Google account chooser only appears when Google needs you to confirm.
- About page redesigned: app card with version and offline badge, three stat tiles, storage percentage bar, update card, and troubleshooting folded away.
- Sync page redesigned: status card with sync percentage, a ring showing your Google Drive usage in percent (and Kintsu's share), a cleanup card, and the Client ID / Disconnect tucked into a "Connection" section.

## v54 — Notion-style look, file icons and thumbnails
- New Notion-inspired palette (dark, light and AMOLED) with a tinted sidebar, softer borders, Notion font stack and Notion blue as the default accent (your saved accent is kept). Accent swatches use the Notion colours.
- Home: greeting heading, a "Recently visited" row of cover cards (thumbnail, page or percent progress) and a "Today" row with Review and Tasks.
- Own icons for PDF and YouTube; every file type has a colour (PDF red, video red, Word blue, PowerPoint orange, web teal) used in the sidebar, library, Home and search.
- Thumbnails: PDFs show their first page, YouTube videos show the video thumbnail with a play badge; other files show a tinted placeholder. Videos in the Library now use the same row as PDFs, with a progress percentage.

## v53 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **Focus timer can be minimised.** *Minimize* (or Esc) shrinks it to a small pill at the bottom right that keeps counting while you read or move around. Tap the pill to open it again; ⏸ pauses, ✕ stops.
- **Task resources.** Open a task > *Resources* > *+ Add resources*: tick PDFs, pages or videos from your Library, upload one or many files (PDF, Word, PowerPoint), or add a YouTube link. The task shows the average progress of its resources (📎 2 · 50%) and finishes itself when every resource is done. Tap a resource to open it.
- **Videos remember where you stopped** (and their length), so they resume and count towards task progress.
- **Word and PowerPoint now read like the PDF reader.** Page or slide number "3 / 24" at the top, the same three-tab panel (Bookmarks with Contents / Annotations / Cards), named bookmarks, Copy · Highlight · Card selection bar, tap a highlight for Add note / Make a card / Delete, and the same settings sheet (Color mode, Text size, Brightness, Page margins, Keep screen on). PowerPoint contents lists the slides.

## v52 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **A video "moment" card now plays the video.** In a review, a moment card shows the YouTube player starting at that second (and plays), instead of only the text "Title · 6:14".
- **Keep screen on lives where you read.** Switch in the PDF settings, in the web Reading settings, and a *Screen on* tile in the video ⋮ menu (videos now support it too). Reviewing and the focus timer always keep the screen on, so there is no setting for them. It is removed from Settings > Study.

### Changed
- **⋮ menu**: Tags, Download and More… are gone. What remains: Favorite, Share (downloads the file when sharing is not available), Rename, Move to folder, **Exam date or FSRS**, Delete. Reader tools (Find, Read aloud, Speed, Loop, Screen on) stay as tiles on top.
- **Quick card form** (inside a PDF, page or video): the Timestamp tick is gone (it is always stamped); only the Deck line is tucked away.
- **Toggles are now proper switches** (PDF settings, Reading settings).

### Fixed
- A stray "0" showing in the ⋮ menu when it had only one tile.

## v51 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **Empty recycle bin** button (top right of the Recycle bin, asks to confirm). It permanently removes everything in the bin and frees the space; the removal also reaches your other devices on the next sync.

### Removed
- **"Mark as read" tick** on Library rows. The progress line already shows how far you are; the row now has just the star and ⋮.

## v50 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Fixed
- **The Copy / Highlight / Card bar showed all the time** in the PDF reader. It now appears only while text is selected.
- **"Sync failed: Popup window closed".** This appeared when the Google sign-in window was closed or blocked (Google sign-in passes expire after about an hour, and some browsers stop them renewing quietly). Sign-in problems now just turn the sync dot orange ("tap to try again"); the red pop-up is kept only for real errors such as no internet.
- Home icon missing from the sidebar until it was redrawn.

### Changed
- **Adding a card inside a PDF, web page or video is now a small form**: Front, Back, Save. Ctrl+Enter saves, the cursor starts in Front, the deck and timestamp options are tucked under "Deck", and the editor toolbar stays out of the way for basic cards. In a video, + pauses it and it resumes playing after you save or cancel. The full Anki-style Add screen is unchanged for cards made outside a file.
- **⋮ menu cleaned up.** Tiles: Find and Read aloud (PDF/web), Speed and Loop (video), plus Favorite and Share. List: Rename, Move to folder, More… (Tags, Download, Exam date or FSRS), and Delete. Full screen is no longer in reader menus (it is in the sidebar). *Draw highlight boxes* moved into PDF settings.
- **Web page reader** now has the same top bar as the PDF reader: a bookmark button (asks why) and a Reading settings sheet (Color mode, Text size) instead of eight menu entries.
- **Appearance settings reduced to three choices:** Theme, Accent (7 colours) and Text size, with chips that follow the accent. Font, Card text size, Roundness, the custom colour picker and the preview were removed. Sliders and tick boxes now use the accent colour.

## v49 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **Home screen** (opens on start; also the first sidebar item and the Kintsu name): a *Continue* card for the last file you were reading (with page for PDFs), a *Review* card (how many cards are due or new, Start), a *Today* card (tasks due today or overdue, tap to open Tasks), and a short *Recent* list. Recent is no longer in the sidebar.
- **Sidebar search box** at the top (opens the Quick switcher; works on phone, where Ctrl+K does not).
- **Sync dot** next to the app name (shown once Google Drive is set up): green synced, blue syncing, orange "sign in again", red failed. Tap it to sign in or retry. The "Problem: sign in again" pop-up for sign-in is gone.
- **Video: speed and loop.** In the ⋮ menu: Playback speed (0.75 / 1 / 1.25 / 1.5 / 2×) and *Loop 10 s* (replays the last 10 seconds until switched off).

### Changed
- **Video screen has one side panel with two tabs, NOTES and CARDS** (the notes box no longer sits under the video, so the video is bigger). The panel button hides or shows it.
- **Card at this moment:** the + button in the video top bar pauses the video and opens a new card stamped with the current time. It replaces the clock button (Enter in the notes still adds a timestamped line).
- **Same top bar on every reader:** back, position or tools, one panel button (same icon in PDF, web, video and paper), then ⋮.

## v48 (2026-12-29)
Files changed: `app.js`, `sw.js`, `CHANGES.md`

### Changed
- **PDF selection bar is now Copy · Highlight · Card.** Quote and Note were the same thing (an annotation, with or without a comment), so they are one *Highlight* button that saves in a single tap. *Translate* is removed (use your phone's or browser's own translate on the selected text).
- **Tap a highlight** in the PDF to get a small menu: *Add note* (or *Edit note*), *Make a card*, *Delete highlight*. The Annotations tab still lists every highlight, with the same note and card options.

## v47 (2026-12-29)
Files changed: `app.js`, `sw.js`, `CHANGES.md`

### Changed
- **PDF reader panel tab order** is now BOOKMARKS · ANNOTATIONS · CARDS, following the way you work: mark a place, annotate the passage, then make a card from it.

## v46 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **Slimmer left sidebar.** Main items are now just Library, Decks, Review and Tasks. Settings, Recycle bin and Full screen are three icons pinned at the bottom (they no longer scroll away). The "Navigations" label is gone. Favorites and Recent still collapse; Recent shows the last 5 files and no longer lists folders. The list scrolls on its own, the footer never does.
- **Decks, Browse cards and Statistics are one tab row** at the top of each of those three screens (they were separate sidebar items).
- **The ⋮ More menu is regrouped** instead of one long list: quick-action tiles on top (Favorite, Share, Download, Tags; in a reader also Find, Highlight, Read aloud, Full screen), then Move to folder / Exam date or FSRS / Rename, then Delete in red at the bottom.
- **Card rows in the reader's Cards tab** line up left to right (page, highlight, card type) with the ⋮ always on the right, instead of being spread unevenly.

## v45 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **PDF reader: one panel instead of two.** The side "Cards" panel and the Contents/Bookmarks/Quotes screen are merged into a single panel with three tabs: **CARDS**, **ANNOTATIONS**, **BOOKMARKS**. Cards (add, edit, suspend, delete) now live inside it; the separate sidebar button is gone. *Card* in the selection bar and tapping a highlight open the Cards tab on that passage. Annotations list your quotes with "My note" and show how many cards each has.
- **Contents** moved to the bottom of the Bookmarks tab (shown only when the PDF has a contents list).
- **Bookmarks can be named.** A bookmark button in the top bar (and "Add bookmark" in the panel) asks "Why are you bookmarking this?"; leave it blank for "Page N". Rename or remove from the ⋮ on each row.
- **PDF settings in the ReadEra style** (sliders button in the top bar): Page flipping (Vertical / Horizontal swipe), Color mode (Day / Sepia / Night), Zoom − / +, Brightness, Page margins on/off. The ⋮ menu is now just Find, Highlight tool, Read aloud, Full screen and the file actions.

## v44 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **New-card screen copied from Anki's Add window.** *Type* and *Deck* sit side by side at the top, then the formatting toolbar, then collapsible full-width fields (Front, Back, Tags) with a blue focus outline, and **Close / Add** at the bottom right. *Add* saves the card, clears the fields and keeps the cursor in Front so you can add the next one (a "Added ✓" note shows). Editing an existing card shows *Save*. Cards now take tags.
- **PDF reader in the ReadEra style.**
  - *Contents / Bookmarks / Quotes* screen (list button in the top bar): nested contents, bookmarks, and every quote with "My note" under it. Quotes have a ⋮ menu (edit note, make a card, delete).
  - Selecting text shows a ReadEra-style bar: **Copy, Quote, Note, Card, Translate**. *Quote* keeps the highlight straight away; *Translate* opens Google Translate with the text.
- **PDFs and documents in the Library look like ReadEra's "Books & documents"**: a cover (first page of the PDF, made once when the Library is opened with internet), title, "PDF, 1.3 MB · 25%" with a reading-progress line, and star (favourite), tick (mark as read) and ⋮ buttons. Web pages, Word and PowerPoint files use the same rows with a coloured cover.

## v43 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added (drawing board)
- **A chosen PDF page on the board.** + > *PDF page, web or Word/PowerPoint section* > pick a PDF > page number. The page itself is shown (needs internet once for the PDF engine), resizable, with the page number on it. *Open* jumps to that page in the reader; *Edit* changes the page.
- **A chosen part of a web page, Word or PowerPoint file.** Pick *From the start*, *Position in the page (%)* or one of the headings (sections) of the document. It shows as a live, scrollable window at that spot. *Open* opens the reader at that spot.
- **YouTube from a time.** + > *YouTube video from a time*: paste a link (a `?t=` in the link is used as the default) or pick a video from your library, then give the start time as `1:15` or seconds. The video plays inside the board starting there. *Edit* changes the start time.
- **Resize** any of these by dragging the round handle; the window scales with zoom. Tap **Interact** to play or scroll inside a window and **Lock** to move it again.

### Fixed
- Long titles on board cards (such as a long PDF name) no longer run past the card; they are cut with “…”.

### Notes
- Videos and the PDF page preview need internet. When Kintsu is opened as a file (not from a web address) YouTube cannot play, same as the Videos reader.

## v42 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **Settings now sync across devices.** All preferences (FSRS retention, learning steps, leech and gatekeeper options, theme, font, toolbar, keys, keep screen on, and so on) are stored as one synced item. They are saved a few seconds after you change them, uploaded on Sync, and applied on another device (or on a browser whose data was wiped) when it syncs. Device-only things are left out: the Google Client ID and sign-in, recent items, current tool choices. If another device changed settings you get a "Reload" bar.
- **Exam dates survive sync.** An exam date or FSRS choice on a deck now remembers when it was changed, so an older copy of the deck arriving from another device (for example after only collapsing the deck there) can no longer overwrite it.

### Changed
- **Tasks header**: the plain white bar is replaced by a slim progress line, and the "Done 0 of 0" header is hidden when nothing is planned for today.
- **Settings cleaned up**: removed *Word or PowerPoint* from Import (use Add > Word or PowerPoint), *Recycle bin* from Import and export (it is in the menu), and *Statistics* / *Browse cards* buttons from Study (they are in the menu).

## v41 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **Reverted the Instagram-style Library (v40)** back to the normal list Library with folders, resources and cards sections, the + button and the sidebar/drawer. The bottom tab bar is removed. Drawings still appear under Resources. Everything else from v38 to v39 stays.

## v40 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **Library looks like an Instagram profile.**
  - Header with a ring avatar and counts (items, folders, cards), then Study / Add / Tasks buttons.
  - **Folders are round "highlights"** with a gradient ring (tap to open, drag an item onto one to move it; the first circle adds a folder).
  - Icon tabs under the highlights filter the grid: Everything, Papers, PDFs, Web pages, Videos, Drawings, Cards.
  - Every item is a portrait tile with a preview: first lines of a paper, a picture of a drawing, the YouTube thumbnail of a video, a coloured cover for PDFs and web pages. The type icon sits in the corner.
- **Different layouts for phone and computer.**
  - Phone: full-width 3-column grid with titles on the tiles, and an Instagram-style bottom tab bar (Library, Tasks, **+** add, Review, Menu). The bar hides inside readers, papers, drawings and reviews.
  - PC: sidebar stays on the left, the profile header is centred in a wide layout, the grid is multi-column and titles appear when you hover a tile.

## v39 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **Papers are a plain Markdown editor, like Obsidian.** One text, stored exactly as you type it (nothing is turned into bullets). The eye button switches to the rendered page (headings, lists, `- [ ]` tasks you can tick, quotes, code blocks, pictures, `![[Drawing]]`). The outline view, the `Q >> A` / `Term <> Def` / `{{cloze}}` card lines, "card lines" counter and "Review this paper" are gone from papers. Old papers are converted once to Markdown (indented lines become `- ` lists). Existing cards you made elsewhere are not touched.
- **Remove unlinked cards now lets you choose.** Cards are listed in two groups (file deleted / not linked to any file), then by deck, each with a checkbox. Tick a whole group, a whole deck or single cards, then *Remove N selected*. Cards whose file was deleted start ticked; cards in decks that were never linked start unticked. Removed cards go to the Recycle bin.

### Notes
- Selecting text in a paper still gives Copy, Link to card and Note (notes and linked cards panel). Tasks screen lists `- [ ]` lines from papers.

## v38 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **Remove unlinked cards**: Settings > Import and export > *Remove unlinked cards*. Two groups: cards whose PDF, web page or paper was deleted, and cards not linked to any file at all (typed by hand or imported from Anki). Each group has its own remove button. Removed cards go to the Recycle bin first.
- **Drawing board now works like Excalidraw**: floating toolbar with Move canvas, Select, Rectangle, Diamond, Ellipse, Arrow, Line, Pen, Text, Sticky note and Eraser (keys V R D O A L P T N E H, Ctrl+Z). Select an object to move it, resize it from the round handle, change colour, line width or fill, duplicate, bring to front or delete it. Undo/redo covers moves and resizes. Handwriting-style text.
- **Put your things on the board**: the + button adds sticky notes, tasks, papers, PDFs or web pages from your library, links and pictures. Tap a placed item twice (or press Open) to open it. Task cards show their done state live.
- **Papers are now a Markdown editor first**: papers open in Markdown view. The button next to the eye switches to the old outline view and remembers your choice. Card lines (`Q >> A`, `Term <> Def`, `{{cloze}}`) and reviewing work as before.
- **Tasks redesigned like a planner**: Inbox, Today, Upcoming and All tabs with counts; an Overdue section with *Move to today*; "Done 2 of 7 · 1 h 20 min left · 1 overdue" with a progress bar. Tap a task for date, time, duration, project, priority, labels, first step, subtasks, notes, Done and **Start focus** (a countdown timer for the task's duration that logs focused minutes).

### Changed
- Drawing no longer stays on the same tool after each shape; it returns to Select so you can move what you just drew.

## v37 (2026-12-29)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **Keep screen on while reading**: the existing Settings > Study switch now also keeps the screen awake in the PDF reader, web/Word/PowerPoint reader, drawings and the review screen.
- **Share and Download** in the ⋯ menu of PDFs, web pages, papers, drawings and videos. PDFs share the real file. Word and PowerPoint files are kept only as converted pages, so those share as `.html` (the menu says "converted web page"). Papers share as Markdown (`.md`), drawings as a PNG picture, videos as a link. If the phone cannot share files, the file is downloaded instead.
- **Papers as a Markdown editor**: new Markdown button (top bar) shows the whole paper as plain Markdown text (`- ` bullets, two-space indent, `#` headings, `- [ ]` tasks). Enter continues a list, Tab and Shift+Tab indent. Card lines (`Q >> A`, `Term <> Def`, `{{cloze}}`) keep their review progress when you edit the text. The outline view still works and both views edit the same paper.
- **Notes and cards on paper text**: select text in a paper (reading mode, Markdown view or while typing) to get Copy, **Link to card** and **Note**. Notes highlight in reading mode; the new panel button shows notes and the cards linked to each, same as the PDF reader.
- **Drawing** (like Excalidraw in Obsidian): Add > Drawing. Infinite canvas with pen, line, arrow, rectangle, ellipse, text, eraser, six colours, three widths, undo/redo, two-finger pan and pinch zoom, fit to screen. Share/Download as PNG. Embed in a paper with the ⋯ menu > Embed a drawing (writes `![[Drawing name]]`, shown as a picture in reading mode).
- **Tasks** (drawer > Tasks): add to-dos with optional due date, tick, edit, delete, filters Open / Due / Done / All. Lines written as `[ ]` in papers also appear there and can be ticked from the Tasks screen.

### Notes
- Tasks and drawings sync like everything else. Old papers open unchanged.

## v36 (2026-12-28)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Fixed
- **Cloze cards with a line break inside the braces** (what you found: PDF text selection adds line breaks, and the cloze matcher stopped at them) now show `[...]` and the answer correctly. Line breaks inside a cloze are shown as a space, and text taken from a PDF selection for a new card now has its line breaks turned into spaces.

### Added
- **Settings > About**: version number (also shown under "Kintsu" in the menu), cards/papers/resources count, storage used on this device, whether offline mode is ready, **Check for updates**, **Update now**, **What's new** (the change log), automatic update check (on by default), and **Reinstall app files**. An "Update available" bar also appears at the bottom when a newer version is on the server.
  - **Updating replaces the app files only.** Your cards, papers, PDFs and settings are not touched, so you no longer need to clear the browser cache (never use "clear site data": it deletes your library on this device and forces everything to download again from Drive).
- **Keep the screen on while reviewing** (Settings > Study).

### Changed
- **Settings look like AnkiDroid's list**: a back arrow, a title, a Search box, then one row per section with an icon, a bold name and a one-line summary: Study, Sync, Appearance, Editor, Controls, Import and export, Backups, About. Each opens its own page (Android Back returns to the list). The settings themselves are the same as before, just regrouped (Study now holds scheduling, learning steps, leeches, gatekeeper, keep screen on and the statistics/browser/simulator/optimizer buttons; Controls holds gestures and keys; Backups holds backup and restore).
- **Smarter offline cache**: the big libraries (PDF reader, SQLite reader, about 2.3 MB) live in their own cache that survives updates, so a new version downloads only the small app files. App files are fetched fresh (bypassing the browser's HTTP cache) when a version installs, and a failed download keeps the old working version.

### Notes
- **To update from an older version, upload the files once.** Then open the app online and it will offer future updates itself under Settings > About.
- Keep `APP_VERSION` at the top of `app.js` and `kintsu-vNN` in `sw.js` the same number on every release.

## v35 (2026-12-27)
Files changed: `app.js`, `index.html`, `sw.js`, `sql-wasm.js` (new), `sql-wasm.wasm` (new), `CHANGES.md`

### Fixed
- **Service worker restored.** `sw.js` shipped EMPTY in v31, v32, v33 and v34 (a packaging slip: the file was blanked before being updated). With an empty service worker the app had no offline cache and ran online-only. v35 restores it (cache `kintsu-v35`), adds `skipWaiting`/`clients.claim` so updates apply sooner, and caches the new local files. **After uploading v35, open the app once online and close and reopen it so the new service worker takes over.**
- **Cloze cards showing `{{c1::...}}` instead of `[...]`.** A card whose text has `{{c1::...}}` but was saved as a Basic card showed the raw braces. Now any card with cloze braces is treated as a cloze card: it is repaired when saved and **all existing cards are repaired once at startup** (their schedule moves to the cloze key).
- The dashed box around the review header (and other top bars) came from an old style meant for "Drop here for top level"; removed.

### Added
- **Back button** on the review screen (← replaces ✕) and on the "Congratulations" screen, which also has a **Back to decks** button; "Undo last rating" there is now a plain button.
- **Whiteboard** (pen button in the review header): draw on the card with a finger or stylus, in five colours, with an eraser, undo stroke and clear. It stays on for the next cards and is cleared for each new card. It does not interfere with swipe-to-rate, and Show answer and the rating buttons still work.

### Changed
- **Word, PowerPoint and Anki files no longer need any download or converter.** The app now reads `.docx`, `.pptx` and `.apkg` itself with the browser's built-in decompressor, so importing works fully offline. Word support (headings, Title/Subtitle, bold/italic/underline/strike/superscript/subscript/highlight, bullet and numbered lists with levels, tables with merged cells, links, pictures) was rewritten for this; PowerPoint is unchanged.
- **Anki import is offline too:** the SQLite reader (`sql-wasm.js` + `sql-wasm.wasm`, about 750 KB) is bundled in the app folder. **Upload both new files to GitHub with the others.**

### Notes
- Zip64 archives (over 4 GB) are not supported. Old `.doc` / `.ppt` still need Save As `.docx` / `.pptx`.

## v34 (2026-12-20)
Files changed: `app.js`, `sw.js`, `CHANGES.md`

### Added
- **Word (.docx) and PowerPoint (.pptx) files** can be added like PDFs: Library + > Word or PowerPoint, Settings > Import and export, or drag and drop onto the Library on a computer. They are converted to a readable page and open in the same reader as saved web pages, so highlights, annotations, bookmarks, contents, find, themes, zoom, read aloud and **Link to card** all work, and cards show in the sidebar.
  - **Word**: headings, bullets and numbering, bold/italic, tables and pictures are kept. The Title style becomes a heading so it shows in Contents.
  - **PowerPoint**: every slide becomes a section with its title as a heading (so Contents lists the slides), bullet text with indent levels, tables, pictures and **speaker notes**.
  - Items show a document or slides icon.
- Old **.doc / .ppt** files are not supported; the app says to use Save As .docx / .pptx first.

### Changed
- Helper libraries (JSZip, Mammoth, sql.js) now try a second source if the first fails, which also makes Anki import more reliable.

### Notes
- Slides are shown as text and pictures in reading order, not as exact slide layouts. Charts, SmartArt, shapes, animations, equations as pictures (EMF/WMF) are not shown.
- The converted copy is stored; the original file is not kept, so keep your original.
- The first conversion needs internet to load the converter (about 1 MB); after that it is cached by the browser.

## v33 (2026-12-20)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **One combined sync percentage.** Syncing is now a single "Syncing" task that adds up everything being received and sent (weighted by size), instead of a separate bar per file. It shows a message such as "Receiving 2 of 5 · 41%" or "Uploading book.pdf · 78%", never goes backwards, and ends at 100%. The progress tray title shows "Syncing · 41%" (or "⬆ 41%" when minimised).
- **Settings > Sync and storage** shows the same percentage next to the Sync now button while a sync runs.
- Small background syncs (the every-minute auto sync with only a few notes) stay invisible, as before; the tray only appears for manual syncs or when more than about 300 KB moves.

## v32 (2026-12-20)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Changed
- **Android back button works**: Back closes the drawer or the top pop-up first, then steps back through the screens you visited (Library > folder > paper, Decks > review, and so on). Going to a screen you already passed through (for example with a ← arrow or the menu) returns to it instead of piling up history. On the first screen, Back leaves the app as usual.
- **Settings are one panel** (like Logseq): a ✕ at the top right, a search box, a grid of sections (Appearance, Editor, Study, Sync and storage, Hotkeys and swipes, Import and export, Backup) and that section's settings underneath. Switching sections needs no back arrow.
- **Review screen redesigned** (inspired by Logseq's flashcards): header with ✕ close, deck name, "n left", edit and a ⋯ menu (undo, suspend, reset, delete); the deck or paper name above the card; **Show answer and the four rating buttons are docked at the bottom** (one big button, then Again / Hard / Good / Easy in equal columns with the next interval underneath). The dashed "swipe here" box is gone; swiping on the card still works.
- **Preview on tap**: the preview under every text box is gone. Each card text box has a small eye button; tap it to see the rendered card (cloze shown highlighted), tap again to edit. Paper lines have no preview button (use reading mode).

### Fixed
- **Menu labels**: "Favorites" and "Recent" headings were hidden on phones; they show now.
- A stray **0** next to the review toolbar icons (the undo button's count) no longer appears.

### Removed
- **Journal** (menu entry and code). If you created a "Journals" folder, you can delete it.

## v31 (2026-12-20)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **FSRS optimizer** (Settings > Study > FSRS optimizer): fits the 21 FSRS weights to your own review history, tests them on reviews it did not train on, and shows the error before and after. Apply or discard; Reset to default. Weights are saved on this device. Every rating is now logged on its card (last 120 per card); imported Anki history counts too. Needs repeat reviews (50 minimum, about 1000 for good results).
- **Anki import** (Settings > Import and export, or Library ⋯ > Import): `.apkg` files. Decks and subdecks (`Parent::Child`), Basic, Basic and reversed, Type-in and Cloze (with hints), pictures and sounds, tags, suspended cards, due dates, intervals, ease (mapped to FSRS difficulty), lapses and full review history. Importing the same file twice does not duplicate cards. Also **text / CSV / TSV import** (Anki "notes in plain text" files work) and **export cards as text** that Anki can import.
- **Journal**: one paper per day (title like "Dec 20th, 2026") in a Journals folder, one tap from the menu.
- **Backlinks**: a paper shows "n linked references" with the lines that link to it. Typing `[[` suggests page names (or creates one).
- **Fold bullets**: papers have round bullets with a fold arrow for lines that have sub-lines. Editable page title like a note app.
- **Checkbox and quote lines**: `[ ] task` and `> quote` (slash menu `/todo`, `/quote`, and toolbar buttons). In reading mode checkboxes can be ticked.
- **Favorites** (⋯ > Add to favorites) and **Recent** lists in the menu.
- **Recycle bin**: restore deleted papers, cards and folders (PDF and picture files are removed from storage when deleted, so those cannot come back).

### Changed (Logseq-style, work focused)
- **Navigation is a drawer** (☰ top-left; always-visible sidebar on wide screens, ☰ hides it): Library, Decks, Review, Journal, Statistics, Browse cards, Settings, then Favorites and Recent. The bottom bar is gone, which gives the page more room.
- **Papers feel like a note app**: top bar is ☰, search, reading mode, ⋯. Resources (PDF, web page, video) keep Back, page number, the cards sidebar button and ⋯.
- **PDF reader feels like a reader**: dark grey surround with page shadows, the top bar slides away as you scroll down and returns when you scroll up, and a small page-number pill stays visible.

### Notes
- Anki import loads two helper libraries from the internet the first time (JSZip, sql.js). In Anki export with "Support older Anki versions" ticked; decks exported in the newest format are refused with a message that says so.
- Anki image-occlusion notes are not converted.
- Not yet: the Android back button does not step back through screens (planned).

## v30 (2026-12-19)
Files changed: `app.js`, `index.html`, `sw.js`, `CHANGES.md`

### Added
- **Quick switcher** (search button in Library/Decks, or Ctrl/Cmd+K): jump to any paper, PDF, video, web page, deck or card. Searches names and paper text; `#tag` filters by tag; shows recent items first.
- **Tags**: type `#word` in a paper, or ⋯ > Tags on any item. Tag chips appear in the Library; tap one to filter.
- **Slash menu**: type `/` in any text box (or tap `/` in the toolbar). Cloze, Q >> A, Term <> Definition, headings, lists, code, maths, divider, highlight, bold, italic, link, today's date, tag. Turn off in Settings > Editor.
- **Reading mode** for papers (eye button in the top bar): clean view with cloze and Q/A lines tidied. Optional "open papers in reading mode".
- **Statistics** (Decks ⋯): reviewed today, time, streak, 30-day pass rate, 17-week heatmap, card states (new/learning/young/mature/due/suspended/leeches), 14-day forecast. The review log is one tiny synced item per day (`stat:YYYY-MM-DD`), so it syncs and is backed up.
- **Card browser** (Decks ⋯ > Browse cards): search text/deck/#tag, filter by state (new, learning, due, young, mature, suspended, leech), sort, tap to edit. Select cards to suspend, resume, move, tag, reset or delete.
- **Learning and relearning steps** (Settings > Study): default `1m 10m` for new cards, `10m` after forgetting. Again goes back to the first step, Hard repeats, Good moves on, Easy graduates; after the last step FSRS takes over. Buttons show the real time (1m, 10m, 8d). Cards due within 20 minutes appear in the Learn count and queue (learn-ahead). Leave a field empty for no steps.
- **Leech handling**: after N lapses (default 8, 0 = off) a card is marked as a leech and suspended (or only marked). Filter "leech" in the browser.
- **FSRS simulator** (Settings > Study): compares target retentions (70-97%) for your new cards/day, review cap, days and seconds per review; shows reviews/day, minutes/day, cards remembered, remembered per hour (★ = best), "Use" button to set retention.
- **Drive usage meter** (Settings > Sync and storage): space Kintsu uses on Google Drive plus your Google account total (when Google allows it).
- **Highlights and cards**: in the sidebar, each annotation shows how many cards were made from it ("2 cards") and a Show cards action; tapping it lists only those cards with the quote. Each card made from a highlight has a "highlight" link back to it.

### Changed
- **Settings look like Obsidian**: search box, an Options list (Appearance, Editor, Study, Sync and storage, Hotkeys and swipes, Backup), each opening its own page.
- **Themes**: Dark, Light, AMOLED black, or Auto (follows the phone). Accent colour (8 presets + custom), font (System/Serif/Mono/Comfortable), text size, card text size, corner roundness, reset.
- **Toolbar buttons are customisable** (Settings > Editor): tick/untick every button above the keyboard and move them up or down.
- **Cards sidebar is on the right on phones too** (a slide-over panel for PDFs and web pages; unchanged for videos).
- Settings > Study now contains FSRS retention, learning steps, leeches and the gatekeeper in one page.

### Fixed
- **Decks table**: the New / Learn / Due headings now line up with their numbers (all rows use the same fixed columns), and long deck names no longer run into the counts. Learn now counts cards due within the 20-minute learn-ahead, matching what Study shows.

### Notes
- Review statistics start from v30; earlier reviews were not logged.
- Simulator uses the default FSRS weights and a typical mix of answers; real results vary.
- Not tested on a real phone: themes, keyboard toolbar editing, right-hand sidebar. Please try them and report what looks off.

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
