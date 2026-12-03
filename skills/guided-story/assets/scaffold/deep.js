  // =====================================================================
  // deep.js (SCAFFOLD): deep dives (더 깊이 보기) and the clickable parts. Plain data.
  //
  // A deep dive is a short branch (3 to 6 beats) behind one beat: the "how exactly" that would crowd the
  // beat. The beat that offers it names it in deep. At 핵심 it is optional and leads back to its beat; at 상세
  // it is on the reading path; it is never at 개요 (lv: '23' or '3'). It has the shape of a chapter, plus
  // label (what its button says), and takes its place and group from the beat that offers it.
  // =====================================================================
  const DEEP = [
    {
      id: 'more', lv: '23', short: '더 자세히', label: '견본: 버튼에 쓰는 말',
      name: '견본: 더 깊이 보기의 제목',
      brief: '견본: 이 가지가 답하는 물음을 적습니다.',
      note: '견본: 그림에 대한 설명.',
      dir: 'plate', ph: 'pulse', emph: 'plate', view: 'pattern',
      beats: [
        { t: '견본: 더 깊이 보기도 한 번에 한 가지씩, 모델 위에서 설명합니다.', at: 'plateE', pic: 'sample', pb: 1 },
        { t: '견본: 마지막 문장 다음에는 이 가지를 연 문장으로 돌아갑니다.', at: 'beamTop', view: 'plate', ph: 'on' }
      ],
      terms: [],
      more: [],
      src: []
    }
  ];

  // The parts a reader can click, and their 자유 탐색 markers: [place, marker label, accessible name,
  // the chapter the click opens]. One chapter per place; MARK[place] in views.js is where the marker sits.
  const PARTS = [
    ['plate', '판과 빛', '견본: 판과 그 위를 지나는 빛', 'plate'],
    ['pipe', '관', '견본: 방울이 지나가는 관', 'pipe']
  ];
