  // =====================================================================
  // page.js: the page's own text and settings. Plain data (the build evaluates it without THREE).
  // =====================================================================
  const PAGE = {
    title: '포토마스크 펠리클: 원리와 구조, 막의 소재, 차세대 EUV의 과제 · 3D 투어',
    description: '포토마스크 펠리클의 원리, DUV와 EUV 펠리클의 구조, EUV 막의 소재(금속 실리사이드와 탄소 나노튜브)와 그 소재를 고른 이유, 차세대 EUV 노광기를 위한 후보와 난이도를 3D 모델 위에서 설명하는 투어.',
    brand: '포토마스크 펠리클',
    kicker: '펠리클 · 3D 투어',
    h1: '포토마스크 펠리클: 원리와 구조, 막의 소재, 차세대 EUV의 과제',
    intro: '펠리클은 포토마스크의 패턴 면 위에 씌우는 얇은 막입니다. 이 투어는 펠리클이 먼지를 막는 원리, DUV와 EUV 펠리클의 구조, EUV 막의 소재(금속 실리사이드와 CNT)와 그 소재를 고른 이유, 차세대 EUV 노광기를 위한 후보와 난이도를 3D 모델 위에서 설명합니다.',
    flow: ['정의와 원리', 'DUV와 EUV의 구조', '막의 소재', '차세대 EUV'],
    flowLabel: '투어의 네 부분',
    how: ['계산의 근거와 더 자세한 물리는 ‘더 깊이 보기’에 있습니다.'],
    // what the page calls a chapter: this page explains a structure, so 장 (a process would say 단계)
    unit: '장',
    levels: [1, 2, 3],
    startLevel: 2,
    // the stage: the camera may come very close (a 0.3 mm particle) and go far out (a model 46 units wide)
    stage: { near: 0.01, far: 300, zoom: [0.3, 80] },
    canvasLabel: 'DUV와 EUV 포토마스크, 그 위의 펠리클, 막 소재를 비교하는 3D 모델. 드래그하면 회전하고, 스크롤하면 확대·축소되며, 부분을 누르면 그 부분을 설명하는 장으로 이동합니다.',
    staticIntro: '펠리클의 원리와 DUV·EUV 펠리클의 구조, EUV 막의 소재와 차세대 후보를 설명합니다. 자바스크립트를 켠 브라우저에서 열면 각 장을 3D 모델과 함께 볼 수 있으며, 아래는 같은 내용을 글로 옮긴 것입니다.'
  };
