// 04-eject.js — the mold opens and the part is pushed off.
P3D.stage({
  id: "eject",
  group: "Mold",
  title: "Open and eject",
  summary: "The moving half retreats with the part on it, then the ejector pins push the part free.",

  cues: [
    {
      title: "The moving half retreats with the part",
      text: "The part shrinks onto the moving half as it cools, so it stays there when the mold opens. The sprue pulls out of the fixed half with it.",
      camera: { focus: ["moldFixed", "moldMoving", "part"], view: { yaw: 24, pitch: 16 } },
      anchor: "part",
      actions: [
        { move: ["moldMoving", "pins", "part", "sprue"], by: [16, 0, 0], start: 0.4, duration: 2.6 },
        { move: "channels.2", by: [16, 0, 0], start: 0.4, duration: 2.6 },
        { move: "channels.3", by: [16, 0, 0], start: 0.4, duration: 2.6 },
      ],
      readouts: [{ label: "Mold opening", from: 0, to: 160, unit: "mm", start: 0.4, duration: 2.6 }],
    },
    {
      title: "Ejector pins push the part off",
      text: "Pins inside the moving half advance and push the part off the steel. The part drops clear, the mold closes, and the next cycle begins.",
      camera: { focus: ["part", "pins", "moldMoving"], view: { yaw: -18, pitch: 12 }, zoom: 1.2 },
      anchor: "pins",
      labels: ["pins", "part"],
      actions: [
        { move: ["pins", "part", "sprue"], by: [-7, 0, 0], start: 0.3, duration: 1.2, ease: "out" },
        { move: ["part", "sprue"], by: [0, -15, 0], start: 1.7, duration: 1.3, ease: "in" },
        { rotate: "part", by: [0, 0, 70], start: 1.7, duration: 1.3 },
        { move: "pins", by: [7, 0, 0], start: 2.2, duration: 1 },
      ],
    },
  ],

  caveats: ["Tie bars, the clamping unit and the part-removal robot are omitted."],
});
