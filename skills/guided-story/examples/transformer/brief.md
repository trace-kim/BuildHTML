# 챗봇이 다음 단어를 고르는 과정 (트랜스포머 언어 모델): brief

The second worked example: an abstract subject made spatial. It is the transformer reference page on this
skill's engine, at the one level the original had (핵심: 11 chapters, 51 beats, 6 deep dives with 27
beats). `examples/pellicle/` shows the three levels, a research file and a full storyboard; read this one
for how a subject without a body gets one.

## 1. The answer and the reader

- The page answers: **언어 모델은 문장을 토큰과 벡터로 바꾸고, 층마다 어텐션과 MLP로 그 벡터에 정보를 더해,
  마지막 토큰의 벡터로 다음 토큰의 확률을 구한다.**
- The reader: someone with no background ("사전 지식 없이 보는 3D 투어"). Standard terms (토큰, 벡터,
  어텐션, MLP, 뉴런, 파라미터), each introduced once where it is first needed, never coined replacements.
- Terms (references/korean.md, 용어): technical terms in English unless the field commonly writes them in
  Korean. Korean writing on language models spells most of these in Hangul, so most stay Korean here.
  - 영어로: MLP, top-k, top-p, RLHF, GPT
  - 한국어로: 토큰, 벡터, 임베딩, 어텐션, 쿼리, 키, 밸류, 잔차 연결, 뉴런, 파라미터, 로짓, 소프트맥스, 샘플링,
    온도, 손실, 역전파, 사전 학습, 미세 조정, KV 캐시, 컨텍스트 길이
  - 쓰지 않는 말: 숫자 목록 (벡터), 서로 보기 (어텐션), 혼자 생각하기 (MLP)
- One question runs through the whole tour: how does the model get from "서울은 한국의 수도, 도쿄는" to
  "일본", a word the sentence does not contain? Every chapter shows what its part adds to that answer.

## 2. The picture

Lanes and layers.

- **One lane per token** along x, **the layers up y**. The sentence's eight tokens are tiles at the bottom;
  the tour follows the last one, "는", in the rightmost lane, so most notes stand to the east of the model.
- **A vector is a row of twelve cells** in its lane; a cell's brightness is its value (the real hundreds or
  thousands of numbers are drawn as twelve, and the card says so).
- **A layer is two parts**: a translucent blue slab across all lanes (attention: the only place tokens
  exchange information) and an orange box of neurons in each lane (the MLP: every token on its own). A
  `+` under a vector marks where a result is added.
- **Attention's links** are curves inside the slab from "는" to earlier tokens, as thick as their share;
  heads are planes one behind another.
- **The output** is a striped slab at the top and bars for the candidate tokens, "일본" in gold.
- The first two layers and the last two are drawn; the middle is dots. The embedding table stands to the
  left as a sheet of rows.

Colours by meaning: attention sky blue · MLP amber · query pink, key sky, value green · the "일본"
information gold · loss orange · vectors and probabilities violet.

Everything numeric in the model (cell values, scores, shares, probabilities) is illustrative and is said
to be so in the dialog; real models appear only as dated examples in a table.

A parts sheet works for an abstract subject too: each idea gets a body, and "held by / fed by" says where its
input comes from and where its result goes. The attention station's:

### Parts: one layer's attention (attn)

| part | real size → drawn | finish | held by / fed by / joined to | what it does in a beat |
|------|-------------------|--------|------------------------------|------------------------|
| attention slab | spans all lanes, one per drawn layer | translucent sky blue, with edges | between a layer's input vectors and the `+` above | the one place tokens exchange information |
| head planes | real models: tens of heads; drawn 4 | planes one behind another, the followed head in front | stacked in z through the slab | each head attends on its own |
| query, key, value cells | 4 cells each (real: hundreds) | pink, sky, green cells | above each token's vector, read from it | what "는" asks, what each token offers |
| scores | one per earlier token | numbers on the token tiles | appear as "는"'s query meets each key | how well each token answers |
| links | curves from "는" to earlier tokens | sky blue, as thick as the share | inside the slab, lane to lane | where the information comes from |
| the `+` and the vector above | 12 cells | violet cells, a `+` mark | above the slab, in each lane | the gathered values added to the vector |
| the lanes | one per token | dim lines up y | through every layer | carry each token's vector up |

## 3. Chapters (one per part, bottom to top)

| # | id | group | place | the claim |
|---|----|-------|-------|-----------|
| 1 | intro | 들어가며 | (whole) | 언어 모델은 다음에 올 단어를 예측합니다 |
| 2 | tokens | 글을 벡터로 | tokens | 문장을 토큰으로 나눕니다 |
| 3 | embed | 〃 | embed | 토큰마다 정해진 벡터를 꺼냅니다 |
| 4 | stream | 층 안의 계산 | stream | 층은 계산한 값을 벡터에 더합니다 |
| 5 | attn | 〃 | attn | 어텐션은 앞의 토큰에서 필요한 정보를 가져옵니다 |
| 6 | mlp | 〃 | mlp | MLP는 토큰마다 따로 계산해 학습한 지식을 더합니다 |
| 7 | depth | 〃 | depth | 층을 거듭 지나며 ‘는’의 벡터가 답을 가리키게 됩니다 |
| 8 | output | 다음 토큰 고르기 | logits | 마지막 토큰의 벡터로 다음 토큰의 확률을 구합니다 |
| 9 | generate | 〃 | generate | 뽑은 토큰을 붙이고 같은 계산을 되풀이합니다 |
| 10 | train | 학습 | train | 학습은 다음 토큰을 맞히며 파라미터를 고치는 일입니다 |
| 11 | recap | 정리 | (whole) | 언어 모델이 다음 토큰을 고르는 전체 과정 |

Deep dives: `qkv` (how attention computes its shares), `neuron` (what one neuron does), `sample` (other ways
to pick), `serve` (a chat as text, and what is kept between tokens), `step` (one training step), `tune`
(training for conversation).

## 4. Where to look

| for | read |
| --- | --- |
| tiles with words on them, and a row of them that grows | `scene.js` "1. sentence and token tiles" |
| a sheet of rows, one row flying out to its lane | "2. embedding table" |
| values as cells: one `InstancedMesh`, colour per instance from a value function | "3. the vectors and their lanes" (`val`, `placeVecs`) |
| slabs with outlines, boxes of neurons with wires, lighting only the wires that carry something | "4. layers" and the MLP part of `apply.js` |
| curved links whose thickness is a value | "5. attention" (`buildArcs`, `thick`) |
| bars on a base with names and values over them | "6. output layer", and `bars` in `labels.js` |
| state that holds typed arrays, reset field by field | `direct.js` (`S`, `resetS`) |
| a value derived from what the director left, every frame | `HOOK.post` at the end of `direct.js` |
| giving the close-ups extra data | `HOOK.live` in `views.js` |
| close-ups that are diagrams of a calculation | `draw.js` (36 of the 78 beats have one) |
