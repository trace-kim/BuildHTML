# Scene: the machinery of the model

How a frame runs, the kit, the patterns that turn a storyboard row into code, states, views and anchors.
What the model should look like, its parts and finishes, is in `references/modeling.md`.
`examples/pellicle/scene-1.js … scene-3.js`, `direct.js`, `apply.js` and `views.js` are the reference
implementation of everything here; the scaffold's `scene.js` shows each kit builder in a few lines.

## 1. How a frame runs

1. The story tells the scene the beat: its director and phase, emphasis set, view.
2. `resetS()` puts every value of `S` back to `DEF` (the model at rest).
3. `DIRECT[dir](ph, st, ct)` writes what this beat changes into `S` (on the intro and in 자유 탐색,
   `DIRECT.idle(time)`).
4. `apply(dt, all)` writes `S` into the meshes.
5. The engine eases every registered material toward its emphasis: groups in `EMPH[the beat's emph]` stay
   bright, the others fade to `DIM` (or `DIMG[group]`), times the material's `userData.k`.
6. The camera eases toward the beat's view; the story places the note, its leader and the labels.

So: **a director decides, `apply` draws.** A director writes only what its beat is about, as functions of
the beat clock; `apply` never decides what to show. Anything that plays over the beat is a function of `st`;
anything that never stops (a flow, a rotation) is a function of `g.time`.

## 2. The kit

Everything below is in scope in `scene*.js`, `direct.js`, `apply.js` and `views.js` (they run inside one
function, after `assets/engine/kit.js`).

**Stage and maths.** `T` (three.js r149), `scene`, `camera`, `g` (`g.time`, `g.st` beat clock, `g.ct` chapter
clock, `g.sel`, `g.dir`, `g.ph`, `g.pb`, `g.calm` reduced motion), `V(x, y, z)`, `clamp`, `lerp`, `ease`,
`sstep(a, b, x)` (0 before a, 1 after b, smooth between), `hash(a, b, c)` (a fixed pseudo-random number, so
the picture is the same on every load), `tmpV`, `tmpC`, `dummy`.

**Materials.** Every factory takes a group name first and registers the material for fading. Bodies take
`finish(grp, kind)` (`references/modeling.md` section 3); the factories below are for what a finish is not.

| factory | use it for |
| --- | --- |
| `finish(grp, kind, opts)` | every body: steel, aluminium, graphite, dark, white, ceramic, granite, copper, gold, magnet, cable, accent, silicon, substrate, chrome, mirror, quartz |
| `solid(grp, color, opts)` | lit, opaque bodies. Metals: `{ metalness: 0.6–0.9, roughness: 0.2–0.4 }` |
| `glass(grp, color, opacity, opts)` | see-through bodies whose inside matters; always with `edges()` |
| `flat(grp, color, opacity)` | unlit: diagram marks, section faces |
| `basic(grp, { map, color, … })` | unlit with a texture |
| `glow(grp, color, opacity)` | additive: light, halos, highlights only |
| `beamMat(grp, opacity)` | additive with brightness in the vertex colours (`slabGeo`): beams that fade |
| `lineMat(grp, color, opacity)`, `dashMat(grp, color, opacity, dash)` | outlines, links, projection lines |
| `reg(material, grp)` | a material you made yourself (a physical material, one with a map) |
| `canvasTex(w, h, paint)` | a texture painted with a 2D canvas: patterns, images, dials, print |
| `textTex(text, sub, accent)` | a framed tile with a word, for things that are names or values |

Show or hide a material with `material.userData.k` (0 hidden … 1 its own opacity). Never set `.opacity` or
`.visible` of a registered material: the engine owns them. `grpF(group)` tells how present a group is now.

**Placing.** `mesh(geo, mat, x, y, z, parent)`, `box(w, h, d, mat, x, y, z, parent)`,
`edges(geo, lineMaterial, x, y, z, parent, angle)` (the outline of any geometry; angle 25 for rounded
bodies), `edgeBox(…)`,
`group(x, y, z, parent)`, `add(object, parent)`.

**Geometry.** `flatGeo(geo)` (lay an xy shape on the floor plane), `discGeo(r)`, `ringGeo(r0, r1)`,
`circlePts(r, n)`, `rectPts(x0, z0, x1, z1, y)`, `frameGeo(w, d, wall, h)` (a rectangular ring),
`latheGeo([[r, y], …])` (a turned body: give walls thickness and a rim), `tubeGeo(points, r | (f) => r)`
(pipes, cables, handles; a function tapers it), `mergeGeos([…])`,
`slabGeo(a, b, width, thickness, color, bright(f))` with `fadeEnds(f, in, out)` (a beam as a volume of
light), `coneGeo(r, h)` (an open cone of light).

**Parts** (`references/modeling.md` section 3 says when to use each): `strutGeo`, `pipeGeo`, `flangeGeo`,
`torusGeo`, `boltsGeo`, `bellowsGeo`, `roundBoxGeo`, `alignGeo`, `cabinet`, `screenPanel`, `ledDot`,
`flowAlong`.

**Many of a thing.** `inst(geo, mat, n)` + `putInst(m, i, x, y, z, sx, rotY, sz, sy)` and `m.setColorAt(i, c)`
(dots, grains, cells, tiles: hundreds for one draw call); `arrowSet(n, mat, width, head)` + `putArrow(A, i, x,
y, z, dx, dz)` + `colArrow` + `doneArrows` (a field of arrows on a plane).

**Lines.** `staticLine(points, mat, parent, closed)`, `staticSegs(pairs, mat)`, `liveLine(n, mat)` +
`setPts(line, points)` for a line `apply` redraws, `pathOf(points)` → `.at(u)` to move things along a path.

**Staging.** `floorGrid(y, w, d, step)`, `blobShadow(grp, x, y, z, rx, rz)` (a soft shadow under a part),
`housing(grp, geo, x, y, z)` (a module's cover as glass with edges, so the inside shows),
`person(grp, x, y, z, height)` (a standing figure for scale),
`callout(grp, from, to, w, h)` (a ring on the model and dashed lines to an enlarged block at `to`),
`follow(E, RATE, dt, all)` (an eased copy of `S`).

**Wiring.** `anc(key, point, object?)`, `ancFn(key, () => point | null)`, `ancEach(stem, n, fn)`;
`proxy(place, x, y, z, w, h, d, when?)`; `HOOK.covers(viewKey)`, `HOOK.pre(dir)`, `HOOK.post()`,
`HOOK.fade(ud, target, on)`, `HOOK.live()`.

Outside the scene (`draw.js`, `labels.js`): the pen `p` (see the scaffold's `draw.js`), `C` (neutral
colours; add yours with `Object.assign(C, {…})`), `FONT`, `LW` × `LH` = 300 × 170, `ent(L, t0, d)`, `frac`,
`clamp01`, `smooth`, `mixPt`.

## 3. From a storyboard row to code

What the "model shows" column says, the pattern that shows it, and where it already works. `ex` is
`examples/pellicle/`; read the named section before writing your own.

| the model shows | pattern | working code |
| --- | --- | --- |
| an assembly comes apart into its parts | a group per part; a table of resting heights and a table of lifts; one state value 0 … 1 spreads them | `ex/scene-1.js` "the DUV pellicle" (`dParts`, `dRest`, `dLift`); the first lines of `ex/apply.js`; `duv.explode` in `ex/direct.js` |
| the part being named lights up | a state names the part; `apply` pulses that material's emissive colour | `hiOn` in `ex/apply.js`; `S.dHi = 'frame'` in `ex/direct.js` |
| something arrives, then its consequence appears | two `sstep` windows on the beat clock, one after the other; a `LOOPS` entry so it replays | `principle.fall2` in `ex/direct.js` (a particle falls, then its light cone shows) |
| a cover comes down, or lifts off and returns | a group's height from a state; the group's materials hidden while it is away (`grpK`) | `S.dPel`, `S.eOff` in `ex/apply.js` and `ex/direct.js` (`euv.off` cycles) |
| light passes and comes out weaker | a `slabGeo` beam whose brightness profile drops at the absorber; its strengths as values along it | `ex/scene-2.js` "the EUV light"; `pass` in `ex/labels.js` |
| heat builds up | one heat value drives an emissive colour (dull red to amber, never white) and its strength | `heatCol`, `heatK` in `ex/apply.js`; `euvNeed.heat` in `ex/direct.js` |
| many small things appear one after another | one `InstancedMesh`; each instance has its own `sstep` window on a single state | the haze crystals in `ex/apply.js` |
| things drift, flow or circulate | instanced dots placed each frame from `g.time` and a per-dot phase; along a route with `pathOf` | the air and hydrogen dots in `ex/apply.js`; the pipe in `assets/scaffold/scene.js` and `apply.js` |
| a surface bends or bulges | keep a copy of the geometry's positions; rewrite them from a state when it changes | the membrane's bulge in `ex/apply.js` (`memBase`) |
| the same part in another material or generation | one material whose colour, roughness and opacity are swapped by a state | `MEM_LOOK` in `ex/scene-2.js` and `ex/apply.js` |
| a spot is shown magnified | the sample as its own group floating above, `callout()` from the spot, `DIMG` 0 so it leaves when not in use | `ex/scene-3.js` "magnified samples"; the last station of the scaffold |
| a row of alternatives is compared | a tile and a column per alternative; a bit mask in the state lights the ones a beat is about; values under each | `ex/scene-3.js` "the bench"; `bench` in `ex/direct.js` and `ex/labels.js` |
| a number changes with the model | a `DATA` function that reads the live state and formats the label | `heatN` in `ex/labels.js` |
| a graph or table builds up over several beats | one `DRAW` function; the beat's `pb` picks the stage; `ent()` brings parts in as they are read | `film`, `edge`, `specs` in `ex/draw.js` |
| a field of directions or offsets | `arrowSet` on a plane, lengths and colours from the state | the fourth station of the scaffold |
| a module whose inside matters | `housing()` (glass with edges) around the parts; or a cover that a state lifts away | the scaffold's pipe; the pellicle lifted off its mask (`S.dPel`) in `ex` |
| how big it is | `person()` beside it | the scaffold |
| things that are names (tokens, files, messages) | a tile per thing with its word on it; tiles appear, light and move | `examples/transformer/scene.js` "1. sentence and token tiles"; the scaffold's last station |
| a list of numbers | a row of cells, one `InstancedMesh`, each cell's colour from a value function | `examples/transformer/scene.js` "3. the vectors and their lanes" (`val`, `placeVecs`) |
| shares or probabilities | bars on a base, heights from the state, names and values over them from a `DATA` function | `examples/transformer/scene.js` "6. output layer"; `bars` in its `labels.js` |
| what refers to what, and how strongly | curves between the things, as thick as the value | `examples/transformer/scene.js` "5. attention" (`buildArcs`, `thick`) |
| a small network at work | a box with a row of neurons and wires; only the wires that carry something light | `examples/transformer/scene.js` "4. layers" and the MLP part of its `apply.js` |
| a value that follows from the others | computed after the director, every frame | `HOOK.post` at the end of `examples/transformer/direct.js` |

If a row needs something not in this table, look for the nearest reference picture in the gallery first: the
reference pages solved most cases with these few patterns, combined.

## 4. States and directors

- `DEF` lists every value a beat can change, with a comment, at the model's resting state (what the intro
  shows: everything assembled and running quietly). `S` is the live copy; `resetS()` restores it each frame.
- One director per chapter and per deep dive that needs its own; a phase per beat. Write each phase as a few
  lines of `sstep` windows on `st`:

  ```js
  } else if (ph === 'fall2') {
    S.p2 = sstep(0.3, 1.4, st);        // the particle falls onto the membrane
    S.cone2 = sstep(1.6, 2.4, st);     // then its light cone appears
  ```

- A phase whose motion is the point gets an entry in `LOOPS` (`'principle.fall2': 3.8`): it plays, rests and
  plays again, so a reader who read the sentence first still sees it.
- Things should travel, not jump, between beats: keep an eased copy (`follow(E, RATE, dt, all)` in `apply`)
  for positions and openings, and read `E` instead of `S` for those.
- Give the idle state a little life (`DIRECT.idle`): the intro is the first picture a reader sees.
- Respect `g.calm` (reduced motion): the engine plays loops once and cuts the camera; do not add motion that
  ignores it.

## 5. Views

`VIEWS[key] = [target, theta, phi, width, height, dock]` (the scaffold's `views.js` explains each).

- One view per thing a beat needs the reader to look at: the station, each of its parts up close, the
  detail, the comparison of two. A reference page has 25–35.
- **Tight.** `width` × `height` is what the subject spans on screen from that angle, with a small margin.
  The camera backs off until that box fits the room the note leaves, so a tight box makes the subject large
  and puts the note beside it. A loose box gives a small subject and a long leader.
- Choose the angle for the part: three-quarter (`phi` 0.5–0.6) for a station, low (`phi` 0.1–0.3) for
  heights and beams seen from the side, high (`phi` 0.8–0.9) for patterns on a surface. Thin horizontal
  things seen from nearly level do not read: use a section close-up instead.
- `dock` is the side of the subject where the note stands (`'e'` mostly). Put the beat's anchor on that side
  of the part. `HOOK.covers(key)` tells the story when the model continues above or left of a view's
  subject, so the note avoids covering it.
- `VIEWS.all` frames the whole model for the intro; `MARK[place]` is where each part's marker sits in
  자유 탐색.

## 6. Anchors, names and pick regions

- An anchor is a named 3D point: where a note's leader ends (`at`), where a name is pinned (`look`, `data`).
  Put it **on the edge of the part that faces the note**, not at the part's middle: the leader then ends at
  the part instead of crossing it. `ancFn` follows a moving thing (return `null` to hide it for a frame).
- Names (`look`) name what the sentence names; values (`data`) follow the state. Give each a side to sit on.
  A label that fits nowhere is hidden and the audit lists it. Numbered or parallel labels show all or none.
- `proxy(place, …)` is an invisible box round a part; a click on it opens that place's chapter. Give it a
  `when` so that a faded part lets the click through.

## 7. Names and errors

- All files share one script. Inside the scene do not declare again: `T BG STAGE renderer g scene camera V
  clamp lerp ease sstep hash tmpV tmpC dummy HOOK mats reg fadeMats grpF basic glow flat lineMat dashMat
  solid glass beamMat canvasTex textTex ANCH anc ancFn ancEach add mesh box edges edgeBox group flatGeo
  discGeo ringGeo circlePts rectPts mergeGeos frameGeo latheGeo tubeGeo slabGeo fadeEnds coneGeo inst
  putInst arrowSet putArrow colArrow doneArrows staticLine staticSegs liveLine setPts pathOf floorGrid
  blobShadow housing person callout follow FINISH finish alignGeo strutGeo pipeGeo torusGeo boltsGeo flangeGeo
  bellowsGeo roundBoxGeo ledDot cabinet screenPanel flowAlong pickList proxy hlBox camS tween shift step draw
  loop resize direct clock ptr ray`, nor any name that starts with `_`. Outside the scene (data, page, content, deep, draw, labels) avoid `$ mk C FONT LW LH pen ent frac
  clamp01 smooth mixPt SHOT state lm el ui H go render stage frame tick link rich ro init RATES RATE_KEY
  savedRate beatTime beatSec beatHold beatLoop plainText` and short generic names at the top level; prefix
  your helpers.
- The build reports a syntax error with its file and line, and unknown anchors, views, directors, emphasis
  sets, close-ups and value sets by beat. An error thrown while the scene is built shows on the page and in
  `shots.mjs --audit` with its message.
- `data.js`, `page.js`, `content.js` and `deep.js` are also evaluated on their own by the build: no `THREE`
  and no scene names in them.
