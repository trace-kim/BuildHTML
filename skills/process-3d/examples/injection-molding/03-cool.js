// 03-cool.js — packing and cooling.
P3D.stage({
  id: "cool",
  group: "Mold",
  title: "Pack and cool",
  summary: "Pressure is held while the part shrinks, and water in the mold channels carries the heat away until the part is rigid.",

  objects: [
    { id: "water", type: "repeat", count: [2, 2, 1], step: [16, 22, 0],
      item: { type: "particles", from: [13, 9, -15], to: [13, 9, 15], count: 26, spread: 0.5, color: "cold", size: 0.9, speed: 16 } },
  ],

  cues: [
    {
      title: "Cooling water removes heat through the steel",
      text: "Water flows through channels drilled in both mold halves. Heat moves from the plastic into the steel and then into the water, so the part solidifies from its skin inward.",
      camera: { focus: ["moldFixed", "moldMoving"], view: { yaw: 32, pitch: 22 }, zoom: 1.1 },
      anchor: "part",
      labels: ["channels"],
      actions: [
        { emit: ["water.0", "water.1", "water.2", "water.3"], start: 0.2, duration: 6 },
        { target: ["part", "sprue"], to: { color: "plastic" }, start: 0.8, duration: 5 },
        { pulse: "channels", start: 0.2, duration: 6, to: 0.5 },
      ],
      readouts: [
        { label: "Part temperature", from: 230, to: 60, unit: "°C", start: 0.8, duration: 5 },
        { label: "Holding pressure", from: 500, to: 0, unit: "bar", start: 2.5, duration: 3 },
      ],
    },
  ],

  notes: "Cooling usually takes most of the cycle time. Wall thickness matters most: doubling it roughly quadruples the cooling time.",
  caveats: ["Channel layout is simplified to four straight bores."],
});
