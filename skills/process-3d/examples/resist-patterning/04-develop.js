// 04-develop.js — development. The option "tone" decides which strips dissolve.
P3D.stage({
  id: "develop",
  group: "패턴 형성",
  title: "현상",
  summary: (o) => o.tone === "positive"
    ? "현상액이 빛을 받은 띠를 녹여 내고, 가려졌던 띠가 선으로 남습니다."
    : "현상액이 빛을 받지 않은 띠를 녹여 내고, 빛을 받아 굳은 띠가 선으로 남습니다.",

  objects: [
    { id: "devNozzle", type: "box", size: [64, 3, 4], place: { above: "resist", gap: 16 }, color: "aluminum", material: "metal",
      label: "현상액 노즐" },
    { id: "developer", type: "particles", from: "devNozzle.bottom", to: "resist.top", count: 160,
      spread: [30, 0.2, 1], spreadTo: [30, 0.2, 26], color: "water", size: 0.9 },
  ],

  cues: [
    {
      title: "막 전체에 뿌려지는 현상액",
      text: "노즐이 현상액을 막 전체에 고르게 뿌립니다. 현상액은 화학 성질이 바뀐 띠와 바뀌지 않은 띠를 서로 다른 속도로 녹입니다.",
      camera: { focus: ["devNozzle", "substrate"], view: "iso" },
      labels: ["devNozzle"],
      actions: [
        { emit: "developer", start: 0.4, duration: 4 },
      ],
    },
    {
      title: (o) => o.tone === "positive" ? "빛을 받은 띠가 녹아 생긴 홈" : "가려진 띠가 녹아 생긴 홈",
      text: (o) => o.tone === "positive"
        ? "양성 레지스트에서는 빛을 받은 띠가 현상액에 녹습니다. 띠가 바닥까지 사라지면 그 자리에 기판이 드러나고, 가려졌던 띠가 선으로 남습니다."
        : "음성 레지스트에서는 빛을 받은 띠가 굳어서 남습니다. 가려졌던 띠가 현상액에 녹아 사라지고 그 자리에 기판이 드러납니다.",
      camera: { focus: ["resist.keep.2", "resist.open.3", "resist.keep.3"], view: { yaw: 18, pitch: 18 }, zoom: 0.85 },
      anchor: "resist.open.3",
      actions: [
        { emit: "developer", start: 0, duration: 3.2 },
        { shrink: "resist.open", start: 0.6, duration: 3, when: { tone: "positive" } },
        { shrink: "resist.keep", start: 0.6, duration: 3, when: { tone: "negative" } },
      ],
      readouts: [{ label: "남은 두께", from: 430, to: 0, unit: "nm", start: 0.6, duration: 3 }],
    },
    {
      title: "기판 위에 남은 선 패턴",
      text: "세정과 건조를 마치면 레지스트 선과 그 사이의 홈이 남습니다. 이 요철이 다음 식각 공정에서 기판을 가리는 마스크가 됩니다.",
      camera: { focus: "substrate", view: "high", zoom: 1.1 },
      actions: [
        { move: "devNozzle", by: [0, 30, 0], start: 0, duration: 1.2 },
        { hide: "devNozzle", start: 0.2, duration: 1 },
      ],
    },
  ],

  caveats: ["현상 시간과 두께 변화는 설명용 대표값입니다."],
});
