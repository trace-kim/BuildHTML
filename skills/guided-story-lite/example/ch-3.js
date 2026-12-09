// ch-3.js: chapter 3, the caliper. Its director (DIRECT.caliper), view and anchors are in scene-3.js.
CHAPTERS.push({
  id: 'caliper', short: '캘리퍼', emph: 'brake',
  name: '캘리퍼의 피스톤이 패드를 로터 양쪽에 붙입니다',
  brief: '캘리퍼는 로터 가장자리를 양쪽에서 감싼 부품입니다. 호스에서 온 압력으로 피스톤을 움직여 패드를 로터에 누릅니다.',
  note: '캘리퍼 몸체는 속이 보이도록 투명하게 그렸습니다. 패드와 로터 사이의 틈은 보이도록 실제보다 훨씬 넓게 그렸습니다.',
  terms: [
    ['캘리퍼', '로터를 사이에 두고 피스톤과 패드를 품은 몸체입니다.'],
    ['씰', '피스톤을 둘러싼 고무 링입니다. 액이 새지 않게 막고, 레버를 놓으면 피스톤을 조금 되돌립니다.']
  ],
  src: ['wikiBrake', 'wikiPascal'],
  beats: [
    { t: '압력이 캘리퍼 안의 **피스톤** 두 개를 로터 쪽으로 밉니다. 피스톤 앞의 **패드**가 ==로터의 양쪽 면에 닿습니다==.',
      at: 'caliperPad', ph: 'press', look: [['피스톤', 'caliperPiston', 'n']] },
    { t: '캘리퍼의 피스톤은 마스터 실린더의 피스톤보다 넓습니다. 같은 압력이 더 넓은 면을 미므로 ==힘은 면적에 비례해 커집니다==.',
      at: 'caliperPiston', ph: 'area', pic: 'area' },
    { t: '두 피스톤은 마주 보고 같은 힘으로 밉니다. 그래서 로터는 한쪽으로 밀리지 않고 ==양쪽에서 같은 힘으로 집힙니다==.',
      at: 'caliperArrow', ph: 'clamp' },
    { t: '레버를 놓으면 압력이 빠지고, 피스톤을 감싼 고무 **씰**이 피스톤을 살짝 끌어당깁니다. 패드가 ==로터에서 조금 떨어져== 바퀴가 다시 자유롭게 돕니다.',
      at: 'caliperSeal', ph: 'release' }
  ]
});
LOOPS['caliper.press'] = 2.0;
LOOPS['caliper.release'] = 2.4;
