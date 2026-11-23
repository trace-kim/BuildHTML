// 01-coat.js — spin coating. Station objects listed here exist only during this stage.
P3D.stage({
  id: "coat",
  group: "레지스트 막 형성",
  title: "스핀 도포",
  summary: "기판 중앙에 레지스트 용액을 떨어뜨리고 회전시켜 균일한 얇은 막을 만듭니다.",

  objects: [
    { id: "chuck", type: "cylinder", radius: 14, height: 10, position: [0, 0, 0], color: "darksteel", material: "metal",
      label: "진공 척", info: "기판 뒷면을 흡착해 고정" },
    // The cup would hide the substrate, so its front half is cut away.
    { id: "cup", type: "tube", radius: 52, innerRadius: 49, height: 20, position: [0, 0, 0], color: "steel",
      cut: "front", label: "회수 컵", info: "튀어 나간 용액을 받음 (앞쪽 절반은 잘라서 표시)" },
    { id: "arm", type: "group", position: [0, 26, 0], children: [
      { id: "nozzle", type: "cone", radius: 2.2, height: 7, rotation: [180, 0, 0], color: "aluminum", material: "metal",
        label: "분사 노즐" },
      { id: "feed", type: "pipe", points: [[0, 7, 0], [0, 12, 0], [-46, 12, 0], [-46, -16, 0]], radius: 1.1, color: "steel" },
    ] },
    { id: "drops", type: "particles", from: "nozzle.bottom", to: "substrate.top", count: 40, spreadTo: 1.5, color: "resist" },
    // Liquid puddle that spreads outward, then gives way to the solid film.
    { id: "puddle", type: "cylinder", radius: 29, height: 1.4, place: { on: "substrate" }, color: "resist", material: "liquid",
      opacity: 0, scale: [0.12, 1, 0.12] },
    // Excess liquid thrown outward: starts over the centre, ends spread out as wide as the cup. arc lifts it clear of the film.
    { id: "fling", type: "particles", from: "resist.top", to: "resist.top", count: 90,
      spread: [4, 0, 4], spreadTo: [46, 0, 46], arc: 2.5, color: "resist", speed: 30 },
  ],

  cues: [
    {
      title: "노즐과 척, 회수 컵의 배치",
      text: "기판은 진공 척에 고정되어 있고, 노즐이 기판 중심 바로 위에 있습니다. 회수 컵은 회전할 때 바깥으로 튀는 용액을 받습니다.",
      camera: { focus: ["cup", "arm"], view: "iso" },
      labels: ["nozzle", "chuck", "cup", "substrate"],
      actions: [
        { pulse: "nozzle", start: 0.6, duration: 1.6 },
      ],
    },
    {
      title: "기판 중심에 떨어지는 레지스트 용액",
      text: "노즐이 정해진 양의 용액을 기판 중심에 떨어뜨립니다. 이때 기판은 멈춰 있거나 천천히 돌고, 용액은 중심에 고여 있습니다.",
      camera: { focus: ["nozzle", "puddle"], view: "low", zoom: 0.8 },
      anchor: "nozzle.bottom",
      actions: [
        { emit: "drops", start: 0, duration: 3 },
        { show: "puddle", to: 0.92, start: 0.4, duration: 0.8 },
        { target: "puddle", to: { scale: [0.3, 1, 0.3] }, start: 0.4, duration: 2.6 },
      ],
      readouts: [{ label: "토출량", from: 0, to: 3, unit: "mL", decimals: 1, start: 0, duration: 3 }],
    },
    {
      title: "원심력으로 퍼지며 얇아지는 막",
      text: "회전 속도를 올리면 원심력이 용액을 가장자리로 밀어냅니다. 남는 용액은 컵으로 날아가고, 용매가 날아가면서 막 두께가 회전 속도에 따라 정해집니다.",
      camera: { focus: ["substrate", "cup"], view: "high", zoom: 1.15 },
      anchor: "substrate.top",
      actions: [
        { move: "arm", by: [0, 14, 0], start: 0, duration: 1 },
        { spin: ["chuck", "substrate", "resist", "puddle"], turns: 8, start: 0.5, duration: 6, ease: "inOut" },
        { target: "puddle", to: { scale: [1, 0.5, 1] }, start: 0.8, duration: 2.6 },
        { emit: "fling", start: 1.4, duration: 3 },
        { grow: "resist", start: 2.4, duration: 2.6 },
        { hide: "puddle", start: 3.4, duration: 1.6 },
      ],
      readouts: [
        { label: "회전 속도", from: 0, to: 3000, unit: "rpm", start: 0.5, duration: 2.5 },
        { label: "막 두께", from: 2000, to: 500, unit: "nm", start: 1, duration: 4 },
      ],
    },
  ],

  notes: [
    { heading: "막 두께를 정하는 조건", text: "막 두께는 주로 용액 점도와 회전 속도로 정해집니다. 같은 용액이라면 빠르게 돌릴수록 얇아집니다." },
  ],
  caveats: [
    "기판 두께 대비 레지스트 두께를 수천 배 확대했습니다.",
    "회전수와 시간은 대표값이며, 화면의 회전은 실제보다 훨씬 느립니다.",
  ],
});
