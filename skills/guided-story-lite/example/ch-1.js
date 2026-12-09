// ch-1.js: chapter 1, the lever. Its director (DIRECT.lever), views and anchors are in scene-1.js.
CHAPTERS.push({
  id: 'lever', short: '레버',
  name: '레버는 손가락 힘을 키워 마스터 실린더의 피스톤을 밉니다',
  brief: '브레이크는 손가락에서 시작합니다. 레버 몸체에 들어 있는 마스터 실린더가 그 힘을 브레이크액의 압력으로 바꿔 호스로 내보냅니다.',
  note: '레버 몸체는 구조만 남겨 단순하게 그렸고, 실린더와 리저버는 속이 보이도록 투명하게 그렸습니다.',
  terms: [
    ['마스터 실린더', '레버 몸체 안의 실린더입니다. 피스톤이 브레이크액을 밀어 압력을 만듭니다.'],
    ['리저버', '여분의 브레이크액을 담아 두는 통입니다. 패드가 닳은 만큼 실린더에 액을 보탭니다.']
  ],
  src: ['wikiBrake'],
  beats: [
    { t: '손가락으로 **레버**를 당기면 레버가 피벗을 축으로 돌아 손잡이 쪽으로 다가옵니다. 피벗 너머의 짧은 끝은 ==푸시로드를 실린더 안으로 밉니다==.',
      at: 'leverFinger', view: 'leverTop', ph: 'pull', look: [['피벗', 'leverPivot', 'n']] },
    { t: '레버는 지렛대입니다. 손가락이 당기는 자리는 피벗에서 멀고 푸시로드를 미는 자리는 가까워서, ==손가락 힘이 몇 배로 커집니다==.',
      at: 'leverShort', view: 'leverTop', ph: 'ratio', look: [['긴 팔', 'leverFinger', 's'], ['짧은 팔', 'leverShort', 'n']] },
    { t: '**마스터 실린더** 안에서 피스톤이 나아가며 앞쪽의 **브레이크액**을 호스로 밀어냅니다. 액체는 거의 줄어들지 않아서 ==피스톤이 민 양만큼 호스 끝의 액이 밀려납니다==.',
      at: 'leverFluid', ph: 'push', look: [['피스톤', 'leverPiston', 'n']] },
    { t: '레버를 놓으면 피스톤이 뒤로 물러나며 **리저버**로 통하는 작은 구멍이 열립니다. 패드가 닳아 늘어난 공간은 ==이 구멍으로 내려온 액이 채웁니다==.',
      at: 'leverPort', ph: 'refill', look: [['리저버', 'leverRes', 'e']] }
  ]
});
LOOPS['lever.pull'] = 2.2;
LOOPS['lever.push'] = 2.4;
LOOPS['lever.refill'] = 2.6;
