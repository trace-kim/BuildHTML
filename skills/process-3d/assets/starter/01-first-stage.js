// 01-first-stage.js — one stage = one file. Rename the file after the stage (01-coat.js, 02-bake.js ...).
P3D.stage({
  id: "first",                      // short id, letters only
  group: "Name of the phase",       // stages with the same group are listed together
  title: "Stage title",
  summary: "One sentence: what this stage does to the workpiece.",

  // Equipment that exists only during this stage.
  objects: [
    { id: "tool", type: "cylinder", radius: 6, height: 14, place: { above: "workpiece", gap: 12 }, color: "darksteel",
      label: "Tool" },
  ],

  cues: [
    {
      // Cue 1: wide shot that shows the tool and the workpiece together.
      title: "What the viewer is looking at",
      text: "One to three sentences. Name the parts and say how they are arranged.",
      camera: { focus: ["tool", "workpiece"], view: "iso" },
      labels: ["tool", "workpiece"],
    },
    {
      // Cue 2: close-up on the place where the action happens.
      title: "What happens at the surface",
      text: "Say what moves, what it does, and what changes as a result.",
      camera: { focus: "tool", view: "front", zoom: 1.2 },
      actions: [
        { move: "tool", by: [0, -12, 0], start: 0, duration: 2 },
        { pulse: "workpiece", start: 2, duration: 1.5 },
      ],
    },
  ],

  caveats: ["What is simplified, enlarged or assumed in this stage."],
});
