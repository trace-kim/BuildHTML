# guided-story-lite: reference

Everything a topic folder holds, and the parts kit. The worked example (`SKILL_DIR/example/`, a hydraulic
disc brake) uses every pattern below: when in doubt, copy what it does.

## The folder

```
<name>-src/
  notes.md      the plan (write first)
  page.js       PAGE (title, intro), SOURCES
  ch-1.js …     one chapter each: CHAPTERS.push({ … }) and its LOOPS lines
  scene-1.js …  one station of the 3D model each: one block { … }
  draw.js       optional: close-ups drawn in a note (DRAW)
  about.html    근거와 한계: what the page is based on, what it enlarges or leaves out
```

The build joins page.js, then every `ch-N.js` in number order, then every `scene-N.js` in number order.
Chapter N and station N go together, joined by the chapter's `id`: `ch-2.js` has `id: 'hose'`, so
`scene-2.js` defines `DIRECT.hose` (its director), `VIEWS.hose` (its view) and uses `'hose'` as the
material group of its parts; its LOOPS keys are `'hose.<phase>'`. Every file stays under ~150 lines.

## page.js

```js
const PAGE = { title: '… · 3D 투어', h1: '…', intro: '두세 문장, ==한 구절==.', unit: '장' }; // '단계' for a process
SOURCES.key = ['Publisher, title, year', 'https://…'];      // chapters cite keys in src
```

## A chapter: ch-N.js

```js
CHAPTERS.push({
  id: 'hose', short: '호스',                                   // id: short English, also the station's names
  name: '호스 속의 브레이크액이 압력을 캘리퍼까지 전합니다',      // the title: one sentence, what this part does
  brief: '…',          // 1–2 sentences: why the part is there, what it takes and passes on (not beat 1 again)
  note: '…',           // what the drawing enlarges, simplifies or leaves out
  terms: [['용어', '뜻을 한 문장으로.']],
  src: ['wikiBrake'],
  // optional: emph: 'brake' (an EMPH set lit for every beat), view, dir
  beats: [
    { t: '…==핵심 구절==….', at: 'hoseCore', ph: 'pascal', pic: 'pascal' },
    { t: '…', at: 'hoseBubble', ph: 'air', view: 'hoseWide', look: [['공기 방울', 'hoseBubble', 'n']] }
  ]
});
LOOPS['hose.air'] = 2.6;   // 'director.phase' → the motion's length in s; it rests 3.5 s and replays
```

Beat fields: `t` (text, required), `at` (the anchor the note points at, required), `ph` (the phase the
director plays), `view`, `emph` (`'all'` keeps everything bright), `look` (names pinned to the model:
`[text, anchor, sides]`, sides `'n'`, `'s'`, `'e'`, `'w'` or several like `'es'`), `pic` (a DRAW key),
`side` (force the note's side). A chapter has 3–5 beats; a page has 4–6 chapters. Give every beat its own
`ph` (or view, names or close-up): the build warns when two beats show the same picture.

## A station: scene-N.js

```js
{
  const X = 2.85;                                          // constants: local to the block
  const lid = group(X, 1, 0);                               // parts that move together
  mesh(roundBoxGeo(2, 0.4, 2, 0.15), finish('lid', 'steel'), 0, 0, 0, lid);
  blobShadow('lid', X, 0, 0, 1.4);

  Object.assign(DEF, { lidLift: 0 });                       // the resting state of what moves
  RATE.lidLift = 4;                                         // eased: E follows S at this rate (per s)
  DIRECT.lid = (ph, st) => {                                // ph: the beat's phase; st: seconds into it
    if (ph === 'lift') S.lidLift = sstep(0.4, 1.4, st);     // 0 until 0.4 s, eased to 1 by 1.4 s
  };
  APPLY.push((dt) => { lid.position.y = 1 + 0.8 * E.lidLift; });   // every frame: move parts from E

  VIEWS.lid = [V(X, 1, 0), 0.35, 0.35, 5, 3.5, 'e'];
  anc('lidTop', V(X + 0.9, 1.1, 0));                        // a fixed point (world, or in a parent's frame)
  ancFn('lidEdge', () => V(X + 0.9, lid.position.y, 0));    // a point that moves
}
```

The rules that keep stations from breaking each other:

- Wrap the whole file in `{ … }`. Names declared inside are private to it.
- Prefix every name that goes into a shared table with the station's id: DEF keys (`lidLift`), anchors
  (`lidTop`), extra views (`lidClose`), EMPH sets. The build stops when two stations use one name.
- The first argument of `finish`, `solid`, `glow`, `lineMat`, `blobShadow` is the material group: use the
  station's id. The chapter's emphasis lights that group and dims the others.
- Each frame: S goes back to DEF, the beat's director sets what the beat is about, E eases toward S, APPLY
  moves the parts from E. So a director sets every value that should differ from rest, including other
  stations' (the hose's pulse sets `S.caliperPress`). Keys without a RATE jump; with one they ease.
- Read S and E only inside DIRECT and APPLY functions; at the top of the block they are not filled yet.
- `floorGrid(y, w, d, step, cx, cz)` once, in scene-1.js.

Already declared by the engine (never declare them again; add to them): `DEF S E DIRECT APPLY RATE VIEWS
MARK EMPH DIMG DIM`, `SOURCES LOOPS CHAPTERS DEEP PARTS`, `setK grpK`. Made for you: `VIEWS.all` (the whole
model), `EMPH[id]` for every chapter, the click targets and marks, an empty director for a chapter without one.
Extra emphasis set: `EMPH.brake = ['caliper', 'rotor'];` (groups lit together).

## The parts kit

Geometry (`T` is THREE, `V(x, y, z)` a point):
- `mesh(geo, mat, x, y, z, parent)`, `group(x, y, z, parent)`, `box(w, h, d, mat, x, y, z, parent)`
- `roundBoxGeo(w, h, d, r)` bodies, plates, blocks: use it instead of a raw box
- `alignGeo(geo, at, axis)` turns a y-axis geometry (cylinder, cone, lathe) to `axis`, moves it to `at`
- `strutGeo(a, b, r, sides)` a rod from a to b; `tubeGeo(pts, r, seg, sides)` a smooth tube through points
- `pipeGeo(pts, r, bend, sides)` rigid pipework: straight runs between the points, joined by round bends of
  radius `bend` (default 3 r); for a hose that sags use tubeGeo; `latheGeo([[r, y], …], n)` a turned part (hub, nozzle)
- `torusGeo(r, t, at, axis)` a ring (flat in xz unless axis); `boltsGeo(r, n, size, at, axis)` a bolt circle
- `flangeGeo(r, R, t, n, at, axis)`; `new T.ExtrudeGeometry(shape, …)` for plates with holes (example scene-4)

Materials and details:
- `finish(grp, kind, o)`: white, graphite, dark, steel, aluminium, ceramic, granite, copper, gold, magnet,
  cable, accent, substrate, silicon, chrome, mirror, quartz (see-through). Pass `o` (e.g. `{ emissive: … }`)
  for a material of its own that you change in APPLY.
- `solid(grp, color, o)` any colour; `lineMat(grp, color, op)`; `glow(grp, color, op)` light (fluid lit up,
  heat, a pulse). `op` is its full opacity, 0.8–0.95, never 0: a beat fades it in and out with
  `setK(mat, E.x)` in APPLY (k 0 hides it, 1 shows it). A material made with opacity 0 stops the build.
  Glow suits thin things (a pipe's core, a ring, dots, arrows). To show a hot or lit volume, give a solid
  part an emissive colour and set its `emissiveIntensity` in APPLY (example scene-4.js, the rotor's heat):
  a glow over a large surface washes out to white.
- `edges(geo, lineMat(…), x, y, z, parent, 25)` outlines a see-through body: draw it on every quartz part
- `blobShadow(grp, x, y, z, rx, rz)` under everything that stands on the floor
- `person(grp, x, y, z, h, rotY)` for scale; `ledDot(grp, color, x, y, z, parent, size)`

Motion helpers: `sstep(a, b, x)`, `clamp(x, a, b)`, `frac(x)`, `hash(a, b, c)` (0…1), `g.time` (seconds),
`pathOf(pts)` → `path.at(u, out)` (u 0…1 along it), `flowAlong(grp, path, n, { r, color })` → `.update(u, k)`
(dots moving along a path), `inst(geo, mat, n)` + `putInst(m, i, x, y, z, sx, rotY, sz, sy)` for many copies.

## Modelling: what makes it look made

- A part is a body, how it is held (stand, post, clamp, bolts), its joints (fittings, seals, pins) and a
  finish that says its material. Every station stands on the floor on something, with a blobShadow.
- Real proportions: pick 1 unit = N mm in notes.md. Enlarge only what the story must show, and say so in the
  chapter's `note` and in about.html.
- When the story is inside a housing, draw the housing in quartz with edges, and keep anything opaque out of
  the line between the camera and the inside.
- One meaning per colour on the whole page (example: amber fluid, gold force, orange heat).
- Round parts: 32–48 segments. Thin motion cues (arms, arrows): glow struts of r ≥ 0.06, not 1 px lines.

## Views and anchors

`VIEWS.key = [target, theta, phi, w, h, dock]`. The camera sits at target + r·(cos φ·sin θ, sin φ,
cos φ·cos θ): θ 0 looks from the front (+z), θ π/2 from +x, −π/2 from −x; φ is the height (0.2–0.5 usual,
above 1 looks down). `w × h` is the world size that must fit the room beside the note. `dock`: the side
the note stands on, `'e'` mostly.

- Every chapter needs `VIEWS[id]`. A beat that needs another angle names an extra view (`view: 'hoseWide'`).
- Put the anchor on the part the sentence names, on its side facing the note, at mid-height. Anchors on top
  edges push the note above the model and shrink it.
- The build warns when a note's anchor is off screen in its view, or far outside what the view frames.

## Close-ups: draw.js (optional)

```js
Object.assign(C, { fluid: '#D99A2B' });                    // colours with the model's meanings
const DRAW = {
  pascal(p, L) {                                           // 300 × 170, every frame; L.st: the beat clock
    const k = ent(L, 0.8, 0.6);                            // 0 → 1 from 0.8 s over 0.6 s
    p.rect(80, 52, 140, 84, 'rgba(217,154,43,0.32)', C.fluid, 8);
    p.arrow(84, 70, 62, 70, C.force, 2, 6);
    p.text('모든 벽에 같은 압력', 150, 99, { align: 'center', size: 11.5, w: 700, color: C.white, alpha: k });
  }
};
```

Pen: `text(s, x, y, { align, size ≥ 10.5, w, color, alpha })`, `line(pts, color, w, dash, a)`,
`arrow(x1, y1, x2, y2, color, w, head)`, `dot(x, y, r, color, a)`, `ring(x, y, r, color, w, a)`,
`rect(x, y, w, h, fill, stroke, radius)`, `poly(pts, fill, stroke, a)`, `fade(a)`. Colours: `C.text`,
`C.mute`, `C.white`, `C.acc`. Use a close-up for what the model cannot show: a ratio, a law, a graph.

## Build messages

| message | fix |
| --- | --- |
| `X has already been declared` | a shared table declared again, or a file not wrapped in `{ }` |
| `unknown anchor X` | no `anc('X', …)` or `ancFn('X', …)` in any scene file: spelling |
| `unknown view X` / `unknown emphasis set X` | add `VIEWS.X = […]` / `EMPH.X = […]` to the station |
| `unknown close-up X` / `unknown source X` | add `DRAW.X` in draw.js / `SOURCES.X` in page.js |
| `anchor "pad" is set in scene-2.js and again in scene-3.js` | rename one with its station's prefix |
| `… scene-2.js:19: …` | the error is at that line, when the beat plays |
| `S.x is NaN` / `a position … is not a number` | a DEF key is misspelt or missing |
| `the scene check ran for over a minute` | a loop without end in a director or APPLY |
| `… off the screen in view …` | aim the view at the part, or move the anchor onto it |
| `the same picture as the beat before` | give the beat its own `ph` (and a director branch) |

`--probe a,b` prints E.a and E.b at 0.6, 2.5 and 6 s of every beat: check that a motion does what the
sentence says without a browser.
