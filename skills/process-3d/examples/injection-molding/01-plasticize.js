// 01-plasticize.js — pellets are fed, melted and collected ahead of the screw.
P3D.stage({
  id: "plasticize",
  group: "Injection unit",
  title: "Feed and melt",
  summary: "The rotating screw drags pellets forward through the heated barrel, melting them into a measured shot.",

  objects: [
    { id: "pellets", type: "particles", from: "hopper.top", to: [-52, 21, 0], count: 70, spread: 6, spreadTo: 1.5, color: "plastic", size: 1.1, speed: 9 },
  ],

  cues: [
    {
      title: "Layout of the machine",
      text: "The injection unit on the left melts the plastic. The mold on the right shapes it. The near half of every enclosure is cut away so the inside is visible.",
      camera: { focus: ["bed", "hopper", "moldMoving"], view: "iso" },
      labels: ["hopper", "barrel", "screw", "moldFixed", "moldMoving"],
    },
    {
      title: "Pellets enter and melt along the screw",
      text: "Pellets fall from the hopper into the screw channel. As the screw turns, friction and the heater bands melt them, and the flight carries the melt toward the nozzle.",
      camera: { focus: ["hopper", "screw", "nozzle"], view: "front", zoom: 1.05 },
      anchor: "flight",
      labels: ["heaters", { on: "pellets", text: "Pellets" }],
      actions: [
        { emit: "pellets", start: 0, duration: 6.5 },
        { spin: "screw", axis: "x", turns: 5, start: 0.4, duration: 6, ease: "linear" },
        { pulse: "heaters", start: 0.4, duration: 6, to: 0.6 },
      ],
      readouts: [{ label: "Barrel temperature", from: 180, to: 230, unit: "°C", start: 0.4, duration: 5 }],
    },
    {
      title: "The shot builds and pushes the screw back",
      text: "Melt collects in front of the screw tip. Its pressure pushes the still-turning screw backward until the stored volume equals one shot.",
      camera: { focus: ["shot", "nozzle"], view: { yaw: 8, pitch: 10 }, zoom: 0.75 },
      anchor: "shot",
      actions: [
        { spin: "screw", axis: "x", turns: 4, start: 0, duration: 5, ease: "linear" },
        { move: "screw", by: [-8, 0, 0], start: 0.3, duration: 4.5 },
        { grow: "shot", start: 0.3, duration: 4.5 },
      ],
      readouts: [{ label: "Shot volume", from: 0, to: 48, unit: "cm³", start: 0.3, duration: 4.5 }],
    },
  ],

  notes: "The screw both conveys and melts. Most of the heat comes from shearing the plastic between the flight and the barrel wall; the heater bands hold the temperature profile.",
  caveats: ["The screw is drawn with a constant channel depth; real screws have feed, compression and metering zones.", "Temperatures and volume are representative."],
});
