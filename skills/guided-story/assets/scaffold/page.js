  // =====================================================================
  // page.js (SCAFFOLD): the page's own text and settings. Plain data.
  // =====================================================================
  const PAGE = {
    // Remove this line when the scaffold's text and scene have been replaced: while it is here the build
    // says so on every run.
    scaffold: true,

    title: '견본: 페이지 제목 · 3D 투어',
    description: '견본: 검색 결과에 보이는 한두 문장.',
    brand: '견본',                       // the top bar's name (short)
    kicker: '견본 · 3D 투어',            // the small line above the intro's title
    h1: '견본: 무엇을 설명하는 투어인지',
    // the intro: what the subject is and what the tour covers, in two or three sentences
    intro: '견본: 대상이 무엇이고 이 투어가 무엇을 다루는지 두세 문장으로 씁니다.',
    // the big parts of the tour, as chips under the intro (default: the chapters' groups)
    flow: ['견본 묶음'],
    flowLabel: '투어의 부분',
    // extra lines for the intro's how-to-read list (HTML allowed)
    how: [],
    // what a chapter is called: '단계' for a process or pipeline, '장' for a structure or a subject
    unit: '장',
    // the depth levels the page has (1 개요, 2 핵심, 3 상세) and the one the intro starts on
    levels: [1, 2, 3],
    startLevel: 2,
    // the stage, when the defaults do not fit the model's size: fog [near, far] in scene units, the
    // camera's near and far planes, zoom [closest, farthest], exposure, light (1 = default)
    stage: { fog: [40, 110] },
    // the canvas's description for screen readers
    canvasLabel: '견본: 3D 모델이 무엇을 보여 주는지 한 문장. 드래그하면 회전하고, 스크롤하면 확대·축소되며, 부분을 누르면 그 부분의 설명으로 이동합니다.'
  };
