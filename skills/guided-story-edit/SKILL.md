---
name: guided-story-edit
description: Edit an existing standalone guided-story HTML page (text, labels, camera views, notes, motion, close-ups, 3D parts) or merge a newer version from the local side without opening the HTML file. Built for small or remote agents in short steps with Node checks and no browser needed. Use when fixing an existing guided-story HTML page or merging a new version of it. Not for creating a new page from scratch or adding/removing chapters or beats.
license: MIT
---

# Guided story edit

Edit a finished guided-story HTML file through one script (`EDIT` = `node SKILL_DIR/scripts/edit.mjs`).
**Never open or read the HTML file directly** (it is ~1 MB with a 608 KB line). The script cuts out the one
small piece you need (1–80 lines), checks your edit, updates every copy, and writes the page safely.

## The loop (one fix at a time)

1. **Find** the place: `EDIT find <page.html> <words, address or number>`
   - Accepts an address (`#lv2/hose.3`, `hose.3`), chapter-beat number (`2-3`, `2장 3`), or words from the sentence, label, card, or close-up.
   - If the user gave a screenshot and you can see images, read the address or sentence off it. If you cannot see images or cannot read it, ask the user once for the address, chapter-beat number, or a few words.
   - If a screenshot has no words and no mark showing what is wrong, ask one short question.
2. **Take** the part: copy the `NEXT:` command from `find`.
   - Text: `text`, `card`, `page`, `sources`, `about`, `every "<phrase>"`.
   - Picture by numbers: `note` (or `note --anchor`), `camera` (or `camera --own`), `labels`, `loop`.
   - Code: `motion`, `closeup`, `model`, `lines <file>:<from>-<to>`.
   - Take two parts together only when one fix requires both (e.g. a new anchor and the note pointing at it).
3. **Edit** the `.txt` work file with your file tool (never through a shell — shells corrupt Korean).
   - **Required:** complete line 1 (`#: asked: <what the user asked in a few words>`).
   - Keep `#:` comment lines and `key: ` prefixes. Read at most the one reference named in the header (`references/picture.md`, `model.md`, or `closeup.md`; for Korean wording read `references/korean.md` if unsure).
4. **Put** it back: `EDIT put <page.html>` (or `put --as-asked` only when the user dictated exact wording that triggers a style rule).
   - Read the result (`OK` or `FAILED`) and follow its `NEXT:` line. Do not pipe output through `head`.
   - If `put` fails, fix the named work file line and run `put` again. After 3 failed tries, run `EDIT drop <page.html>` and tell the user what failed.
   - To revert the last `put`: `EDIT undo <page.html>`. To see all recorded fixes: `EDIT list <page.html>`.
   - Optional screenshot (when a browser exists): `EDIT shot <page.html> <id>`.

## When a new version arrives from the local side

If the user gives you a newer HTML file, or if the tool says a new version was saved over the page:

1. Run `EDIT merge <page.html> <new-file.html>` (or `EDIT merge <page.html>` when saved over the page).
2. Clean fixes are carried over automatically. For any overlapping fix, `merge` writes a `merge.*.txt` decision file showing `as received`, `fixed here`, and `new version`.
3. Edit each decision file so the new version's wording or code keeps what was asked (or leave it unchanged to keep the new version), then run `EDIT put <page.html>`.
4. Report what was carried over, what was already there, and any fix left as the new version or not carried.

## Rules and limits

- **Decline in one sentence** (leave the page untouched) when asked to: create a new page, add or remove a chapter or beat, change the engine (buttons, layout, fonts), or invent facts/numbers the user did not give.
- **Stay honest.** Repeat the script's summary to the user. If the output says `not done: no picture was taken`, tell the user plainly that how it looks was not checked in a browser.
- **Stop cleanly.** Multiple requests are done one `put` at a time. When the requested fix(es) land and `NEXT:` says to stop, report what changed and stop.
- **One-way hand-over note:** fixes made here stay in this page and are re-applied on future merges; they are not sent back to the local source unless the user passes them along in words.

## Licence

MIT (`LICENSE.txt`). Bundles `acorn` (MIT, `scripts/vendor/acorn-LICENSE.txt`).
