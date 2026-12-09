# Picture by numbers (camera, note, labels, loop)

Read this when editing `camera`, `note`, `labels`, or `loop` work files.

## Camera (`VIEWS.<name>`)
```js
VIEWS.hose = [V(-6.3, Y + 0.2, Z), 0.3, 0.28, 7.4, 3.0, 'e'];
//            [target,             theta, phi,  w,   h,  dock]
```
- `target` (`V(x, y, z)`): the 3D point the camera looks at. Shift it toward the part you want centered.
- `theta` (radians): horizontal angle around the subject. `0` = front (`+z`), `1.57` (`π/2`) = from the right (`+x`), `-1.57` = from the left (`-x`), `3.14` = from behind.
- `phi` (radians): elevation angle. `0.15–0.35` = low side view, `0.45–0.6` = three-quarter, `0.8–1.1` = looking down.
- `w, h`: world width and height framed beside the note. **Smaller `w, h` = closer zoom** (e.g. `7.4, 3.0` -> `5.6, 2.3` zooms in ~1.3x). Larger `w, h` = zoomed out.
- `dock`: default side where the note stands (`'e'`, `'w'`, `'n'`, `'s'`).
- **Shared views:** if other beats use the same view, `take ... camera` edits all of them. Use `take <page> <id> camera --own` to give only this beat a copy.

## Note (`at`, `side`, and `note --anchor`)
- `at`: name of the anchor the note's leader points at (listed in the work file header). Pick an anchor on the side of the part facing empty space so the note does not cover the subject.
- `side`: force the note onto `'n'`, `'s'`, `'e'`, or `'w'`, or leave empty for automatic placement.
- `note --anchor` takes the anchor's own `anc('name', V(x, y, z))` or `ancFn('name', () => V(...))` line so you can nudge its 3D coordinates directly.

## Labels (`DATA` and `EMPH`)
- `DATA.<key>` returns `[[text, anchor, sides, class?], ...]` shown on the model (`sides`: `'n'`, `'s'`, `'e'`, `'w'` or order like `'es'`).
- `EMPH.<key>` is `['group1', 'group2']`: the material groups kept bright during the beat (other groups dim to `DIM`).

## Loop duration (`loop`)
- `seconds`: how long one pass of a looped motion plays before resting (`LOOPS['dir.ph']`). Increase the number to give a slower motion more time before repeating.
- To slow down the motion itself, also adjust the `sstep(a, b, st)` times in `motion`.

## Reading the `put` picture report
- `put` runs the touched beats in Node at 6 s and reports frame size change, anchor screen position (`on screen` vs `OFF SCREEN`), and whether other chapters stayed unchanged.
- If the report warns the anchor is `OFF SCREEN`, widen `w, h`, shift `target` toward the anchor, or move the anchor onto the framed part.
