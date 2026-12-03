  // ---------- content ----------
  // Plain data and pure helpers only: the build evaluates this file on its own to check it and to write
  // the static text version. In text, **…** marks a term where it is introduced, and ==…== the one phrase
  // of a beat the reader should hold on to (at most one per beat).

  // Sources: [label, url].
  const SOURCES = {
    vaswani: ['Vaswani 외, “Attention Is All You Need”, 2017', 'https://arxiv.org/abs/1706.03762'],
    gpt2: ['Radford 외, “Language Models are Unsupervised Multitask Learners”(GPT-2), 2019', 'https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf'],
    gpt3: ['Brown 외, “Language Models are Few-Shot Learners”(GPT-3), 2020', 'https://arxiv.org/abs/2005.14165'],
    bpe: ['Sennrich 외, “Neural Machine Translation of Rare Words with Subword Units”(BPE), 2016', 'https://arxiv.org/abs/1508.07909'],
    w2v: ['Mikolov 외, “Efficient Estimation of Word Representations in Vector Space”, 2013', 'https://arxiv.org/abs/1301.3781'],
    rope: ['Su 외, “RoFormer: Enhanced Transformer with Rotary Position Embedding”, 2021', 'https://arxiv.org/abs/2104.09864'],
    resnet: ['He 외, “Deep Residual Learning for Image Recognition”, 2015', 'https://arxiv.org/abs/1512.03385'],
    frame: ['Elhage 외(Anthropic), “A Mathematical Framework for Transformer Circuits”, 2021', 'https://transformer-circuits.pub/2021/framework/index.html'],
    olsson: ['Olsson 외(Anthropic), “In-context Learning and Induction Heads”, 2022', 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html'],
    geva21: ['Geva 외, “Transformer Feed-Forward Layers Are Key-Value Memories”, 2021', 'https://arxiv.org/abs/2012.14913'],
    geva23: ['Geva 외, “Dissecting Recall of Factual Associations in Auto-Regressive Language Models”, 2023', 'https://arxiv.org/abs/2304.14767'],
    rome: ['Meng 외, “Locating and Editing Factual Associations in GPT”, 2022', 'https://arxiv.org/abs/2202.05262'],
    tenney: ['Tenney 외, “BERT Rediscovers the Classical NLP Pipeline”, 2019', 'https://arxiv.org/abs/1905.05950'],
    lens: ['nostalgebraist, “interpreting GPT: the logit lens”, 2020', 'https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens'],
    tuned: ['Belrose 외, “Eliciting Latent Predictions from Transformers with the Tuned Lens”, 2023', 'https://arxiv.org/abs/2303.08112'],
    holtzman: ['Holtzman 외, “The Curious Case of Neural Text Degeneration”(top-p 샘플링), 2019', 'https://arxiv.org/abs/1904.09751'],
    backprop: ['Rumelhart·Hinton·Williams, “Learning representations by back-propagating errors”, Nature, 1986', 'https://www.nature.com/articles/323533a0'],
    kaplan: ['Kaplan 외, “Scaling Laws for Neural Language Models”, 2020', 'https://arxiv.org/abs/2001.08361'],
    gemma4: ['Google, Gemma 4 31B 모델 카드와 설정 파일(Hugging Face), 2026', 'https://huggingface.co/google/gemma-4-31B-it'],
    glm53: ['Z.ai, GLM-5.3 모델 카드와 설정 파일(Hugging Face), 2026', 'https://huggingface.co/zai-org/GLM-5.3'],
    dsv4: ['DeepSeek, DeepSeek-V4-Pro 모델 카드와 설정 파일(Hugging Face), 2026', 'https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro'],
    gpt2cfg: ['OpenAI, GPT-2 모델 카드와 설정 파일(Hugging Face)', 'https://huggingface.co/openai-community/gpt2'],
    llama3: ['Meta, “Introducing Meta Llama 3”, 2024', 'https://ai.meta.com/blog/meta-llama-3/'],
    gemma3: ['Google, Gemma 3 27B 모델 카드(Hugging Face), 2025', 'https://huggingface.co/google/gemma-3-27b-it'],
    qwen3: ['Alibaba, “Qwen3: Think Deeper, Act Faster”, 2025', 'https://qwenlm.github.io/blog/qwen3/'],
    // the deep dives' sources (titles and numbers checked 2026-11-30)
    gelu: ['Hendrycks·Gimpel, “Gaussian Error Linear Units (GELUs)”, 2016', 'https://arxiv.org/abs/1606.08415'],
    glu: ['Shazeer, “GLU Variants Improve Transformer”, 2020', 'https://arxiv.org/abs/2002.05202'],
    moe17: ['Shazeer 외, “Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer”, 2017', 'https://arxiv.org/abs/1701.06538'],
    dsv3: ['DeepSeek-AI, “DeepSeek-V3 Technical Report”, 2024', 'https://arxiv.org/abs/2412.19437'],
    fan: ['Fan 외, “Hierarchical Neural Story Generation”(top-k 샘플링), 2018', 'https://arxiv.org/abs/1805.04833'],
    pope: ['Pope 외, “Efficiently Scaling Transformer Inference”, 2022', 'https://arxiv.org/abs/2211.05102'],
    gqa: ['Ainslie 외, “GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints”, 2023', 'https://arxiv.org/abs/2305.13245'],
    adam: ['Kingma·Ba, “Adam: A Method for Stochastic Optimization”, 2014', 'https://arxiv.org/abs/1412.6980'],
    instructgpt: ['Ouyang 외, “Training language models to follow instructions with human feedback”(InstructGPT), 2022', 'https://arxiv.org/abs/2203.02155'],
    christiano: ['Christiano 외, “Deep Reinforcement Learning from Human Preferences”, 2017', 'https://arxiv.org/abs/1706.03741'],
    dpo: ['Rafailov 외, “Direct Preference Optimization: Your Language Model is Secretly a Reward Model”, 2023', 'https://arxiv.org/abs/2305.18290'],
    r1: ['DeepSeek-AI, “DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning”, 2025', 'https://arxiv.org/abs/2501.12948'],
    lima: ['Zhou 외, “LIMA: Less Is More for Alignment”, 2023', 'https://arxiv.org/abs/2305.11206']
  };

  // Sizes of real models, read from their published config files, model cards or papers (checked 2026-11-27).
  // [name, maker, year, layers, vector length, heads per layer, token types, parameters (text), parameters (number), note, source key]
  const MODELS = [
    ['GPT-2 (가장 작은 모델)', 'OpenAI', '2019', 12, 768, 12, 50257, '1억 2,400만', 1.24e8, '', 'gpt2cfg'],
    ['GPT-3', 'OpenAI', '2020', 96, 12288, 96, null, '1,750억', 1.75e11, '', 'gpt3'],
    ['Gemma 4 31B', 'Google', '2026', 60, 5376, 32, 262144, '307억', 3.07e10, '', 'gemma4'],
    ['GLM-5.3', 'Z.ai', '2026', 78, 6144, 64, 154880, '약 7,530억', 7.53e11, 'MoE', 'glm53'],
    ['DeepSeek-V4-Pro', 'DeepSeek', '2026', 61, 7168, 128, 129280, '약 1조 6천억', 1.6e12, 'MoE', 'dsv4']
  ];

  // The tour. One chapter per part of the model, in the order the computation passes them (bottom to top),
  // so that a click on a part opens the chapter next to the one the reader is in, never one far away. The
  // whole tour follows one question: how the model gets from ‘서울은 한국의 수도, 도쿄는’ to ‘일본’, a word
  // the sentence does not contain. Each chapter shows what its part adds to that answer.
  //   beat: t   one idea in one or two sentences, revealed one at a time inside the 3D view next to the part
  //             they describe; at: the anchor the note is placed beside;
  //         lead  the anchor its leader line follows, when that differs (a tile in flight);
  //         side  the side of the subject the note takes ('e', 'n', 'w') instead of the one the layout would
  //               choose (step's two beats on the last loss bar, which shrinks while they play);
  //         view / dir / ph / emph   camera view, director, phase and emphasis set (default: the chapter's);
  //         look  part names pinned to the model [[text, anchor, side]]; data: a set of live values
  //               shown on the model (DATA in the story part);
  //         pic / pb  a close-up drawn in the note where the 3D model cannot show the idea (DRAW key and
  //               the stage of that drawing);
  //         deep  the deep dive (DEEP, below) this beat offers, for the reader who wants the detail behind it.
  //   brief: what the part does, shown in the card through the whole chapter; note: what is illustrative;
  //   terms: [term, definition] introduced in the chapter; more: details and real numbers behind 자세히;
  //   links: further reading; src: keys of SOURCES; place: the part of the model the chapter is about.
  const G = ['들어가며', '글을 벡터로', '층 안의 계산', '다음 토큰 고르기', '학습', '정리'];
  const CHAPTERS = [
    // ---------- 들어가며 ----------
    { id: 'intro', short: '다음 단어 예측', group: G[0], name: '언어 모델은 다음에 올 단어를 예측합니다',
      brief: '언어 모델은 지금까지의 글 다음에 올 단어마다 확률을 매깁니다. 챗봇의 긴 답도 이 계산을 되풀이해 만든 것입니다. 화면의 3D 모델은 ‘서울은 한국의 수도, 도쿄는’ 다음에 ‘일본’을 고르는 계산을 보여 줍니다.',
      note: '확률은 설명을 위해 정한 값입니다.',
      dir: 'sweep', ph: 'loop', emph: 'all', view: 'all', place: null,
      beats: [
        { t: 'ChatGPT 같은 챗봇의 답은 **언어 모델**이 만듭니다. 화면의 3D 모델이 언어 모델 하나이고, 계산은 맨 아래에서 시작해 위로 올라갑니다.',
          at: 'towerR', look: [['모델에 넣은 문장', 'text', 's'], ['다음 단어의 확률', 'bar0', 'n']] },
        { t: '모델에 넣은 문장은 ‘서울은 한국의 수도, 도쿄는’입니다. 모델이 할 일은 ==그다음에 올 단어를 예측하는 것==입니다.',
          at: 'ask', view: 'bottom', dir: 'tokens', ph: 'ask', emph: 'ask' },
        { t: '모델은 단어 하나를 바로 정하지 않고, ==올 수 있는 단어마다 확률을 매깁니다==. 이 문장에서는 ‘일본’이 72%로 가장 높습니다.',
          at: 'bar0', view: 'logits', dir: 'logits', ph: 'still', emph: 'logits', data: 'bars' },
        { t: '그런데 ‘일본’은 문장 어디에도 없습니다. 앞 구절 ‘서울은 한국의 수도’를 보면 나라 이름이 올 차례이고, ==도쿄가 어느 나라의 도시인지는 모델이 알고 있어야== 합니다.',
          at: 'tile6', view: 'tokens', dir: 'tokens', ph: 'hint', emph: 'tokens' },
        { t: '모델 안에서 이 두 정보는 ==마지막 단어 ‘는’의 자리==로 모입니다. 맨 위에서 다음 단어를 정하는 것도 이 자리의 계산입니다.',
          at: 'laneR', view: 'tower', dir: 'tokens', ph: 'last', emph: 'lastLane' }
      ],
      terms: [
        ['언어 모델', '주어진 글 다음에 올 단어(정확히는 토큰)의 확률을 계산하는 모델. 챗봇에 쓰는 큰 언어 모델을 LLM(대규모 언어 모델)이라고 합니다.'],
        ['트랜스포머', '오늘날 챗봇에 쓰는 언어 모델 대부분이 바탕으로 삼는 신경망 구조. 2017년에 발표되었습니다.']
      ],
      more: [
        'ChatGPT, Gemini, Claude 같은 챗봇은 모두 언어 모델을 바탕으로 만들어졌습니다. 화면의 3D 모델은 이런 언어 모델이 공통으로 쓰는 구조인 트랜스포머(Transformer)를 단순하게 그린 것입니다. GPT는 Generative Pre-trained Transformer의 약자입니다.',
        '트랜스포머는 2017년 구글 연구진의 논문 「Attention Is All You Need」에서 발표되었습니다. 원래는 번역용이어서 입력을 읽는 부분(인코더)과 출력을 쓰는 부분(디코더)이 따로 있었습니다. 지금의 챗봇은 대부분 디코더만 쓰며, 이 투어도 그 구조를 설명합니다.'
      ],
      src: ['gpt2', 'gpt3', 'vaswani'] },

    // ---------- 글을 벡터로 ----------
    { id: 'tokens', short: '토큰', group: G[1], name: '문장을 토큰으로 나눕니다',
      brief: '토큰은 단어 하나일 때도 있고 단어의 일부일 때도 있습니다. 앞에서 ‘단어’라고 한 것도 정확히는 토큰이고, 이 문장의 마지막 토큰은 조사 ‘는’입니다.',
      note: '토큰을 나눈 위치는 설명을 위해 정했습니다. 실제 결과는 모델마다 다릅니다.',
      dir: 'tokens', ph: 'still', emph: 'tokens', view: 'tokens', place: 'tokens',
      beats: [
        { t: '모델은 먼저 문장을 **토큰**(token)이라는 조각으로 자릅니다. 이 문장은 ==토큰 8개==가 됩니다.',
          at: 'tileR', ph: 'drop', look: [['문장', 'textL', 'ws']] },
        { t: '자주 쓰이는 말은 통째로 토큰 하나가 되고, ==드문 말은 여러 토큰으로 쪼개집니다==.',
          at: 'tileR', pic: 'rareWord' },
        { t: '한국어에서는 ‘도쿄는’이 ‘도쿄’와 ‘는’으로 나뉘듯이, ==단어와 조사가 따로 토큰이 되는== 경우가 많습니다.',
          at: 'tile7', ph: 'pairs', data: 'pairs' }
      ],
      terms: [['토큰', '모델이 글을 읽고 쓰는 단위.']],
      more: [
        '어떤 글자 묶음을 토큰으로 삼을지는 모델을 만들 때 정합니다. 대량의 글에서 자주 붙어 나오는 글자들을 차례로 묶어 가는 방식(BPE 등)을 많이 씁니다. 띄어쓰기는 보통 뒤따르는 토큰의 일부로 다룹니다.',
        '챗봇의 입력 길이 제한과 API 요금도 글자 수가 아니라 토큰 수로 셉니다.'
      ],
      src: ['bpe'] },

    { id: 'embed', short: '임베딩', group: G[1], name: '토큰마다 정해진 벡터를 꺼냅니다',
      brief: '모델은 숫자로만 계산하므로 토큰을 먼저 숫자로 바꿉니다. 토큰마다 숫자 수백에서 수천 개로 된 벡터가 정해져 있고, 이후의 계산은 모두 이 벡터로 합니다.',
      note: '토큰 번호와 벡터의 숫자는 설명을 위해 정한 값입니다. 벡터는 12칸으로, 표는 48줄로 줄여 그렸습니다.',
      dir: 'embed', ph: 'filled', emph: 'embed', view: 'embed', place: 'embed',
      beats: [
        { t: '모델이 아는 토큰은 수만에서 수십만 종류이고, 토큰마다 번호가 있습니다. 모델은 번호마다 숫자를 한 줄씩 적어 둔 표에서 ==그 번호의 줄을 꺼내== 토큰 자리에 놓습니다.',
          at: 'embRow', ph: 'fly', data: 'lookup' },
        { t: '이렇게 숫자를 한 줄로 늘어놓은 것을 **벡터**(vector)라고 합니다. 칸 하나가 숫자 하나이고, ==숫자가 클수록 칸이 밝습니다==.',
          at: 'v7_0', view: 'vec', ph: 'one', emph: 'vec', data: 'cellNums' },
        { t: '토큰을 나타내는 이 벡터를 **임베딩**(embedding)이라고 하고, 벡터를 꺼낸 표를 임베딩 표라고 합니다. 토큰 8개가 벡터 8개가 되었습니다.',
          at: 'v7_0', look: [['임베딩 표', 'embMat', 'n']] },
        { t: '학습을 마친 모델에서는 ==뜻이 비슷한 토큰끼리 벡터도 비슷합니다==. 같은 수도인 ‘서울’과 ‘도쿄’의 벡터도 서로 닮았습니다.',
          at: 'v6_0', ph: 'similar', pic: 'spaceMap' },
        { t: '다만 ‘는’의 임베딩은 어느 문장에 있든 똑같습니다. ==앞에 ‘도쿄’가 있다는 정보는 아직 이 벡터에 없습니다==.',
          at: 'v7_0', ph: 'alone' }
      ],
      terms: [
        ['벡터', '숫자를 순서대로 늘어놓은 것.'],
        ['임베딩', '토큰을 나타내는 벡터. 토큰을 벡터로 바꾸는 일도 임베딩이라고 합니다.']
      ],
      more: [
        '표에서 해당하는 줄을 꺼낼 뿐이어서 이 단계에는 계산이 없습니다. 번호는 토큰을 구별하는 데만 쓰이므로, 번호가 가깝다고 뜻이 비슷한 것은 아닙니다.',
        '임베딩 표의 숫자도 처음에는 무작위로 정해지고, 학습을 거쳐 지금의 값이 됩니다. 뜻이 비슷한 토큰끼리 벡터가 비슷해지는 성질은 2013년에 단어를 벡터로 나타낸 연구(word2vec)로 널리 알려졌습니다. 그림 속 위치는 숫자가 훨씬 많은 벡터를 평면에 옮겨 그린 설명용입니다.',
        '토큰이 몇 종류인지, 벡터 하나에 숫자가 몇 개인지는 모델마다 다릅니다. 2019년의 GPT-2는 토큰 50,257종류에 숫자 768개였고, 2026년에 공개된 Gemma 4 31B는 토큰 262,144종류에 숫자 5,376개입니다.'
      ],
      src: ['w2v', 'gpt2cfg', 'gemma4'] },

    // ---------- 층 안의 계산 ----------
    { id: 'stream', short: '벡터가 지나는 길', group: G[2], name: '층은 계산한 값을 벡터에 더합니다',
      brief: '층은 벡터를 새로 만들지 않고 계산한 값을 더하기만 합니다. 그래서 토큰마다 하나씩 있는 벡터가 층을 차례로 지나는 동안, 아래쪽 층에서 더한 정보가 위쪽 층까지 남습니다.',
      note: '층은 처음 두 층과 마지막 두 층만 그렸고, 벡터의 값은 설명을 위해 정했습니다.',
      dir: 'sweep', ph: 'loop', emph: 'stream', view: 'stream', place: 'stream',
      beats: [
        { t: '벡터는 구조가 같은 **층**(layer)을 아래에서부터 차례로 지납니다. ==세로로 난 띠 하나가 토큰 하나의 벡터가 지나는 길==입니다.',
          at: 'laneR', ph: 'lanes', emph: 'lanes', look: [['층 1', 'blk0', 'w'], ['층 2', 'blk1', 'w'], ['마지막 층', 'blk3', 'w']] },
        { t: '층은 벡터를 통째로 바꾸지 않고 ==계산한 값을 원래 벡터에 더합니다==. 벡터 아래의 + 표시가 값을 더하는 자리입니다.',
          at: 'v7_2', ph: 'add', pic: 'addUp' },
        { t: '그래서 ==아래쪽 층에서 더한 정보는 지워지지 않고== 위쪽 층까지 전해집니다.',
          at: 'v7_7', ph: 'carry' },
        { t: '층 하나는 두 부분으로 되어 있습니다. 파란 판은 토큰끼리 정보를 주고받는 **어텐션**(attention)이고, 주황색 상자는 토큰마다 따로 계산하는 **MLP**입니다.',
          at: 'blkR0', view: 'layer', ph: 'parts', emph: 'layer', look: [['어텐션', 'attnL0', 'w'], ['MLP', 'mlpL0', 'w']] }
      ],
      terms: [
        ['층', '같은 구조로 되풀이되는 계산 단위. 영어로는 레이어(layer)입니다.'],
        ['어텐션', '토큰이 다른 토큰의 정보를 가져오는 계산.'],
        ['MLP', '토큰마다 따로 하는 계산. 다층 퍼셉트론(multilayer perceptron)의 약자입니다.'],
        ['잔차 연결', '계산한 값을 원래 벡터에 더하는 구조.']
      ],
      more: [
        '계산한 값을 원래 값에 더하는 이 구조를 잔차 연결(residual connection)이라고 합니다. 이 구조 덕분에 층을 수십 개 쌓아도 학습이 잘 됩니다. 층을 따라 이어지는 벡터의 흐름을 잔차 스트림(residual stream)이라고도 부릅니다.',
        '어텐션과 MLP에 들어가기 전에 벡터의 크기를 고르게 맞추는 정규화 계산도 있지만, 이 투어에서는 다루지 않습니다.'
      ],
      src: ['resnet', 'frame', 'vaswani'] },

    { id: 'attn', short: '어텐션', group: G[2], name: '어텐션은 앞의 토큰에서 필요한 정보를 가져옵니다',
      brief: '토큰끼리 정보를 주고받는 곳은 어텐션뿐입니다. 토큰마다 앞의 토큰을 얼마나 참고할지 비율을 정하고, 그 비율대로 정보를 섞어 자기 벡터에 더합니다.',
      note: '층 1의 어텐션을 ‘는’의 자리에서 그렸습니다. 비율은 설명을 위해 정한 값입니다.',
      dir: 'attn', ph: 'links', emph: 'attn', view: 'attn', place: 'attn',
      beats: [
        { t: '‘는’의 벡터에는 앞에 무엇이 있었는지가 들어 있지 않습니다. 어텐션은 ==앞의 토큰들에서 필요한 정보를 가져와== ‘는’의 벡터에 더합니다.',
          at: 'v7_0', ph: 'none', look: [['마지막 토큰', 'tileB7', 's']] },
        { t: '‘는’은 앞의 토큰과 하나하나 이어지지만, 모두를 똑같이 참고하지는 않습니다. 선이 굵을수록 많이 참고하며, ==‘도쿄’의 비율이 73%로 가장 큽니다==.',
          at: 'arcTop', ph: 'share', data: 'shares' },
        { t: '앞의 토큰들에서 정보를 이 비율대로 가져와 섞고, ‘는’의 벡터에 더합니다. 이제 ==‘는’의 벡터에 ‘도쿄’의 정보가 들어 있습니다==.',
          at: 'v7_1', ph: 'mix', emph: 'gather', deep: 'qkv' },
        { t: '이 계산은 모든 토큰이 동시에 합니다. 다만 각 토큰은 ==자신과 그 앞에 있는 토큰만 참고합니다==.',
          at: 'attnL0', ph: 'rows', data: 'rowName', pic: 'causalMask' },
        { t: '한 층에는 이런 어텐션 계산이 여러 개 나란히 있습니다. 그 하나하나를 **헤드**(head)라고 하며, ==헤드마다 참고하는 토큰이 다릅니다==.',
          at: 'headHi', view: 'heads', ph: 'heads', emph: 'heads', data: 'headRole' }
      ],
      terms: [
        ['헤드', '한 층 안에서 따로 이루어지는 어텐션 계산 하나. 요즘 모델에는 층마다 수십 개가 있습니다.']
      ],
      more: [
        '비율은 학습으로 고정된 값이 아니라, 문장이 들어올 때마다 토큰의 벡터로 새로 계산합니다. 그래서 같은 ‘는’이라도 앞에 오는 말이 다르면 참고하는 토큰도 달라집니다. 계산 방법은 세 번째 설명의 ‘더 깊이 보기’에서 다룹니다.',
        '뒤에 있는 토큰을 참고하지 못하게 가리는 장치를 마스크(causal mask)라고 합니다. 모델은 다음 토큰을 맞히며 학습하는데, 뒤의 토큰이 보이면 정답을 미리 보게 되기 때문입니다.',
        '층마다 헤드가 몇 개인지는 모델마다 다릅니다. GPT-2(가장 작은 모델)는 12개, Gemma 4 31B는 32개, DeepSeek-V4-Pro는 128개입니다. 3D 모델에는 층마다 헤드를 4개씩 그렸고, 네 헤드의 역할은 연구에서 관찰된 유형을 본떠 정한 예시입니다.'
      ],
      src: ['vaswani', 'olsson', 'frame', 'gpt2cfg', 'gemma4', 'dsv4'] },

    { id: 'mlp', short: 'MLP', group: G[2], name: 'MLP는 토큰마다 따로 계산해 학습한 지식을 더합니다',
      brief: 'MLP 안의 수많은 뉴런이 벡터에서 저마다 정해진 패턴을 찾고, 찾은 패턴에 맞는 값을 벡터에 더합니다. 문장에 없는 지식은 주로 이 단계에서 더해진다고 봅니다.',
      note: '뉴런은 토큰마다 24개만 그렸습니다. 실제 뉴런은 벡터의 숫자를 모두 읽지만 선은 3개씩만 그렸고, 켜지는 뉴런은 설명을 위해 정했습니다.',
      dir: 'mlp', ph: 'pods', emph: 'mlp', view: 'mlp', place: 'mlp',
      beats: [
        { t: '어텐션 다음은 MLP입니다. MLP는 ==같은 계산을 토큰마다 따로== 하고, 다른 토큰의 벡터는 보지 않습니다.',
          at: 'podR7' },
        { t: 'MLP 안에는 **뉴런**(neuron)이 수천에서 수만 개 있습니다. 뉴런마다 반응하는 패턴이 정해져 있어서, ==벡터에 그 패턴이 나타나면 켜집니다==.',
          at: 'n7', view: 'pod', ph: 'light' },
        { t: '켜진 뉴런은 저마다 정해진 값을 내놓습니다. 이 값들을 모아 ==‘는’의 벡터에 더합니다==.',
          at: 'v7_2', view: 'pod', ph: 'out' },
        { t: '어텐션은 문장 안에 있는 정보만 옮길 수 있습니다. 도쿄가 일본의 수도라는 사실처럼 ==문장에 없는 지식은 주로 MLP가 더한다==는 연구 결과가 있습니다.',
          at: 'mlpR0', ph: 'all', deep: 'neuron' }
      ],
      terms: [['뉴런', 'MLP 안의 계산 단위. 벡터에 특정한 패턴이 나타나면 켜집니다.']],
      more: [
        'MLP는 벡터를 뉴런 수만큼 넓게 펼쳤다가 다시 원래 길이로 줄입니다. 뉴런 수는 보통 벡터에 든 숫자 개수의 서너 배입니다. Gemma 4 31B는 벡터의 숫자가 5,376개이고 층마다 뉴런이 21,504개입니다.',
        '뉴런이 찾는 패턴과 내놓는 값은 모두 학습으로 정해집니다. 뉴런 하나가 하는 계산과, 최근의 큰 모델이 MLP를 여러 개 두고 골라 쓰는 구조(MoE)는 마지막 설명의 ‘더 깊이 보기’에서 다룹니다.'
      ],
      src: ['geva21', 'gemma4'] },

    { id: 'depth', short: '층의 반복', group: G[2], name: '층을 거듭 지나며 ‘는’의 벡터가 답을 가리키게 됩니다',
      brief: '이 문장에서는 중간 층의 MLP가 ‘도쿄’ 자리에 ‘일본’에 관한 정보를 더하고, 위쪽 층의 어텐션이 그 정보를 ‘는’으로 옮깁니다. 층은 구조가 같아도 계산에 쓰는 숫자가 달라서 하는 일이 저마다 다릅니다.',
      note: '정보가 옮겨지는 경로는 발표된 연구 결과를 이 문장에 적용해 그린 것으로, 특정 모델에서 측정한 것이 아닙니다. 층별 확률도 설명을 위해 정한 값입니다.',
      dir: 'depth', ph: 'stack', emph: 'stack', view: 'stack', place: 'depth',
      beats: [
        { t: '층 하나를 지난 벡터는 다음 층에서 같은 계산을 다시 거칩니다. 요즘 모델에는 ==층이 수십 개== 있고, 3D 모델에는 처음 두 층과 마지막 두 층만 그렸습니다.',
          at: 'gapR', pic: 'layerCount', look: [['같은 구조의 층이 더 있습니다', 'gap', 'w']] },
        { t: '중간 층에서는 ‘도쿄’ 자리의 MLP가 ==‘일본’에 관한 정보를 더합니다==. 금색으로 칠한 것이 그 정보입니다.',
          at: 'midPodL', view: 'recall', ph: 'fact0', emph: 'depth', pic: 'mlpFact' },
        { t: '위쪽 층에서는 ‘는’ 자리의 어텐션 헤드가 ‘도쿄’를 참고해, ==그 정보를 ‘는’의 벡터로 옮겨 옵니다==.',
          at: 'v7_6', view: 'recall', ph: 'fact2', emph: 'depth', pic: 'mlpFact' },
        { t: '이제 ‘는’의 벡터가 ‘일본’을 가리킵니다. ==MLP가 지식을 꺼내고, 어텐션이 그 지식을 필요한 자리로 옮긴== 결과입니다.',
          at: 'v7_8', view: 'recall', ph: 'fact3', emph: 'depth', pic: 'mlpFact' },
        { t: '층마다 ‘는’의 벡터로 다음 토큰을 미리 예측해 보면, 아래쪽 층에서는 ‘이’, ‘의’ 같은 흔한 토큰이 나오다가 ==위쪽 층으로 갈수록 ‘일본’이 뚜렷해집니다==.',
          at: 'lensAt', view: 'lens', ph: 'lens', emph: 'lens', data: 'lens', pic: 'logitLens' }
      ],
      terms: [],
      more: [
        '층의 구조는 모두 같지만 계산에 쓰는 숫자는 층마다 다릅니다. 대체로 아래쪽 층은 문법이나 가까이 있는 토큰 사이의 관계를, 위쪽 층은 문장 전체의 뜻을 다룬다는 분석이 있습니다.',
        '사실에 관한 지식이 주로 중간 층의 MLP에 저장되고, 위쪽 층의 어텐션이 이를 마지막 토큰으로 옮긴다는 것은 Meng 외(2022)와 Geva 외(2023)의 분석 결과입니다. 모델 안에서 지식이 어떻게 저장되고 쓰이는지는 지금도 활발히 연구되고 있습니다.',
        '중간 층의 벡터를 출력층(다음 단계)에 바로 넣어 보는 이 방법을 로짓 렌즈(logit lens)라고 합니다. 화면의 막대와 그래프는 이 방법으로 관찰된 경향을 이 문장에 맞춰 그린 것입니다.',
        '층이 몇 개인지는 모델마다 다릅니다. 2019년의 GPT-2는 가장 작은 모델이 12층이었고, 2026년에 공개된 Gemma 4 31B는 60층, GLM-5.3은 78층입니다.'
      ],
      src: ['rome', 'geva23', 'tenney', 'lens', 'tuned', 'gpt2cfg', 'gpt3', 'gemma4', 'glm53', 'dsv4'] },

    // ---------- 다음 토큰 고르기 ----------
    { id: 'output', short: '출력층과 확률', group: G[3], name: '마지막 토큰의 벡터로 다음 토큰의 확률을 구합니다',
      brief: '출력층은 마지막 토큰의 벡터로 모델이 아는 모든 토큰에 점수를 매기고, 점수를 확률로 바꿉니다. 그 확률에 따라 토큰 하나를 뽑습니다.',
      note: '점수와 확률은 설명을 위해 정한 값입니다. 점수가 높은 토큰 5개만 큰 막대로 그렸습니다.',
      dir: 'logits', ph: 'still', emph: 'logits', view: 'logits', place: 'logits',
      beats: [
        { t: '마지막 층을 지나면 ==마지막 토큰 ‘는’ 자리의 벡터만== **출력층**으로 보냅니다. 앞에서 모은 정보가 모두 이 벡터에 들어 있습니다.',
          at: 'unemb7', ph: 'rise', look: [['출력층', 'unembL', 'w']] },
        { t: '출력층은 ==모델이 아는 모든 토큰에 점수를== 하나씩 매깁니다. 벡터와 잘 맞는 토큰일수록 점수가 높습니다.',
          at: 'bar0', ph: 'scores', data: 'bars' },
        { t: '점수는 **소프트맥스**(softmax)라는 계산을 거쳐 합이 100%인 확률로 바뀝니다. 점수가 조금만 높아도 확률은 훨씬 커져서 ==‘일본’이 72%로 가장 높습니다==.',
          at: 'bar0', ph: 'probs', data: 'bars' },
        { t: '가장 높은 토큰만 고르지 않고 ==확률에 따라 무작위로 하나를 뽑습니다==. 같은 질문에도 답이 조금씩 달라지는 까닭입니다.',
          at: 'pickAt', view: 'temperature', ph: 'pick', data: 'top5', pic: 'spinner', deep: 'sample' }
      ],
      terms: [
        ['출력층', '마지막 토큰의 벡터를 토큰별 점수로 바꾸는 부분.'],
        ['로짓', '확률로 바꾸기 전의 점수(logit).'],
        ['소프트맥스', '여러 점수를 합이 100%인 확률로 바꾸는 계산. 높은 점수일수록 훨씬 큰 확률을 받습니다.'],
        ['샘플링', '확률에 따라 무작위로 토큰을 뽑는 일.']
      ],
      more: [
        '출력층도 토큰마다 벡터를 하나씩 담은 표입니다. 마지막 토큰의 벡터와 각 토큰의 벡터에서 같은 자리의 숫자끼리 곱해 모두 더한 값(내적)이 그 토큰의 점수입니다. 확률로 바꾸기 전의 이 점수를 로짓(logit)이라고 합니다. 입력의 임베딩 표를 출력층에 그대로 쓰는 모델도 많습니다.',
        '소프트맥스는 각 점수 x를 e의 x제곱(e는 약 2.718)으로 바꾼 뒤 전체 합으로 나눕니다. 그래서 점수가 1 높으면 확률은 약 2.7배가 됩니다. 어텐션이 참고할 비율을 정할 때도 같은 계산을 씁니다.',
        '확률에 따라 무작위로 뽑는 일을 샘플링(sampling)이라고 합니다. 뽑는 방법을 조절하는 값들은 마지막 설명의 ‘더 깊이 보기’에서 다룹니다.'
      ],
      src: ['vaswani', 'gpt2'] },

    { id: 'generate', short: '이어 쓰기', group: G[3], name: '뽑은 토큰을 붙이고 같은 계산을 되풀이합니다',
      brief: '모델은 한 번에 토큰 하나만 만듭니다. 뽑은 토큰을 입력 끝에 붙여 같은 계산을 다시 하고, 답이 끝날 때까지 이를 되풀이합니다.',
      note: '확률은 설명을 위해 정한 값입니다.',
      dir: 'generate', ph: 'k0', emph: 'generate', view: 'generate', place: 'generate',
      beats: [
        { t: '뽑은 ‘일본’을 글 끝에 붙입니다. ==입력이 토큰 9개로 늘고==, 새 토큰에도 벡터가 지나는 길이 생깁니다.',
          at: 'gen0', lead: 'genTile', view: 'gen0', data: 'barTop' },
        { t: '토큰 9개로 같은 계산을 다시 해서 다음 토큰 ‘의’를 뽑습니다.',
          at: 'gen1', lead: 'genTile', view: 'gen1', ph: 'k1', data: 'barTop' },
        { t: '그다음에는 ‘수도’를 뽑습니다. ==긴 답도 이렇게 토큰을 하나씩 이어 붙여== 만듭니다.',
          at: 'gen2', lead: 'genTile', ph: 'k2', data: 'barTop' },
        { t: '‘답변 끝’을 뜻하는 특별한 토큰이 뽑히면 멈춥니다. 챗봇의 답이 화면에 조금씩 이어져 나오는 것도 토큰을 하나씩 만들기 때문입니다.',
          at: 'tile10', ph: 'done', look: [['새로 붙인 토큰', 'tileB9', 's']], deep: 'serve' }
      ],
      terms: [],
      more: '토큰을 붙일 때마다 처음부터 다시 계산하는 것은 아닙니다. 앞 토큰들의 계산 결과는 그대로이므로 실제로는 새 토큰의 자리만 계산하며, 그 방법은 마지막 설명의 ‘더 깊이 보기’에서 다룹니다.',
      src: ['gpt2'] },

    // ---------- 학습 ----------
    { id: 'train', short: '학습', group: G[4], name: '학습은 다음 토큰을 맞히며 파라미터를 고치는 일입니다',
      brief: '모델 안의 숫자, 곧 파라미터는 처음에 무작위로 정해집니다. 학습에서는 글의 앞부분만 보고 다음 토큰을 맞히게 한 뒤, 틀린 만큼 모든 파라미터를 조금씩 고칩니다. 이 과정을 수조 개의 토큰에 걸쳐 되풀이합니다.',
      note: '확률과 손실은 설명을 위해 정한 값입니다. 파라미터 수와 학습량은 각 회사가 공개한 값입니다.',
      dir: 'train', ph: 'quiz', emph: 'train', view: 'train', place: 'train',
      beats: [
        { t: '임베딩 표, 어텐션, MLP, 출력층이 계산에 쓰는 숫자를 통틀어 **파라미터**(parameter)라고 합니다. ==모델이 무엇을 알고 어떻게 답할지는 이 숫자들이 정합니다==.',
          at: 'knobAt', view: 'all', dir: 'knobs', ph: 'cycle', emph: 'all', data: 'knobName' },
        { t: '파라미터는 2019년의 작은 모델도 1억 개가 넘었고, ==요즘 큰 모델은 1조 개를 넘기도 합니다==. 모델 이름의 ‘31B’는 파라미터가 약 310억 개라는 뜻입니다.',
          at: 'towerR', view: 'all', dir: 'knobs', ph: 'still', emph: 'all', pic: 'paramCount' },
        { t: '파라미터는 처음에 무작위 값으로 시작합니다. 학습에서는 글의 앞부분만 보고 다음 토큰을 맞히게 하는데, ==정답은 글에 이미 적혀 있습니다==.',
          at: 'tgt7', ph: 'quiz', emph: 'quiz', data: 'quizNow', pic: 'quizPairs' },
        { t: '모델이 정답 토큰에 매긴 확률이 낮을수록 많이 틀린 것입니다. 틀린 정도를 나타낸 값을 **손실**(loss)이라고 합니다.',
          at: 'loss5', view: 'scale', ph: 'loss', data: 'lossVals', pic: 'lossBars' },
        { t: '출력에서 입력 쪽으로 거슬러 내려가며, ==손실이 줄어드는 쪽으로 모든 파라미터를 조금씩 고칩니다==. 고칠 방향을 계산하는 이 방법을 **역전파**(backpropagation)라고 합니다.',
          at: 'bwaveR', ph: 'loop', look: [['손실', 'loss0', 'w']], deep: 'step' },
        { t: '이 과정을 수조에서 수십조 개의 토큰에 걸쳐 되풀이하면 ==손실이 점점 줄어듭니다==. 방대한 글로 하는 이 학습을 **사전 학습**(pre-training)이라고 합니다.',
          at: 'loss7', view: 'scale', ph: 'loop', data: 'lossAvg', pic: 'lossCurve', pb: 1 },
        { t: '사전 학습만 마친 모델은 글을 이어 쓸 줄만 압니다. 챗봇은 ==대화 형식의 자료로 한 번 더 학습해== 만들고, 학습을 마친 파라미터는 고정해서 씁니다.',
          at: 'towerR', ph: 'loop', deep: 'tune' }
      ],
      terms: [
        ['파라미터', '학습으로 정해지는 모델 안의 숫자 전체. 매개변수라고도 합니다.'],
        ['손실', '예측이 틀린 정도를 나타내는 값. 정답에 매긴 확률이 낮을수록 큽니다.'],
        ['역전파', '손실을 줄이려면 각 파라미터를 어느 쪽으로 바꿔야 하는지 계산하는 방법.'],
        ['사전 학습', '방대한 글로 다음 토큰 맞히기를 연습하는 학습(pre-training). GPT의 ‘P’가 이를 뜻합니다.']
      ],
      more: [
        '글 자체에서 문제와 정답을 얻으므로 사람이 정답을 따로 달 필요가 없습니다. 그래서 책, 웹 문서, 프로그램 코드 같은 방대한 글을 그대로 학습에 쓸 수 있습니다.',
        '공개된 학습량의 예로 GPT-3(2020)는 3,000억 개, Llama 3(2024)는 15조 개 이상, Gemma 3 27B(2025)는 14조 개, Qwen3(2025)는 약 36조 개의 토큰을 썼습니다. 1분에 300토큰씩 하루 8시간을 80년 동안 읽어도 약 42억 토큰입니다.',
        'Gemma 4 31B에서 글을 처리하는 부분을 공개된 설정값으로 계산하면 MLP가 약 208억 개, 어텐션이 약 86억 개, 임베딩 표가 약 14억 개로, 파라미터의 약 3분의 2가 MLP에 있습니다. 이 모델은 임베딩 표를 출력층에도 그대로 씁니다.',
        '챗봇이 앞의 대화를 기억하는 것처럼 보이는 것은 파라미터가 바뀌어서가 아니라, 지금까지의 대화 전체가 매번 입력으로 다시 들어가기 때문입니다.',
        '손실로 파라미터를 고치는 방법은 다섯 번째 설명의 ‘더 깊이 보기’에서, 사전 학습 뒤의 추가 학습은 마지막 설명의 ‘더 깊이 보기’에서 다룹니다.'
      ],
      src: ['backprop', 'kaplan', 'gpt3', 'llama3', 'gemma3', 'qwen3', 'gemma4', 'gpt2cfg', 'dsv4'] },

    // ---------- 정리 ----------
    { id: 'recap', short: '전체 정리', group: G[5], name: '언어 모델이 다음 토큰을 고르는 전체 과정',
      brief: '언어 모델의 계산은 모두 다음 토큰 하나의 확률을 구하기 위한 것입니다. 긴 답은 이 계산을 토큰마다 되풀이한 결과입니다.',
      note: '',
      dir: 'sweep', ph: 'loop', emph: 'all', view: 'all', place: null,
      beats: [
        { t: '글을 토큰으로 나누고, 토큰마다 임베딩 표에서 벡터를 꺼냅니다.',
          at: 'v7_0', look: [['토큰', 'tileL', 'w'], ['임베딩', 'vl0_0', 'w']] },
        { t: '벡터는 층을 지날 때마다 ==어텐션으로 다른 토큰의 정보를, MLP로 학습한 지식을== 더해 갑니다.',
          at: 'blkR1', look: [['어텐션', 'attnL1', 'w'], ['MLP', 'mlpL1', 'w']] },
        { t: '이 문장에서는 그렇게 ‘도쿄’와 ‘일본’에 관한 정보가 ==‘는’의 벡터에 모였습니다==.',
          at: 'v7_8', view: 'recall', dir: 'depth', ph: 'fact3', emph: 'depth' },
        { t: '마지막 토큰의 벡터로 다음 토큰의 확률을 구해 하나를 뽑고, ==글 끝에 붙여 같은 계산을 되풀이합니다==.',
          at: 'gen0', view: 'generate', dir: 'generate', ph: 'loop', emph: 'generate', pic: 'recap' },
        { t: '이 계산에 쓰이는 파라미터는 모두 ==방대한 글에서 다음 토큰을 맞히는 학습으로== 정해졌습니다.',
          at: 'towerR' }
      ],
      terms: [],
      more: '더 깊이 알고 싶다면 아래 자료가 도움이 됩니다. 계산 과정을 직접 조작해 볼 수 있는 자료와, 수식을 포함해 구조를 자세히 설명한 자료입니다.',
      links: [
        ['Transformer Explainer: GPT-2의 계산을 브라우저에서 직접 조작해 보는 자료(영어)', 'https://poloclub.github.io/transformer-explainer/'],
        ['The Illustrated Transformer 한국어 번역: 트랜스포머 원래 구조를 그림으로 설명한 글', 'https://nlpinkorean.github.io/illustrated-transformer/'],
        ['3Blue1Brown, “Transformers, the tech behind LLMs”: 같은 내용을 다룬 영상 강의(영어)', 'https://www.3blue1brown.com/lessons/gpt']
      ],
      src: ['vaswani', 'frame'] }
  ];
  // Deep dives ("더 깊이 보기"): the detail behind one beat of the tour, for the reader who asks for it.
  // The tour itself stays complete without them: a reader who never opens one misses no step of the
  // story, and none repeats a beat that comes after the one it branches from. Each has the shape of a
  // chapter; the beat that names it (deep: id) is where it opens and where it returns to. A dive is not a
  // numbered step: it takes its chapter's number, group and part of the model.
  //   label: what the dive explains, on the button that opens it; short: its name on the way back to it.
  const DEEP = [
    // ---------- 5. attention: how the shares are computed ----------
    { id: 'qkv', short: '쿼리·키·밸류', label: '비율을 계산하는 방법', name: '쿼리와 키로 비율을 정하고, 밸류를 섞습니다',
      brief: '토큰마다 자기 벡터로 세 가지 벡터를 새로 만듭니다. 그중 둘을 비교해 참고할 비율을 정하고, 나머지 하나를 그 비율대로 섞어 가져옵니다.',
      note: '층 1에서 투어가 따라가는 헤드를 그렸습니다. 쿼리, 키, 밸류는 4칸으로 줄여 그렸고, 숫자와 점수, 회전 각도는 설명을 위해 정한 값입니다.',
      dir: 'attn', ph: 'grow', emph: 'qkv', view: 'qkv',
      beats: [
        { t: '어텐션은 검색과 비슷한 방법으로 비율을 정합니다. 토큰마다 자기 벡터로 검색어에 해당하는 **쿼리**(query), 제목에 해당하는 **키**(key), 내용에 해당하는 **밸류**(value)를 만듭니다.',
          at: 'qkvR7', pic: 'threeCards', look: [['쿼리', 'q7', 'n'], ['키', 'k7', 'n'], ['밸류', 'v7q', 'n']] },
        { t: '‘는’의 쿼리를 각 토큰의 키와 비교합니다. 비교는 ==같은 자리의 숫자끼리 곱해 모두 더하는== 계산이고, 그 결과를 **내적**(dot product)이라고 합니다.',
          at: 'qkvR7', ph: 'pair', pic: 'dotProduct' },
        { t: '내적이 클수록 쿼리와 키가 잘 맞는 것이고, 이 값이 그 토큰의 점수가 됩니다. ==이 문장에서는 ‘도쿄’의 점수가 3.4로 가장 높습니다==.',
          at: 'arcTop', view: 'attn', ph: 'meet', data: 'scores' },
        { t: '점수는 **소프트맥스**(softmax)라는 계산을 거쳐 합이 100%인 비율로 바뀝니다. 점수가 조금만 높아도 비율은 훨씬 커져서 ==‘도쿄’가 73%를 차지합니다==.',
          at: 'arcTop', view: 'attn', ph: 'soft', emph: 'attn', data: 'softmax', pic: 'softmax' },
        { t: '실제로 옮겨 오는 정보는 각 토큰의 밸류입니다. ==밸류를 이 비율대로 섞어== ‘는’의 벡터에 더하므로, ‘도쿄’의 밸류가 가장 많이 들어갑니다.',
          at: 'v7_1', view: 'attn', ph: 'gather', emph: 'gather', pic: 'mixValues' },
        { t: '임베딩에는 토큰의 순서가 담겨 있지 않습니다. 그래서 요즘 모델은 쿼리와 키를 ==토큰의 위치에 따라 회전시켜==, 두 토큰이 얼마나 떨어져 있는지가 점수에 반영되게 합니다.',
          at: 'qkvR7', view: 'rope', ph: 'rotate', pic: 'rotary' }
      ],
      terms: [
        ['쿼리', '찾는 정보를 나타내는 벡터.'],
        ['키', '자신이 가진 정보를 알리는 벡터.'],
        ['밸류', '다른 토큰에 건넬 정보를 담은 벡터.'],
        ['내적', '두 벡터에서 같은 자리의 숫자끼리 곱해 모두 더한 값. 두 벡터가 비슷할수록 큽니다.'],
        ['소프트맥스', '여러 점수를 합이 100%인 비율로 바꾸는 계산. 높은 점수일수록 훨씬 큰 비율을 받습니다.']
      ],
      more: [
        '쿼리, 키, 밸류는 벡터에 학습으로 정해진 숫자 표(행렬)를 하나씩 곱해 만듭니다. 그래서 같은 벡터에서 서로 다른 세 벡터가 나옵니다. 3D 모델에서 분홍색 칸이 쿼리, 하늘색 칸이 키, 초록색 칸이 밸류입니다.',
        '실제 모델은 내적을 쿼리에 든 숫자 개수의 제곱근으로 나눈 뒤 소프트맥스를 적용합니다. 숫자가 많을수록 내적이 커지기 쉬워서, 그대로 두면 비율이 한 토큰에만 지나치게 쏠리기 때문입니다.',
        '소프트맥스는 각 점수 x를 e의 x제곱(e는 약 2.718)으로 바꾼 뒤 전체 합으로 나눕니다. 그래서 점수가 1 높으면 비율은 약 2.7배가 됩니다.',
        '쿼리와 키를 위치에 따라 회전시키는 방법을 RoPE(rotary position embedding)라고 합니다. 벡터의 숫자를 두 개씩 짝지어 짝마다 다른 빠르기로 회전시킵니다. 그러면 회전한 쿼리와 키의 내적은 두 토큰의 위치 차이에 따라 달라집니다. 초기 트랜스포머와 GPT-2는 위치마다 정해진 벡터를 임베딩에 더했습니다.'
      ],
      src: ['vaswani', 'rope', 'frame', 'gpt2cfg'] },

    // ---------- 6. MLP: what one neuron computes ----------
    { id: 'neuron', short: 'MLP 안의 계산', label: '뉴런 하나의 계산', name: '뉴런은 가중치로 패턴을 찾고, 찾은 만큼 값을 더합니다',
      brief: '뉴런 하나가 하는 계산은 곱셈과 덧셈, 그리고 함수 하나뿐입니다. 이런 뉴런 수천에서 수만 개가 모여, 벡터에 나타난 패턴에 맞는 지식을 더합니다.',
      note: '‘는’ 자리의 층 1 MLP를 그렸습니다. 실제 뉴런은 벡터의 숫자를 모두 읽지만 선은 3개씩만 그렸고, 가중치와 합은 설명을 위해 정한 값입니다.',
      dir: 'mlp', ph: 'light', emph: 'mlp', view: 'pod',
      beats: [
        { t: '뉴런 하나는 벡터의 숫자를 모두 읽고, 숫자마다 정해진 **가중치**(weight)를 곱해 더합니다. ==벡터가 뉴런이 찾는 패턴과 잘 맞을수록 합이 커집니다==.',
          at: 'n7', ph: 'one', pic: 'neuronSum' },
        { t: '합은 **활성화 함수**(activation function)를 거칩니다. 합이 0보다 작으면 결과가 거의 0이 되어 뉴런이 꺼진 채로 있고, ==합이 클수록 뉴런이 강하게 켜져== 더 큰 값을 내놓습니다.',
          at: 'n7', ph: 'light', pic: 'activation' },
        { t: '이렇게 보면 뉴런은 작은 기억 장치와 같습니다. 숫자를 읽는 쪽의 가중치가 찾을 패턴이라면, 내놓는 쪽의 가중치는 ==그 패턴이 보일 때 벡터에 더할 내용==입니다.',
          at: 'v7_2', ph: 'out' },
        { t: '요즘의 큰 모델은 한 층에 MLP를 여러 개 두고 토큰마다 ==그중 몇 개만 골라== 쓰기도 합니다. 이런 구조를 **MoE**라고 하며, 파라미터는 아주 많아도 토큰 하나에 드는 계산은 적습니다.',
          at: 'mlpR0', view: 'mlp', ph: 'pods', pic: 'moe' }
      ],
      terms: [
        ['가중치', '뉴런이 읽은 숫자마다 곱하는 값. 학습으로 정해지는 파라미터입니다.'],
        ['활성화 함수', '뉴런이 구한 합을 출력으로 바꾸는 함수. 합이 작으면 0에 가까운 값을 냅니다.'],
        ['MoE', 'MLP를 여러 개 두고 토큰마다 그중 몇 개만 골라 쓰는 구조. 전문가 혼합(mixture of experts)의 약자입니다.']
      ],
      more: [
        '활성화 함수로는 0 근처에서 부드럽게 꺾이는 함수를 많이 씁니다. GPT-2는 GELU를 썼고, 요즘 모델은 합을 두 개 구해 하나를 활성화 함수에 넣고 다른 하나와 곱하는 방식(GLU 계열)을 많이 씁니다.',
        '숫자를 읽는 쪽의 가중치가 패턴을 찾고 내놓는 쪽의 가중치가 그에 맞는 내용을 더한다는 해석은 Geva 외(2021)의 분석에서 나왔습니다.',
        'MoE에서는 라우터라는 작은 계산이 토큰마다 어느 MLP를 쓸지 고릅니다. 이렇게 고르는 MLP 하나하나를 전문가(expert)라고 부릅니다. 예를 들어 DeepSeek-V3(2024)는 전문가 256개 가운데 토큰마다 8개를 고르고, 모든 토큰이 함께 쓰는 전문가 1개를 더 둡니다.'
      ],
      src: ['geva21', 'gelu', 'glu', 'moe17', 'dsv3'] },

    // ---------- 8. output: ways of drawing the token (inference) ----------
    { id: 'sample', short: '뽑는 방법', label: '토큰을 뽑는 여러 방법', name: '뽑는 방법에 따라 답이 달라집니다',
      brief: '확률은 모델이 정하지만, 그 확률로 어떻게 뽑을지는 모델을 쓰는 쪽에서 정합니다. API로 모델을 쓸 때는 이 방법을 정하는 값을 직접 넣을 수 있습니다.',
      note: '확률은 설명을 위해 정한 값입니다. 점수가 높은 토큰 5개만 큰 막대로 그렸습니다.',
      dir: 'logits', ph: 'greedy', emph: 'logits', view: 'temperature',
      beats: [
        { t: '늘 확률이 가장 높은 토큰만 고를 수도 있습니다. 그러면 답이 늘 같지만, ==같은 말을 되풀이하는 글이 되기 쉽습니다==.',
          at: 'pickAt', data: 'top5', pic: 'spinner', pb: 2 },
        { t: '**온도**(temperature)라는 값으로 확률이 쏠리는 정도를 조절합니다. 온도를 낮추면 ==확률이 높은 토큰이 더 자주 뽑히고==, 높이면 여러 토큰이 더 고르게 뽑힙니다.',
          at: 'bar0', ph: 'temp', data: 'top5', pic: 'spinner', pb: 1 },
        { t: '확률이 아주 낮은 토큰이 뽑히면 글이 엉뚱해질 수 있어서, ==확률이 높은 후보만 남기고== 그 안에서 뽑기도 합니다. 후보를 개수로 정하면 **top-k**, 확률의 합으로 정하면 **top-p**라고 합니다.',
          at: 'bar0', ph: 'cut', data: 'top5', pic: 'spinner', pb: 3 }
      ],
      terms: [
        ['온도', '확률이 한쪽으로 쏠리는 정도를 조절하는 값. 낮으면 답이 일정해지고 높으면 다양해집니다.'],
        ['top-k', '확률이 높은 순서로 정한 개수의 토큰만 남기고 뽑는 방법.'],
        ['top-p', '확률이 높은 토큰부터 확률을 더해, 정한 값에 이를 때까지만 남기고 뽑는 방법.']
      ],
      more: [
        '늘 가장 높은 토큰을 고르는 방법을 탐욕적 디코딩(greedy decoding)이라고 합니다. 이렇게 고른 글이 같은 구절을 되풀이하기 쉽다는 것은 Holtzman 외(2019)가 보고했습니다.',
        '온도는 소프트맥스를 적용하기 전에 점수를 나누는 값입니다. 0에 가깝게 두면 거의 늘 확률이 가장 높은 토큰이 뽑히고, 1로 두면 모델이 매긴 확률 그대로 뽑힙니다.',
        '그림에서 남긴 후보 3개는 top-k에서 k를 3으로, top-p에서 p를 0.8로 정했을 때와 같습니다. 남은 후보의 확률은 합이 100%가 되도록 다시 나눕니다. top-p는 모델이 확신하는 자리에서는 후보를 적게, 헷갈리는 자리에서는 많이 남깁니다. top-k는 Fan 외(2018)가 이야기 생성에 썼고, top-p는 Holtzman 외(2019)가 제안했습니다.'
      ],
      src: ['holtzman', 'fan'] },

    // ---------- 9. writing on: how a chatbot runs the model (inference) ----------
    { id: 'serve', short: '챗봇의 실제 계산', label: '챗봇이 답을 만드는 실제 과정', name: '챗봇은 대화를 한 편의 글로 받아 이어 씁니다',
      brief: '챗봇도 다음 토큰 고르기를 되풀이할 뿐입니다. 대화는 한 편의 글로 바뀌어 모델에 들어가고, 이미 계산한 부분은 다시 계산하지 않습니다.',
      note: '대화를 글로 바꾼 형식은 설명을 위해 만든 예입니다. 저장해 두는 값은 층 1의 것만 그렸습니다.',
      dir: 'generate', ph: 'k0', emph: 'generate', view: 'gen0',
      beats: [
        { t: '챗봇에 보낸 질문도 모델에게는 이어 쓸 글입니다. 대화는 ==누가 한 말인지 표시하는 특별한 토큰과 함께 하나의 글==이 되어 모델에 들어갑니다.',
          at: 'tileR', view: 'tokens', dir: 'tokens', ph: 'still', emph: 'tokens', pic: 'chatTemplate' },
        { t: '질문이 들어오면 먼저 ==입력의 토큰을 모두 한꺼번에 계산합니다==. 입력은 처음부터 다 있으므로, 토큰들이 차례를 기다릴 필요가 없습니다.',
          at: 'towerR', view: 'tower', dir: 'sweep', ph: 'loop', emph: 'stream' },
        { t: '새 토큰 ‘일본’을 붙여도 ==앞 토큰들의 계산 결과는 바뀌지 않습니다==. 각 토큰은 자신과 그 앞의 토큰만 참고하기 때문입니다.',
          at: 'gen0', lead: 'genTile', data: 'barTop' },
        { t: '그래서 앞 토큰들이 어텐션에 내놓은 값은 ==저장해 두었다가 다시 씁니다==. 이 저장소를 **KV 캐시**라고 하며, 새 토큰은 자기 자리의 값만 새로 계산합니다.',
          at: 'qkvR8', view: 'cache', dir: 'attn', ph: 'kv', emph: 'kv', look: [['저장해 둔 값', 'k3', 'n'], ['새로 계산한 값', 'k8', 'n']] },
        { t: '모델이 한 번에 다룰 수 있는 토큰 수에는 한도가 있고, 이를 **컨텍스트 길이**라고 합니다. 대화가 이보다 길어지면 ==오래된 부분을 빼거나 줄여야== 합니다.',
          at: 'tile10', view: 'generate', ph: 'loop', pic: 'contextWindow' }
      ],
      terms: [
        ['KV 캐시', '앞 토큰들이 어텐션에 내놓은 값(키와 밸류)을 저장해 두는 곳. 새 토큰을 계산할 때 다시 씁니다.'],
        ['컨텍스트 길이', '모델이 한 번에 입력으로 다룰 수 있는 토큰 수의 한도.']
      ],
      more: [
        '대화를 하나의 글로 바꾸는 형식을 채팅 템플릿이라고 하며, 모델마다 다른 특별한 토큰을 씁니다. 챗봇이 앞의 대화를 기억하는 것처럼 보이는 것도 대화 전체가 매번 이 글에 다시 들어가기 때문입니다.',
        '입력을 한꺼번에 계산하는 단계를 프리필(prefill), 토큰을 하나씩 만드는 단계를 디코드(decode)라고 부릅니다. 디코드에서는 토큰 하나를 만들 때마다 파라미터를 메모리에서 다시 읽어 와야 해서, 같은 수의 토큰이라도 대개 프리필보다 훨씬 오래 걸립니다.',
        'KV는 어텐션에서 각 토큰이 내놓는 두 가지 값인 키(key)와 밸류(value)를 뜻합니다. 두 값은 어텐션 단계의 ‘더 깊이 보기’에서 설명합니다. 3D 모델에서 하늘색 칸이 키, 초록색 칸이 밸류이고, 저장된 토큰들에는 쿼리(분홍색)가 없습니다. 쿼리는 그 토큰을 계산할 때만 쓰이기 때문입니다.',
        'KV 캐시는 토큰마다, 층마다 쌓이므로 대화가 길수록 메모리를 많이 차지합니다. 헤드 여러 개가 키와 밸류를 함께 쓰게 해 이 크기를 줄이는 모델이 많습니다(GQA).',
        '컨텍스트 길이는 모델마다 다릅니다. 2019년의 GPT-2는 1,024토큰, 2024년 4월에 공개된 Llama 3는 8,192토큰, 2025년의 Gemma 3 27B는 128K(약 13만) 토큰이었습니다.'
      ],
      src: ['pope', 'gqa', 'gpt2cfg', 'llama3', 'gemma3'] },

    // ---------- 10. training: one step of it ----------
    { id: 'step', short: '학습 한 번', label: '파라미터를 고치는 방법', name: '학습은 손실이 줄어드는 쪽으로 파라미터를 조금씩 옮기는 일입니다',
      brief: '학습 한 번은 예측하고, 손실을 재고, 고칠 방향을 구해 파라미터를 옮기는 과정입니다. 큰 모델은 글을 바꿔 가며 이 과정을 수만 번 넘게 되풀이합니다.',
      note: '손실과 그래프는 설명을 위해 정한 값입니다. 손실 곡선은 파라미터 하나만 바꿀 때의 모양을 단순하게 그린 것입니다.',
      dir: 'train', ph: 'loop', emph: 'train', view: 'train',
      beats: [
        { t: '학습에서는 문장 하나로 ==문제 여덟 개를 한꺼번에 풉니다==. 각 위치는 자신과 그 앞만 참고하므로, 모든 위치에서 동시에 다음 토큰을 맞혀도 정답을 미리 보지 않습니다.',
          at: 'tgt7', ph: 'quizAll', look: [['정답', 'tgt0', 'w']] },
        { t: '손실은 정답 토큰에 매긴 확률로 계산합니다. 확률이 72%이면 0.33, 1%이면 4.6으로, ==확률이 낮을수록 손실이 가파르게 커집니다==.',
          at: 'loss7', side: 'e', view: 'scale', ph: 'loss', data: 'lossVals', pic: 'logLoss' },
        { t: '역전파는 파라미터마다 ==조금 늘리면 손실이 커지는지 작아지는지==, 그리고 얼마나 빨리 변하는지를 구합니다. 이 값을 **기울기**(gradient)라고 합니다.',
          at: 'towerR', pic: 'gradStep' },
        { t: '파라미터는 기울기의 반대 방향으로 조금 옮깁니다. 한 번에 얼마나 옮길지 정하는 값을 **학습률**(learning rate)이라고 하며, ==너무 크면 손실이 오히려 커지고== 너무 작으면 학습이 더딥니다.',
          at: 'towerR', pic: 'gradStep', pb: 1 },
        { t: '실제로는 여러 글을 한 번에 묶어, ==손실의 평균이 줄어드는 쪽으로== 파라미터를 고칩니다. 이렇게 묶은 글을 **배치**(batch)라고 합니다.',
          at: 'loss7', side: 'e', view: 'scale', data: 'lossAvg', pic: 'batch' }
      ],
      terms: [
        ['기울기', '파라미터를 조금 바꿀 때 손실이 어느 쪽으로, 얼마나 빨리 변하는지 나타내는 값. 역전파로 구합니다.'],
        ['학습률', '파라미터를 한 번에 얼마나 옮길지 정하는 값.'],
        ['배치', '파라미터를 한 번 고칠 때 함께 쓰는 글의 묶음.']
      ],
      more: [
        '정답의 확률에 로그를 취하고 부호를 바꾼 이 손실을 교차 엔트로피(cross-entropy)라고 합니다. 정답의 확률이 100%이면 손실은 0입니다.',
        '기울기의 반대 방향으로 파라미터를 옮기는 방법을 경사 하강법(gradient descent)이라고 합니다. 실제로는 지난 기울기들을 함께 고려해 파라미터마다 옮기는 크기를 조절하는 방법(Adam 등)을 많이 쓰고, 학습률도 처음에 조금씩 키웠다가 학습이 진행될수록 줄입니다.',
        '배치의 크기는 보통 토큰 수로 셉니다. GPT-3(2020)는 한 번에 약 320만 토큰을 묶어 모두 3,000억 토큰을 학습했으므로, 단순히 나누면 파라미터를 고친 횟수는 약 9만 4천 번입니다.',
        '파라미터가 수십억 개이면 손실도 수십억 개의 값에 따라 달라집니다. 그림의 곡선은 그중 하나만 바꿀 때의 단면이라고 보면 됩니다.'
      ],
      src: ['backprop', 'adam', 'gpt3'] },

    // ---------- 10. training: what makes a chatbot of the pre-trained model ----------
    { id: 'tune', short: '챗봇이 되기까지', label: '사전 학습 뒤의 추가 학습', name: '추가 학습으로 글을 이어 쓰는 모델이 챗봇이 됩니다',
      brief: '추가 학습에 쓰는 자료는 사전 학습보다 훨씬 적지만, 모델이 질문에 반응하는 방식을 크게 바꿉니다. 지식은 대부분 사전 학습에서 얻고, 추가 학습은 그 지식을 대화에서 쓰는 방식을 다듬는다는 견해가 있습니다.',
      note: '대화와 답은 설명을 위해 만든 예입니다.',
      dir: 'train', ph: 'loop', emph: 'train', view: 'train',
      beats: [
        { t: '사전 학습만 마친 모델에 질문을 넣으면, 답 대신 ==비슷한 질문을 이어 쓰기도 합니다==. 학습한 글에는 질문이 줄줄이 이어지는 목록도 많기 때문입니다.',
          at: 'tile10', view: 'generate', dir: 'generate', ph: 'loop', emph: 'generate', pic: 'baseChat' },
        { t: '그래서 질문과 좋은 답을 담은 대화 자료로 ==답 부분의 토큰을 맞히는 학습==을 더 합니다. 이를 **미세 조정**(fine-tuning)이라고 합니다.',
          at: 'towerR', pic: 'chatTemplate', pb: 1 },
        { t: '좋은 답이 하나로 정해지지 않는 질문도 많습니다. 그래서 모델이 쓴 답 두 개를 사람이 비교해 고르고, ==고른 답이 더 자주 나오도록== 학습시킵니다(**RLHF**).',
          at: 'towerR', pic: 'prefPair' },
        { t: '수학 문제나 프로그램처럼 답을 확인할 수 있는 과제에서는 사람 대신 채점 결과를 씁니다. 이렇게 학습한 모델은 ==답하기 전에 긴 풀이를 먼저 쓰기도== 합니다.',
          at: 'towerR', pic: 'prefPair', pb: 1 }
      ],
      terms: [
        ['미세 조정', '학습을 마친 모델을 특정한 자료로 조금 더 학습시키는 일.'],
        ['RLHF', '사람이 고른 더 나은 답이 더 자주 나오도록 학습시키는 방법. 사람의 피드백을 이용한 강화 학습(reinforcement learning from human feedback)의 약자입니다.']
      ],
      more: [
        '대화 자료로 하는 미세 조정을 지시 학습(instruction tuning)이라고도 합니다. 2022년의 InstructGPT는 미세 조정 뒤에, 사람이 매긴 답의 순위로 답에 점수를 매기는 모델(보상 모델)을 학습시키고 그 점수가 높아지도록 강화 학습을 했습니다. 사람의 선택으로 보상을 학습하는 방법은 Christiano 외(2017)가 제안했습니다.',
        '사람의 선택을 보상 모델로 만들지 않고 바로 학습에 쓰는 방법(DPO)도 많이 씁니다.',
        '채점할 수 있는 문제로 강화 학습을 해서 답하기 전에 긴 풀이를 쓰게 된 예로 DeepSeek-R1(2025)이 있습니다.',
        '잘 고른 대화 1,000개만으로 미세 조정해도 답하는 방식이 크게 달라진다는 결과가 있으며(Zhou 외, 2023), 이는 지식 대부분이 사전 학습에서 온다는 견해의 근거가 됩니다.'
      ],
      src: ['instructgpt', 'christiano', 'dpo', 'r1', 'lima'] }
  ];

  // Free-mode markers ("자유 탐색"), one per part of the model from the bottom up:
  // [place, label, accessible name, chapter a click opens]. A click on that part of the 3D model opens
  // the same chapter.
  const PARTS = [
    ['tokens', '토큰', '문장을 토큰으로 나누기', 'tokens'],
    ['embed', '임베딩', '토큰 번호로 벡터 꺼내기', 'embed'],
    ['stream', '벡터가 지나는 길', '층을 지나며 값이 더해지는 벡터', 'stream'],
    ['attn', '어텐션', '어텐션: 앞의 토큰에서 정보 가져오기', 'attn'],
    ['mlp', 'MLP', 'MLP: 토큰마다 따로 하는 계산', 'mlp'],
    ['depth', '층의 반복', '층의 반복과 ‘일본’ 정보의 경로', 'depth'],
    ['logits', '출력층과 확률', '출력층과 다음 토큰의 확률', 'output'],
    ['generate', '이어 쓰기', '뽑은 토큰을 붙이고 다시 계산', 'generate']
  ];

  // ---------- the running example (shared by the 3D scene and the close-ups) ----------
  // Token boundaries and ids are illustrative, not any real tokenizer's output.
  const TOK = ['서울', '은', '한국', '의', '수도', ',', '도쿄', '는'];
  const IDS = [61347, 34804, 104867, 21028, 107033, 11, 109958, 16969];
  const GEN = ['일본', '의', '수도'];
  const ALL = TOK.concat(GEN);
  const TGT = TOK.slice(1).concat([GEN[0]]);       // the next token at each prompt position
  const PRE = ['서울', '서울은', '서울은 한국', '서울은 한국의', '서울은 한국의 수도', '서울은 한국의 수도,', '서울은 한국의 수도, 도쿄', '서울은 한국의 수도, 도쿄는'];
  const NT = TOK.length;
  const NG = GEN.length;

  const softmax = (a, t) => {
    const k = t || 1;
    const m = Math.max.apply(null, a);
    const e = a.map((x) => Math.exp((x - m) / k));
    const s = e.reduce((x, y) => x + y, 0);
    return e.map((x) => x / s);
  };
  // Whole percentages that add up to 100 (the largest remainders get the leftover points).
  const pcts = (ws) => {
    const raw = ws.map((w) => w * 100);
    const out = raw.map(Math.floor);
    let left = 100 - out.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach((q) => { if (left > 0) { out[q[1]]++; left--; } });
    return out;
  };
  // Attention scores of the head the tour follows in layer 1 (illustrative); row j (query) has j + 1
  // entries (keys 0..j). The last row's shares round to 4 3 7 2 3 3 73 5 %, which add up to 100.
  const SC1 = [
    [0],
    [1.4, 0.8],
    [1.8, 1.0, 0.8],
    [0.6, 0.0, 2.5, 0.8],
    [1.6, 0.0, 1.6, 1.0, 0.8],
    [0.6, 0.0, 0.0, 0.0, 1.8, 0.8],
    [2.0, 0.3, 0.6, 0.0, 0.5, 1.0, 0.8],
    [0.5, 0.2, 1.0, 0.0, 0.2, 0.1, 3.4, 0.8]
  ];
  const W1 = SC1.map((r) => softmax(r));
  const WP = W1.map(pcts);
  // Four heads of a layer (illustrative): the subject, the previous token, the same slot in the earlier
  // clause, the first token. The first is the head the tour follows (its layer-1 scores are SC1); the
  // 3D view draws it in front and the others behind it in this order.
  const HEADS = [
    { name: '문장의 주어 ‘도쿄’를 참고', color: '#7FE0B0' },
    { name: '바로 앞 토큰을 참고', color: '#7FD8FF' },
    { name: '앞 구절에서 같은 자리에 온 ‘한국’을 참고', color: '#B9A6FF' },
    { name: '문장의 첫 토큰을 참고', color: '#FF9BCB' }
  ];
  const headScore = (h, j, i) => {
    if (h === 0) return ((j === 7 && i === 6) ? 3.2 : (j === 1 && i === 0) ? 2.0 : (j === 3 && i === 2) ? 1.2 : (j === 4 && i === 2) ? 1.5 : (j === 6 && i === 0) ? 1.0 : (i === j ? 0.5 : 0));
    if (h === 1) return i === j - 1 ? 3.0 : (i === j ? 0.5 : 0);
    if (h === 2) return ((j === 7 && i === 2) || (j === 6 && i === 1)) ? 2.8 : (i === 0 && j > 0 ? 0.8 : (i === j ? 0.4 : 0));
    return i === 0 ? 2.5 : (i === j ? 0.3 : 0);
  };
  const WH = HEADS.map((hd, h) => TOK.map((t, j) => softmax(TOK.slice(0, j + 1).map((u, i) => headScore(h, j, i)))));

  // Next-token distributions (illustrative): the prompt, then after appending each generated token.
  const CAND = [['일본', 0.72], ['세계', 0.06], ['한국', 0.04], ['수도', 0.03], ['일', 0.02]];
  const REST = 0.13;
  const GEN_CAND = [
    CAND,
    [['의', 0.91], ['은', 0.03], ['이', 0.02], [',', 0.01], ['수도', 0.01]],
    [['수도', 0.83], ['도시', 0.05], ['대표', 0.03], ['중심', 0.03], ['최대', 0.02]]
  ];
  const logitOf = (p) => Math.log(p) + 18.7;
  // Per-position loss at the end of the training loop; the last one is −ln 0.72 (the 일본 probability above).
  const LEND = [1.2, 4.0, 0.9, 2.5, 1.8, 5.2, 1.1, 0.33];
  const LSTART = Math.log(130000);                 // a uniform guess over 130,000 token types: about 11.8
  const lossAt = (c, p) => LEND[c] + (LSTART - LEND[c]) * Math.pow(1 - p, 2.2);
  // Logit lens (illustrative): what the last token's vector would predict at depth d (0 = first layer, 1 = last).
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const lensP = (d) => 0.72 * sig((d - 0.72) / 0.075) / sig(0.28 / 0.075);
  const lensCommon = (d) => 0.14 * (1 - sig((d - 0.62) / 0.09)) + 0.01;
  // The five bars during the lens beat: 일본, 세계 and three tokens that are common everywhere.
  const LENS_TOK = ['일본', '세계', '이', '의', '는'];
  const lensDist = (d) => {
    const c = lensCommon(d);
    return [lensP(d), 0.06 * lensP(d) / 0.72, c * 0.64, c * 0.57, c * 0.43];
  };
  // The embedding map of the "similar" beat (illustrative): [token, category, x, y, side of its name] in
  // units of the map's half size; categories are city, country, fruit, movement. Every country sits at its
  // capital plus almost the same offset, so the capital → country arrows are nearly parallel. A name is
  // written left of its dot ('l'), or right of it ('r') where the left would run into a neighbour.
  const SPACE = [
    ['서울', 0, -0.66, 0.36, 'l'], ['도쿄', 0, -0.78, -0.04, 'l'], ['베이징', 0, -0.56, -0.3, 'l'], ['파리', 0, -0.86, 0.72, 'l'],
    ['한국', 1, 0.3, 0.5, 'r'], ['일본', 1, 0.2, 0.1, 'r'], ['중국', 1, 0.4, -0.18, 'r'], ['프랑스', 1, 0.12, 0.88, 'r'],
    ['사과', 2, -0.44, -0.9, 'l'], ['포도', 2, -0.18, -0.8, 'r'], ['바나나', 2, -0.68, -0.66, 'l'],
    ['걷다', 3, 0.64, -0.92, 'r'], ['달리다', 3, 0.88, -0.72, 'l']
  ];
  // The name of each group and where it is written, in the same units.
  const SPACE_GROUPS = [['도시', -0.74, 0.98], ['나라', 0.3, 1.06], ['과일', -0.36, -0.6], ['동작', 0.8, -0.5]];
  // The tokens the sampling wheel lands on, draw after draw (illustrative): mostly the likeliest one.
  const PICKS = [0, 0, 1, 0, 2, 0];
  // The cut of the sampling dive: the three likeliest candidates stay (top-k with k = 3, or top-p with
  // p = 0.8: 72 + 6 = 78 % is short of 80, 82 % reaches it); the draws among them start CUT_T0 s in.
  const CUT_K = 3;
  const CUT_T0 = 2.4;
  // The rotary position encoding (illustrative): a query or key at position m turns by m × ROPE_STEP
  // (15°), so the angle between a query and a key depends only on how far apart their tokens are.
  const ROPE_STEP = Math.PI / 12;
  // ‘는’'s query and two keys, four numbers each (illustrative): the products add up to the scores of
  // the layer-1 head the tour follows, 3.4 for ‘도쿄’ and 0.2 for ‘수도’ (SC1, above).
  const DOT_Q = [0.9, -0.6, 1.2, 0.5];
  const DOT_K = [[6, [1.0, -1.0, 1.25, 0.8]], [4, [0.4, 0.5, -0.1, 0.5]]];
