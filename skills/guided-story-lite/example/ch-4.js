// ch-4.js: chapter 4, the rotor. Its director (DIRECT.rotor), views and anchors are in scene-4.js.
CHAPTERS.push({
  id: 'rotor', short: '로터',
  name: '로터는 바퀴의 운동 에너지를 열로 바꿉니다',
  brief: '로터는 허브에 볼트로 고정된 강철 원판으로, 바퀴와 함께 돕니다. 패드가 로터를 붙잡으면 마찰이 바퀴를 멈추고, 그 에너지는 열로 남습니다.',
  note: '로터는 지름 160 mm로 그렸습니다. 열은 어두운 빨강에서 주황으로 나타냈고, 회전은 실제보다 느립니다.',
  terms: [
    ['로터', '허브에 고정되어 바퀴와 함께 도는 강철 원판입니다.'],
    ['끓는점', 'DOT 4 브레이크액은 새것일 때 230 °C 이상, 수분을 머금은 뒤에도 155 °C 이상에서 끓어야 합니다.']
  ],
  src: ['wikiBrake', 'fmvss116'],
  beats: [
    { t: '패드가 돌고 있는 **로터**를 붙잡으면 마찰이 회전을 늦춥니다. 바퀴의 운동 에너지는 ==마찰열이 되어 로터와 패드에 쌓입니다==.',
      at: 'rotorRing', emph: 'brake', ph: 'stop' },
    { t: '긴 내리막에서 브레이크를 계속 잡으면 열이 빠져나가는 것보다 빨리 쌓입니다. 로터가 달아오르고 ==열이 패드를 거쳐 캘리퍼로 번집니다==.',
      at: 'rotorContact', view: 'rotorHeat', emph: 'brake', ph: 'heat' },
    { t: '열이 캘리퍼의 브레이크액을 끓이면 ==피스톤 뒤에 증기 기포가 생깁니다==. 기포는 눌리면 줄어들어서, 레버가 손잡이까지 들어가도 패드를 세게 누르지 못합니다.',
      at: 'caliperFluid', view: 'caliper', emph: 'brake', ph: 'boil', look: [['패드', 'caliperPad', 'n']] },
    { t: '로터의 구멍과 넓은 면은 ==달리는 동안 열을 공기로 내보냅니다==. 브레이크를 놓으면 로터가 식고 레버를 당기는 느낌도 돌아옵니다.',
      at: 'rotorTop', ph: 'cool' }
  ]
});
LOOPS['rotor.stop'] = 3.0;
LOOPS['rotor.boil'] = 2.6;
LOOPS['rotor.cool'] = 4.0;
