# Recipes

Tested patterns for common process effects. Copy the one you need and change ids, sizes and colours. Objects go in `objects` (world or stage); actions go in a cue's `actions`.

Contents: [Deposit a film](#deposit-a-film) · [Remove material selectively](#remove-material-selectively) · [Liquid: dispense, fill, drain](#liquid-dispense-fill-drain) · [Flow through a pipe](#flow-through-a-pipe) · [Beam, laser, scan](#beam-laser-scan) · [Heat and cool](#heat-and-cool) · [Open an enclosure](#open-an-enclosure) · [Moving parts](#moving-parts) · [Linked motion](#linked-motion-crank-cam-linkage) · [Transfer the workpiece](#transfer-the-workpiece) [Travel along a line](#travel-along-a-line) · [Moving belt or web](#moving-belt-or-web) · [Measure](#measure) · [Dimension callout](#dimension-callout) · [Close-up on a small feature](#close-up-on-a-small-feature) · [Look from below](#look-from-below) · [Mark an invisible change](#mark-an-invisible-change)

## Deposit a film

Material travels from a source to the surface and a layer grows. Use a `stack` so later layers sit on earlier ones automatically.

```js
// world
{ id: "films", type: "stack", radius: 20, place: { on: "wafer" }, parent: "wafer", layers: [
    { id: "oxide", thickness: 0.8, color: "oxide", label: "Oxide" },            // already there
    { id: "metal", thickness: 1, color: "copper", label: "Metal", grow: 0 },    // not there yet
] },
// stage objects
{ id: "target", type: "cylinder", radius: 14, height: 3, place: { above: "films", gap: 26 }, color: "copper", material: "metal", label: "Target" },
{ id: "atoms", type: "particles", from: "target.bottom", to: "films.top", count: 90, spread: 12, spreadTo: 18, color: "copper" },
// actions
{ emit: "atoms", start: 0, duration: 5 },
{ grow: "metal", start: 1, duration: 4 },
// readout
{ label: "Thickness", from: 0, to: 200, unit: "nm", start: 1, duration: 4 }
```

`parent: "wafer"` makes the films move and spin with the wafer. For a film on a rectangular part use `size: [width, depth]` instead of `radius`.

## Remove material selectively

Etching, developing, milling a slot: only some regions go down. Divide the layer into the part that stays and the part that goes with a `pattern`.

```js
// world: the layer to be patterned. edges: false makes it look like one film until it is etched.
{ id: "metal", type: "pattern", size: [60, 60], thickness: 1.5, count: 5, duty: 0.5, place: { on: "substrate" }, color: "copper", edges: false, label: "Metal" },
// stage objects: whatever attacks the surface
{ id: "ions", type: "particles", from: [0, 40, 0], to: "metal.top", count: 140, spread: [28, 0.5, 28], spreadTo: [28, 0.2, 28], color: "plasma", speed: 40 },
// actions
{ emit: "ions", start: 0, duration: 5 },
{ shrink: "metal.open", start: 0.8, duration: 4 },        // the spaces go down, the lines stay
// close-up camera on one line and one space
camera: { focus: ["metal.keep.2", "metal.open.3"], view: { yaw: 18, pitch: 16 }, zoom: 0.9 }
```

A mask layer on top (resist) is a second `pattern` with the **same** `size`, `count`, `duty` and `axis`, placed `on` the first; its `.keep` strips then cover the first layer's `.keep` strips. Remove the mask later with `{ shrink: "resist.keep" }`.

For one hole or one pocket instead of stripes, build the layer from separate boxes yourself and `shrink` the box that is removed.

## Liquid: dispense, fill, drain

```js
// droplets from a nozzle
{ id: "drops", type: "particles", from: "nozzle.bottom", to: "wafer.top", count: 40, spreadTo: 1.5, color: "water" },
{ emit: "drops", start: 0, duration: 3 }

// a puddle that spreads: a flat cylinder that starts small
{ id: "puddle", type: "cylinder", radius: 29, height: 1.4, place: { on: "wafer" }, color: "water", material: "liquid", opacity: 0, scale: [0.12, 1, 0.12] },
{ show: "puddle", to: 0.9, start: 0.4, duration: 0.8 },
{ target: "puddle", to: { scale: [1, 0.5, 1] }, start: 1, duration: 3 }

// a tank that fills and drains: liquid is a cylinder slightly smaller than the tank, grow 0 -> 1
{ id: "tank", type: "tube", radius: 20, innerRadius: 19, height: 40, position: [0, 0, 0], color: "glass", material: "glass", opacity: 0.3 },
{ id: "liquid", type: "cylinder", radius: 18.8, height: 36, position: [0, 1, 0], color: "water", material: "liquid", opacity: 0.8, grow: 0 },
{ grow: "liquid", start: 0, duration: 4 }          // fill
{ shrink: "liquid", start: 0, duration: 4 }        // drain
```

A see-through tank (`opacity: 0.3`) shows the liquid without a cutaway.

## Flow through a pipe

```js
{ id: "pipe", type: "pipe", points: [[-55, 4, 30], [-55, 20, 30], [-30, 20, 30], [-30, 8, 30]], radius: 1.5, color: "steel", opacity: 0.35 },
// same start, end and corners as the pipe
{ id: "gas", type: "particles", from: [-55, 4, 30], to: [-30, 8, 30], via: [[-55, 20, 30], [-30, 20, 30]], count: 40, color: "gas", spread: 0.6 },
{ emit: "gas", start: 0, duration: 6 }
```

Make the pipe see-through so the flow inside shows. An `arrow` beside the pipe marks direction when particles are too subtle.

## Beam, laser, scan

```js
// a fixed beam between two objects
{ id: "light", type: "beam", from: "lamp.bottom", to: "resist.top", radius: 24, radiusTo: 30, color: "uv", opacity: 0.4 },
{ beam: "light", start: 0.3, duration: 4 }

// a scanning beam: aim it at a helper point and move the point
{ id: "spot", type: "point", position: [-12, 8.2, -8] },                       // y = height of the surface
{ id: "ray", type: "beam", from: "gun.bottom", to: "spot", radius: 0.6, radiusTo: 0.2, color: "electron" },
{ beam: "ray", start: 0, duration: 6 },
{ move: "spot", path: P3D.zigzag([0, 8.2, 0], 24, 16, 4), start: 0.2, duration: 5.5, ease: "linear" }
// P3D.zigzag(centre, width, depth, rows) returns the corner points of a raster.
```

Reflected or secondary rays are further beams (`from: "spot", to: "detector"`).

## Heat and cool

```js
{ target: "hotplate", to: { color: "hot", glow: 0.5 }, start: 0.3, duration: 2 },      // heats up
{ id: "vapor", type: "particles", from: "film.top", to: [0, 44, 0], count: 120, spread: [26, 0.2, 26], spreadTo: [30, 2, 30], color: "steam", speed: 9 },
{ emit: "vapor", start: 1.2, duration: 5 },
{ target: "part", to: { color: "plastic" }, start: 1, duration: 5 },                   // hot part cools to its normal colour
{ label: "Temperature", from: 23, to: 100, unit: "°C", start: 0.3, duration: 2.5 }     // readout
```

## Open an enclosure

A part inside a housing is invisible until the housing is opened.

```js
{ id: "chamber", type: "tube", radius: 34, innerRadius: 32, height: 40, place: { on: "table" }, color: "steel", cut: "front" }   // always open
{ id: "chamber", /* same */ cut: "front", cutAmount: 0 }                                       // starts closed…
{ target: "chamber", to: { cutAmount: 1 }, start: 0.5, duration: 2 }                           // …and is cut open in a cue
{ id: "cover", type: "box", size: [40, 30, 40], color: "glass", material: "glass", opacity: 0.25 }   // or: see-through
```

- `cut` on a `group` cuts all its children along one plane, so an assembly opens cleanly.
- Things inside that should stay whole (the workpiece) must not be children of the cut object.
- Cut bores and inserts with the same `cut` as their housing; they then show as shapes on the section.
- `cut: "front-right"` removes a quarter: good for round vessels viewed from `"iso"`.

## Moving parts

```js
// rotate about its own axis
{ spin: "roller", axis: "x", turns: 4, start: 0, duration: 5, ease: "linear" }

// an assembly: group the parts, move the group
{ id: "arm", type: "group", position: [0, 30, 0], children: [ /* … */ ] },
{ move: "arm", by: [0, -12, 0], start: 0, duration: 2 }

// a hinge: pivot names the edge that stays fixed
{ id: "door", type: "box", size: [16, 20, 1], position: [50, 4, 0], pivot: "left", color: "aluminum" },
{ rotate: "door", by: [0, -100, 0], start: 0.5, duration: 2 }

// spinning while tilted: tilt a group, spin the child
{ id: "tilt", type: "group", position: [45, 14, -20], rotation: [0, 0, 25], children: [
    { id: "disc", type: "cylinder", radius: 9, height: 1.5, color: "aluminum" } ] },
{ spin: "disc", turns: 3, start: 0, duration: 6 }

// something riding on a moving object
{ id: "clip", type: "box", size: [3, 3, 3], place: { on: "wafer", offset: [18, 0, 0] }, parent: "wafer", color: "red" }
```

## Linked motion: crank, cam, linkage

Parts do not drive each other. Compute where each part is at a few instants and give every part a chain of short moves. The scene files are plain JavaScript, so a loop can write the actions.

```js
// 00-world.js: one helper, usable in every stage file
const R = 6, L = 18, AXIS_Y = 20;                       // crank radius, rod length, height of the crank centre
function pistonY(deg) {                                  // piston pin height for a crank angle
  const a = deg * Math.PI / 180;
  return AXIS_Y + R * Math.cos(a) + Math.sqrt(L * L - Math.pow(R * Math.sin(a), 2));
}
// one stroke = crank from `from` to `to` degrees in `seconds`, cut into 6 equal steps
function stroke(from, to, seconds) {
  const steps = 6, out = [{ rotate: "crank", by: [0, 0, to - from], start: 0, duration: seconds, ease: "linear" }];
  for (let i = 0; i < steps; i++) {
    const deg = from + (to - from) * (i + 1) / steps;
    out.push({ move: "piston", to: [0, pistonY(deg), 0], start: seconds * i / steps, duration: seconds / steps, ease: "linear" });
  }
  return out;
}
// in a cue:   actions: [...stroke(0, 180, 4), { emit: "mixture", start: 0, duration: 4 }]
```

The crank is a group at the shaft centre with `pivot: [0, 0, 0]`, so it turns about the shaft and not about the middle of its parts:

```js
{ id: "crank", type: "group", position: [0, AXIS_Y, 0], pivot: [0, 0, 0], children: [
    { id: "pin", type: "cylinder", axis: "z", radius: 1.2, height: 6, anchor: "center", position: [0, R, 0], color: "darksteel" } ] },
{ id: "piston", type: "cylinder", radius: 7, height: 6, position: [0, pistonY(0), 0], color: "aluminum" },
```

Check one pose with `--ascii <stage>:<cue>:mid`, and say in `caveats` that the motion is sampled.

## Transfer the workpiece

```js
{ move: "wafer", by: [0, 14, 0], start: 0, duration: 1.2 },                  // lift
{ move: "wafer", place: { on: "shelf" }, start: 1.4, duration: 2 },          // travel and set down
camera: { focus: ["wafer", "shelf"], view: "iso", follow: true }             // camera follows
```

Things attached with `parent: "wafer"` travel with it. To turn a plate over: `{ rotate: "plate", by: [180, 0, 0] }`.

Usually the workpiece does not need to travel at all: leave it in place and let each stage bring its own equipment (`objects` in the stage file).

## Travel along a line

For a conveyor line where the trip itself matters, keep every station on screen and send the workpiece from one to the next.

```js
// world: stations side by side along x, the workpiece at the first one
{ id: "rails", type: "box", size: [300, 2, 30], position: [0, 18, 0], color: "darksteel", label: "Conveyor" },
{ id: "fluxer", type: "box", size: [40, 16, 30], position: [-90, 0, 0], color: "steel", label: "Fluxer" },
{ id: "heater", type: "box", size: [70, 16, 30], position: [-20, 0, 0], color: "steel", label: "Preheater" },
{ id: "board", type: "box", size: [30, 1.5, 24], position: [-140, 20, 0], color: "pcb", label: "Board" },
// first action of each stage: travel to that station; the camera follows
{ move: "board", to: [-90, 20, 0], start: 0, duration: 2.5 },
camera: { focus: ["board", "fluxer"], view: "iso", follow: true }
```

Parts that ride on the workpiece need `parent: "board"` so they travel with it.

## Moving belt or web

A belt, foil, wire or film that runs continuously cannot scroll, but marks travelling along it show the motion and its direction.

```js
{ id: "web", type: "box", size: [160, 0.6, 30], position: [0, 20, 0], color: "aluminum", label: "Foil web" },
// dots that ride on the web surface from one end to the other, over and over
{ id: "webMarks", type: "particles", from: [-80, 20.8, 0], to: [80, 20.8, 0], count: 36, spread: [0, 0, 13], color: "darkgray", size: 1.3, speed: 22 },
{ emit: "webMarks", start: 0, duration: 8 },
{ spin: ["rollerA", "rollerB"], axis: "z", turns: 6, start: 0, duration: 8, ease: "linear" },
// a coating that advances with the web: it grows along the travel direction
{ id: "coat", type: "box", size: [100, 0.8, 26], position: [30, 20.6, 0], color: "teal", grow: 0, growAxis: "x" },
{ grow: "coat", start: 1, duration: 6, ease: "linear" }
```

Say in `caveats` that the web is drawn standing still with moving marks.

## Measure

Show how the number is obtained: probe → spot → detector → value.

```js
{ id: "probe", type: "cone", radius: 3, height: 9, rotation: [180, 0, 0], place: { above: "wafer", gap: 20 }, color: "darksteel", label: "Probe" },
{ id: "site", type: "point", position: [10, 7.5, 4] },
{ id: "inRay", type: "beam", from: "probe.bottom", to: "site", radius: 0.4, color: "laser" },
{ id: "detector", type: "box", size: [6, 6, 3], position: [34, 22, 4], color: "graphite", label: "Detector" },
{ id: "outRay", type: "beam", from: "site", to: "detector", radius: 0.4, color: "laser", opacity: 0.4 },
// actions
{ beam: "inRay", start: 0.3, duration: 4 },
{ beam: "outRay", start: 0.8, duration: 3.5 },
{ pulse: "detector", start: 1.2, duration: 3 },
// cue fields
anchor: "site",
labels: ["probe", "detector", { on: "site", text: "Measured spot" }],
readouts: [{ label: "Thickness", from: 0, to: 498, unit: "nm", start: 1.2, duration: 2 }]
```

## Dimension callout

```js
// an arrow spanning the gap, with a label on it
{ id: "gapArrow", type: "arrow", from: "rollTop.bottom", to: "rollBottom.top", radius: 0.25, color: "accent" },
labels: [{ on: "gapArrow", text: "Roll gap 80 µm" }]
```

The arrow shows where; the label gives the real value, since the drawing is not to scale. For a value that changes, use a readout.

## Close-up on a small feature

```js
// one cue, two shots: start wide, travel in while the action runs
camera: [
  { focus: ["target", "wafer"], view: "front" },
  { at: 3, focus: "metal", view: "low", zoom: 1.4 },
],
// or a separate cue whose focus is the small thing alone
camera: { focus: ["resist.keep.2", "resist.open.3"], view: { yaw: 18, pitch: 18 }, zoom: 0.85 }
```

- `zoom` below 1 leaves surroundings visible for context; above 1 crops in.
- `"low"` and `"front"` views show thickness and profiles; `"top"` and `"high"` show layout and coverage.
- If the build warns that a focus object is hidden, look from the side that is open, or open the thing in front.

## Look from below

When the action is on the underside (soldering a board, a wafer held face down, the bottom of a hull), a view from above shows only the back of the part.

```js
camera: { focus: ["nozzle", "board"], view: "iso-below" }                 // from underneath, at an angle
camera: { focus: "leads", view: { yaw: 20, pitch: -12 }, zoom: 1.2 }        // nearly level, slightly from below
{ target: "board", during: { opacity: 0.25 }, start: 0, duration: 5 }      // or: see through the part for one cue
```

## Mark an invisible change

Chemical or physical changes with no visible shape (exposure, doping, curing, magnetising) are shown by a colour change, and the text says the colour is a marker.

```js
{ target: "resist.open", to: { color: "#b98bd8" }, start: 1, duration: 3 }
// text: "…the exposed strips change chemically; the film height stays the same."
// caveats: ["The purple colour marks exposed resist; the real change is not visible."]
```
