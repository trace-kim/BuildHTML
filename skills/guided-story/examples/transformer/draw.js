  // =====================================================================
  // draw.js: the close-ups (DRAW). Each draws on the 300 × 170 canvas from lm.live(): L.S is the state the
  // 3D view drew this frame, L.st the beat clock, L.beat the stage (pb) the beat asks for, L.val and L.D
  // the drawn vector values (HOOK.live in views.js).
  // Colours by meaning, the same as in the 3D view: attention sky blue, MLP amber, query pink, key sky
  // blue, value green, loss orange; violet for vectors and probabilities; jp the gold of the "일본"
  // information.
  // =====================================================================
  Object.assign(C, { q: '#FF9BCB', k: '#6CC8FF', v: '#7FE0B0', att: '#8FD3FF', mlp: '#F2A65A', loss: '#FF8A5C', cream: '#F6E3B8', gold: '#E6BC6A', jp: '#FFD36E' });
  // Canvas colour of a drawn vector value, matching the 3D cells: the larger the number, the brighter.
  const vcol = (v, k) => {
    const t = Math.max(0, Math.min(1, (v + 1) / 2));
    const a = t < 0.5 ? [35, 40, 56] : [106, 95, 196];
    const b = t < 0.5 ? [106, 95, 196] : [237, 233, 255];
    const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const s = k == null ? 1 : k;
    return 'rgb(' + [0, 1, 2].map((i) => Math.round(Math.min(255, (a[i] + (b[i] - a[i]) * u) * s))).join(',') + ')';
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  // A vector of drawn values as a row of cells, coloured like the 3D cells.
  const cellsH = (p, x0, y, w, vals, k, hh) => {
    const cw = w / vals.length;
    vals.forEach((v, d) => p.rect(x0 + d * cw + 0.6, y, cw - 1.2, hh || 10, vcol(v, k), null, 1.5));
  };
  const vecOf = (L, c, l) => { const out = []; for (let d = 0; d < L.D; d++) out.push(L.val(c, l, d)); return out; };
  const fmt = (x, n) => x.toFixed(n == null ? 2 : n);
  const pct = (x) => Math.round(x * 100) + '%';
  const box = (p, x, y, w, h, label, o) => {
    o = o || {};
    p.rect(x, y, w, h, o.fill || C.body, o.edge || C.line, 5);
    if (label) p.text(label, x + w / 2, y + h / 2 + 4, { align: 'center', size: o.size || 11.5, w: o.w || 600, color: o.color || C.text });
  };
  // The point a fraction s of the way along a polyline.
  const along = (pts, s) => {
    const seg = [];
    let tot = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    let rem = clamp01(s) * tot;
    for (let i = 0; i < seg.length; i++) {
      if (rem <= seg[i]) return mixPt(pts[i], pts[i + 1], seg[i] ? rem / seg[i] : 0);
      rem -= seg[i];
    }
    return pts[pts.length - 1];
  };
  // A summing junction on a line.
  const plus = (p, x, y, color) => {
    p.dot(x, y, 8, '#0C0E13');
    p.ring(x, y, 8, color || C.hot, 1.4);
    p.line([[x - 4.5, y], [x + 4.5, y]], color || C.hot, 1.4);
    p.line([[x, y - 4.5], [x, y + 4.5]], color || C.hot, 1.4);
  };
  const pulse = (p, x, y) => {
    p.glow(x, y, 12, '214,208,255', 0.9);
    p.dot(x, y, 3.4, '#FFFFFF');
  };
  const chip = (p, s, x, y, w, o) => {
    o = o || {};
    p.rect(x, y, w, 24, o.fill || '#161A22', o.edge || C.line, 5);
    p.text(s, x + w / 2, y + 16.5, { align: 'center', size: o.size || 12.5, w: 700, color: o.color || C.white });
  };
  const SLICE = ['#A99BFF', '#7FD8FF', '#7FE0B0', '#F2C265', '#FF9BCB', '#4A5262'];
  // The part of the drawn stack a level of the sweep is in (levels 0..9, as in the 3D view).
  const PLACE = ['층 1의 어텐션', '층 1의 MLP', '층 2의 어텐션', '층 2의 MLP', '가운데 층들', '위쪽 층의 어텐션', '위쪽 층의 MLP', '마지막 층의 어텐션', '마지막 층의 MLP'];
  // A number as the close-ups write it: one or two decimals, and a true minus sign (−0.5, 1.0, 1.25).
  const dec = (x) => {
    const r = Math.round(x * 100) / 100;
    return (Math.abs(r * 10 - Math.round(r * 10)) < 1e-6 ? r.toFixed(1) : String(r)).replace('-', '−');
  };
  // The width of a text as the pen draws it.
  const textW = (p, s, size, w) => { p.ctx.font = (w || 500) + ' ' + size + 'px ' + FONT; return p.ctx.measureText(s).width; };
  // Token chips in a row from x, at the largest size (from size down to 9.5 px) that fits the row in maxW.
  const tokRow = (p, toks, x, maxW, size) => {
    let s = size;
    let ws = [];
    for (;;) {
      ws = toks.map((t) => textW(p, t, s, 600) + 9);
      if (ws.reduce((a, b) => a + b, 0) + 3 * (toks.length - 1) <= maxW || s <= 9.5) break;
      s -= 0.5;
    }
    let cx = x;
    return toks.map((t, i) => { const r = { s: t, x: cx, w: ws[i], size: s }; cx += ws[i] + 3; return r; });
  };
  const tokChip = (p, r, y, o) => {
    p.rect(r.x, y, r.w, 22, o.fill, o.edge, 4);
    p.text(r.s, r.x + r.w / 2, y + 15, { align: 'center', size: r.size, w: 600, color: o.color });
  };
  // A text typed out from t0 s into the beat, n characters a second.
  const typed = (L, s, t0, n) => s.slice(0, Math.max(0, Math.floor((L.st - t0) * (n || 10))));
  // A check mark, and a small triangle pointing up or down.
  const checkMark = (p, x, y, s, color) => p.line([[x - s, y], [x - s * 0.3, y + s * 0.7], [x + s, y - s * 0.8]], color, 2);
  const tri = (p, x, y, up, color) => p.poly(up ? [[x, y - 4], [x + 4.5, y + 3], [x - 4.5, y + 3]] : [[x, y + 4], [x + 4.5, y - 3], [x - 4.5, y - 3]], color);
  // A speech bubble with one line of text; returns its width.
  const bubble = (p, s, x, y, o) => {
    const w = textW(p, s, o.size || 11.5, o.w || 600) + 20;
    const x0 = o.right ? x - w : x;
    p.rect(x0, y, w, 22, o.fill || 'rgba(255,255,255,0.07)', o.edge || C.line, 11);
    p.text(s, x0 + 10, y + 15.5, { size: o.size || 11.5, w: o.w || 600, color: o.color || C.white });
    return w;
  };

  // Close-ups shown in the note for what the 3D model cannot show by itself: an analogy, a chart, a
  // comparison. Each is drawn every frame from lm.live() (the same instant as the 3D view); L.beat is
  // the stage the beat asks for.
  const DRAW = {
    // split: a frequent word is one token, a rare one is cut into several
    rareWord(p, L) {
      const k = ent(L, 0.2, 0.5);
      p.text('자주 쓰이는 말', 14, 30, { size: 11.5, color: C.mute });
      p.text('한국', 16, 62, { size: 18, w: 700, color: C.white });
      p.arrow(64, 56, 88, 56, C.faint, 1.2, 5);
      p.fade(k);
      chip(p, '한국', 96, 44, 50);
      p.text('토큰 1개', 286, 61, { align: 'right', size: 12, w: 600, color: C.hot });
      p.fade(1);
      p.line([[14, 88], [286, 88]], C.grid, 1);
      p.text('드문 말', 14, 112, { size: 11.5, color: C.mute });
      p.text('얼룩말', 16, 144, { size: 18, w: 700, color: C.white });
      p.arrow(82, 138, 106, 138, C.faint, 1.2, 5);
      ['얼', '룩', '말'].forEach((s, i) => {
        p.fade(ent(L, 0.5 + i * 0.25, 0.4));
        chip(p, s, 114 + i * 34, 126, 30);
      });
      p.fade(ent(L, 1.3, 0.4));
      p.text('토큰 3개', 286, 143, { align: 'right', size: 12, w: 600, color: C.hot });
      p.fade(1);
    },

    // embed 'similar': the embedding map (illustrative). Tokens of a kind lie together, and the capital →
    // country arrows point nearly the same way; ‘서울’ and ‘도쿄’, whose vectors the 3D view shows, are ringed.
    spaceMap(p, L) {
      const X = (x) => 96 + x * 70;
      const Y = (y) => 86 - y * 62;
      const COL = ['#C9C0FF', '#9FE2FF', '#9FEBC6', '#F6D38C'];
      p.rect(4, 8, 178, 156, '#10131A', C.grid, 6);
      p.fade(ent(L, 0.15, 0.6));
      SPACE_GROUPS.forEach((q, i) => p.text(q[0], X(q[1]), Y(q[2]), { align: 'center', size: 11, w: 700, color: COL[i], alpha: 0.8 }));
      const a = ent(L, 1.0, 0.8);
      [[0, 4], [1, 5], [2, 6], [3, 7]].forEach((pr) => {
        const s = SPACE[pr[0]];
        const e = SPACE[pr[1]];
        const x1 = X(s[2]);
        const y1 = Y(s[3]);
        const x2 = X(e[2]);
        const y2 = Y(e[3]);
        const d = Math.hypot(x2 - x1, y2 - y1) || 1;
        p.fade(a);
        p.arrow(x1 + (x2 - x1) * 7 / d, y1 + (y2 - y1) * 7 / d, x2 - (x2 - x1) * 7 / d, y2 - (y2 - y1) * 7 / d, pr[0] < 2 ? 'rgba(214,208,255,0.85)' : 'rgba(214,208,255,0.4)', 1.3, 5);
      });
      p.fade(ent(L, 0.15, 0.6));
      SPACE.forEach((q, i) => {
        const x = X(q[2]);
        const y = Y(q[3]);
        const hot = i < 2;
        const left = q[4] === 'l';
        p.dot(x, y, hot ? 4 : 3, COL[q[1]]);
        if (hot) p.ring(x, y, 7.5, '#FFFFFF', 1.4);
        p.text(q[0], x + (left ? -9 : 9), y + 4, { align: left ? 'right' : 'left', size: 10.5, w: hot ? 700 : 500, color: hot ? C.white : C.text });
      });
      p.fade(1);
      const tx = 192;
      p.text('뜻이 비슷하면', tx, 38, { size: 11, color: C.text });
      p.text('가까이 모입니다', tx, 54, { size: 11.5, w: 700, color: C.white });
      p.text('수도에서 나라로', tx, 92, { size: 11, color: C.text, alpha: a });
      p.text('가는 방향도', tx, 108, { size: 11.5, w: 700, color: C.white, alpha: a });
      p.text('거의 같습니다', tx, 124, { size: 11.5, w: 700, color: C.white, alpha: a });
      p.text('평면에 옮겨 그린 위치', tx, 158, { size: 9.5, color: C.faint });
    },

    // lanes: the vector now + what the layer computed = the new vector, at the level the 3D light is passing
    addUp(p, L) {
      const f = Math.max(0, L.S.waveL);
      const l = Math.min(8, Math.floor(f));
      const a = vecOf(L, NT - 1, l);
      const nb = vecOf(L, NT - 1, l + 1);
      const d = nb.map((v, i) => v - a[i]);
      const big = Math.max(0.05, Math.max.apply(null, d.map(Math.abs)));
      const x0 = 108;
      const cw = 15;
      const row = (y, vals, label, color) => {
        vals.forEach((v, i) => p.rect(x0 + i * cw + 0.6, y, cw - 1.2, 18, vcol(v), null, 2));
        p.text(label, x0 - 8, y + 13.5, { align: 'right', size: 11.5, w: 600, color: color || C.text });
      };
      p.text('‘는’의 벡터 · 지금 ' + PLACE[l], 150, 20, { align: 'center', size: 12, w: 700, color: C.hot });
      row(34, a, '지금 벡터');
      row(66, d.map((v) => v * 0.85 / big), '+ 계산한 값', C.att);
      p.line([[x0, 94], [x0 + 12 * cw, 94]], C.line, 1);
      row(102, nb, '= 새 벡터');
      p.text('통째로 바꾸지 않고, 같은 자리의 숫자끼리 더합니다', 150, 144, { align: 'center', size: 11.5, w: 600, color: C.white });
      p.text('더하는 값은 작아서 잘 보이게 키워 그렸습니다', 150, 161, { align: 'center', size: 10.5, color: C.faint });
    },

    // qkv: a search (query, document titles, contents), in the colours of the 3D query, key and value cells
    threeCards(p, L) {
      p.rect(10, 26, 116, 30, '#12151C', C.q, 15);
      p.ring(27, 41, 5, C.q, 1.4);
      p.line([[31, 45], [35, 49]], C.q, 1.4);
      p.text('일본의 수도', 43, 46, { size: 12, w: 700, color: C.white });
      p.text('검색어', 12, 18, { size: 11, w: 700, color: C.q });
      const docs = ['런던 여행 안내', '일본의 수도 도쿄', '김치찌개 끓이는 법'];
      docs.forEach((s, k) => {
        const y = 10 + k * 51;
        const best = k === 1;
        p.rect(172, y, 120, 44, '#12151C', best ? C.k : C.line, 5);
        p.text(s, 180, y + 16, { size: 10.5, w: 700, color: best ? C.k : '#5F8298' });
        p.rect(180, y + 24, 98, 4, best ? 'rgba(127,224,176,0.85)' : 'rgba(127,224,176,0.25)', null, 2);
        p.rect(180, y + 32, 78, 4, best ? 'rgba(127,224,176,0.85)' : 'rgba(127,224,176,0.25)', null, 2);
      });
      const k = ent(L, 0.4, 0.6);
      p.fade(k);
      p.arrow(128, 44, 168, 76, C.k, 1.4, 6);
      p.text('제목과 비교', 132, 70, { align: 'center', size: 10.5, color: C.k, bg: true });
      p.fade(ent(L, 1.2, 0.6));
      p.arrow(168, 92, 128, 128, C.v, 1.4, 6);
      p.rect(10, 116, 116, 30, '#12151C', C.v, 6);
      p.text('가져온 내용', 68, 136, { align: 'center', size: 12, w: 700, color: C.v });
      p.fade(1);
    },

    // share: the last token's scores (top) and the shares they become (bottom)
    softmax(p, L) {
      const row = SC1[NT - 1];
      const wp = WP[NT - 1];
      const slot = 31;
      const x0 = 46;
      p.text('점수', 8, 44, { size: 11.5, w: 700, color: C.acc });
      p.text('비율', 8, 128, { size: 11.5, w: 700, color: C.att });
      row.forEach((s, i) => {
        const x = x0 + i * slot;
        const doc = i === 6;
        p.fade(doc || i === 2 ? 1 : 0.5);
        p.rect(x + 5, 52 - s * 9, slot - 12, Math.max(1, s * 9), 'rgba(169,155,255,0.75)', null, 2);
        p.text(fmt(s, 1), x + slot / 2 - 1, 47 - s * 9, { align: 'center', size: 10.5, color: C.text });
        p.text(TOK[i], x + slot / 2 - 1, 70, { align: 'center', size: 11, color: C.text });
        const h = W1[NT - 1][i] * 62;
        p.rect(x + 5, 146 - h, slot - 12, Math.max(1, h), doc ? C.att : 'rgba(143,211,255,0.55)', null, 2);
        p.text(wp[i] + '%', x + slot / 2 - 1, 141 - h, { align: 'center', size: doc ? 12 : 10.5, w: 700, color: C.white });
        p.fade(1);
      });
      p.line([[x0, 52], [x0 + NT * slot - 6, 52]], C.line, 1);
      p.line([[x0, 146], [x0 + NT * slot - 6, 146]], C.line, 1);
      p.text('점수 차이 1 → 비율 약 2.7배 · 차이 2.4 → 약 11배', 150, 164, { align: 'center', size: 11, w: 600, color: C.hot });
    },

    // gather: each token's value, weighted by its share, flows into one result
    mixValues(p, L) {
      const w = W1[NT - 1];
      const wp = WP[NT - 1];
      const rowH = 17;
      const y0 = 24;
      const mixX = 214;
      const mixY = 88;
      const vx = 128;
      const res = [0, 0, 0, 0];
      TOK.forEach((t, i) => {
        const y = y0 + i * rowH;
        const v4 = vecOf(L, i, 0).slice(0, 4);
        v4.forEach((v, d) => { res[d] += w[i] * v; });
        const rel = Math.sqrt(w[i] / w[6]);
        p.text(t, 34, y + 11.5, { align: 'right', size: 11, w: i === 6 ? 700 : 500, color: i === 6 ? C.white : C.text });
        p.rect(40, y + 3, Math.max(1, w[i] * 58), 9, i === 6 ? C.att : 'rgba(143,211,255,0.5)', null, 2);
        p.text(wp[i] + '%', 44 + w[i] * 58, y + 11.5, { size: 10.5, w: i === 6 ? 700 : 500, color: i === 6 ? C.white : C.mute });
        p.fade(0.3 + 0.7 * rel);
        v4.forEach((v, d) => p.rect(vx + d * 10, y + 2, 8.5, 12, 'rgba(127,224,176,' + (0.25 + 0.75 * (v + 1) / 2).toFixed(2) + ')', null, 1.5));
        p.fade(1);
        const sx = vx + 44;
        const sy = y + 8;
        p.line([[sx, sy], [mixX - 9, mixY]], C.v, 0.6 + 4 * w[i], null, 0.2 + 0.6 * rel);
        const q = mixPt([sx, sy], [mixX - 9, mixY], frac(L.time * 0.6 + i * 0.13));
        p.dot(q[0], q[1], 1 + 2.5 * Math.sqrt(w[i]), '#C9F5E0', 0.35 + 0.65 * rel);
      });
      p.text('비율', 40, 15, { size: 10.5, w: 600, color: C.att });
      p.text('밸류', vx, 15, { size: 10.5, w: 600, color: C.v });
      p.dot(mixX, mixY, 9, '#0C0E13');
      p.ring(mixX, mixY, 9, C.v, 1.4);
      p.text('+', mixX, mixY + 4.5, { align: 'center', size: 13, w: 700, color: C.v });
      p.arrow(mixX + 11, mixY, mixX + 24, mixY, C.v, 1.2, 5);
      res.forEach((v, d) => p.rect(244 + d * 12, mixY - 8, 10.5, 16, 'rgba(127,224,176,' + (0.25 + 0.75 * (v + 1) / 2).toFixed(2) + ')', null, 2));
      p.text('섞은 결과', 268, mixY + 26, { align: 'center', size: 11.5, w: 600, color: C.v });
    },

    // pair (attention's deep dive): ‘는’'s query and ‘도쿄’'s key, number by number, in step with the 3D
    // cells (a pair a second, then their sum, over and over); after the first sum, what ‘수도’'s key gives
    dotProduct(p, L) {
      const u = L.st % 5.2;
      const q = Math.min(4, Math.floor(u));
      const key = DOT_K[0][1];
      const prod = DOT_Q.map((x, d) => x * key[d]);
      const x0 = 116;
      const cw = 42;
      const w = 36;
      if (q < 4) p.rect(x0 + q * cw - 3, 6, w + 6, 102, 'rgba(214,208,255,0.08)', null, 6);
      const row = (y, vals, color, fill, label, upTo) => {
        p.text(label, x0 - 10, y + 15.5, { align: 'right', size: 11.5, w: 700, color: color });
        vals.forEach((v, d) => {
          if (d > upTo) return;
          const on = q === 4 || d === q;
          p.rect(x0 + d * cw, y, w, 22, on ? fill : '#12151C', on ? color : C.line, 4);
          p.text(dec(v), x0 + d * cw + w / 2, y + 15.5, { align: 'center', size: 12, w: 700, color: on ? C.white : C.mute });
        });
      };
      row(10, DOT_Q, C.q, 'rgba(255,155,203,0.2)', '‘는’의 쿼리', 3);
      row(44, key, C.k, 'rgba(108,200,255,0.2)', '‘도쿄’의 키', 3);
      row(82, prod, C.hot, 'rgba(214,208,255,0.16)', '곱한 값', q);
      const sum = prod.reduce((a, b) => a + b, 0);
      p.text('내적', x0 - 10, 135.5, { align: 'right', size: 11.5, w: 700, color: C.hot });
      p.rect(x0 - 4, 118, 180, 26, '#12151C', q === 4 ? C.hot : C.line, 5);
      p.text(prod.slice(0, q + 1).map(dec).join(' + ') + (q === 4 ? ' = ' + dec(sum) : ''), x0 + 86, 135.5, { align: 'center', size: 12, w: 700, color: C.white });
      const other = DOT_Q.reduce((s, x, d) => s + x * DOT_K[1][1][d], 0);
      p.text('‘수도’의 키로 계산하면 ' + fmt(other, 1), 150, 163, { align: 'center', size: 11, w: 600, color: C.text, alpha: ent(L, 4, 0.4) });
    },

    // rotate (attention's deep dive): each token's query and key turn by its position, 15° a step, as the
    // 3D cells turn. A score sees the angle between a query and a key, which is then set by how far apart
    // the two tokens are: ‘는’ with ‘도쿄’ just before it, and with ‘서울’ seven tokens back.
    rotary(p, L) {
      const r = clamp01(L.S.rot);
      const ang = (m) => r * m * ROPE_STEP;
      const hand = (x, y, a, len, color, w) => p.line([[x, y], [x + Math.cos(a) * len, y - Math.sin(a) * len]], color, w);
      TOK.forEach((t, m) => {
        const x = 24 + m * 36;
        const hot = m === NT - 1 || m === 6 || m === 0;
        p.ring(x, 42, 12, hot ? '#5A6272' : C.line, 1);
        hand(x, 42, ang(m), 10, hot ? C.white : C.text, 1.8);
        p.dot(x, 42, 1.8, C.white);
        p.text(Math.round(r * m * 15) + '°', x, 24, { align: 'center', size: 9.5, color: C.mute });
        p.text(t, x, 69, { align: 'center', size: 10.5, w: hot ? 700 : 500, color: hot ? C.white : C.text });
      });
      const pair = (cx, m, cap) => {
        const cy = 118;
        const a1 = ang(NT - 1);
        const a0 = ang(m);
        p.ring(cx, cy, 24, C.line, 1);
        if (a1 - a0 > 0.03) {
          const ctx = p.ctx;
          ctx.beginPath();
          ctx.arc(cx, cy, 13, -a1, -a0);
          ctx.strokeStyle = C.hot;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          const mid = (a0 + a1) / 2;
          p.text(Math.round((a1 - a0) * 180 / Math.PI) + '°', cx + Math.cos(mid) * 35, cy - Math.sin(mid) * 35 + 4, { align: 'center', size: 11.5, w: 700, color: C.hot });
        }
        hand(cx, cy, a0, 21, C.k, 2.2);
        hand(cx, cy, a1, 21, C.q, 2.2);
        p.dot(cx, cy, 2.2, C.white);
        p.text(cap, cx, 163, { align: 'center', size: 11, w: 600, color: C.white });
      };
      pair(74, 6, '바로 앞의 ‘도쿄’');
      pair(226, 0, '7칸 앞의 ‘서울’');
      p.line([[116, 109], [130, 109]], C.q, 2.2);
      p.text('‘는’의 쿼리', 135, 113, { size: 10.5, color: C.text });
      p.line([[116, 127], [130, 127]], C.k, 2.2);
      p.text('키', 135, 131, { size: 10.5, color: C.text });
    },

    // attn 'rows': who consults whom (each row is one token's attention over the columns). The row the 3D
    // view lights is outlined; the hatched cells are the tokens behind, which no token consults.
    causalMask(p, L) {
      const cs = 16;
      const x0 = 56;
      const y0 = 28;
      const row = Math.max(0, Math.min(NT - 1, L.S.sweep));
      for (let j = 0; j < NT; j++) {
        const on = j === row;
        p.text(TOK[j], x0 - 6, y0 + j * cs + 12, { align: 'right', size: 11, w: on ? 700 : 500, color: on ? C.white : C.text });
        p.text(TOK[j], x0 + j * cs + cs / 2, y0 - 5, { align: 'center', size: 9.5, color: C.mute });
        for (let i = 0; i < NT; i++) {
          const x = x0 + i * cs;
          const y = y0 + j * cs;
          if (i > j) {
            p.rect(x + 0.5, y + 0.5, cs - 1, cs - 1, '#101319');
            p.line([[x + 3, y + cs - 3], [x + cs - 3, y + 3]], '#3A4252', 1);
          } else {
            p.rect(x + 0.5, y + 0.5, cs - 1, cs - 1, 'rgba(143,211,255,' + (0.1 + 0.9 * Math.sqrt(W1[j][i])).toFixed(3) + ')');
          }
        }
      }
      p.rect(x0 - 1, y0 + row * cs - 1, NT * cs + 2, cs + 2, null, '#FFFFFF', 2);
      const tx = 198;
      p.text('가로줄 하나가', tx, 46, { size: 11.5, color: C.text });
      p.text('토큰 하나의 어텐션', tx, 62, { size: 11.5, color: C.text });
      p.text('밝을수록 많이 참고', tx, 84, { size: 11.5, w: 700, color: C.att });
      p.text('빗금 친 칸은', tx, 116, { size: 11.5, color: C.text });
      p.text('뒤에 있는 토큰', tx, 132, { size: 11.5, color: C.text });
      p.text('(참고하지 않음)', tx, 148, { size: 11, color: C.mute });
      p.text('왼쪽의 토큰이 위쪽의 토큰을 참고합니다', 150, 166, { align: 'center', size: 10.5, color: C.mute });
    },

    // recall: the path of the fact, step by step, in step with the 3D highlights
    mlpFact(p, L) {
      const ph = Math.max(0, L.S.factPhase);
      const xa = 92;
      const xb = 214;
      const yMLP = 112;
      const yAtt = 72;
      const yTop = 44;
      const yBot = 138;
      [0, 1, 2, 3].forEach((k) => p.dot(134 + k * 11, 12, 3, k <= ph ? C.acc : '#2A2F3B'));
      p.line([[xa, yBot], [xa, yTop]], ph >= 1 ? C.jp : C.line, ph >= 1 ? 2.4 : 1.2);
      p.line([[xb, yBot], [xb, yTop]], ph >= 3 ? C.jp : C.line, ph >= 3 ? 2.4 : 1.2);
      p.text('도쿄', xa, 156, { align: 'center', size: 12.5, w: 700, color: C.white });
      p.text('는', xb, 156, { align: 'center', size: 12.5, w: 700, color: C.white });
      p.text('(마지막 토큰)', xb + 10, 156, { size: 10.5, color: C.mute });
      box(p, xa - 44, yMLP - 12, 88, 24, '중간 층의 MLP', { edge: ph === 0 ? C.mlp : C.line, size: 11, color: ph === 0 ? C.mlp : C.text });
      if (ph === 0) p.glow(xa, yMLP, 40, '242,166,90', 0.35);
      const ctx = p.ctx;
      ctx.beginPath();
      ctx.moveTo(xa, yAtt);
      ctx.quadraticCurveTo((xa + xb) / 2, yAtt - 34, xb, yAtt);
      ctx.strokeStyle = ph >= 2 ? C.att : C.line;
      ctx.lineWidth = ph === 2 ? 2.6 : 1.2;
      ctx.stroke();
      p.text('위쪽 층의 어텐션 헤드', (xa + xb) / 2, yAtt - 24, { align: 'center', size: 11, w: ph === 2 ? 700 : 500, color: ph >= 2 ? C.att : C.faint });
      if (ph >= 1) p.text('‘일본’ 정보', xa + 8, 92, { size: 11, w: 700, color: C.jp });
      if (ph >= 3) {
        p.text('‘일본’ 정보', xb + 8, 62, { size: 11, w: 700, color: C.jp });
        p.text('→ ‘일본’ 72%', xb + 8, yTop + 2, { size: 12, w: 700, color: C.white });
      }
    },

    // one (MLP's deep dive): one neuron of ‘는’'s layer-1 MLP multiplies each number it reads by its weight
    // and adds the products up (three numbers drawn, as the 3D view draws three wires). The values flow in
    // and the neuron lights in step with the 3D wires.
    neuronSum(p, L) {
      const kIn = ent(L, 0.4, 1.2);
      const kN = ent(L, 1.5, 1.1);
      const xs = [0.8, -0.5, 1.0];
      const ws = [1.5, -0.8, 0.4];
      const nx = 212;
      const ny = 78;
      p.text('벡터의 숫자', 12, 16, { size: 11, w: 700, color: C.acc });
      p.text('× 가중치', 116, 16, { align: 'center', size: 11, w: 700, color: C.mlp });
      xs.forEach((x, i) => {
        const y = 26 + i * 36;
        const a = [56, y + 11];
        const d = Math.hypot(nx - a[0], ny - a[1]);
        const b = [nx - (nx - a[0]) * 20 / d, ny - (ny - a[1]) * 20 / d];
        p.line([a, b], C.mlp, 0.8 + Math.abs(ws[i]) * 1.2, null, 0.35 + 0.5 * kIn);
        p.rect(12, y, 44, 22, '#161A22', C.acc, 5);
        p.text(dec(x), 34, y + 15.5, { align: 'center', size: 12, w: 700, color: C.white });
        const m = mixPt(a, b, 0.42);
        p.text('× ' + dec(ws[i]) + (kIn >= 0.5 ? ' = ' + dec(x * ws[i]) : ''), m[0], m[1] + 4, { align: 'center', size: 11.5, w: 700, color: C.mlp, bg: true });
        if (kIn > 0 && kIn < 1) {
          const q = mixPt(a, b, kIn);
          p.glow(q[0], q[1], 10, '242,166,90', 0.9);
          p.dot(q[0], q[1], 3, '#FFF2E0');
        }
      });
      [130, 137, 144].forEach((y) => p.dot(34, y, 1.4, C.mute));
      p.glow(nx, ny, 42, '242,166,90', 0.7 * kN);
      p.dot(nx, ny, 18, '#1A1F29');
      p.dot(nx, ny, 18, C.mlp, 0.85 * kN);
      p.ring(nx, ny, 18, C.mlp, 1.4);
      p.text('뉴런', nx, ny + 34, { align: 'center', size: 11, w: 600, color: C.text });
      p.text('합 ' + dec(xs.reduce((s, x, i) => s + x * ws[i], 0)), nx + 26, ny + 5, { size: 13, w: 700, color: C.white, alpha: kN });
      p.text('숫자와 가중치의 부호가 맞을수록 합이 커집니다', 150, 162, { align: 'center', size: 11.5, w: 600, color: C.white });
    },

    // light (MLP's deep dive): the activation function (the GELU shape), with the sums of six of ‘는’'s
    // neurons on it (illustrative). Below 0 the output stays near 0 and the neuron dark, as in the 3D pod;
    // the larger the sum, the brighter. The neuron of the beat before (sum 2.0) is ringed.
    activation(p, L) {
      const gelu = (x) => 0.5 * x * (1 + Math.tanh(0.7978845608 * (x + 0.044715 * x * x * x)));
      const x0 = 24;
      const x1 = 184;
      const yA = 122;
      const X = (v) => x0 + (v + 3) / 6 * (x1 - x0);
      const Y = (v) => yA - v * 29;
      p.line([[x0, yA], [x1, yA]], C.line, 1);
      p.line([[X(0), yA + 5], [X(0), 26]], C.line, 1);
      [[-2, '−2'], [0, '0'], [2, '2']].forEach((q) => p.text(q[1], X(q[0]), yA + 15, { align: 'center', size: 10.5, color: C.mute }));
      p.text('합', x1, yA + 15, { align: 'right', size: 10.5, w: 600, color: C.text });
      p.text('출력', X(0) + 6, 30, { size: 10.5, w: 600, color: C.text });
      const pts = [];
      for (let v = -3; v <= 3.0001; v += 0.1) pts.push([X(v), Y(gelu(v))]);
      p.line(pts, C.mlp, 2.2);
      [-2.2, -1.2, -0.5, 0.7, 1.4, 2.0].forEach((s, i) => {
        const a = ent(L, 1.3 + i * 0.2, 0.3);
        if (a <= 0) return;
        const o = gelu(s);
        const x = X(s);
        const y = Y(o);
        p.fade(a);
        if (o > 0.1) {
          p.glow(x, y, 9 + 5 * o, '242,166,90', 0.3 + 0.2 * o);
          p.dot(x, y, 4.5, '#FFE2BF');
        } else {
          p.dot(x, y, 4.5, '#2B313D');
          p.ring(x, y, 4.5, C.faint, 1.2);
        }
        if (s === 2.0) {
          p.ring(x, y, 8, C.white, 1.3);
          p.text('앞의 뉴런', x - 6, y - 9, { align: 'right', size: 10.5, w: 600, color: C.white });
        }
        p.fade(1);
      });
      p.text('합이 0보다 작으면', 196, 46, { size: 11, color: C.text });
      p.text('출력이 거의 0', 196, 62, { size: 11.5, w: 700, color: C.mute });
      p.text('합이 클수록', 196, 98, { size: 11, color: C.text });
      p.text('출력도 큼', 196, 114, { size: 11.5, w: 700, color: C.mlp });
      p.text('점 하나가 뉴런 하나입니다', 150, 162, { align: 'center', size: 11, color: C.mute });
    },

    // pods (MLP's deep dive): a mixture of experts (illustrative: 8 experts, of which a router picks 2 for
    // each token). Each token runs only the experts it picked.
    moe(p, L) {
      const ex = (i) => 96 + i * 24.5;
      const ey = 72;
      // [token, chip x, chip y, the experts it picks, how far its pick has appeared]
      const toks = [['도쿄', 12, 12, [1, 5], ent(L, 0.3, 0.5)], ['는', 12, 134, [3, 6], ent(L, 1.0, 0.5)]];
      for (let i = 0; i < 8; i++) {
        const lit = toks.reduce((a, t) => Math.max(a, t[3].indexOf(i) >= 0 ? t[4] : 0), 0);
        p.rect(ex(i), ey, 20, 26, '#161A22', C.line, 5);
        if (lit > 0) {
          p.fade(lit);
          p.rect(ex(i), ey, 20, 26, 'rgba(242,166,90,0.3)', C.mlp, 5);
          p.fade(1);
        }
        p.text(String(i + 1), ex(i) + 10, ey + 17.5, { align: 'center', size: 11.5, w: 700, color: lit > 0.5 ? C.white : C.mute });
      }
      p.text('전문가(MLP)', ex(0) - 8, ey + 17, { align: 'right', size: 10.5, w: 600, color: C.mlp });
      toks.forEach((t) => {
        chip(p, t[0], t[1], t[2], 44);
        const above = t[2] < ey;
        p.fade(t[4]);
        t[3].forEach((i) => p.arrow(t[1] + 46, t[2] + 12, ex(i) + 10, above ? ey - 3 : ey + 29, C.mlp, 1.4, 6));
        p.fade(1);
      });
      p.text('토큰마다 몇 개만 골라 계산', 292, 22, { align: 'right', size: 12, w: 700, color: C.hot });
      p.text('그림은 8개 중 2개를 고르는 예', 292, 150, { align: 'right', size: 10.5, color: C.mute });
    },

    // repeat: the number of layers of real models (from their published configs and papers)
    layerCount(p, L) {
      const rows = MODELS.slice().sort((a, b) => a[3] - b[3]);
      p.text('모델별 층 수', 12, 18, { size: 11.5, w: 700, color: C.hot });
      rows.forEach((m, k) => {
        const y = 32 + k * 27;
        const now = m[2] === '2026';
        const w = m[3] * 1.0 * ent(L, 0.15 + k * 0.12, 0.6);   // 96 layers end at 254, with room for “96층”
        p.text(m[0], 12, y + 13, { size: 11, w: 600, color: C.white });
        p.text(m[2], 150, y + 13, { align: 'right', size: 10.5, color: C.mute });
        p.rect(158, y + 2, Math.max(1, w), 15, now ? C.acc : '#6F66B8', null, 3);
        p.text(m[3] + '층', 163 + w, y + 13.5, { size: 11.5, w: 700, color: C.white });
      });
    },

    // sharpen: what the last token's vector would predict at each depth; the dot is where the 3D light is
    logitLens(p, L) {
      // below this depth a common token is the likelier prediction; above it ‘일본’ is
      const low = L.S.lensD < 0.55;
      const x0 = 40;
      const x1 = 280;
      const y0 = 126;
      const y1 = 22;
      const X = (d) => x0 + d * (x1 - x0);
      const Y = (v) => y0 - v * (y0 - y1);
      p.line([[x0, y0], [x1, y0]], C.line, 1);
      p.line([[x0, y0], [x0, y1]], C.line, 1);
      [[0, '첫 층'], [0.5, '가운데 층'], [1, '마지막 층']].forEach((q) => p.text(q[1], X(q[0]), y0 + 14, { align: 'center', size: 10.5, color: C.mute }));
      [[0, '0%'], [0.5, '50%'], [1, '100%']].forEach((q) => p.text(q[1], x0 - 5, Y(q[0]) + 3, { align: 'right', size: 10.5, color: C.mute }));
      const a = [];
      const c = [];
      for (let d = 0; d <= 1.0001; d += 0.02) { a.push([X(d), Y(lensP(d))]); c.push([X(d), Y(lensDist(d)[2])]); }
      p.line(c, low ? '#E8EBF1' : '#6B7586', low ? 2.4 : 1.4);
      p.line(a, low ? 'rgba(169,155,255,0.4)' : C.acc, low ? 1.4 : 2.6);
      p.text('흔한 토큰 ‘이’', X(0.05), Y(lensDist(0.05)[2]) - 8, { size: 11, w: 600, color: low ? C.white : C.mute });
      p.text('‘일본’', X(0.88), Y(lensP(0.88)) - 4, { align: 'right', size: 11.5, w: 700, color: low ? C.mute : C.hot });
      const d = L.S.lensD;
      const v = low ? lensDist(d)[2] : lensP(d);
      p.line([[X(d), y0], [X(d), y1]], 'rgba(255,255,255,0.25)', 1, [3, 3]);
      p.dot(X(d), Y(v), 4, '#FFFFFF');
      p.text(pct(v), X(d) + (d > 0.6 ? -8 : 8), Y(v) - 8, { align: d > 0.6 ? 'right' : 'left', size: 11.5, w: 700, bg: true });
      p.text('이 층에서 예측했을 때의 확률', 150, 160, { align: 'center', size: 11, color: C.mute });
    },

    // pick: a wheel whose slices are the probabilities. Stage 0: a draw every 3 s lands on different
    // tokens. Stage 1: the temperature the 3D bars use, the slices changing. Stage 2 (greedy): no draw,
    // the needle stays on the likeliest token, chosen again every 3 s as the 3D bar is. Stage 3 (cut):
    // the three likeliest stay and grow to fill the wheel (88, 7, 5 %), then draws among them from
    // CUT_T0 s, every 3 s, in step with the 3D bars.
    spinner(p, L) {
      const b = L.beat;
      const t = b === 1 ? L.S.temp : 1;
      let probs = softmax(CAND.map((x) => Math.log(x[1])).concat([Math.log(REST)]), t);
      const cutT = b === 3 ? L.S.cutT : 0;
      if (cutT > 0) {
        const kept = probs.slice(0, CUT_K).reduce((a, v) => a + v, 0);
        probs = probs.map((v, k) => (k < CUT_K ? lerp(v, v / kept, cutT) : v * (1 - cutT)));
      }
      const labels = CAND.map((x) => x[0]).concat(['그 밖의 토큰']);
      const ctx = p.ctx;
      const cx = 74;
      const cy = 86;
      const r = 62;
      let a0 = -Math.PI / 2;
      const mids = [];
      const arcs = [];
      probs.forEach((v, k) => {
        const a1 = a0 + v * Math.PI * 2;
        if (v > 0.0005) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, r, a0, a1);
          ctx.closePath();
          ctx.fillStyle = SLICE[k];
          ctx.globalAlpha = 0.92;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#0C0E13';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        mids.push((a0 + a1) / 2);
        arcs.push([a0, a1]);
        a0 = a1;
      });
      const needle = (ang) => {
        p.line([[cx, cy], [cx + Math.cos(ang) * r * 0.9, cy + Math.sin(ang) * r * 0.9]], '#FFFFFF', 2.6);
        p.dot(cx, cy, 5, '#FFFFFF');
        p.dot(cx, cy, 2.5, '#0C0E13');
      };
      let pickK = -1;
      // a draw every 3 s: 1.4 s turning, then the needle rests on this draw's token
      const from = b === 0 ? 0 : (b === 3 ? CUT_T0 : -1);
      if (from >= 0 && L.st >= from) {
        const st = L.st - from;
        const n = Math.floor(st / 3);
        const s = (st - n * 3) / 1.4;
        const k = PICKS[n % PICKS.length];
        const e = 1 - Math.pow(1 - clamp01(s), 3);
        needle(mids[k] - (1 - e) * Math.PI * 6);
        if (s >= 1) {
          pickK = k;
          p.text('이번에 뽑힌 토큰: ‘' + labels[k] + '’', 158, 163, { size: 12, w: 700, color: C.white });
        }
      }
      if (b === 0) p.text('돌림판을 돌려 하나를 뽑음', 158, 20, { size: 11.5, w: 700, color: C.hot });
      if (b === 1) {
        const say = t <= 0.6 ? '‘일본’이 거의 항상 뽑힘' : (t < 0.95 ? '‘일본’이 더 자주 뽑힘'
          : (t >= 1.5 ? '여러 토큰이 고르게 뽑힘' : (t > 1.05 ? '다른 토큰도 더 자주 뽑힘' : '확률 그대로 뽑힘')));
        p.text('온도 ' + fmt(t, 1) + (t < 0.95 ? ' (낮춤)' : (t > 1.05 ? ' (높임)' : ' (기본)')), 158, 20, { size: 12, w: 700, color: C.hot });
        p.text(say, 158, 163, { size: 12, w: 600, color: C.white });
      }
      if (b === 2) {
        needle(mids[0]);
        const n = Math.floor(L.st / 3);
        if (L.st - n * 3 >= 1.4) {
          pickK = 0;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, r, arcs[0][0], arcs[0][1]);
          ctx.closePath();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
          p.text(n === 0 ? '고른 토큰: ‘일본’' : '이번에도 ‘일본’', 158, 163, { size: 12, w: 700, color: C.white });
        }
        p.text('늘 확률이 가장 높은 토큰', 158, 20, { size: 11.5, w: 700, color: C.hot });
      }
      if (b === 3) {
        p.text('확률이 높은 3개만 남김', 158, 20, { size: 11.5, w: 700, color: C.hot });
        if (L.st < CUT_T0 && cutT > 0.3) p.text('남은 확률을 다시 나눔', 158, 163, { size: 12, w: 600, color: C.white, alpha: clamp01((cutT - 0.3) / 0.3) });
      }
      probs.forEach((v, k) => {
        const y = 46 + k * 17;
        // a candidate the cut left out
        const out = b === 3 && k >= CUT_K && cutT > 0.5;
        p.fade(out ? 0.5 : 1);
        p.rect(158, y - 9, 10, 10, SLICE[k], null, 2);
        p.text(labels[k], 174, y, { size: 11.5, w: k === pickK ? 700 : 500, color: k === pickK ? C.white : (k === 5 ? C.mute : C.text) });
        p.text(out ? '제외' : pct(v), 292, y, { align: 'right', size: 11.5, w: 600, color: k === 0 ? C.white : C.mute });
        p.fade(1);
      });
    },

    // tokens (a chatbot's deep dive) and fine-tuning (the deep dive after pre-training): a conversation as
    // the one text the model reads, special tokens (made up for the picture) marking who speaks. Stage 0:
    // after ‘[챗봇]’ the model writes the answer on, a token at a time, and the chat shows it as the reply.
    // Stage 1: in training on such a text, the answer's tokens are the ones to predict (gold, as the right
    // answers of the training chapter), one after another.
    chatTemplate(p, L) {
      const b = L.beat;
      const Q = ['[사용자]', '도쿄', '는', '어느', '나라', '의', '수도', '야', '?'];
      const A = ['[챗봇]', '일본', '의', '수도', '입니다', '.', '[끝]'];
      const SAY = ['', '일본', '일본의', '일본의 수도', '일본의 수도입니다', '일본의 수도입니다.'];
      const rq = tokRow(p, Q, 6, 288, 11);
      const ra = tokRow(p, A, 6, 288, rq[0].size);
      const look = (s, dim) => (s.charAt(0) === '[' ? { fill: 'rgba(154,140,255,0.14)', edge: C.acc, color: C.hot }
        : { fill: '#161A22', edge: C.line, color: dim ? C.mute : C.white });
      if (b === 0) {
        // the answer's tokens written so far (A[0], ‘[챗봇]’, is part of the input)
        const n = Math.max(0, Math.min(A.length - 1, Math.floor((L.st - 0.8) / 0.6) + 1));
        p.text('화면의 대화', 8, 21, { size: 10.5, color: C.mute });
        bubble(p, '도쿄는 어느 나라의 수도야?', 292, 6, { right: true });
        const said = SAY[Math.min(n, SAY.length - 1)];
        if (said) bubble(p, said, 8, 32, { fill: 'rgba(154,140,255,0.14)', edge: C.acc });
        p.arrow(150, 58, 150, 71, C.mute, 1.2, 5);
        p.text('모델이 받는 글', 158, 69, { size: 10.5, w: 600, color: C.hot });
        rq.forEach((r) => tokChip(p, r, 76, look(r.s)));
        ra.forEach((r, i) => { if (i <= n) tokChip(p, r, 104, look(r.s)); });
        p.text('‘[챗봇]’ 다음부터 모델이 이어 씁니다', 150, 145, { align: 'center', size: 11.5, w: 600, color: C.white });
        const note = '누가 한 말인지 알리는 특별한 토큰';
        const x = 150 - (28 + textW(p, note, 10.5, 500)) / 2;
        p.rect(x, 153, 22, 14, 'rgba(154,140,255,0.14)', C.acc, 3);
        p.text('[ ]', x + 11, 163.5, { align: 'center', size: 10, w: 600, color: C.hot });
        p.text(note, x + 28, 164, { size: 10.5, color: C.mute });
        return;
      }
      // the answer token being predicted now (1 .. A.length - 1)
      const k = Math.floor(L.st / 0.8) % (A.length - 1) + 1;
      p.text('학습 자료: 질문과 좋은 답', 6, 18, { size: 11.5, w: 700, color: C.hot });
      p.fade(0.55);
      rq.forEach((r) => tokChip(p, r, 30, look(r.s, true)));
      tokChip(p, ra[0], 82, look(ra[0].s, true));
      p.fade(1);
      p.text('질문: 읽기만 하고 맞히지 않음', 6, 70, { size: 10.5, color: C.mute });
      ra.forEach((r, i) => {
        if (i > 0) tokChip(p, r, 82, { fill: 'rgba(230,188,106,0.14)', edge: i === k ? '#FFFFFF' : 'rgba(230,188,106,0.75)', color: C.cream });
      });
      p.text('답: 이 토큰들을 하나씩 맞히도록 학습', 6, 122, { size: 11, w: 700, color: C.gold });
      p.text('고치는 방법은 사전 학습과 같습니다', 150, 160, { align: 'center', size: 11, color: C.text });
    },

    // loop (a chatbot's deep dive): a conversation growing turn by turn against the context length, a
    // window of fixed size (illustrative: four turns long); the oldest turns fall out of it
    contextWindow(p, L) {
      const T = ['질문 1', '답 1', '질문 2', '답 2', '질문 3', '답 3', '질문 4'];
      const u = L.st % 14;
      const n = Math.min(T.length, Math.floor(u / 1.5) + 1);
      const s = smooth(clamp01((u - 1.5 * (n - 1)) / 0.45));
      const fx0 = 98;
      const fx1 = 292;
      p.line([[fx0, 46], [fx1, 46]], C.hot, 1.2);
      p.line([[fx0, 41], [fx0, 51]], C.hot, 1.2);
      p.line([[fx1, 41], [fx1, 51]], C.hot, 1.2);
      p.text('컨텍스트 길이', (fx0 + fx1) / 2, 41, { align: 'center', size: 12, w: 700, color: C.hot, bg: true });
      p.rect(fx0, 54, fx1 - fx0, 42, 'rgba(154,140,255,0.06)', 'rgba(183,173,255,0.7)', 8);
      T.slice(0, n).forEach((t, j) => {
        // the newest turn fades in at the right end while the older ones move one place left
        const x = fx1 - 48 - (n - 1 - j) * 48 + (j < n - 1 ? 48 * (1 - s) : 0);
        if (x < -44) return;
        const vis = x >= fx0 - 2 ? 1 : 0.35 + 0.65 * clamp01((x - (fx0 - 48)) / 46);
        const ans = t.charAt(0) === '답';
        p.fade(vis * (j === n - 1 ? s : 1));
        p.rect(x, 62, 44, 26, ans ? 'rgba(154,140,255,0.16)' : '#1A1F29', ans ? C.acc : '#5A6272', 5);
        p.text(t, x + 22, 79, { align: 'center', size: 11, w: 600, color: ans ? C.white : C.text });
        p.fade(1);
      });
      p.text('모델이 읽는 부분', (fx0 + fx1) / 2, 113, { align: 'center', size: 10.5, w: 600, color: C.hot });
      if (n > 4) p.text('한도를 넘은 부분', 48, 113, { align: 'center', size: 10.5, color: C.mute });
      p.text('오래된 부분은 빼거나 요약해서 줄입니다', 150, 152, { align: 'center', size: 11.5, w: 600, color: C.white });
    },

    // train: the parameter counts of real models, to scale
    paramCount(p, L) {
      const rows = MODELS.slice().sort((a, b) => a[8] - b[8]);
      const max = rows[rows.length - 1][8];
      p.text('모델별 파라미터 수 (막대 길이는 실제 비율)', 12, 18, { size: 11.5, w: 700, color: C.hot });
      rows.forEach((m, k) => {
        const y = 32 + k * 27;
        const now = m[2] === '2026';
        const w = Math.max(1.2, m[8] / max * 50) * ent(L, 0.15 + k * 0.12, 0.6);   // leaves room for “약 1조 6천억 개”
        p.text(m[0], 12, y + 13, { size: 11, w: 600, color: C.white });
        p.text(m[2], 150, y + 13, { align: 'right', size: 10.5, color: C.mute });
        p.rect(158, y + 2, w, 15, now ? C.acc : '#6F66B8', null, Math.min(3, w / 2));
        p.text(m[7] + ' 개', 163 + w, y + 13.5, { size: 11, w: 700, color: C.white });
      });
    },

    // quiz: all eight problems of the sentence, the one the 3D view is on highlighted
    quizPairs(p, L) {
      const hi = Math.max(0, L.S.tgtHi);
      p.text('문제 (모델이 보는 부분)', 14, 15, { size: 10.5, w: 600, color: C.mute });
      p.text('정답', 222, 15, { size: 10.5, w: 600, color: C.gold });
      for (let i = 0; i < NT; i++) {
        const y = 33 + i * 17.5;
        const on = i === hi;
        if (on) p.rect(6, y - 12.5, 288, 16.5, 'rgba(169,155,255,0.16)', null, 4);
        p.text(PRE[i], 14, y, { size: 11, w: on ? 700 : 500, color: on ? C.white : C.text });
        p.arrow(192, y - 4, 212, y - 4, on ? C.gold : C.faint, 1, 4);
        p.text(TGT[i], 222, y, { size: 11.5, w: 700, color: on ? C.cream : C.gold });
      }
    },

    // fix: the answer at each position, the probability the model gave it, and its loss (a trained model)
    lossBars(p, L) {
      const P = L.S.trainOn ? L.S.trainP : 1;
      const w = 34;
      const gap = 2;
      const xOf = (i) => 9 + i * (w + gap);
      p.text('정답', 9, 13, { size: 11, w: 600, color: C.gold });
      p.text('모델이 정답에 매긴 확률', 9, 58, { size: 11, w: 600, color: C.mute });
      let sum = 0;
      TOK.forEach((t, i) => {
        const x = xOf(i);
        p.rect(x, 18, w, 22, 'rgba(230,188,106,0.12)', 'rgba(230,188,106,0.6)', 4);
        p.text(TGT[i], x + w / 2, 33.5, { align: 'center', size: 11.5, w: 600, color: C.white });
        const ls = lossAt(i, P);
        sum += ls;
        const pr = Math.exp(-ls);
        p.text(pr < 0.01 ? '1% 미만' : pct(pr), x + w / 2, 76, { align: 'center', size: pr < 0.01 ? 9 : 11, w: 600, color: pr > 0.25 ? C.white : C.mute });
        const h = ls / 12 * 58;
        p.rect(x + 8, 146 - h, w - 16, Math.max(1, h), C.loss, null, 2);
        p.text(fmt(ls, 1), x + w / 2, 142 - h, { align: 'center', size: 10.5, color: C.text });
      });
      p.line([[8, 146], [292, 146]], C.line, 1);
      p.text('손실: 확률이 낮을수록 큽니다 (평균 ' + fmt(sum / NT, 1) + ')', 150, 164, { align: 'center', size: 11.5, w: 700, color: C.loss });
    },

    // scale: the average loss against the amount of text seen (log scale). Stage 0: the curve grows
    // with the 3D training rounds. Stage 1: the whole curve, with a lifetime of reading marked on it.
    lossCurve(p, L) {
      const b = L.beat;
      const x0 = 34;
      const x1 = 288;
      const y0 = 118;
      const y1 = 20;
      const lo = 6;
      const hi = Math.log10(3.6e13);
      const X = (pp) => x0 + pp * (x1 - x0);
      const XT = (tokens) => X((Math.log10(tokens) - lo) / (hi - lo));
      const Y = (v) => y0 - v / 12 * (y0 - y1);
      const avg = (pp) => { let s = 0; for (let c = 0; c < NT; c++) s += lossAt(c, pp); return s / NT; };
      p.line([[x0, y0], [x1, y0]], C.line, 1);
      p.line([[x0, y0], [x0, y1]], C.line, 1);
      [0, 4, 8, 12].forEach((v) => p.text(String(v), x0 - 6, Y(v) + 3, { align: 'right', size: 10.5, color: C.mute }));
      [[1e6, '100만'], [1e8, '1억'], [1e10, '100억'], [1e12, '1조']].forEach((q) => p.text(q[1], XT(q[0]), y0 + 13, { align: 'center', size: 10.5, color: C.mute }));
      p.line([[x0, Y(LSTART)], [x1, Y(LSTART)]], C.faint, 1, [3, 3]);
      p.text('무작위로 고를 때의 손실', x1, Y(LSTART) - 5, { align: 'right', size: 10.5, color: C.mute });
      const P = L.S.trainOn ? L.S.trainP : 1;
      const end = b === 0 ? P : 1;
      const pts = [];
      for (let k = 0; k <= 60; k++) { const q = k / 60 * end; pts.push([X(q), Y(avg(q))]); }
      p.line(pts, C.loss, 2.4);
      p.text('손실', 8, 13, { size: 10.5, color: C.loss });
      p.text('학습에 쓴 토큰 수', x1, y0 + 27, { align: 'right', size: 10.5, color: C.mute });
      if (b === 0) {
        p.dot(X(P), Y(avg(P)), 4.5, '#FFFFFF');
        p.text('평균 손실 ' + fmt(avg(P), 1), X(P) + (P > 0.55 ? -9 : 9), Y(avg(P)) - 9, { align: P > 0.55 ? 'right' : 'left', size: 11.5, w: 700, bg: true });
        return;
      }
      const k = ent(L, 0.3, 0.6);
      const xh = XT(4.2e9);
      p.fade(k);
      p.line([[xh, y0 + 2], [xh, y1 + 22]], C.att, 1.4, [3, 3]);
      p.text('사람이 80년 동안', xh - 5, y1 + 44, { align: 'right', size: 10.5, w: 600, color: C.att, bg: true });
      p.text('읽는 양 (약 42억)', xh - 5, y1 + 58, { align: 'right', size: 10.5, w: 600, color: C.att, bg: true });
      const xa = XT(1.4e13);
      p.rect(xa, y0 + 18, x1 - xa, 5, C.acc, null, 2);
      p.text('큰 모델의 학습량 14조~36조', x1, y0 + 44, { align: 'right', size: 11, w: 700, color: C.hot });
      p.fade(1);
    },

    // loss (training's deep dive): a position's loss against the probability the model gave the right
    // token (−log). The two points are the ones the beat names; 72 % is ‘는’'s, whose loss the 3D bar shows.
    logLoss(p, L) {
      const x0 = 40;
      const x1 = 284;
      const y0 = 130;
      const y1 = 20;
      const X = (q) => x0 + q * (x1 - x0);
      const Y = (v) => y0 - v / 5 * (y0 - y1);
      p.line([[x0, y0], [x1, y0]], C.line, 1);
      p.line([[x0, y0], [x0, y1]], C.line, 1);
      [0, 1, 2, 3, 4, 5].forEach((v) => p.text(String(v), x0 - 6, Y(v) + 3.5, { align: 'right', size: 10.5, color: C.mute }));
      [[0, '0%'], [0.5, '50%'], [1, '100%']].forEach((q) => p.text(q[1], X(q[0]), y0 + 14, { align: 'center', size: 10.5, color: C.mute }));
      p.text('손실', 8, 14, { size: 10.5, w: 600, color: C.loss });
      p.text('정답에 매긴 확률', x1, y0 + 30, { align: 'right', size: 10.5, color: C.mute });
      const k = ent(L, 0.2, 1.0);
      const pts = [];
      for (let v = 0; v <= 5 * k + 1e-6; v += 0.05) pts.push([X(Math.exp(-v)), Y(v)]);
      if (pts.length > 1) p.line(pts, C.loss, 2.4);
      const mark = (q, t0, label, above) => {
        const a = ent(L, t0, 0.4);
        if (a <= 0) return;
        const x = X(q);
        const y = Y(-Math.log(q));
        p.fade(a);
        p.line([[x, y0], [x, y]], 'rgba(255,255,255,0.25)', 1, [3, 3]);
        p.dot(x, y, 4.5, '#FFFFFF');
        p.text(label, above ? x : x + 9, above ? y - 14 : y + 4, { align: above ? 'center' : 'left', size: 12, w: 700, color: C.white, bg: true });
        p.fade(1);
      };
      mark(0.72, 1.0, '72% → 0.33', true);
      mark(0.01, 1.6, '1% → 4.6', false);
    },

    // the backward pass (training's deep dive): the loss as one parameter changes, a cut through the
    // surface of billions (illustrative). Stage 0: nudging the parameter up raises the loss; the slope there
    // is the gradient. Stage 1: steps against the gradient with three learning rates (over and over).
    gradStep(p, L) {
      if (L.beat === 1) {
        // [name, factor each step multiplies the parameter by, start, colour, what happens]
        const RUNS = [['학습률 알맞음', 0.45, 1.5, C.v, '최저점에 다가감'], ['학습률 너무 큼', -1.25, 0.8, C.loss, '손실이 커짐'],
          ['학습률 너무 작음', 0.9, 1.5, C.mute, '조금씩만 줄어듦']];
        const u = L.st % 4.8;
        RUNS.forEach((q, i) => {
          const cx = 52 + i * 98;
          const X = (w) => cx + w * 24;
          const Y = (v) => 122 - v * 25;
          p.line([[cx - 46, 122], [cx + 46, 122]], C.line, 1);
          const pts = [];
          for (let w = -1.8; w <= 1.8001; w += 0.1) pts.push([X(w), Y(w * w)]);
          p.line(pts, 'rgba(255,138,92,0.55)', 1.6);
          p.text(q[0], cx, 16, { align: 'center', size: 10.5, w: 700, color: q[3] });
          let w = q[2];
          let prev = null;
          for (let s = 0; s < (i === 1 ? 4 : 5); s++) {
            const a = clamp01((u - 0.3 - s * 0.75) / 0.25);
            if (a <= 0) break;
            const pt = [X(w), Y(w * w)];
            if (prev) {
              p.fade(a);
              p.arrow(prev[0], prev[1], pt[0], pt[1], q[3], 1.3, 5);
              p.fade(1);
            }
            p.dot(pt[0], pt[1], 3.5, s === 0 ? C.white : q[3], a);
            prev = pt;
            w *= q[1];
          }
          p.text(q[4], cx, 142, { align: 'center', size: 10.5, color: C.text });
        });
        p.text('학습률: 한 번에 옮기는 크기', 150, 164, { align: 'center', size: 11.5, w: 600, color: C.hot });
        return;
      }
      const lossOf = (w) => 0.6 * w * w;
      const X = (w) => 126 + w * 52;
      const Y = (v) => 136 - v * 40;
      p.line([[14, 136], [250, 136]], C.line, 1);
      p.line([[14, 136], [14, 24]], C.line, 1);
      p.text('손실', 20, 30, { size: 10.5, w: 600, color: C.loss });
      p.text('파라미터', 254, 140, { size: 10.5, color: C.mute });
      const pts = [];
      for (let w = -2.15; w <= 2.15; w += 0.05) pts.push([X(w), Y(lossOf(w))]);
      p.line(pts, C.loss, 2.2);
      const a = [X(1.2), Y(lossOf(1.2))];
      const b = [X(1.6), Y(lossOf(1.6))];
      // the nudge up, the loss rising with it, then the slope at the point: the gradient
      p.fade(ent(L, 0.5, 0.5));
      p.arrow(a[0], 148, b[0], 148, C.hot, 1.4, 5);
      p.text('조금 늘리면', (a[0] + b[0]) / 2, 163, { align: 'center', size: 10.5, w: 600, color: C.hot });
      p.dot(b[0], b[1], 4, C.white, 0.7);
      p.fade(ent(L, 1.2, 0.5));
      p.line([a, [b[0] + 12, a[1]]], 'rgba(255,255,255,0.3)', 1, [3, 3]);
      p.arrow(b[0] + 12, a[1], b[0] + 12, b[1] + 2, C.loss, 1.4, 5);
      p.text('손실이 커짐', b[0] + 18, (a[1] + b[1]) / 2 + 4, { size: 10.5, w: 600, color: C.loss });
      const sl = 1.2 * 1.2 * 40 / 52;   // the slope at the point, in pixels up per pixel right
      p.fade(ent(L, 2.0, 0.6));
      p.line([[a[0] - 30, a[1] + 30 * sl], [a[0] + 40, a[1] - 40 * sl]], C.hot, 1.6);
      p.text('기울기', a[0] + 44, a[1] - 40 * sl - 2, { size: 11.5, w: 700, color: C.hot });
      p.fade(1);
      p.dot(a[0], a[1], 4.5, '#FFFFFF');
    },

    // lossAvg (training's deep dive): a batch of four texts, the tour's sentence first (its loss the average
    // the 3D view writes), and the batch's average, the one number a step lowers. All of them shrink with
    // the 3D training rounds; the other three texts and their losses are made up.
    batch(p, L) {
      const P = L.S.trainOn ? L.S.trainP : 1;
      const at = (end) => end + (LSTART - end) * Math.pow(1 - P, 2.2);
      const rows = [['서울은 한국의 수도, …', TOK.reduce((s, t, c) => s + lossAt(c, P), 0) / NT],
        ['비가 와서 우산을 …', at(2.6)], ['물은 100도에서 …', at(1.5)], ['고양이가 소파 위 …', at(3.0)]];
      const avg = rows.reduce((s, r) => s + r[1], 0) / rows.length;
      const bx = 132;
      p.text('배치: 한 번에 묶은 글', 8, 16, { size: 11.5, w: 700, color: C.hot });
      p.text('글마다 평균 손실', 292, 16, { align: 'right', size: 10.5, color: C.loss });
      rows.forEach((r, i) => {
        const y = 28 + i * 22;
        p.text(r[0], 8, y + 11, { size: 11, w: i === 0 ? 600 : 500, color: i === 0 ? C.white : C.text });
        p.rect(bx, y + 1, r[1] * 10, 12, 'rgba(255,138,92,0.55)', null, 2);
        p.text(fmt(r[1], 1), bx + r[1] * 10 + 5, y + 11.5, { size: 10.5, color: C.text });
      });
      p.line([[8, 118], [292, 118]], C.line, 1);
      p.text('배치 평균', 8, 136, { size: 12, w: 700, color: C.white });
      p.rect(bx, 125, avg * 10, 14, C.loss, null, 2);
      p.text(fmt(avg, 1), bx + avg * 10 + 5, 136.5, { size: 12, w: 700, color: C.white });
      p.text('이 평균이 줄어드는 쪽으로 한 번에 고칩니다', 150, 162, { align: 'center', size: 11.5, w: 600, color: C.white });
    },

    // generate (the deep dive after pre-training): the same question to a model that was only pre-trained
    // and to one tuned for chat (made-up outputs); the first writes on as if the question were one of a list
    baseChat(p, L) {
      p.text('질문', 10, 22, { size: 10.5, w: 600, color: C.mute });
      bubble(p, '도쿄는 어느 나라의 수도야?', 40, 7, { size: 12, w: 700 });
      p.rect(8, 38, 284, 68, '#10131A', C.line, 7);
      p.text('사전 학습만 마친 모델', 18, 54, { size: 10.5, w: 600, color: C.mute });
      p.text(typed(L, '서울은 어느 나라의 수도야?', 0.6), 18, 74, { size: 12, w: 600, color: C.text });
      p.text(typed(L, '베이징은 어느 나라의 수도야? …', 2.2), 18, 94, { size: 12, w: 600, color: C.text });
      p.rect(8, 114, 284, 44, 'rgba(154,140,255,0.08)', 'rgba(154,140,255,0.5)', 7);
      p.text('추가 학습을 마친 챗봇', 18, 130, { size: 10.5, w: 600, color: C.hot });
      p.text(typed(L, '일본의 수도입니다.', 4.2), 18, 150, { size: 12, w: 700, color: C.white });
    },

    // RLHF and graded tasks (the deep dive after pre-training), made-up examples. Stage 0: a person
    // compares two of the model's answers and picks one, which is then made likelier. Stage 1: a task whose
    // answer can be checked: a long working first, then the answer, graded by a program, not a person.
    prefPair(p, L) {
      if (L.beat === 1) {
        p.text('문제', 10, 22, { size: 10.5, w: 600, color: C.mute });
        bubble(p, '17 × 24 = ?', 40, 7, { size: 12, w: 700 });
        p.rect(8, 36, 184, 100, '#10131A', C.line, 7);
        p.text('답하기 전에 쓴 풀이', 18, 52, { size: 10.5, w: 600, color: C.mute });
        ['17 × 24 = 17 × 20 + 17 × 4', '= 340 + 68', '= 408'].forEach((s, i) => p.text(s, 18, 72 + i * 18, { size: 11.5, w: 600, color: C.text, alpha: ent(L, 0.5 + i * 0.8, 0.3) }));
        p.text('답: 408', 18, 127, { size: 12.5, w: 700, color: C.white, alpha: ent(L, 2.9, 0.3) });
        const g = ent(L, 3.6, 0.4);
        p.arrow(196, 86, 214, 86, C.mute, 1.2, 5);
        p.rect(218, 58, 74, 56, '#10131A', g > 0.5 ? C.v : C.line, 7);
        p.text('채점', 255, 76, { align: 'center', size: 10.5, w: 600, color: C.mute });
        p.fade(g);
        checkMark(p, 236, 96, 5, C.v);
        p.text('정답', 250, 101, { size: 12, w: 700, color: C.v });
        p.fade(1);
        p.text('사람 대신 채점 결과로 학습합니다', 150, 160, { align: 'center', size: 11.5, w: 600, color: C.white });
        return;
      }
      const pick = ent(L, 1.2, 0.4);
      const more = ent(L, 2.2, 0.4);
      p.text('질문', 10, 22, { size: 10.5, w: 600, color: C.mute });
      bubble(p, '도쿄에서 하루를 보낸다면?', 40, 7, { size: 12, w: 700 });
      const card = (x, name, lines, chosen) => {
        p.fade(chosen ? 1 : 1 - 0.4 * pick);
        p.rect(x, 38, 138, 74, '#10131A', chosen && pick > 0.5 ? C.gold : C.line, 7);
        p.text(name, x + 10, 54, { size: 11, w: 700, color: C.mute });
        lines.forEach((s, i) => p.text(s, x + 10, 72 + i * 16, { size: 11, w: 600, color: C.text }));
        p.fade(1);
      };
      card(8, 'A', ['아침에는 아사쿠사,', '오후에는 시부야를', '둘러보세요.'], true);
      card(154, 'B', ['도쿄는 일본의', '수도입니다.'], false);
      p.fade(pick);
      p.dot(134, 50, 8, C.gold);
      checkMark(p, 134, 50, 4, '#0C0E13');
      p.text('사람이 고른 답', 77, 130, { align: 'center', size: 11, w: 700, color: C.gold });
      p.fade(more);
      tri(p, 44, 147, true, C.v);
      p.text('더 자주 나오게', 54, 151, { size: 11, w: 600, color: C.v });
      tri(p, 190, 147, false, C.mute);
      p.text('덜 나오게', 200, 151, { size: 11, w: 600, color: C.mute });
      p.fade(1);
    },

    // recap: the whole loop, a dot going round
    recap(p, L) {
      const B = [
        ['문장', 10, 16, 62, 30], ['토큰', 82, 16, 62, 30], ['벡터', 154, 16, 62, 30], ['층', 226, 16, 64, 70],
        ['확률', 226, 116, 64, 30], ['뽑기', 154, 116, 62, 30], ['붙이기', 82, 116, 62, 30]
      ];
      const loop = [[41, 31], [113, 31], [185, 31], [258, 31], [258, 131], [185, 131], [113, 131], [41, 131], [41, 31]];
      p.line(loop, C.line, 1.2);
      [[72, 31, 80, 31], [144, 31, 152, 31], [216, 31, 224, 31], [258, 88, 258, 114], [226, 131, 218, 131], [154, 131, 146, 131], [41, 116, 41, 48]].forEach((a) => p.arrow(a[0], a[1], a[2], a[3], C.mute, 1, 4));
      const q = along(loop, (L.time % 9) / 9);
      B.forEach((r) => {
        p.rect(r[1], r[2], r[3], r[4], C.body, C.line, 6);
        p.text(r[0], r[1] + r[3] / 2, r[2] + 20, { align: 'center', size: 12.5, w: 700, color: C.white });
      });
      p.text('어텐션', 258, 58, { align: 'center', size: 11, color: C.att });
      p.text('+ MLP', 258, 73, { align: 'center', size: 11, color: C.mlp });
      pulse(p, q[0], q[1]);
      p.text('답변이 끝날 때까지 되풀이', 134, 84, { align: 'center', size: 12, w: 700, color: C.hot });
    }
  };
