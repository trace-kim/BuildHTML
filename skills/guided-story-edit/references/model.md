# Model and motion (scene files and directors)

Read this when editing `motion`, `model`, or `lines` work files.

## How a frame runs
1. `S` resets to `DEF` (resting state).
2. `DIRECT[dir](ph, st, ct)` writes target values into `S` as a function of `st` (seconds into the beat).
3. `E` eases toward `S` at `RATE[key]` per second (keys without a `RATE` jump immediately).
4. `APPLY` (or `apply(dt, all)`) updates mesh positions, rotations, scales, colors, and opacities from `E`.

Read `S` and `E` only inside `DIRECT` and `APPLY`/`apply`, never at top level of a scene file.

## Motion helpers (`DIRECT`)
- `sstep(a, b, st)`: smooth `0 -> 1` from `a` s to `b` s. To make a motion slower, increase `b` (and `LOOPS` via `loop` if it repeats).
- `clamp(x, a, b)`, `lerp(a, b, t)`, `frac(x)`, `g.time` (continuous clock), `g.calm` (reduced motion).
- A director branch sets every `S.*` value that should differ from rest during that phase.

## Materials and colors
- `finish(grp, kind, opts)`: `white`, `graphite`, `dark`, `steel`, `aluminium`, `ceramic`, `granite`, `copper`, `gold`, `magnet`, `cable`, `accent`, `substrate`, `silicon`, `chrome`, `mirror`, `quartz` (see-through).
- `solid(grp, 0xRRGGBB, opts)`: opaque lit color. `glow(grp, 0xRRGGBB, op)`: additive light (`op` 0.7–0.95, **never 0**). `lineMat(grp, 0xRRGGBB, op)`: outlines.
- `grp` (first argument) is the material group lit by `EMPH`. Keep existing group names unchanged.
- Never set `.opacity` or `.visible` on a registered material directly — use `setK(mat, k)` or `mat.userData.k = k` (`0` hidden, `1` full opacity).
- For a hot/lit solid volume, set `emissive` + `emissiveIntensity` in `APPLY` instead of a large `glow`.
- When changing a color that has a meaning on the page, check if its close-up (`closeup`) or legend (`about`) also mentions that color.

## Parts kit (`T` is `THREE`, `V(x, y, z)` is a point)
- `mesh(geo, mat, x, y, z, parent)`, `group(x, y, z, parent)`, `box(w, h, d, mat, x, y, z, parent)`
- `roundBoxGeo(w, h, d, r)`, `alignGeo(geo, at, axis)`, `strutGeo(a, b, r, sides)`
- `tubeGeo(pts, r, seg, sides)` (flexible hose/cable), `pipeGeo(pts, r, bend, sides)` (rigid pipe)
- `latheGeo([[r, y], ...], n)`, `torusGeo(r, t, at, axis)`, `boltsGeo(r, n, size, at, axis)`, `flangeGeo(r, R, t, n, at, axis)`
- `edges(geo, lineMat(...), x, y, z, parent, 25)` (outline on `quartz` parts), `blobShadow(grp, x, y, z, rx, rz)`
- `pathOf(pts)` + `flowAlong(grp, path, n, { r, color })`, `inst(geo, mat, n)` + `putInst(...)`

## Checking your edit
- `put` checks syntax, runs touched beats in Node, and reports added/removed/moved/resized/recoloured meshes by group.
- If `put` says `no visible difference at 6 s`, your edit did not affect what that beat shows at 6 s (check the phase name, `setK`, or `APPLY`).
- If `put` throws an error, it names the work file and line. Fix that line; after 3 failed tries, `drop` and report.
