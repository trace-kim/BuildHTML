  // ---------- names and values shown on the model ----------
  // DATA[name](L) gives the labels of a beat from the live state: [text, anchor, side(s), class].
  const fronts = () => [['DUV(ArF) 마스크 · 빛이 통과', 'duvName', 's', 'is-att'], ['EUV 마스크 · 빛을 반사', 'euvName', 's', '']];
  const DATA = {
    // the two masks in front, and every station
    fronts: fronts,
    stations: () => fronts().concat([['금속 실리사이드 막 (확대)', 'mesiName', 'w', ''], ['CNT 막 (확대)', 'cntName', 'n', ''],
      ['원소 비교대', 'benchName', 's', ''], ['차세대 노광기용 마스크', 'nxtName', 's', '']]),
    // the DUV pellicle taken apart (the adhesives lit in their beat)
    duvParts: (L) => {
      const adh = L.ph === 'adh' ? 'is-hot' : '';
      return [['막', 'dxMem', 'w', ''], ['막 접착제', 'dxAdhF', 'w', adh], ['프레임', 'dxFrame', 'w', ''], ['마스크 접착제', 'dxAdhM', 'w', adh]];
    },
    euvParts: () => [['막과 실리콘 테두리', 'exMem', 'w', ''], ['프레임 (클립 포함)', 'exFrame', 'w', ''], ['스터드 (마스크에 붙음)', 'exStud', 'w', '']],
    // the light's strength along the EUV beam, once the pellicle is on
    // (the 81 % first: where the labels crowd, the value the beat is about is placed before the others)
    pass: (L) => (L.S.passK < 0.5 ? [] : [['두 번 지난 뒤 81%', 'eb2', 'e', 'is-gold'], ['막을 지난 뒤 90%', 'eb1', 'e', 'is-att'], ['들어갈 때 100%', 'eb0', 'e', '']]),
    // what the EUV membrane absorbs becomes heat
    heatE: (L) => (L.S.eHeat > 0.05 ? [['흡수한 10% → 열', 'euvMemN', 'n', 'is-gold']] : []),
    // the next station's power, membrane and the heat it absorbs (90 % at 400 W = 1)
    heatN: (L) => {
      const T = L.S.nMat === 2 ? MATS.cnt.T : PEL.euv.T;
      const h = heatOf(L.S.nPower, T);
      return [['광원 ' + Math.round(L.S.nPower / 10) * 10 + ' W', 'nxtBeamIn', 'e', 'is-att'],
        [Math.round(T * 100) + '% 막 · 흡수 열 ×' + h.toFixed(2), 'nxtMemN', 'n', 'is-gold']];
    },
    // the membrane material the EUV station shows while it cycles through the generations
    gens: (L) => {
      const gn = GENS[L.S.eMat] || GENS[1];
      return [[gn[0] + ' · 투과율 ' + gn[2], 'euvMemN', 'n', 'is-hot']];
    },
    // the bench: each film's transmission under it; the films a beat is about lit, the rest dimmed
    bench: (L) => MATS.bench.map((b, k) => {
      const lit = (L.S.benchLit >> k) & 1;
      return [b.el + ' ' + Math.round(b.T * 100) + '%', 'tileB' + k, 's', L.S.benchLit === 0 ? '' : (lit ? 'is-hot' : 'is-dim')];
    }),
    // the layers of the magnified metal silicide membrane (those a beat is about lit)
    mesiLayers: (L) => MATS.mesi.stack.map((l, k) => [l[0], 'mesiL' + k, 'e', (L.S.mLit >> k) & 1 ? 'is-hot' : ''])
  };
