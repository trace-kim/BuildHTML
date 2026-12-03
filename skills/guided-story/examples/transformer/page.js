  // =====================================================================
  // page.js: the page's own text and settings. Plain data (the build evaluates it without THREE).
  // =====================================================================
  const PAGE = {
    title: '챗봇이 다음 단어를 고르는 과정: 트랜스포머 언어 모델 3D 투어',
    description: '사전 지식 없이 볼 수 있도록, 트랜스포머 언어 모델이 ‘서울은 한국의 수도, 도쿄는’ 다음에 ‘일본’을 고르기까지의 계산을 3D 모델 위에서 한두 문장씩 설명하는 투어.',
    brand: '언어 모델 들여다보기',
    kicker: '사전 지식 없이 보는 3D 투어',
    h1: '챗봇이 다음 단어를 고르는 과정',
    intro: 'ChatGPT 같은 챗봇은 답을 한 번에 써 내지 않습니다. 다음에 올 단어를 하나 고르고, 그 단어를 붙인 글로 다시 다음 단어를 고르는 일을 되풀이합니다. 이 투어는 ‘서울은 한국의 수도, 도쿄는’ 다음에 문장에 없는 ‘일본’이 나오기까지, 트랜스포머 언어 모델 안에서 일어나는 계산을 3D 모델의 아래쪽 부분부터 차례로 설명합니다.',
    flow: ['글을 벡터로', '층 안의 계산', '다음 토큰 고르기', '학습'],
    flowLabel: '투어의 네 부분',
    how: ['더 알아볼 내용이 있는 설명에는 ‘더 깊이 보기’ 버튼이 있습니다. 누르면 그 내용을 설명 몇 개로 자세히 보여 주고, 끝나면 보던 설명으로 돌아옵니다.'],
    // a computation that runs from the bottom of the model to the top: its chapters are steps
    unit: '단계',
    // this example has the one level the original page had; examples/pellicle shows all three
    levels: [2],
    startLevel: 2,
    stage: { near: 0.05, far: 220, zoom: [1.5, 70] },
    // a model's name or a hyphenated Latin word never breaks across lines
    nowrap: /(Gemma \d+ \d+B|Llama \d+|[A-Za-z][A-Za-z0-9.]*(?:-[A-Za-z0-9.]+)+)/g,
    canvasLabel: '트랜스포머 언어 모델의 3D 모델. 드래그하면 회전하고, 스크롤하면 확대·축소되며, 부분을 누르면 그 부분을 설명하는 단계로 이동합니다.',
    staticIntro: '트랜스포머 언어 모델이 ‘서울은 한국의 수도, 도쿄는’ 다음에 ‘일본’을 고르기까지의 계산을 단계별로 설명합니다. 브라우저에서 자바스크립트를 켜고 열면 각 단계를 3D 모델과 함께 볼 수 있습니다. 아래는 같은 내용을 글로만 옮긴 것입니다.'
  };
