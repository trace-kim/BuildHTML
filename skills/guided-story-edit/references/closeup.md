# Close-ups (`DRAW`, 300 x 170 canvas)

Read this when editing a `closeup` work file.

## Signature and timing
```js
pascal(p, L) {                     // 300 x 170 px; runs every frame
  const k = ent(L, 0.8, 0.6);      // 0 -> 1 from 0.8 s over 0.6 s (L.st = beat clock)
  p.rect(80, 52, 140, 84, 'rgba(217,154,43,0.32)', C.fluid, 8);
  p.arrow(84, 70, 62, 70, C.force, 2, 6);
  p.text('모든 벽에 같은 압력', 150, 99, { align: 'center', size: 11.5, w: 700, color: C.white, alpha: k });
}
```
- `L.st`: seconds into the beat. `L.beat` (from beat's `pb`): stage number if several beats share one drawing.
- `L.S`: live model state. `ent(L, t0, dur)`: smooth entry `0 -> 1`. `frac`, `clamp01`, `smooth`, `mixPt`.

## Pen methods (`p`)
- `p.text(str, x, y, { align, size, w, color, alpha })` — keep `size >= 10.5`; `align`: `'left' | 'center' | 'right'`.
- `p.line(pts, color, width, dash, alpha)` — `pts` is `[[x1, y1], [x2, y2], ...]`.
- `p.arrow(x1, y1, x2, y2, color, width, head)` — line with arrowhead.
- `p.dot(x, y, r, color, alpha)`, `p.ring(x, y, r, color, width, alpha)`.
- `p.rect(x, y, w, h, fill, stroke, radius)`, `p.poly(pts, fill, stroke, alpha)`.
- `p.fade(alpha)`: sets canvas alpha for subsequent calls.

## Colors (`C`)
- Neutral defaults: `C.text`, `C.mute`, `C.white`, `C.acc`.
- Topic colors are defined at the top of `draw.js` (`Object.assign(C, { ... })`) or passed as hex / `rgba(...)`.

## Tips
- Keep labels inside `x: 8..292`, `y: 12..162` so nothing clips at the canvas edge.
- Match any color or number change with the beat text and model material if they describe the same thing.
