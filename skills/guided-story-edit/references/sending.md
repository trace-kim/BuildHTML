# Local side: preparing and sending updated pages

This guide is for the strong agent on the local PC when the remote side edits the same HTML page under the one-way rule (files travel local -> remote only; remote changes cannot come back).

## Rules when updating a page locally

Whether you rebuild from `<name>-src/` (using `guided-story` or `guided-story-lite`) or edit the HTML directly with `guided-story-edit`:

1. **Send only the single HTML file.** The remote needs nothing else; its fixes are stored inside its own HTML manifest (`edits`) and `<name>-edit/` folder.
2. **Touch only what you intend to change.** Do not reformat, rewrap, or reorder untouched code or sentences in passing.
3. **Keep stable identifiers.** Do not rename chapter `id`s, anchor names, `VIEWS` keys, `DIRECT` director/phase names, `DRAW` keys, `DATA` keys, or `EMPH` keys unless strictly necessary. The remote carries fixes over by matching exact text and entry names; an unnecessary rename turns a clean carry-over into a manual decision for a weak remote agent.
4. **If the user tells you a remote fix in words**, apply the same fix in your local source. On the remote's next `merge`, that fix will match as "already there" and drop cleanly off the remote's carry-over list.

## Tracking what the remote holds (`sent` and `since`)

Run these from the local PC using `EDIT` = `node <skill>/scripts/edit.mjs`:

- **Before sending a version to the remote:**
  ```text
  EDIT sent <page.html>
  ```
  Records the file's SHA-256, date, and a gzipped copy in `<page>-edit/received/` as the last version sent.

- **Before sending the next version:**
  ```text
  EDIT since <page.html>
  ```
  Compares the current page against the last `sent` copy part by part and lists every changed beat, card, view, director phase, close-up, anchor, source, or `about` block. These are the **only** places where the remote could be asked for a merge decision. Share this short list with the user alongside the new HTML file, then run `EDIT sent <page.html>` again.

## Exporting source files (`export`)

If you need to unpack a skill-built HTML page into a `<name>-src/` folder for larger structural work (e.g., adding chapters or beats with an authoring skill):

```text
EDIT export <page.html> [<empty-folder>]
```

Writes each non-engine file from `manifest.files`, plus `about.html` (and `style.css` if present), into the target folder. Note that `put` prints a warning whenever a sibling `<name>-src/` folder sits beside a page, because rebuilding from that folder would overwrite direct HTML edits.

## Known limits of the one-way flow

- Remote fixes never flow back to local source; they stay in the remote's carry-over list across merges until applied locally or superseded.
- If a new version heavily restructures 3D code that the remote fixed, automatic block matching and 3-way line merge will defer to a decision file for the remote agent to re-apply from the `asked:` request (or report as not carried).
- The local side cannot inspect the merged remote page; the remote's Node checks and remote user are the final verification.
