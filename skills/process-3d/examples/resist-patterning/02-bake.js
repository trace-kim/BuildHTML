// 02-bake.js — soft bake on a hot plate.
P3D.stage({
  id: "bake",
  group: "레지스트 막 형성",
  title: "소프트 베이크",
  summary: "핫플레이트로 기판을 가열해 막에 남은 용매를 날려 보냅니다.",

  objects: [
    { id: "hotplate", type: "box", size: [78, 6, 78], place: { under: "substrate" }, color: "graphite", material: "metal",
      label: "핫플레이트", info: "약 90–110 °C" },
    { id: "vapor", type: "particles", from: "resist.top", to: [0, 44, 0], count: 120,
      spread: [26, 0.2, 26], spreadTo: [30, 2, 30], color: "steam", size: 1.1, speed: 9 },
  ],

  cues: [
    {
      title: "핫플레이트에서 올라오는 열",
      text: "기판을 핫플레이트에 올리면 열이 기판을 지나 레지스트 막까지 전달됩니다. 막에 남아 있던 용매가 증발해 위로 빠져나갑니다.",
      camera: { focus: ["hotplate", "substrate", "vapor"], view: "iso" },
      labels: ["hotplate", { on: "vapor", text: "증발하는 용매" }],
      actions: [
        { target: "hotplate", to: { color: "hot", glow: 0.5 }, start: 0.3, duration: 2 },
        { emit: "vapor", start: 1.2, duration: 5 },
      ],
      readouts: [{ label: "플레이트 온도", from: 23, to: 100, unit: "°C", start: 0.3, duration: 2.5 }],
    },
    {
      title: "용매가 빠져 단단해진 막",
      text: "용매가 줄어들면 막이 조금 더 얇아지고 단단해집니다. 이 상태가 되어야 다음 노광에서 빛에 대한 반응이 일정합니다.",
      camera: { focus: "resist", view: "low", zoom: 1.3 },
      anchor: "resist.top",
      actions: [
        { target: "resist", to: { grow: 0.86 }, start: 0.3, duration: 2.5 },
        { target: "hotplate", to: { color: "graphite", glow: 0 }, start: 2.2, duration: 1.6 },
      ],
      readouts: [{ label: "잔류 용매", from: 20, to: 4, unit: "%", start: 0.3, duration: 2.5 }],
    },
  ],

  caveats: ["온도와 잔류 용매 비율은 설명용 대표값입니다."],
});
