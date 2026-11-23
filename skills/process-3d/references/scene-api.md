# Scene format reference

A scene is a folder of `.js` files. The build reads them in file-name order. `00-world.js` calls `P3D.world({...})` once. Every other file calls `P3D.stage({...})` once. Nothing else is needed: no imports, no HTML, no `document`.

All files share one scope. A `const` or `function` defined in `00-world.js` can be used in the later files; do not declare the same `const` name in two files.

Contents: [Coordinates](#coordinates) · [World](#world) · [Objects](#objects) · [Placing objects](#placing-objects) · [Stages and cues](#stages-and-cues) · [Camera](#camera) · [Actions](#actions) · [Labels, readouts, figure](#labels-readouts-figure) · [Options](#options) · [Layer panel](#layer-panel) · [Limits](#limits) · [Common errors](#common-errors)

## Coordinates

- `x` = right, `y` = up, `z` = toward the viewer. The floor is `y = 0`. Angles are degrees.
- Units are arbitrary. Make the whole scene **50–300 units** across and the smallest part you want seen **at least 0.5 units**. If reality is a 300 mm wafer with a 100 nm film, draw the wafer 100 units wide and the film 1 unit thick, and state the real values in text.
- `position` is the **bottom centre** of the object: `position: [0, 0, 0]` stands it on the floor at the origin. This holds whatever the `axis`: a cylinder lying along x still rests on its lowest line.

## World

```js
P3D.world({
  title: "Page title",                 // required
  subtitle: "Shown next to the title",
  lang: "en",                          // "en" | "ko" — language of buttons and menus
  theme: "dark",                       // "dark" (default) | "light"
  scaleNote: "What is enlarged or simplified",   // always visible above the model
  about: "One paragraph for the Help dialog",
  floor: true,                         // false hides the floor grid
  objects: [ /* things that stay for all stages: the workpiece, a machine used throughout */ ],
  options: [ /* see Options */ ],
  structure: { /* see Layer panel */ },
  sources: [{ label: "Title", url: "https://..." }, { label: "spec.pdf p.4", path: "docs/spec.pdf" }],
});
```

In `sources`, `url` becomes a link. `path` is shown as plain text for the reader, so write it the way the user would recognise the file (relative to the folder they gave you).

## Objects

Every object needs a unique `id` (letters, digits, `_`, `-`; start with a letter) and a `type`.

### Fields every object accepts

| Field | Meaning | Default |
| --- | --- | --- |
| `label` | Name shown on hover and by `labels` | none |
| `info` | Second line on hover: real dimension, material, role | none |
| `color` | Hex `"#88aacc"` or a name from the list below | `"steel"` |
| `opacity` | 0–1. Below 1 the object is see-through | 1 |
| `visible` | `false` = starts hidden; reveal with `show` | true |
| `material` | `"matte"`, `"metal"`, `"glass"`, `"liquid"`, `"plastic"`, `"glow"` | `"matte"` |
| `position` | `[x, y, z]` of the bottom centre | `[0, 0, 0]` |
| `place` | Put it relative to another object (see below). Use instead of `position` | — |
| `anchor` | Which point `position` refers to: `"bottom"`, `"center"`, `"top"`, `"left"`, `"right"`, `"front"`, `"back"` | `"bottom"` |
| `rotation` | `[rx, ry, rz]` degrees, turns about the object's centre | `[0, 0, 0]` |
| `pivot` | Point the rotation turns about: same names as `anchor` (a hinge: `"left"`) | `"center"` |
| `scale` | Number or `[sx, sy, sz]` | 1 |
| `grow` | 0–1 share of the full height. 0 = flat, not drawn | 1 |
| `growAxis` | Direction it grows: `"y"`, `"-y"`, `"x"`, `"-x"`, `"z"`, `"-z"` | `"y"` |
| `cut` | Cutaway: remove one side. `"front"`, `"back"`, `"left"`, `"right"`, `"top"`, `"bottom"`, or two joined (`"front-right"` removes that quarter). It cuts this object (for a group: all its children) and nothing else | none |
| `glow` | 0–1 self-light | 0 |
| `edges` | `false` hides outline lines | true |
| `parent` | id of an object this one moves and turns with | none |
| `when` | Exists only for some option choices (see Options) | — |

Colour names: `steel darksteel aluminum iron copper brass gold silver titanium chrome silicon glass quartz ceramic rubber plastic graphite wood concrete paper water oil resist polymer oxide nitride metal solder pcb fabric plasma electron ion laser uv euv light xray hot warm cold steam gas smoke fire red orange amber yellow lime green teal cyan blue indigo violet purple magenta pink brown white lightgray gray darkgray black accent good bad`

### Solid shapes

| `type` | Required | Optional | Notes |
| --- | --- | --- | --- |
| `box` | `size: [x, y, z]` | | width, height, depth |
| `cylinder` | `radius`, `height` | `radiusTop`, `axis` | `axis: "x"` lays it along x. `radiusTop` makes a taper |
| `cone` | `radius`, `height` | `axis` | point at the +axis end; `rotation: [180, 0, 0]` points it down |
| `tube` | `radius`, `height` | `innerRadius` or `wall`, `axis` | hollow cylinder: pipes, chambers, cups, rings |
| `sphere` | `radius` | | |
| `torus` | `radius`, `tube` | `axis` | ring; `tube` is the thickness radius |
| `extrude` | `shape: [[a, b], ...]`, `height` | `axis` | outline pushed out into a solid. `axis: "y"`: shape is `[x, z]` seen from above. `axis: "z"`: shape is `[x, y]` seen from the front |
| `lathe` | `profile: [[r, y], ...]` | `axis` | outline spun round an axis: nozzles, funnels, lenses, bottles. End the profile where it started to get a hollow shell |
| `pipe` | `points: [[x, y, z], ...]`, `radius` | `smooth: true` | round tube along a path |
| `coil` | `radius`, `height`, `turns` | `tube`, `axis` | spring, screw flight, heating coil |

For `extrude`, `lathe` and `pipe` the coordinates in `shape` / `profile` / `points` are measured from `position`.

### Effects

| `type` | Required | Optional | Notes |
| --- | --- | --- | --- |
| `particles` | `from`, `to` | `count` (60), `size`, `speed`, `spread`, `spreadTo`, `arc`, `via: [[x,y,z], ...]` | Stream of dots: spray, droplets, ions, vapour, powder, coolant. **Off until an `emit` action.** `spread` is the radius at the start, `spreadTo` at the end; each may be `[x, y, z]` half-sizes for a rectangular area |
| `beam` | `from`, `to` | `radius`, `radiusTo` | Glowing ray: light, laser, electron or ion beam. **Off until a `beam` action** |
| `arrow` | `from`, `to` | `radius` | Solid arrow for a force, flow or direction. Visible by default; give `reach: 0` to start hidden |
| `point` | | `radius` | Invisible helper. Move it and aim a beam or the camera at it |

`from` and `to` are either `[x, y, z]` or an object reference: `"nozzle"` (its centre) or `"nozzle.bottom"`, `"wafer.top"`, `.left`, `.right`, `.front`, `.back`. A reference follows the object when it moves.

### Groups and generators

```js
// group: parts that move and turn together. Children are positioned from the group's own position.
{ id: "arm", type: "group", position: [0, 30, 0], children: [
    { id: "head", type: "box", size: [8, 4, 8], position: [0, 0, 0], color: "steel" },
    { id: "tip", type: "cone", radius: 2, height: 5, rotation: [180, 0, 0], position: [0, -5, 0], color: "darksteel" },
] }

// stack: films lying on each other, bottom to top. A layer with grow: 0 is not there yet;
// when a lower layer grows, the layers above rise with it.
{ id: "films", type: "stack", size: [60, 60], place: { on: "substrate" }, layers: [
    { id: "oxide", thickness: 1, color: "oxide", label: "Oxide" },
    { id: "metal", thickness: 1.5, color: "copper", label: "Metal", grow: 0 },
] }                                     // use radius: 50 instead of size for round films

// pattern: a film divided into parallel strips, for selective removal or exposure.
//   <id>.keep = the lines     <id>.open = the spaces between them
{ id: "resist", type: "pattern", size: [60, 60], thickness: 1.2, count: 6, duty: 0.5, axis: "z",
  place: { on: "films" }, color: "resist", edges: false }
// later:  { shrink: "resist.open" }  removes the spaces and leaves the lines standing.
// Single strips are "resist.keep.0", "resist.open.3", ... (use them as camera focus for a close-up).

// repeat: copies of one item. Children are "<id>.0", "<id>.1", ...
{ id: "pins", type: "repeat", count: 4, step: [10, 0, 0],
  item: { type: "cylinder", radius: 1, height: 12, position: [-15, 0, 0], color: "steel" } }
// count: [nx, ny, nz] makes a grid with step [dx, dy, dz].
```

Fields that pass from a group to its children: `opacity`, `grow`, `glow`, `cut`. A group cannot have a `scale` field of its own; an action that sets `scale` on a group scales each solid inside it about that solid's own base.

A group turns about the centre of its contents. Set `pivot: [x, y, z]` (measured from the group's `position`) to turn it about another point.

Children of a group, layers of a stack and generated strips are ordinary objects: use their ids as an action target, a camera `focus`, an `anchor` or a label.

## Placing objects

Prefer `place` to arithmetic. It uses the other object's size, so parts touch exactly.

```js
place: { on: "table" }                       // stands on top of it, centred
place: { above: "wafer", gap: 12 }           // 12 units of air above it
place: { under: "wafer" }                    // directly beneath, touching
place: { right: "tank", gap: 5 }             // beside it on the +x side, standing on the same level
place: { left: "tank", gap: 5 }   place: { front: "tank" }   place: { behind: "tank" }
place: { inside: "chamber" }                 // centre on centre
place: { on: "table", offset: [10, 0, -5] }  // then shift by [dx, dy, dz]
```

`place` uses the full size of the other object even when its `grow` is 0.

To lay a cylinder on its side use `axis: "x"`, not `rotation`. To attach an object to a moving one, either put both in a `group` or give it `parent: "id"`.

## Stages and cues

```js
P3D.stage({
  id: "coat",                 // required, unique
  group: "Lithography",       // heading in the stage list
  title: "Spin coating",      // required
  summary: "One sentence shown under the title.",
  objects: [ /* equipment that exists only during this stage */ ],
  cues: [ /* 1–4 cues, see below */ ],
  notes: "Longer background, shown in the notes dialog.",     // or [{ heading, text }, ...]
  sources: [{ label: "…", url: "https://…" }],
  caveats: ["What is simplified, enlarged or assumed."],
});
```

A **cue** is one scene with its explanation. Playback stops at the end of each cue and waits for the viewer. The state at the end of a stage is the start of the next: what you grow, move or hide stays that way.

```js
{
  title: "Short noun phrase naming what is on screen",   // required
  text: "One to three sentences.",                        // required. May contain <sub> <sup> <b> <i> <br>
  camera: { focus: ["nozzle", "wafer"], view: "iso", zoom: 1 },
  anchor: "nozzle.bottom",          // where the line from the explanation card points (default: first focus object)
  labels: ["nozzle", { on: "wafer", text: "300 mm wafer" }],
  actions: [ /* see Actions */ ],
  readouts: [{ label: "Speed", from: 0, to: 3000, unit: "rpm", start: 1, duration: 3 }],
  duration: 8,                      // optional. Normally leave it out: the cue lasts as long as its actions
}
```

## Camera

You name what to look at. The engine works out the position and distance.

| Field | Meaning | Default |
| --- | --- | --- |
| `focus` | Object id or list of ids to frame | everything in this stage |
| `view` | Direction to look from | `"iso"` |
| `zoom` | 1 = the focus fills the view. 2 = twice as close. 0.7 = leaves room around it | 1 |
| `follow` | `true` keeps tracking the focus while it moves | false |
| `move` | Seconds the camera takes to travel to this shot | 1.4 |

Views: `"iso"` (from front-right above), `"iso-left"`, `"iso-back"`, `"top"`, `"front"`, `"back"`, `"right"`, `"left"`, `"low"` (nearly level), `"high"` (steep from above), `"iso-below"` and `"bottom"` (from underneath), or exact angles `{ yaw: 20, pitch: 15 }` (`yaw` 0 = from the front, 90 = from the right; `pitch` 0 = level, 90 = straight down, negative = from below).

- **Wide shot:** `focus` lists the outermost objects of the station.
- **Close-up:** `focus` names the one or two small objects where the action happens. A single strip, a nozzle tip, a gap. To get closer, focus on a smaller object rather than raising `zoom`: above about 2 the focus objects start to leave the frame.
- **Underside:** when the action is beneath something (the solder side of a board, a wafer held face down), use `view: "iso-below"`.
- The camera frames where the focus objects are during the whole cue, so an object that travels stays in view.
- `cut: "front"` opens toward `"front"` and `"iso"` views. A `"back"` view of a front cut shows only the outside.
- Two shots in one cue (travel during the action): `camera: [{ focus: "gun", view: "iso" }, { at: 3, focus: "target", zoom: 1.5 }]`. `at` is seconds into the cue.

## Actions

Actions run inside a cue. `start` (default 0) and `duration` are seconds; `start: 0` is the moment the camera has arrived. Several actions may overlap.

| Action | Effect | Stays afterwards? |
| --- | --- | --- |
| `{ show: "id" }` | Fade in. `to: 0.4` fades to that opacity | yes |
| `{ hide: "id" }` | Fade out | yes |
| `{ grow: "id" }` | `grow` to 1: deposit, fill, build up. `to: 0.5` stops at half the full height | yes |
| `{ shrink: "id" }` | `grow` to 0: etch, dissolve, drain. `to: 0.3` ends at 30 % of the full height | yes |
| `{ move: "id", by: [dx, dy, dz] }` | Shift by an amount | yes |
| `{ move: "id", to: [x, y, z] }` | Go to a position | yes |
| `{ move: "id", place: { on: "chuck" } }` | Go to a placement | yes |
| `{ move: "id", path: [[x, y, z], ...] }` | Travel through the points once and stop at the last one. For back-and-forth, list the points there and back | yes |
| `{ rotate: "id", by: [rx, ry, rz] }` | Turn by degrees (`to:` for absolute) | yes |
| `{ spin: "id", turns: 5, axis: "y" }` | Whole turns about its own centre | yes |
| `{ emit: "particlesId" }` | Particles on during the action | no |
| `{ beam: "beamId" }` | Beam (or arrow) on during the action | no |
| `{ pulse: "id" }` | Glow to draw attention during the action | no |
| `{ target: "id", to: { color: "hot", opacity: 0.5, scale: [1, 2, 1], glow: 0.6 } }` | Change any properties | yes |
| `{ target: "id", during: { glow: 1 } }` | Change only for the action's time, then return | no |

- The first value may be a list: `{ spin: ["chuck", "wafer"], turns: 4 }`. Objects that must move together need the same action (or one `group`).
- Every action accepts `start`, `duration`, `ease` (`"inOut"` default, `"linear"`, `"in"`, `"out"`) and `when`.
- Properties for `to` / `by` / `during`: `position`, `rotation`, `scale`, `opacity`, `grow`, `glow`, `color` (not in `by`), `cutAmount` (0 = closed, 1 = cut open), `rate` (particles), `reach` (beam).
- `grow` and its `to:` value are always a share of the object's **full** height, not of its current height.
- A scan: make a `point`, aim the beam at it (`to: "spot"`), and `{ move: "spot", path: P3D.zigzag([0, 12, 0], 40, 30, 5) }`.
- Typical timing: 2–5 s per action, 5–12 s per cue.

## Labels, readouts, figure

- `labels` shows name tags during a cue. `"id"` uses the object's `label`; `{ on: "id", text: "…" }` sets the text. At most 5 per cue. Label things the text mentions. A label can sit on any object, including an `arrow`, a `point` or particles, so `{ on: "gapArrow", text: "gap 1 mm" }` makes a dimension callout.
- `readouts` shows numbers on the explanation card: `{ label, from, to, unit, decimals, start, duration }` counts between two values; `{ label, value: "Cl₂ / He" }` shows fixed text. Use real values here, since the drawing is not to scale.
- `figure: "<svg viewBox='0 0 200 80'>…</svg>"` puts a small 2D diagram on the card. Use it only when a graph or cross-section explains something the 3D view cannot.

## Options

An option lets the viewer switch a condition (material, recipe, variant). Everything else can depend on it.

```js
// in P3D.world
options: [{ id: "tone", label: "Resist tone", default: "positive", help: "Which part dissolves.",
            choices: [{ id: "positive", label: "Positive" }, { id: "negative", label: "Negative" }] }],

// anywhere: an object, action, cue or stage that exists only for some choices
{ shrink: "resist.open", when: { tone: "positive" } },
{ shrink: "resist.keep", when: { tone: "negative" } },

// any value may be a function of the options
text: (o) => o.tone === "positive" ? "Exposed resist dissolves." : "Unexposed resist dissolves.",
```

Use an option only when the user asked to compare variants. Each option doubles what you must get right.

## Layer panel

For layered structures, list the layers so the viewer sees real thicknesses next to the enlarged drawing:

```js
structure: { title: "Layer stack", layers: [             // bottom to top
  { object: "substrate", name: "Quartz substrate", text: "6.35 mm" },
  { object: "resist", name: "Photoresist", text: "500 nm" },
] },
```

A layer appears in the panel while its object is visible and its `grow` is above 0. `object` may be any object id, including one layer of a `stack`.

## Limits

- Keep one scene under about 300 objects; a `repeat` or `pattern` counts each copy.
- 1–4 cues per stage, each 5–20 s. Cue text under about 300 characters.
- The files are plain JavaScript data. You may use `const`, loops and helper functions to compute values; `P3D.range(n, i => …)` makes a list, `P3D.zigzag(center, width, depth, rows)` and `P3D.circle(center, radius, count)` make paths.

## Common errors

| Message | Cause and fix |
| --- | --- |
| `JavaScript syntax error` | Missing comma, bracket or quote near the line shown. Fix this first; other errors only appear afterwards |
| `unknown target "x"` / `refers to unknown object` | The id is misspelled or the object is defined in another stage's `objects` (those exist only in their own stage). Move it to `P3D.world` if several stages need it |
| `Duplicate id` | Two objects share an id, including across stage files. Rename one |
| `Give either position or place` | Remove one of the two |
| `Placement loop` | A is placed on B and B on A. Give one of them a `position` |
| `emit needs a particles object` / `beam needs a beam or arrow` | The verb does not match the object type |
| `scale is not supported on a group` | Scale the children, or animate `grow` |
| `camera focus "x" is never visible` | It is hidden (`opacity` 0, `grow` 0, `visible: false`), belongs to another stage, or is off screen. Show it first or focus elsewhere |
| `camera focus "x" is N% hidden behind "y"` | Give `y` `cut: "front"` or `opacity: 0.25`, or pick a view from the open side (`"iso-below"` when `x` is underneath `y`) |
| `the particles "x" are N% hidden … while switched on` | Same fixes: the spray or flow runs where the viewer cannot see it |
| `color cannot be used inside by` | Put the colour in `to: {}` (it stays) or `during: {}` (it returns afterwards) |
| `the action on "x" happens outside the camera frame` | Add `"x"` to `camera.focus` |
| `is too small to notice` / `too small to see` / `fills only N% of the view` | Make the object larger, or add a close-up cue with `focus` on that object alone |
| `the camera never changes across its cues` | Give one cue a different `focus` or a `zoom` above 1.3 |
| `"a" and "b" occupy the same space` | Two solids overlap. Fix a `position`, or use `place` |
