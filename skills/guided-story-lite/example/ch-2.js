// ch-2.js: chapter 2, the hose. Its director (DIRECT.hose), views and anchors are in scene-2.js.
CHAPTERS.push({
  id: 'hose', short: '호스',
  name: '호스 속의 브레이크액이 압력을 캘리퍼까지 전합니다',
  brief: '레버와 캘리퍼는 브레이크액으로 가득 찬 호스 하나로 이어집니다. 케이블처럼 당기지 않고 액체로 밀기 때문에, 호스가 어떻게 휘어 있어도 힘이 그대로 전해집니다.',
  note: '호스는 실제보다 짧고 굵게 그렸고, 한 구간을 투명하게 해 속의 액이 보이게 했습니다. 압력이 퍼지는 속도는 눈에 보이도록 늦췄습니다.',
  terms: [
    ['파스칼의 원리', '닫힌 액체의 한 곳에 가한 압력이 액체 전체에 같은 크기로 전해진다는 원리입니다.'],
    ['블리딩', '새 브레이크액을 밀어 넣어 호스와 캘리퍼 속의 공기를 빼내는 정비 작업입니다.']
  ],
  src: ['wikiPascal', 'wikiBrake'],
  beats: [
    { t: '레버를 당기면 압력이 호스를 따라 캘리퍼까지 퍼지고, 캘리퍼의 피스톤이 움직이기 시작합니다. 실제로는 ==당기는 순간 거의 동시에== 일어납니다.',
      at: 'hoseNearCaliper', view: 'hoseWide', emph: 'chain', ph: 'pulse' },
    { t: '닫힌 액체에 가한 압력은 ==어느 곳에서나 같은 크기로 전해집니다==. 이것을 **파스칼의 원리**라고 합니다.',
      at: 'hoseCore', ph: 'pascal', pic: 'pascal' },
    { t: '호스에 **공기 방울**이 들어가면 레버를 당길 때 공기부터 줄어듭니다. 그래서 레버가 ==물렁하게 깊이 들어가고== 패드는 약하게 닿습니다.',
      at: 'hoseBubble', ph: 'air' },
    { t: '정비할 때는 캘리퍼의 블리드 니플을 열고 새 액을 밀어 넣는데, 이 작업을 **블리딩**이라고 합니다. ==공기 방울이 액에 밀려 니플 밖으로 빠져나갑니다==.',
      at: 'caliperNipple', view: 'hoseBleed', emph: 'bleed', ph: 'bleed' }
  ]
});
LOOPS['hose.pulse'] = 2.4;
LOOPS['hose.air'] = 2.6;
LOOPS['hose.bleed'] = 3.2;
