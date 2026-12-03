# Modeling: a model that reads as the real thing

1. The picture: archetype, stations, scales, colours
2. Parts sheets: what each station is made of
3. Building a station: body, support, connections, finish, surface, contact
4. Light, motion and insides
5. Checks for every station
6. What makes a model look wrong

The reference pages are judged first by their 3D model, and most pages that fall short do so here. The
weak pages were not short of meshes: one crude run had 355, against the pellicle page's 91. They fell short
because every part was a single generic body (a pot for a mirror vessel, a box for a cabinet, a disc for a
mirror) with nothing holding it, feeding it or joining it to the next part, each drawn in a colour of its own.
A finished part is the body **plus** its mount, its connections, its surface and its contact with the floor,
drawn in a few consistent finishes. The scaffold's `scene.js` shows every step below in working code.

## 1. The picture

Design the model as one picture of the whole subject in which every chapter has a place. Pick the archetype
the subject's path suggests (mixes are normal):

| archetype | when | reference |
| --- | --- | --- |
| a machine opened along its path | equipment, a plant, an optical or fluid system | EUV scanner: every module at its real place, housings as glass so the beam shows, a person for scale |
| stations on a floor | parts or generations compared side by side; a structure and its materials | `examples/pellicle`: two masks in front, a bench of films behind, magnified samples above their spots |
| lanes and layers | a network, an architecture, an algorithm with a regular structure | `examples/transformer`: a lane per token, a slab per layer, one sentence carried up to a bar chart |
| a stack of plates | a pipeline that transforms the same data step by step | a plate per step, the same field of features on each, changed by that step |
| a section through layers | a device, a material stack, a membrane | a cross-section magnified beside the place it comes from |

Then decide, and write into `brief.md` section 2:

- **Stations**: one per chapter that has a part, laid out so the overview is the subject's shape (flow left
  to right or bottom to top, whole and magnified pieces), with room between them.
- **Scales**: usually two or three (the whole, the part, what is too small to see). A jump in scale is a
  **magnified sample** floating above the spot it enlarges, tied to it by `callout()`, never small things
  silently drawn big.
- **Real and stretched**: plan sizes from the research; stretch only what would vanish (a 50 nm film, a gap,
  a particle) and say so in the chapter's note.
- **What moves**: the thing the reader follows (light, a particle, a token, a wafer) is visible as itself and
  changes at each station.
- **Colours by meaning**: one colour, one meaning, in the model, the close-ups and the labels (pellicle: DUV
  light sky blue, EUV violet, defects red, heat orange never white, hydrogen mint).
- **Abstract subjects** get bodies too: a token is a tile, a vector a row of cells coloured by value, a layer a
  slab, a probability a bar, a message a box travelling along a wire. Then run one concrete example through.

## 2. Parts sheets

Before any scene code, write a parts sheet for every station in `brief.md` section 2: the parts a person who
has seen the real thing would expect. `next.mjs` checks that every place has one with at least six parts;
the reference stations have ten to thirty. The facts come from `research.md` section 3 (what each part looks
like: cut-away drawings, patent figures, datasheets, photos).

For each part ask: what is it, how big, what is it made of, **what holds it** (legs, a mount, rails, a
frame), **what feeds it or joins it to the next part** (a pipe, a cable, a flange, a beam), and what does it do
in a beat. The EUV page's collector station, as a sheet:

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| collector mirror | ellipsoid, over 660 mm across, 150 mm deep | mirror | in a ceramic back shell | gathers the plasma's light to the focus |
| back shell | follows the mirror, 50 mm behind | ceramic | three steel struts to the vessel wall | holds and cools the mirror |
| cooling rings | three on the back | copper | on the shell | carry the heat away |
| hydrogen inlets | three pipes round the rim | steel | from the vessel wall | flush tin debris |
| debris obscuration | a 70 mm disc | graphite | three thin spokes | blocks the straight path to the focus |
| droplet generator | a tube about 1 m long with coils | steel, copper | on the vessel's side, aimed at the plasma | fires the tin drops |
| plasma cameras | four small cylinders | graphite | on the wall, aimed at the plasma | watch drops and plasma |
| vessel | turned shell | quartz with edges | on four legs on a floor frame | the cover, drawn see-through |

`examples/pellicle/brief.md` has a sheet for each of its stations.

## 3. Building a station

Build each part in this order. Each step is a line or two with the kit; skipping one is what makes a part look
like a placeholder.

1. **Body from numbers.** Real sizes in `data.js` (`const MW = 152 / 10; // mask width, 1 unit = 10 mm`), the
   right builder for the shape: turned → `latheGeo` (with a wall thickness and a rim), plate or block →
   `roundBoxGeo` (machined parts are never sharp boxes), ring-shaped → `frameGeo` / `torusGeo`, a profile →
   `new T.ExtrudeGeometry(shape)`.
2. **What holds it.** Legs (`strutGeo`), a mount, a base plate, rails and carriages, pedestals, clamps.
3. **What feeds it and joins it.** A flange at every joint (`flangeGeo`), ports with pipes (`pipeGeo`), cables
   to a cabinet (`tubeGeo`), a bellows where things move (`bellowsGeo`).
4. **Finish.** `finish(grp, kind)` for every body; one kind per material across the model. Never invent a
   colour per mesh.
5. **Surface.** What the part carries: a pattern, a scale, print, a display (`canvasTex`, `screenPanel`); on
   equipment, status lights (`ledDot`), panel seams (`cabinet`), bolt heads (`boltsGeo`).
6. **Contact.** On the floor or on its support, with `blobShadow` under it. Nothing floats except a magnified
   sample tied by a call-out.
7. **Edges.** Glass and dark bodies get `edges(geo, lineMat(…), …, 25)`, or they dissolve into the background.

**Finishes** (`finish(grp, kind)`; a variant: `finish(grp, kind, { color: … })`):

| kind | for | kind | for |
| --- | --- | --- | --- |
| `steel` | machined metal, flanges, rods, bolts | `copper` | coils, conductors, RF rings |
| `aluminium` | brushed plates, housings | `gold` | contacts, coatings, foil |
| `graphite` | anodised frames, structure, mounts | `magnet` | motor magnets, iron |
| `dark` | black plastic, rubber, recesses | `cable` | cables, hoses, belts |
| `white` | painted covers, panels, robot arms | `accent` | doors, handles, a maker's colour |
| `ceramic` | precision blocks, chucks, insulators | `silicon` | wafers, dies, cells |
| `granite` | bases, tables, heavy frames | `substrate` | glass-ceramic under mirrors |
| `chrome` | plain mirrors, polished faces | `mirror` | coated optics (iridescent) |
| `quartz` | glass you see into (add edges) | | |

**Part builders.** Geometry goes into `mesh(geo, finish(grp, kind), 0, 0, 0, parent)`. Most are made round
the origin along +y; `at` (a point, `V(x, y, z)`) moves them there and `axis` (a direction) turns their +y
to point along it, so a flange on a pipe running along x takes `axis` `V(1, 0, 0)`. `strutGeo` and `pipeGeo`
lie where their points are.

| builder | makes |
| --- | --- |
| `strutGeo(a, b, r)` | a round bar of radius r from point a to point b: leg, strut, spoke, shaft |
| `pipeGeo(points, r, bend)` | rigid pipework of radius r through the points: straight runs, round bends of radius `bend` (default 3 r) |
| `flangeGeo(r, R, t, n, at, axis)` | a ring plate from radius r (the pipe's or the vessel's, so it sits on it) out to R, t thick, with n bolt heads on its +y face, at a joint |
| `torusGeo(r, t, at, axis)` | a ring of radius r, section radius t, lying flat unless `axis` says otherwise: lip, O-ring, coil turn, clamp, handwheel |
| `boltsGeo(r, n, size, at, axis)` | n hex bolt heads on a circle of radius r, heads toward +y (or `axis`) |
| `bellowsGeo(r, len, folds, depth)` | a flexible joint from y 0 to `len` (place it with `alignGeo`) |
| `roundBoxGeo(w, h, d, r)` | a w × h × d block centred on the origin, vertical edges rounded with radius r |
| `alignGeo(geo, at, axis)` | turns any geometry made along +y (`latheGeo`, `CylinderGeometry`, `bellowsGeo`) onto `axis`, then moves it to `at` |
| `cabinet(grp, w, h, d, { at, rotY, finish, panels: [cols, rows], band, leds })` | an equipment enclosure standing at `at`, front toward +z: seams, plinth, window band, lights. Returns its group |
| `screenPanel(grp, w, h, paint, { at, rotY, stand })` | a display showing `paint(ctx, w, h)`, on a post of height `stand`. Returns its group |
| `ledDot(grp, colour, x, y, z, parent, size)` | a status light |
| `flowAlong(grp, path, n, { r, color, mat })` | n things travelling along a `pathOf(points)` path; call `F.update(g.time * speed, k)` in `apply` |
| `housing(grp, geo, x, y, z)` | a module's cover as glass with edges, so the inside shows |
| `person(grp, x, y, z, h, rotY)` | a standing figure h tall for scale |
| `floorGrid(y, w, d, step, cx, cz)` | the floor: w × d centred on (cx, cz) |
| `callout(grp, from, to, w, h)` | a ring on the model at `from` and dashed lines up to a magnified sample at `to` |

`references/scene.md` lists the rest of the kit (beams, instancing, lines, anchors).

**A part, crude and finished.** A vessel as one body reads as a pot:

```js
mesh(new T.CylinderGeometry(1, 1, 2, 32), solid('vessel', 0x8899aa), x, 1, 0);
```

The same vessel as the scaffold's `scene.js` builds it (abridged), each line one part of its sheet:

```js
const vessel = group(AT.vessel, 0, 0);
mesh(latheGeo(shellLow, 64), finish('vessel', 'steel'), 0, 0, 0, vessel);          // dished bottom with a wall
const sightGeo = new T.CylinderGeometry(1.0, 1.0, 1.0, 64, 1, true);
mesh(sightGeo, finish('vessel', 'quartz'), 0, 1.75, 0, vessel);                      // sight glass …
edges(sightGeo, lineMat('vessel', 0xbfd8f2, 0.5), 0, 1.75, 0, vessel, 25);           // … with its outline
[1.25, 2.25].forEach((y) => mesh(flangeGeo(0.97, 1.14, 0.09, 16, V(0, y, 0)), finish('vessel', 'steel'), 0, 0, 0, vessel));
[[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) =>                          // four legs
  mesh(strutGeo(V(sx * 0.82, 0.1, sz * 0.82), V(sx * 0.73, 1.05, sz * 0.73), 0.045), finish('vessel', 'graphite'), 0, 0, 0, vessel));
mesh(roundBoxGeo(2.3, 0.08, 2.3, 0.1), finish('vessel', 'dark'), 0, 0.04, 0, vessel); // base plate
mesh(pipeGeo([V(0, 3.05, 0), V(0, 3.4, 0), V(1.0, 3.4, 0)], 0.1), finish('vessel', 'steel'), 0, 0, 0, vessel); // nozzle
mesh(torusGeo(0.15, 0.022, V(0.55, 3.72, 0)), finish('vessel', 'accent'), 0, 0, 0, vessel);                     // valve handwheel
ledDot('vessel', 0x7fe0b0, -0.55, 2.88, 0.1, vessel, 0.05);                          // sensor light
blobShadow('vessel', AT.vessel, 0, 0, 1.7);
```

Group the meshes of a part that moves (`group(x, y, z, parent)`) and move the group.

## 4. Light, motion and insides

- **Light is light, matter is lit.** Beams, glows and halos use `glow` / `beamMat` (a beam is a `slabGeo` whose
  brightness drops where something absorbs it). Every body uses `finish` or `solid`. A body drawn with an
  additive material reads as a stain.
- **The thing that passes through moves as itself**: drops, charges or photons with `flowAlong` (moved by
  `g.time`), a particle that falls and its consequence after it (two `sstep` windows on the beat clock), a
  pulse along a beam. Its state after a station differs from before it.
- **Parts travel between beats**, never jump: read positions from the eased copy `E` (`follow` in `apply`).
- **Show the inside when it is the point**: a glass `housing`; a cover a state lifts away; an assembly that
  comes apart (a group per part, a table of resting heights and one of lifts, one state value spreads them:
  `examples/pellicle` "the DUV pellicle"); a cut-away with its section face drawn; a magnified sample.
- **Composition**: the overview is itself a picture of the subject; a `person` beside anything whose size a
  reader cannot guess; a `floorGrid` under everything.

`references/scene.md` section 3 maps each kind of storyboard row to working code.

## 5. Checks for every station

Answer these from the pictures (`shots.mjs … --only <id>`), and, if you cannot see images, from your code
against the parts sheet:

1. Is every row of the station's parts sheet built, and visible from the station's view?
2. Is any part a bare box, cylinder or sphere with nothing attached? Give it its mount, its joints and its
   surface.
3. Does every body use a `finish`, with at most six or so kinds in the station?
4. Does every joint have a flange, clamp or bracket, every long body a support, every standing thing a
   shadow?
5. Would someone who knows the subject name the station from its shape alone?
6. Does the moving thing show, and does it look different after the station than before?

## 6. What makes a model look wrong

Each was a real defect a reader could not explain.

- A filled shape in an unlit, additive, double-sided material: no shading, no edge, a stain. Bodies are lit.
- Dozens of faint additive lines pile into a crate at overview size and into white stars on a phone. Light
  only the meaningful subset.
- Two surfaces at the same place flicker: keep a decal a hair above its surface, an inner part inside its
  container, at every state.
- A part that floats with no support or shadow reads as an error.
- Dishonest proportions: a bar on a cut axis, a zero-height bar left as a lid.
- Heat drawn white reads as light. Every colour keeps its meaning.
- Content that does not fade with its container (liquid in a glass, dots on a plate): keep them in one group.
- A label on the spot where the change happens hides it: pin it beside the part.
- Thousands of separate meshes stutter on a laptop: instance repeated things (`inst`), share materials
  (`finish` does), redraw live buffers only when their state changed.
