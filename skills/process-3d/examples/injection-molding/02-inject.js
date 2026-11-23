// 02-inject.js — the screw acts as a plunger.
P3D.stage({
  id: "inject",
  group: "Mold",
  title: "Inject",
  summary: "The screw stops turning and drives forward, forcing the shot through the nozzle and sprue into the closed mold.",

  objects: [
    { id: "push", type: "arrow", from: [-48, 33, 0], to: [-30, 33, 0], radius: 0.8, color: "accent", reach: 0 },
  ],

  cues: [
    {
      title: "The screw drives forward like a plunger",
      text: "A check ring at the screw tip stops melt from flowing back. The screw moves forward without turning, so the whole shot is pushed out through the nozzle.",
      camera: { focus: ["screw", "shot", "nozzle", "moldFixed"], view: "front", zoom: 1.1 },
      anchor: "shot",
      labels: ["nozzle", "sprue"],
      actions: [
        { beam: "push", start: 0, duration: 3.6 },
        { move: "screw", by: [7, 0, 0], start: 0.4, duration: 2.6, ease: "in" },
        { shrink: "shot", to: 0.14, start: 0.4, duration: 2.6, ease: "in" },
        { show: "sprue", start: 0.6, duration: 0.6 },
      ],
      readouts: [{ label: "Injection pressure", from: 0, to: 900, unit: "bar", start: 0.4, duration: 2.2 }],
    },
    {
      title: "Melt fills the cavity from the gate outward",
      text: "Melt enters at the center of the cavity and spreads until it reaches the walls. The cavity must fill before the plastic touching the cold steel freezes.",
      camera: { focus: ["moldFixed", "moldMoving"], view: { yaw: 22, pitch: 14 }, zoom: 1.15 },
      anchor: "part",
      labels: ["part"],
      actions: [
        { show: "part", start: 0, duration: 0.4 },
        { target: "part", to: { scale: [1, 1, 1] }, start: 0.2, duration: 2.6, ease: "out" },
      ],
      readouts: [{ label: "Cavity filled", from: 0, to: 100, unit: "%", start: 0.2, duration: 2.6 }],
    },
  ],

  caveats: ["Fill is shown as a block growing from the gate; real melt fronts follow the part geometry."],
});
