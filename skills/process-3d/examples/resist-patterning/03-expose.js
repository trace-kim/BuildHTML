// 03-expose.js — exposure through a photomask.
P3D.stage({
  id: "expose",
  group: "패턴 형성",
  title: "노광",
  summary: "마스크의 불투명한 선이 빛을 가리고, 선 사이로 지나간 빛이 레지스트의 화학 성질을 바꿉니다.",

  objects: [
    { id: "mask", type: "group", place: { above: "resist", gap: 9 }, children: [
      { id: "maskGlass", type: "box", size: [64, 1.6, 64], position: [0, 1, 0], color: "glass", material: "glass", opacity: 0.32,
        label: "마스크 유리" },
      // Same count / duty / axis as the resist pattern, so each chrome line sits above a resist.keep strip.
      { id: "chrome", type: "pattern", size: [60, 60], thickness: 1, count: 6, duty: 0.5, axis: "z",
        position: [0, 0, 0], color: "graphite", material: "metal", openOpacity: 0, label: "크롬 차광 선" },
    ] },
    { id: "lamp", type: "box", size: [50, 8, 50], place: { above: "mask", gap: 24 }, color: "darksteel", material: "metal",
      label: "자외선 광원" },
    { id: "light", type: "beam", from: "lamp.bottom", to: "resist.top", radius: 24, radiusTo: 30, color: "uv", opacity: 0.4 },
  ],

  cues: [
    {
      title: "광원, 마스크, 기판의 정렬",
      text: "크롬 선이 그려진 마스크를 레지스트 바로 위에 정렬합니다. 크롬이 있는 곳은 빛을 막고, 없는 곳은 빛이 지나갑니다.",
      camera: { focus: ["lamp", "mask", "substrate"], view: "iso" },
      labels: ["lamp", "chrome", "resist"],
      actions: [
        { move: "mask", by: [0, -5, 0], start: 0.4, duration: 1.6 },
      ],
    },
    {
      title: "크롬 선 사이로 지나간 빛이 만든 잠상",
      text: "자외선을 켜면 크롬 선 사이로 지나간 빛만 레지스트에 닿습니다. 빛을 받은 띠는 화학 성질이 바뀌지만, 막의 높이는 아직 그대로입니다.",
      camera: { focus: ["chrome.keep.2", "chrome.keep.3", "resist.open.3"], view: { yaw: 14, pitch: 16 }, zoom: 0.9 },
      anchor: "resist.open.3",
      labels: [{ on: "resist.open.3", text: "빛을 받은 띠" }, { on: "resist.keep.3", text: "가려진 띠" }],
      actions: [
        { beam: "light", start: 0.3, duration: 4.4 },
        { target: "resist.open", to: { color: "#b98bd8" }, start: 1, duration: 3 },
      ],
      readouts: [{ label: "노광량", from: 0, to: 120, unit: "mJ/cm²", start: 1, duration: 3 }],
    },
  ],

  notes: "노광 직후의 패턴은 눈에 보이지 않는 화학적 차이(잠상)입니다. 모형에서는 구분할 수 있도록 색을 다르게 표시했습니다.",
  caveats: ["선폭과 마스크–기판 간격을 확대했습니다.", "잠상의 보라색은 설명용 표시입니다."],
});
