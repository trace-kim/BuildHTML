// 00-world.js — page settings and the things that stay on screen in every stage.
// Replace every value. Keep exactly one P3D.world() call in the whole scene.
P3D.world({
  title: "TITLE OF THE PROCESS",
  subtitle: "Short list of the stages",
  lang: "en",                       // "en" or "ko": language of the buttons and menus
  scaleNote: "Not to scale: say here what was enlarged",

  objects: [
    // The workpiece: the thing the process acts on. position = bottom centre, y is up.
    { id: "workpiece", type: "box", size: [60, 4, 40], position: [0, 0, 0], color: "steel",
      label: "Workpiece", info: "What it is, with a real dimension" },
  ],

  sources: [
    // { label: "Document or page title", url: "https://..." }  or  { label: "spec.pdf p.12", path: "docs/spec.pdf" }
  ],
});
