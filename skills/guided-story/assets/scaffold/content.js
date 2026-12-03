  // =====================================================================
  // content.js (SCAFFOLD): SOURCES, LOOPS and the chapters. Plain data: the build evaluates it without
  // three.js, so no THREE and no scene names here. Every sentence below is a placeholder (견본): replace
  // all of them. references/format.md lists every field; examples/pellicle/content.js is a finished one.
  //
  // In text: **term** where a term is introduced, ==key phrase== for the one phrase of a beat the reader
  // should hold on to (at most one per beat).
  // lv: the depth levels a beat belongs to ('1' 개요, '23' 핵심 and 상세, '3' 상세 only; none = every level).
  // Per chapter, write the 개요 beats first in the list.
  // =====================================================================
  // Sources: key → [what the reader sees, URL]. Every source is cited by some chapter's src.
  const SOURCES = {
    sample: ['견본 출처 (제목, 저자, 연도)', 'https://example.com/']
  };

  // A beat whose motion is the point plays it again after a rest: seconds the motion takes, by
  // 'director.phase'.
  const LOOPS = {
    'plate.on': 1.6,
    'pipe.fill': 3.2,
    'pipe.count': 2.6
  };

  const G = ['견본 묶음'];
  const CHAPTERS = [
    {
      id: 'plate', short: '판과 빛', group: G[0], place: 'plate',
      // the card's title is a sentence that says what the chapter shows
      name: '견본: 장의 제목은 이 장이 보여 주는 것을 한 문장으로 말합니다',
      // the card's text: what this part is for, what goes in and comes out. It does not repeat beat 1.
      brief: '견본: 카드에는 이 부분이 무엇을 위한 것인지만 짧게 씁니다. 자세한 설명은 모델 옆의 문장이 맡습니다.',
      // what the drawing enlarges, simplifies or invents in this chapter
      note: '견본: 그림에서 과장하거나 줄인 것을 적습니다.',
      io: null,
      dir: 'plate', ph: 'on', emph: 'plate', view: 'plate',
      beats: [
        { lv: '1', t: '견본(개요): 이 부분이 하는 일을 ==한 문장으로== 말합니다.',
          at: 'plateE', ph: 'pulse' },
        { lv: '23', t: '견본(핵심): 문장은 가리키는 부분 바로 옆에 나타납니다. 모델은 그 문장이 말하는 것을 ==같은 순간에 보여 줍니다==.',
          at: 'beamTop', ph: 'on', look: [['모델에 붙는 이름', 'plateE', 's']] },
        { lv: '23', t: '견본(핵심): 다음 문장은 앞 문장이 남긴 물음에 답합니다. 시점이 바뀌어 다른 부분을 봅니다.',
          at: 'plateE', view: 'pattern', ph: 'pulse', pic: 'sample', deep: 'more' },
        { lv: '3', t: '견본(상세): 상세에만 있는 문장은 수치, 조건, 예외 하나를 맡습니다.',
          at: 'plateE', view: 'pattern', ph: 'dark', data: 'values' }
      ],
      terms: [['견본 용어', '용어의 뜻을 한두 문장으로 적습니다.']],
      more: ['견본: 본문에 넣기에는 긴 근거와 수치를 여기에 둡니다.'],
      src: ['sample']
    },
    {
      id: 'pipe', short: '관', group: G[0], place: 'pipe',
      name: '견본: 두 번째 장',
      brief: '견본: 장은 모델의 부분마다 하나씩, 대상이 지나가는 순서대로 둡니다.',
      note: '견본: 방울의 크기와 빠르기는 실제와 다릅니다.',
      io: null,
      dir: 'pipe', ph: 'run', emph: 'pipe', view: 'pipe',
      beats: [
        { lv: '1', t: '견본(개요): 한 장에 한두 문장이면 충분합니다.',
          at: 'vesselE', view: 'vessel', emph: 'vessel', ph: 'run' },
        { lv: '23', t: '견본(핵심): 움직임이 요점인 문장은 ==움직임을 되풀이해 보여 줍니다==.',
          at: 'pipeE', ph: 'start', look: [['움직이는 것에 붙는 이름', 'drop', 'n', 'is-att']] },
        { lv: '23', t: '견본(핵심): 넓은 시점은 부분과 부분의 관계를 말할 때 씁니다.',
          at: 'vesselE', view: 'pipeWide', emph: 'all', ph: 'fill' },
        { lv: '3', t: '견본(상세): 값이 자리마다 다른 것은 화살표나 점의 묶음으로 그립니다.',
          at: 'fieldE', view: 'field', emph: 'field', ph: 'run' },
        { lv: '3', t: '견본(상세): 너무 작아 보이지 않는 것은 그 자리를 표시하고 ==크게 확대해 옆에 띄웁니다==.',
          at: 'zoomE', view: 'zoom', emph: 'zoom', ph: 'run', look: [['확대한 단면', 'zoomTop', 'n']] },
        { lv: '3', t: '견본(상세): 물체가 아닌 것(이름, 숫자, 비율)에도 자리와 모양을 줍니다. 이름은 타일, 숫자의 목록은 색이 값인 칸, 비율은 막대입니다.',
          at: 'dataE', view: 'data', emph: 'data', ph: 'count', data: 'shares' }
      ],
      terms: [],
      more: [],
      src: []
    }
  ];
