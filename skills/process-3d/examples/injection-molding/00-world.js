// 00-world.js — one machine that stays on screen for the whole cycle, so every part lives here.
// Layout: the machine runs along x. The screw axis is at y = 20. Parts on that axis use anchor: "center".
P3D.world({
  title: "Injection molding cycle",
  subtitle: "Melt · inject · cool · eject",
  lang: "en",
  theme: "light",
  scaleNote: "Schematic machine · proportions simplified · front half cut away to show the inside",
  about: "A teaching model of one reciprocating-screw injection molding cycle. Dimensions, temperatures and times are representative values.",

  objects: [
    { id: "bed", type: "box", size: [112, 5, 30], position: [-12, 0, 0], color: "darksteel", label: "Machine bed" },
    { id: "stand", type: "repeat", count: 2, step: [36, 0, 0],
      item: { type: "box", size: [5, 8, 12], position: [-52, 5, 0], color: "steel" } },

    // Injection unit. The barrel is a tube; cut: "front" removes its near half so the screw is visible.
    { id: "barrel", type: "tube", axis: "x", radius: 7, innerRadius: 5, height: 60, anchor: "center", position: [-30, 20, 0],
      color: "steel", material: "metal", cut: "front", label: "Barrel", info: "Heated steel cylinder" },
    { id: "heaters", type: "repeat", count: 4, step: [10, 0, 0],
      item: { type: "torus", axis: "x", radius: 7.7, tube: 0.9, anchor: "center", position: [-40, 20, 0], color: "copper", material: "metal" },
      cut: "front", label: "Heater bands" },
    // A lathe profile that ends where it started is a hollow shell: outer wall up, inner wall back down.
    { id: "hopper", type: "lathe", position: [-52, 26.5, 0],
      profile: [[2.4, 0], [2.4, 4], [9, 15], [9, 17], [8.2, 17], [8.2, 15.3], [1.6, 4.3], [1.6, 0], [2.4, 0]],
      color: "aluminum", material: "metal", cut: "front", label: "Hopper", info: "Feeds plastic pellets" },
    { id: "nozzle", type: "cylinder", axis: "x", radius: 5, radiusTop: 1.6, height: 8, anchor: "center", position: [4, 20, 0],
      color: "steel", material: "metal", cut: "front", label: "Nozzle" },

    // The screw is a group so the shaft and the helical flight turn and slide together.
    { id: "screw", type: "group", position: [-32, 20, 0], label: "Reciprocating screw", info: "Turns to melt, pushes to inject", children: [
      { id: "shaft", type: "cylinder", axis: "x", radius: 2.4, height: 52, anchor: "center", color: "darksteel", material: "metal" },
      { id: "flight", type: "coil", axis: "x", radius: 3.9, height: 50, turns: 9, tube: 0.75, anchor: "center", color: "silver", material: "metal" },
    ] },
    // Molten plastic collecting ahead of the screw. growAxis "-x": it builds backward from the nozzle end.
    { id: "shot", type: "cylinder", axis: "x", radius: 4.9, height: 14, anchor: "center", position: [-7, 20, 0],
      color: "hot", material: "liquid", grow: 0, growAxis: "-x", label: "Melt (the shot)" },

    // Mold: two steel halves with a cavity between them (x = 18 … 24).
    { id: "moldFixed", type: "box", size: [10, 30, 30], anchor: "center", position: [13, 20, 0], color: "gray", material: "metal",
      cut: "front", label: "Fixed mold half" },
    { id: "moldMoving", type: "box", size: [10, 30, 30], anchor: "center", position: [29, 20, 0], color: "gray", material: "metal",
      cut: "front", label: "Moving mold half" },
    { id: "sprue", type: "cylinder", axis: "x", radius: 1.1, height: 10, anchor: "center", position: [13, 20, 0], color: "hot", opacity: 0,
      cut: "front", label: "Sprue" },
    { id: "part", type: "box", size: [6, 16, 16], anchor: "center", position: [21, 20, 0], color: "hot", opacity: 0, scale: [1, 0.06, 0.06],
      label: "Molded part" },
    { id: "pins", type: "repeat", count: 2, step: [0, 8, 0],
      item: { type: "cylinder", axis: "x", radius: 0.7, height: 9, anchor: "center", position: [28.6, 16, 0], color: "darksteel", material: "metal" },
      label: "Ejector pins" },
    // Bores inside the steel. Cutting them on the same plane as the mold makes them show as circles on the section.
    { id: "channels", type: "repeat", count: [2, 2, 1], step: [16, 22, 0],
      item: { type: "cylinder", axis: "z", radius: 1, height: 30, anchor: "center", position: [13, 9, 0], color: "cold" },
      cut: "front", label: "Cooling channels" },
  ],

  sources: [{ label: "Example scene: representative values for teaching, not a machine specification." }],
});
