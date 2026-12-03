  // ---------- values shown on the model ----------
  // DATA[name](L) gives the labels of a beat from the live state: [text, anchor, side(s), class].
  const f1 = (x) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(1);
  const pctOf = (p) => (p > 0 && p < 0.005 ? '1% 미만' : Math.round(p * 100) + '%');
  const barLabels = (L, all) => {
    const S = L.S;
    if (!S.logitsOn || S.grow < 0.5) return [];
    const score = S.soft < 0.5;
    // the token's name over its value: on a laptop screen the bars stand closer than a one-line label is wide.
    // The tallest bar's label goes on the bar's top end when there is no room above it (under the note, or
    // at the top of a phone's model area), and beside it as a last resort.
    // A candidate a cut (top-k, top-p) left out is named as such over its faded bar.
    const out = S.dist.map((d, k) => {
      const cut = S.cutT > 0.5 && k >= S.keep;
      return [d[0] + '\n' + (cut ? '제외' : (score ? f1(logitOf(d[1])) : pctOf(S.probNow[k]))), 'bar' + k, k === 0 ? 'nsw' : 'n', 'is-num is-bar' + (k === 0 ? ' is-hot' : '') + (cut ? ' is-cut' : '')];
    });
    // the rest of the vocabulary: named over its thin bars, or left of them
    if (all && S.dist === CAND) out.push([score ? '그 밖의 토큰도\n점수를 받습니다' : '그 밖의 토큰을\n모두 합해 ' + pctOf(S.probNow.length > 5 ? S.probNow[5] : REST), 'tailMid', 'nw', 'is-wrap']);
    return out;
  };
  const DATA = {
    bars: (L) => barLabels(L, true),
    // the five bars without the rest, which the wheel in the note already shows
    top5: (L) => barLabels(L, false),
    barTop: (L) => barLabels(L, false).slice(0, 1),
    // ‘일본’ and the likeliest other token at this depth
    lens: (L) => {
      const d = L.S.dist;
      let top = 1;
      d.forEach((x, k) => { if (k > 0 && x[1] > d[top][1]) top = k; });
      const lead = d[0][1] >= d[top][1] ? 0 : top;
      // ‘일본’ (the first bar) is named on its left and the other token on its right, so that the two
      // never meet, however close the bars are drawn
      return [['이 높이에서 예측하면', 'lensAt', 'e', 'is-hot']].concat([0, top].map((k) => [d[k][0] + ' ' + pctOf(d[k][1]), 'bar' + k, k ? 'e' : 'w', 'is-num' + (k === lead ? ' is-hot' : '')]));
    },
    pairs: () => [['단어', 'tileB6', 's', 'is-hot'], ['조사', 'tileB7', 's', 'is-hot']],
    // the token numbers under the tiles, and the row of the table being read out
    lookup: (L) => TOK.map((t, c) => [String(IDS[c]), 'tileB' + c, 's', 'is-num is-id' + (c === L.S.tileHi ? ' is-hot' : '')])
      .concat(L.S.flyIdx >= 0 && L.st < 5.9 ? [['‘' + TOK[L.S.flyIdx] + '’의 줄', 'embRow', 'e', 'is-hot']] : []),
    // the twelve numbers of ‘는’'s vector, by turns above and below the cells so that all of them fit
    cellNums: (L) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((d) => [f1(L.val(NT - 1, 0, d)), (d % 2 ? 'cellB' : 'cell') + d, d % 2 ? 's' : 'n', 'is-num']),
    // the scores appear as ‘는’'s query meets each key; ‘도쿄’'s is marked once the keys have all been met
    scores: (L) => SC1[NT - 1].map((s, i) => (L.S.reveal > i + 0.7 ? [f1(s), 'tile' + i, 'n', 'is-num' + (i === 6 && L.st > 4.6 ? ' is-hot' : '')] : null)).filter(Boolean)
      .concat(L.S.reveal > 0.7 ? [['점수', 'tileL', 'w', '']] : []),
    // the share each token gets, once the links have thickened by them
    shares: (L) => (L.S.softT < 0.5 ? []
      : WP[NT - 1].map((w, i) => [w + '%', 'tile' + i, 'n', 'is-num' + (i === 6 ? ' is-hot' : '')]).concat([['비율', 'tileL', 'w', 'is-att']])),
    softmax: (L) => (L.S.softT < 0.5
      ? SC1[NT - 1].map((s, i) => [f1(s), 'tile' + i, 'n', 'is-num']).concat([['점수', 'tileL', 'w', '']])
      : WP[NT - 1].map((w, i) => [w + '%', 'tile' + i, 'n', 'is-num' + (i === 6 ? ' is-hot' : '')]).concat([['비율', 'tileL', 'w', 'is-att']])),
    // the head that is lit, named at its strongest link, and the four heads at the left end of their planes,
    // the lit one placed first so that a small screen drops a dim name rather than it
    headRole: (L) => (L.S.head >= 0 && L.S.head < 4 ? [['헤드 ' + (L.S.head + 1) + ': ' + HEADS[L.S.head].name, 'headHi', 'n', 'is-h' + L.S.head]] : [])
      .concat(HEADS.map((h, k) => ['헤드 ' + (k + 1), 'headL' + k, 'w', 'is-h' + k + (k === L.S.head ? '' : ' is-dim')])
        .sort((x, y) => (y[3].indexOf('is-dim') < 0) - (x[3].indexOf('is-dim') < 0))),
    rowName: (L) => {
      const r = Math.max(0, L.S.sweep);
      return [['‘' + TOK[r] + '’: ' + (r === 0 ? '자기 자신만 참고' : '자신과 앞의 토큰 ' + r + '개를 참고'), 'rowAt', 'n', 'is-hot']];
    },
    knobName: (L) => (L.S.knob >= 0 ? [[['임베딩 표', '어텐션: 쿼리·키·밸류를 만드는 숫자', 'MLP: 뉴런의 숫자', '출력층'][L.S.knob], 'knobAt', 'e', 'is-hot']] : []),
    quizNow: (L) => {
      const c = Math.max(0, L.S.tgtHi);
      return [['‘' + PRE[c] + '’ 다음은?', 'tileHi', 's', ''], ['정답: ‘' + TGT[c] + '’', 'tgtHi', 'n', 'is-gold']];
    },
    lossVals: (L) => (L.S.trainOn && L.S.lossOn ? TOK.map((t, c) => [f1(lossAt(c, L.S.trainP)), 'loss' + c, 'n', 'is-num is-loss']) : []),
    // one number for the training loop: the average over the eight positions, which the loop brings down
    lossAvg: (L) => (L.S.trainOn && L.S.lossOn
      ? [['평균 손실 ' + f1(TOK.reduce((s, t, c) => s + lossAt(c, L.S.trainP), 0) / NT), 'tgt0', 'wsn', 'is-num is-loss']] : [])
  };
