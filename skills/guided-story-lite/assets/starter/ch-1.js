// ch-1.js: chapter 1, its card and its beats. Plain data. One chapter per file; replace this one with your
// first chapter, then add ch-2.js, ch-3.js … (reference.md, "A chapter").
CHAPTERS.push({
  id: 'part1', short: '견본',
  name: '견본: 장의 제목은 이 장이 보여 주는 것을 한 문장으로 말합니다',
  brief: '견본: 카드에는 이 부분이 왜 있는지, 무엇을 받아 무엇을 넘기는지만 짧게 씁니다.',
  note: '견본: 그림에서 크게 그리거나 줄인 것을 적습니다.',
  terms: [['견본 용어', '용어의 뜻을 한 문장으로 적습니다.']],
  src: ['sample'],
  beats: [
    { t: '견본: 첫 비트는 이 부분이 무엇인지 ==한 구절로== 말합니다.', at: 'part1Top', ph: 'rest' },
    { t: '견본: 다음 비트에서는 모델이 문장이 말하는 대로 움직입니다.', at: 'part1Lid', ph: 'lift',
      look: [['견본 이름', 'part1Top', 'n']] }
  ]
});
LOOPS['part1.lift'] = 2;
