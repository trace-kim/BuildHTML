// 00-world.js — the persistent workpiece and page-level settings.
// Everything here stays on screen in every stage. Station equipment belongs in the stage files.
P3D.world({
  title: "포토레지스트 패터닝",
  subtitle: "도포 · 베이크 · 노광 · 현상",
  lang: "ko",
  scaleNote: "막 두께와 선폭은 확대해 그렸습니다 · 실제 값은 적층 구조 참조",
  about: "사각 기판 위에 포토레지스트 패턴을 만드는 네 공정을 보여 주는 교육용 모형입니다. 장비 형상과 시간은 단순화했습니다.",

  options: [
    {
      id: "tone", label: "레지스트 극성", default: "positive",
      help: "빛을 받은 부분이 현상액에 녹는지(양성), 남는지(음성)를 정합니다.",
      choices: [{ id: "positive", label: "양성 레지스트" }, { id: "negative", label: "음성 레지스트" }],
    },
  ],

  objects: [
    // Workpiece. Units are arbitrary; the substrate is 60 wide so details stay readable.
    { id: "substrate", type: "box", size: [60, 3, 60], position: [0, 10, 0], color: "quartz", material: "glass",
      label: "기판", info: "석영 유리 · 실제 두께 6.35 mm" },

    // The resist is a line/space pattern from the start. While both halves share one colour and
    // have no edge lines it reads as one continuous film; later stages change only one half.
    //   resist.keep = strips under the opaque mask lines     resist.open = strips under the clear gaps
    { id: "resist", type: "pattern", size: [60, 60], thickness: 1.2, count: 6, duty: 0.5, axis: "z",
      place: { on: "substrate" }, color: "resist", edges: false, grow: 0,
      label: "포토레지스트", info: "실제 두께 약 500 nm" },
  ],

  structure: {
    title: "적층 구조",
    layers: [
      { object: "substrate", name: "석영 기판", text: "6.35 mm" },
      { object: "resist", name: "포토레지스트", text: "약 500 nm" },
    ],
  },

  sources: [
    { label: "예제 장면 — 수치는 설명용 대표값입니다." },
  ],
});
