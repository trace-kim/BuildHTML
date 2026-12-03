    // ---------- per-frame animation state, filled by the beat's director ----------
    const S = {
      n: NT, tileOn: new Float32Array(NC), tileY: new Float32Array(NC), tileK: new Float32Array(NC), tileS: new Float32Array(NC),
      tileHi: -1, flyTile: -1, flyP: 0, textK: 1, askOn: 0,
      lit: new Float32Array(NC * 10), colK: new Float32Array(NC), laneK: new Float32Array(NC), glow: null,
      // how much of the "일본" information is drawn in gold, per column and level (null: none)
      goldOf: null,
      glint: 0, glintCol: -1, plus: 0, plusCol: -1, plusLv: -1,
      // the MLPs (see apply): how present each box is, how much flows in and out of it, and wireK: every
      // wire lit alike (the wiring itself is what the parameters are)
      slabK: [1, 1, 1, 1], podFn: null, midPod: 0, inFn: null, outFn: null, wireK: 0,
      // qkvHi(b, c, k, q): brightness of a cell (0 hides it); rot: how far the queries and keys have turned
      // by their position (the rotary position encoding)
      qkv: [0, 0, 0, 0], qgrow: new Float32Array(4 * NC), qkvHi: null, rot: 0,
      // oneN: the one neuron whose wires in are lit (-1: every neuron that fires); keep / cutT: the
      // candidates kept by a cut (top-k, top-p) and how far it has gone
      oneN: -1, keep: 5, cutT: 0,
      arcOn: [0, 0, 0, 0], arcFn: null, thick: null, flow: 0, flowSet: 0, recall: 0, headsOn: 0, head: -1,
      actFn: null,
      wave: { on: 0, f: 0, c0: 0, c1: NT - 1 }, bwave: { on: 0, f: 0 },
      fly: new Float32Array(NT), flyIdx: -1, rowHi: new Float32Array(NR),
      logitsOn: 1, dist: CAND, probNow: CAND.map((x) => x[1]), barH: [0, 0, 0, 0, 0], grow: 1, soft: 1, temp: 1, riser: 0, pick: -1, pickT: 0, tail: 1,
      frameCols: NT, trainOn: 0, trainP: 0,
      sweep: -1, reveal: -1, softT: 1, factPhase: -1, lensF: 0, lensD: 0, waveL: -1,
      gen: { k: -1, v: 0 }, train: { it: 0, w: 0 }, tgtHi: -1, lossOn: 1, emph: null, knob: -1
    };
    // Where a level of the drawn stack sits in the whole model, 0 (first layer) to 1 (last layer):
    // the two layers drawn at the bottom and the two at the top stand for the first and last tenth.
    const depthOf = (f) => (f <= 4 ? 0.025 * f : (f < 5 ? 0.1 + 0.8 * (f - 4) : 0.9 + 0.025 * (f - 5)));

    // moving anchors: the tile being read out, the row being swept, the head being lit, …
    ancFn('tgtHi', () => {
      const t = tgts[S.tgtHi >= 0 ? S.tgtHi : 0];
      return t.visible ? V(t.position.x, t.position.y + 0.25 * t.scale.y, 0.06) : null;
    });
    ancFn('tileHi', () => {
      const t = tiles[S.tileHi >= 0 ? S.tileHi : 3];
      return t.visible ? V(t.position.x, t.position.y + 0.25 * t.scale.y, 0.06) : null;
    });
    ancFn('embRow', () => V(EMB_X + VW / 2 + 0.06, rowY(ROW_OF[Math.max(0, S.flyIdx)]), 0.06));
    ancFn('rowAt', () => V(colX(Math.max(0, S.sweep)), LV[0] + 0.075, 0.06));
    ancFn('headHi', () => {
      const h = S.head >= 0 && S.head < 4 ? S.head : 0;
      const w = h === 0 ? W1[NT - 1] : WH[h][NT - 1];
      let best = 0;
      w.forEach((x, i) => { if (i < NT - 1 && x > w[best]) best = i; });
      return arcApex(0, NT - 1, best, HZ[h]);
    });
    ancFn('genTile', () => {
      const t = tiles[NT + Math.max(0, S.gen.k)];
      return t.visible ? V(t.position.x, t.position.y + 0.25, 0.06) : V(barX(0), BAR_Y + (S.barH[0] || 0), 0);
    });
    for (let k = 0; k < NG; k++) anc('gen' + k, V(colX(NT + k), Y_TOK + 0.25, 0.06));
    ancFn('lensAt', () => V(colX(NT - 1) + VW / 2 + 0.05, levelY(S.lensF), 0.06));
    ancFn('pickAt', () => {
      const k = S.pick >= 0 ? S.pick : 0;
      return V(barX(k), BAR_Y + (S.barH[k] || 0), 0);
    });
    ancFn('knobAt', () => (S.knob === 0 ? V(EMB_X + VW / 2 + 0.2, rowY(NR - 6), 0.06)
      : S.knob === 1 ? V(colX(NT - 1) + 0.55, (LV[2] + LV[3]) / 2, FRONT)
        : S.knob === 3 ? V(colX(NT - 1) + 0.55, SLAB_Y, 0.7)
          : V(colX(NT - 1) + MLP_W / 2 + 0.03, uMid(NC + NT - 1), MLP_D / 2)));
    ancFn('bwaveR', () => V(colX(NT - 1) + 0.6, levelY(S.bwave.on > 0 ? S.bwave.f : (S.wave.on > 0 ? S.wave.f : 9)), 0.06));

    // how strongly an MLP's neuron fires for its lane's vector; dimmer while no pass is shown
    const act = (b, c, n) => actV(b, c, n) * 0.9;
    const actRest = (b, c, n) => actV(b, c, n) * 0.35;
    const probH = (p) => 3.0 * p;
    // A score's bar is as tall as the score shown under it. The five scores differ little (18.4 against
    // 14.8), so their bars do too; softmax is what pulls them apart.
    const SCORE_H = 0.072;
    const logitH = (p) => SCORE_H * logitOf(p);
    const tempDist = (t) => softmax(CAND.map((x) => Math.log(x[1])).concat([Math.log(REST)]), t);
    const inBand = (f, a, b) => (f >= a && f <= b ? Math.sin(Math.PI * (f - a) / (b - a)) : 0);
    const litWave = (f, l) => clamp((f - l) * 3 + 1, 0.06, 1);
    const wLast = (i) => Math.sqrt(W1[NT - 1][i] / W1[NT - 1][6]);   // a link's strength relative to the strongest (도쿄)
    const allGold = () => 1;
    // the heads of layer 1 in the order the tour lights them: the one it worked through (head 1) first
    const HEAD_ORDER = [0, 1, 2, 3];

    const resetS = () => {
      S.n = NT;
      for (let c = 0; c < NC; c++) {
        S.tileOn[c] = c < NT ? 1 : 0;
        S.tileY[c] = Y_TOK;
        S.tileK[c] = 1;
        S.tileS[c] = 1;
        S.colK[c] = 1;
        S.laneK[c] = 1;
        for (let l = 0; l < 10; l++) S.lit[c * 10 + l] = c < NT ? 1 : 0;
      }
      for (let i = 0; i < 4 * NC; i++) S.qgrow[i] = 1;
      S.tileHi = -1; S.flyTile = -1; S.flyP = 0; S.textK = 1; S.askOn = 0; S.glow = null;
      S.goldOf = null; S.glint = 0; S.glintCol = -1; S.plus = 0; S.plusCol = -1; S.plusLv = -1;
      S.slabK = [1, 1, 1, 1]; S.podFn = null; S.midPod = 0; S.inFn = null; S.outFn = null; S.wireK = 0;
      S.qkv = [0, 0, 0, 0]; S.qkvHi = null; S.rot = 0; S.arcOn = [0, 0, 0, 0]; S.arcFn = null; S.thick = null; S.flow = 0; S.flowSet = 0;
      S.oneN = -1; S.keep = 5; S.cutT = 0;
      S.recall = 0; S.headsOn = 0; S.head = -1; S.actFn = actRest;
      S.wave.on = 0; S.wave.c0 = 0; S.wave.c1 = NT - 1; S.bwave.on = 0;
      S.fly.fill(-1); S.flyIdx = -1; S.rowHi.fill(0);
      S.logitsOn = 1; S.dist = CAND; S.grow = 1; S.soft = 1; S.temp = 1; S.riser = 0; S.pick = -1; S.pickT = 0; S.tail = 1;
      S.frameCols = NT; S.trainOn = 0; S.trainP = 0;
      S.sweep = -1; S.reveal = -1; S.softT = 1; S.factPhase = -1; S.lensF = 0; S.lensD = 0; S.waveL = -1;
      S.gen.k = -1; S.gen.v = 0; S.tgtHi = -1; S.lossOn = 1; S.emph = null; S.knob = -1;
    };
    // An MLP at work while the sweep (at level f) passes through it: values flow in, its neurons fire,
    // results flow out to the +; k scales how much the boxes stand out at rest.
    const mlpSweep = (f, k) => {
      S.podFn = (b) => k + 0.85 * inBand(f, BL[b][1], BL[b][2]);
      S.actFn = (b, c, n) => (b < 4 ? act(b, c, n) * (0.25 + 0.75 * inBand(f, BL[b][1], BL[b][2])) : 0);
      S.inFn = (b) => (b < 4 ? 0.7 * inBand(f, BL[b][1] - 0.15, BL[b][1] + 0.65) : 0);
      S.outFn = (b) => (b < 4 ? 0.7 * inBand(f, BL[b][1] + 0.35, BL[b][2] + 0.15) : 0);
    };
    // A forward sweep up the prompt columns: the levels it has passed light up, and each layer's
    // links (the main head's, from the last token) and MLPs brighten while it passes.
    const sweepUp = (f, cols) => {
      S.wave.on = 1;
      S.wave.f = f;
      S.waveL = f;
      for (let c = 0; c < cols; c++) for (let l = 0; l < 10; l++) S.lit[c * 10 + l] = litWave(f, l);
      S.arcOn = BL.map((bl) => 0.2 + 0.8 * inBand(f, bl[0], bl[1]));
      mlpSweep(f, 0.25);
    };
    // Dims every column but the given ones (their vectors, tiles and lanes).
    const only = (keep, k) => {
      for (let c = 0; c < NT; c++) {
        if (keep.indexOf(c) >= 0) continue;
        S.colK[c] = k;
        S.tileK[c] = Math.max(0.3, k);
      }
    };
    // A transition a beat introduces plays once from the start of the beat and holds (Math.min(st, …));
    // only an ongoing process loops (st % …). Each director lists its phases.
    const DIRECT = {
      // the intro screen and free exploration: the whole model with a forward sweep every 7 s
      idle(t) {
        const u = t % 7;
        const f = 9 * sstep(0.2, 5.4, u);
        S.wave.on = u < 5.6 ? 1 : 0;
        S.wave.f = f;
        S.glint = 0.55;
        S.arcOn = BL.map((bl) => 0.3 + 0.7 * inBand(f, bl[0], bl[1]));
        mlpSweep(f, 0.3);
      },
      // 'loop': a forward sweep up the whole stack every 6 s; 'still': everything lit and still;
      // 'lanes': the lanes alone, with light rising along them; 'add': the sweep with a + under every
      // vector a layer adds to; 'carry': what layer 1 added to ‘는’ goes on up its lane, level by level;
      // 'parts': a sweep through layer 1, its attention slab and then its MLPs lighting
      sweep(ph, st) {
        if (ph === 'still') return;
        if (ph === 'lanes') {
          S.glint = 1;
          for (let c = 0; c < NT; c++) S.laneK[c] = 2.4;
          return;
        }
        if (ph === 'carry') {
          const u = st % 6;
          const front = 1 + 8 * sstep(0.8, 4.4, u);
          S.plus = 1;
          S.plusCol = NT - 1;
          S.laneK[NT - 1] = 3.2;
          S.glow = (c, l) => (c === NT - 1 && l >= 1 && l <= front + 0.3 ? 0.55 + (l === 1 ? 0.5 : 0) : 0);
          only([NT - 1], 0.55);
          return;
        }
        if (ph === 'parts') {
          const dur = 3.6;
          sweepUp(2 * clamp(((st % (dur + 1.4)) - 0.3) / dur, 0, 1), NT);
          const f = S.wave.f;
          S.slabK = [1.5 + 1.5 * inBand(f, 0, 1), 0.3, 0.3, 0.3];
          S.arcOn = [0.35 + 0.65 * inBand(f, 0, 1), 0, 0, 0];
          // only layer 1's MLPs take part
          const sweptOnly = (fn) => (b, c, n) => (b === 0 ? fn(b, c, n) : 0);
          S.podFn = (b) => (b === 0 ? 0.45 + 0.9 * inBand(f, 1, 2) : 0.08);
          S.actFn = sweptOnly(S.actFn);
          S.inFn = sweptOnly(S.inFn);
          S.outFn = sweptOnly(S.outFn);
          S.plus = 1;
          return;
        }
        sweepUp(9 * clamp(((st % 6) - 0.3) / 4.8, 0, 1), NT);
        S.glint = 0.4;
        if (ph === 'add') S.plus = 1;
      },
      // 'ask': the sentence and a blank after it; 'drop': the tiles drop out of the sentence one by one;
      // 'still': the eight tiles; 'pairs': 도쿄 + 는 stand out; 'hint': the tokens the answer depends on;
      // 'last': ‘는’ and its lane up to the bars at the top
      tokens(ph, st) {
        if (ph === 'ask') {
          for (let c = 0; c < NT; c++) S.tileOn[c] = 0;
          S.askOn = 1;
          return;
        }
        if (ph === 'drop') {
          const u = Math.min(st, 4);
          for (let c = 0; c < NT; c++) {
            const a = sstep(0.4 + c * 0.3, 0.95 + c * 0.3, u);
            S.tileOn[c] = a;
            S.tileY[c] = lerp(Y_TEXT + 0.12, Y_TOK, ease(a));
          }
        } else if (ph === 'pairs') {
          const k = sstep(0.1, 0.7, st);
          for (let c = 0; c < NT; c++) {
            if (c >= 6) S.tileS[c] = 1 + 0.12 * k;
            else S.tileK[c] = 1 - 0.55 * k;
          }
        } else if (ph === 'hint') {
          const k = sstep(0.2, 0.9, st);
          [0, 2, 6].forEach((c) => { S.tileS[c] = 1 + 0.1 * k; });
          [1, 3, 4, 5].forEach((c) => { S.tileK[c] = 1 - 0.5 * k; });
          S.askOn = 0;
        } else if (ph === 'last') {
          S.tileS[NT - 1] = 1.12;
          S.laneK[NT - 1] = 3.4;
          S.glint = 1;
          S.glintCol = NT - 1;
          only([NT - 1], 0.4);
        }
      },
      // 'fly': each token's row is read out and flies to its lane; 'filled': every vector in place;
      // 'one': ‘는’'s vector alone; 'similar': ‘서울’ and ‘도쿄’, whose vectors look alike;
      // 'alone': ‘는’'s vector, which holds nothing of the tokens before it yet
      embed(ph, st) {
        if (ph === 'filled') return;
        if (ph === 'one') {
          only([NT - 1], 0.16);
          S.textK = 0.2;
          return;
        }
        if (ph === 'similar') {
          const k = sstep(0.2, 0.9, st);
          only([0, 6], 1 - 0.68 * k);
          S.tileS[0] = S.tileS[6] = 1 + 0.08 * k;
          S.colK[0] = S.colK[6] = 1 + 0.25 * k;
          return;
        }
        if (ph === 'alone') {
          only([NT - 1], 0.5);
          S.tileS[NT - 1] = 1.1;
          S.glow = (c, l) => (c === NT - 1 && l === 0 ? 0.35 + 0.25 * Math.sin(st * 3) : 0);
          return;
        }
        const u = Math.min(st, 5.6);
        for (let c = 0; c < NT; c++) {
          const t0 = 0.5 + c * 0.55;
          const p = (u - t0) / 0.8;
          S.fly[c] = p >= 0 && p < 1 ? p : -1;
          S.lit[c * 10] = p >= 1 ? 1 : 0.05;
          const r = ROW_OF[c];
          S.rowHi[r] = Math.max(S.rowHi[r], sstep(t0 - 0.35, t0, u) * (1 - sstep(t0 + 0.8, t0 + 1.3, u)));
          if (u >= t0 - 0.35) { S.flyIdx = c; S.tileHi = c; }
        }
      },
      // Layer 1's attention, for ‘는’ (the main head, in front). 'none': no links yet; 'appear': the
      // links appear, nearest token first; 'links': all links, alike; 'share': the links appear, then
      // thicken by the share each token gets (no queries or keys: the tour's own beat); 'grow': each
      // token's query, key and value grow out of its vector, ‘는’'s first; 'pair': ‘는’'s query and
      // 도쿄's key, their cells multiplied pair by pair; 'meet': ‘는’'s query meets each key in turn, then
      // 도쿄's key stands out; 'soft': the scores become shares (the links thicken by share); 'gather':
      // the values flow along the links and the mix is added to ‘는’'s vector ('mix': the same without the
      // cells); 'rotate': every query and key turns by its position, the values stay; 'rows': every token
      // in turn, each with only the tokens before it; 'heads': the four heads, lit one after another;
      // 'kv': a new token's turn while the keys and values of the tokens before it are kept;
      // 'done': the shares, still
      attn(ph, st) {
        const c7 = NT - 1;
        S.arcOn[0] = 1;
        S.slabK = [1.4, 0.25, 0.25, 0.25];
        S.podFn = () => 0.3;
        S.actFn = () => 0;
        if (ph === 'none') {
          S.arcFn = () => 0;
          S.glow = (c, l) => (c === c7 && l === 0 ? 0.45 + 0.25 * Math.sin(st * 3) : 0);
          S.tileS[c7] = 1.1;
          return;
        }
        if (ph === 'appear' || ph === 'links' || ph === 'share') {
          const u = ph === 'links' ? 10 : Math.min(st, 6);
          // 'share': once every link is there, the thin links become tubes as thick as the shares
          const k = ph === 'share' ? sstep(3.0, 4.4, u) : 0;
          S.arcFn = (b, h, j, i) => (b === 0 && h === 0 && j === c7 ? 0.55 * sstep(0.3 + (NT - 2 - i) * 0.35, 0.7 + (NT - 2 - i) * 0.35, u) * (1 - k) : 0);
          S.glow = (c, l) => (c === c7 && l === 0 ? 0.4 : 0);
          if (ph === 'share') {
            S.reveal = NT;
            S.softT = k;
            S.thick = (i) => k * (0.3 + 0.7 * wLast(i));
          }
          return;
        }
        if (ph === 'pair') {
          // the four cell pairs of ‘는’'s query and 도쿄's key light one after another (multiplied), then all
          // four together (added up); the link between the two is the only one drawn
          S.qkv[0] = 1;
          const u = st % 5.2;
          const q = Math.floor(u);
          S.arcFn = (b, h, j, i) => (b === 0 && h === 0 && j === c7 && i === 6 ? 0.25 + (q >= 4 ? 0.45 : 0) : 0);
          S.qkvHi = (b, c, k, qq) => {
            if ((k === 0 && c === c7) || (k === 1 && c === 6)) return q < 4 ? (qq === q ? 2.1 : 0.45) : 1.6;
            return k === 1 ? 0.22 : 0.12;
          };
          S.tileS[6] = 1.08;
          S.tileS[c7] = 1.08;
          return;
        }
        if (ph === 'rotate') {
          // each token's query and key turn by an angle that grows with its position; the values do not turn
          S.qkv[0] = 1;
          S.arcFn = () => 0;
          S.rot = sstep(0.5, 3.0, Math.min(st, 3.2));
          S.qkvHi = (b, c, k) => (k === 2 ? 0.2 : 1.25);
          return;
        }
        if (ph === 'kv') {
          // ‘일본’ has been appended. The tokens before it keep their keys and values (their queries were
          // needed only while they were computed); the new token makes its query, key and value, and its
          // query meets every key, its own included.
          const cN = NT;
          const u = Math.min(st, 6);
          S.n = NT + 1;
          S.frameCols = NT + 1;
          S.tileOn[cN] = 1;
          for (let l = 0; l < 10; l++) S.lit[cN * 10 + l] = l === 0 ? 1 : 0;
          for (let c = 0; c < NT; c++) S.colK[c] = 0.62;
          S.qkv[0] = 1;
          const grow = sstep(0.5, 1.5, u);
          S.qgrow[cN] = grow;
          const meet = sstep(1.8, 3.2, u);
          S.qkvHi = (b, c, k) => (c < cN ? (k === 0 ? 0 : 0.85) : 1.5);
          S.arcFn = (b, h, j, i) => (b === 0 && h === 0 && j === cN ? attW(0, 0, cN, i) * 1.3 * meet : 0);
          const k = sstep(3.4, 4.6, u);
          S.glow = (c, l) => (c === cN && l === 1 ? 1.2 * k : (c === cN && l === 0 ? 0.3 : 0));
          S.lit[cN * 10 + 1] = k;
          S.plus = k > 0.02 ? k : 0;
          S.plusCol = cN;
          S.plusLv = 1;
          S.tileS[cN] = 1.08;
          return;
        }
        if (ph === 'grow') {
          S.qkv[0] = 1;
          S.arcFn = () => 0;
          const u = Math.min(st, 5.6);
          for (let c = 0; c < NT; c++) S.qgrow[c] = sstep(0.3 + (NT - 1 - c) * 0.3, 0.8 + (NT - 1 - c) * 0.3, u);
          S.qkvHi = (b, c) => (c === c7 ? 1.3 : 0.8);
          return;
        }
        if (ph === 'meet') {
          S.qkv[0] = 1;
          const u = Math.min(st, 6);
          const best = u > 4.6;
          S.reveal = clamp((u - 0.4) / 0.5, 0, NT);
          S.arcFn = (b, h, j, i) => (b === 0 && h === 0 && j === c7 ? (0.22 + 0.78 * SC1[j][i] / 3.4) * sstep(0.4 + i * 0.5, 0.7 + i * 0.5, u) * (best && i !== 6 ? 0.35 : 1) : 0);
          S.qkvHi = (b, c, k) => (k === 0 ? (c === c7 ? 1.5 : 0.2) : (k === 1 ? (best ? (c === 6 ? 1.8 : 0.45) : 1.2) : 0.2));
          if (best) S.tileS[6] = 1.12;
          return;
        }
        if (ph === 'soft' || ph === 'done') {
          S.qkv[0] = ph === 'soft' ? 1 : 0;
          S.reveal = NT;
          const k = ph === 'soft' ? sstep(0.8, 3.0, st) : 1;
          S.softT = k;
          S.arcFn = (b, h, j, i) => (b === 0 && h === 0 && j === c7 ? (0.22 + 0.78 * SC1[j][i] / 3.4) * (1 - k) : 0);
          S.thick = (i) => k * (0.3 + 0.7 * wLast(i));
          S.qkvHi = (b, c, kk) => (kk === 0 ? (c === c7 ? 1.4 : 0.2) : (kk === 1 ? 1.1 : 0.2));
          return;
        }
        if (ph === 'gather' || ph === 'mix') {
          S.qkv[0] = ph === 'gather' ? 1 : 0;
          S.reveal = NT;
          S.arcFn = () => 0;
          S.thick = (i) => 0.22 + 0.5 * wLast(i);
          S.flow = 1;
          S.qkvHi = (b, c, kk) => (kk === 2 ? 1.5 : 0.25);
          const k = sstep(2.2, 4.2, Math.min(st, 5));
          S.glow = (c, l) => (c === c7 && l === 1 ? 1.5 * k : 0);
          S.plus = k > 0.02 ? k : 0;
          S.plusCol = c7;
          S.plusLv = 1;
          for (let c = 0; c < NT; c++) S.lit[c * 10 + 1] = c === c7 ? 1 : 0.3;
          return;
        }
        if (ph === 'rows') {
          const row = Math.min(NT - 1, Math.floor((st % 8) / 1.0));
          S.sweep = row;
          S.tileHi = row;
          S.arcFn = (b, h, j, i) => (b === 0 && h === 0 && j === row ? 0.3 + W1[j][i] * 1.2 : 0);
          S.glow = (c, l) => (l === 0 && c === row ? 0.8 : 0);
          return;
        }
        // 'heads': each head's links from ‘는’ in its own plane; the lit head bright, the others faint
        const hd = HEAD_ORDER[Math.floor((st % 10) / 2.5)];
        S.head = hd;
        S.headsOn = sstep(0, 0.6, st);
        S.arcFn = (b, h, j, i) => (b === 0 && j === c7 ? attW(b, h, j, i) * (h === hd ? 1.5 : 0.22) : 0);
      },
      // Layer 1's MLPs: the same network in every lane, each lane's vector going through it on its own.
      // 'pods': every token's MLP at work at once, a pass every 3.2 s (the values flow in, the neurons whose
      // pattern they match fire, the results flow out to the +): the same wiring everywhere, so the neurons
      // that fire differ only because the vectors do; 'one': one of ‘는’'s neurons reads its values (its
      // wires in light) and fires; 'light': ‘는’'s values flow in and its neurons fire; 'out': what those
      // neurons put out flows to the + and is added to ‘는’'s vector; 'all': as 'pods'
      mlp(ph, st) {
        const c7 = NT - 1;
        S.slabK = [0.3, 0.2, 0.2, 0.2];
        if (ph === 'one') {
          const kIn = sstep(0.4, 1.6, Math.min(st, 3));
          const kN = sstep(1.5, 2.6, Math.min(st, 3));
          S.podFn = (b, c) => (b === 0 ? (c === c7 ? 1 : 0.35) : 0.05);
          S.oneN = n7k;
          S.inFn = (b, c) => (b === 0 && c === c7 ? 1.1 * kIn : 0);
          S.actFn = (b, c, n) => (b === 0 && c === c7 && n === n7k ? actV(b, c, n) * 1.2 * kN : 0);
          only([c7], 0.35);
          return;
        }
        if (ph === 'pods' || ph === 'all') {
          const u = st % 3.2;
          const pIn = sstep(0.1, 0.6, u) * (1 - sstep(1.5, 2.1, u));
          const pN = sstep(0.5, 1.0, u) * (1 - sstep(2.2, 2.8, u));
          const pOut = sstep(1.0, 1.5, u) * (1 - sstep(2.2, 2.8, u));
          S.podFn = (b) => (b === 0 ? 0.9 : 0.06);
          S.inFn = (b) => (b === 0 ? 0.7 * pIn : 0);
          S.outFn = (b) => (b === 0 ? 0.7 * pOut : 0);
          S.actFn = (b, c, n) => (b === 0 ? actV(b, c, n) * (0.25 + 0.9 * pN) : 0);
          S.plus = 0.45 + 0.55 * pOut;
          S.plusLv = 2;
          S.glow = (c, l) => (l === 2 ? 0.4 * pOut : 0);
          return;
        }
        // 'light' and 'out': ‘는’'s MLP; 도쿄's beside it stays at rest
        const kIn = ph === 'light' ? sstep(0.4, 1.6, st) : 0.35;
        const kN = ph === 'light' ? sstep(1.3, 2.6, st) : 1;
        S.podFn = (b, c) => (b === 0 ? (c === c7 ? 1 : 0.35) : 0.05);
        S.inFn = (b, c) => (b === 0 && c === c7 ? 0.95 * kIn : 0);
        S.actFn = (b, c, n) => (b === 0 && c === c7 ? actV(b, c, n) * 1.15 * kN : 0);
        only([c7], 0.35);
        if (ph === 'out') {
          const w = sstep(0.4, 1.6, st);
          const o = sstep(1.3, 2.5, st);
          S.outFn = (b, c) => (b === 0 && c === c7 ? w : 0);
          S.glow = (c, l) => (c === c7 ? (l === 2 ? 1.3 * o : (l === 1 ? 0.3 : 0)) : 0);
          S.plus = 0.35 + 0.65 * o;
          S.plusCol = c7;
          S.plusLv = 2;
          for (let c = 0; c < NT; c++) S.lit[c * 10 + 2] = c === c7 ? 0.25 + 0.75 * o : 0.25;
        }
      },
      // The layers above layer 1. 'stack': a forward sweep up the whole stack; 'fact0': a middle layer's
      // MLP at 도쿄 adds the "일본" information (gold), which rises up 도쿄's lane; 'fact2': an upper
      // layer's head at ‘는’ takes it from 도쿄; 'fact3': ‘는’'s vector carries it to the top;
      // 'lens': ‘는’'s vector read out at each height, the bars showing what it would predict there
      depth(ph, st) {
        const c7 = NT - 1;
        if (ph === 'stack') {
          sweepUp(9 * clamp(((st % 6.5) - 0.3) / 5.2, 0, 1), NT);
          S.glint = 0.35;
          return;
        }
        if (ph === 'lens') {
          // time → level: slow through the omitted middle (levels 4..5), where the prediction changes
          const path = (u) => (u < 1 ? 4 * u : (u < 3.8 ? 4 + (u - 1) / 2.8 : 5 + 4 * clamp((u - 3.8) / 1.2, 0, 1)));
          const f = path(Math.min(st % 8.5, 5.4));
          S.lensF = f;
          S.waveL = f;
          S.lensD = depthOf(f);
          only([c7], 0.35);
          S.laneK[c7] = 3;
          S.goldOf = allGold;
          S.glow = (c, l) => (c === c7 ? 1.4 * Math.exp(-((f - l) * (f - l)) / 0.2) : 0);
          const d = lensDist(S.lensD);
          S.dist = LENS_TOK.map((t, k) => [t, d[k]]);
          return;
        }
        // the recall path (fact0..fact3), with one middle layer's MLP (b 4) drawn in 도쿄's lane in the gap
        const p = ph === 'fact0' ? (st < 2.8 ? 0 : 1) : (ph === 'fact2' ? 2 : 3);
        S.factPhase = p;
        S.slabK = [0.25, 0.25, p >= 2 ? 1.3 : 0.4, 0.3];
        S.podFn = () => 0.06;
        only([6, c7], 0.3);
        S.laneK[6] = 2.4;
        if (ph === 'fact0') {
          // 도쿄's values flow into the middle layer's MLP, its neurons fire, and what they put out is the
          // "일본" information: the gold leaves along its wires out and rises up 도쿄's lane, level by level
          const kIn = sstep(0.1, 0.7, st) * (1 - 0.7 * sstep(3.0, 3.8, st));
          const kN = sstep(0.5, 1.2, st);
          const kOut = sstep(1.0, 1.6, st);
          S.midPod = 1;
          S.inFn = (b) => (b === 4 ? 0.9 * kIn : 0);
          S.outFn = (b) => (b === 4 ? 0.95 * kOut : 0);
          S.actFn = (b, c, n) => (b === 4 ? actV(4, 6, n) * 1.15 * kN : 0);
          const front = 4 + 6 * sstep(1.2, 3.6, st);
          S.goldOf = (c, l) => (c === 6 ? clamp(front - l, 0, 1) : 0);
          return;
        }
        S.midPod = 0.6;
        S.inFn = (b) => (b === 4 ? 0.2 : 0);
        S.outFn = (b) => (b === 4 ? 0.55 : 0);
        S.actFn = (b, c, n) => (b === 4 ? actV(4, 6, n) * 0.75 : 0);
        S.laneK[c7] = 2.4;
        if (ph === 'fact2') {
          const k = sstep(1.2, 2.8, Math.min(st, 4));
          S.goldOf = (c) => (c === 6 ? 1 : (c === c7 ? k : 0));
          S.recall = 1;
          S.flow = 1;
          S.flowSet = 1;
          S.arcOn[2] = 1;
          S.arcFn = (b, h, j, i) => (b === 2 && h === 0 && j === c7 ? 0.35 * attW(b, h, j, i) : 0);
          S.plus = k > 0.02 ? k : 0;
          S.plusCol = c7;
          S.plusLv = 6;
          return;
        }
        S.goldOf = (c) => (c === 6 || c === c7 ? 1 : 0);
        S.recall = 0.45;
        S.glow = (c, l) => (c === c7 && l >= 6 ? 0.35 + 0.2 * Math.sin(st * 2.5 - l) : 0);
      },
      // the output layer: 'still' the probabilities; 'rise' ‘는’'s last vector goes up into the output
      // layer (loops), no scores yet; 'scores' every token's score grows; 'probs' they become
      // probabilities; 'pick' a draw lands on a bar every 3 s; 'greedy' the same, always on the likeliest
      // token; 'cut' only the three likeliest stay (the other two fade to ghosts of what they had, the rest
      // of the vocabulary goes), their probabilities grow to add up to 100 %, then draws among them;
      // 'temp' the temperature cycle
      logits(ph, st) {
        S.goldOf = allGold;
        if (ph === 'still') return;
        if (ph === 'rise') {
          const r = st % 3.2;
          S.riser = sstep(0.2, 0.9, r) * (1 - sstep(1.6, 2.2, r));
          S.grow = 0;
          S.soft = 0;
          S.glow = (c, l) => (c === NT - 1 && l === 9 ? 1.2 : 0);
          only([NT - 1], 0.3);
        } else if (ph === 'scores') {
          S.grow = sstep(0.3, 1.7, Math.min(st, 5.6));
          S.soft = 0;
          only([NT - 1], 0.3);
        } else if (ph === 'probs') {
          S.soft = sstep(0.6, 2.2, Math.min(st, 5.6));
          only([NT - 1], 0.3);
        } else if (ph === 'pick' || ph === 'greedy') {
          const n = Math.floor(st / 3);
          const t = st - n * 3;
          S.pick = t >= 1.4 ? (ph === 'greedy' ? 0 : PICKS[n % PICKS.length]) : -1;
          S.pickT = t - 1.4;
        } else if (ph === 'cut') {
          S.keep = CUT_K;
          S.cutT = sstep(0.6, 1.8, st);
          S.tail = 1 - S.cutT;
          const d = st - CUT_T0;
          if (d >= 0) {
            const n = Math.floor(d / 3);
            const t = d - n * 3;
            S.pick = t >= 1.4 ? PICKS[n % PICKS.length] : -1;
            S.pickT = t - 1.4;
          }
        } else {
          const u = st % 6;
          const tt = [1, 0.5, 1, 1.8];
          const seg = Math.min(3, Math.floor(u / 1.5));
          S.temp = lerp(tt[(seg + 3) % 4], tt[seg], sstep(0, 0.45, u - seg * 1.5));
        }
      },
      // 'k0' | 'k1' | 'k2': the k-th new token is picked, flies down and gets its own lane (plays once and
      // holds); 'done': all three in place; 'loop': the three in turn, over and over
      generate(ph, st, ct) {
        let k;
        let v;
        if (ph === 'loop') {
          const c12 = ct % 12;
          k = Math.min(NG - 1, Math.floor(c12 / 4));
          v = c12 - 4 * k;
        } else if (ph === 'done') {
          k = NG - 1;
          v = 3.95;
        } else {
          k = Number(String(ph).charAt(1)) || 0;
          v = Math.min(st, 3.95);
        }
        S.goldOf = allGold;
        S.gen.k = k;
        S.gen.v = v;
        const land = v >= 2.2;
        const n = NT + k + (land ? 1 : 0);
        S.n = n;
        S.frameCols = n;
        for (let m = 0; m < NG; m++) {
          const c = NT + m;
          S.tileOn[c] = m < k || (m === k && land) ? 1 : 0;
        }
        if (v >= 1.0 && v < 2.2) { S.flyTile = NT + k; S.flyP = (v - 1.0) / 1.2; }
        const f = land ? 9 * clamp((v - 2.2) / 1.7, 0, 1) : -1;
        for (let c = 0; c < NC; c++) {
          for (let l = 0; l < 10; l++) S.lit[c * 10 + l] = c < NT + k ? 1 : (c === NT + k && land ? litWave(f, l) : 0);
          S.colK[c] = c < NT + k ? 0.62 : 1;
        }
        if (land) {
          S.wave.on = 1; S.wave.f = f; S.wave.c0 = NT + k; S.wave.c1 = NT + k; S.waveL = f;
          S.laneK[NT + k] = 2.6;
        }
        S.dist = GEN_CAND[k];
        S.grow = v < 0.4 ? sstep(0, 0.4, v) : (land ? 1 - sstep(2.2, 2.6, v) : 1);
      },
      // where the parameters sit: 'cycle' the embedding table, the attention parts, the MLPs and the
      // output layer light up in turn; 'still' the whole model
      knobs(ph, st) {
        if (ph === 'still') return;
        const k = Math.floor((st % 10) / 2.5);
        S.knob = k;
        S.emph = ['embMat', 'attnParts', 'mlpParts', 'unemb'][k];
        if (k === 1) { S.qkv = [1, 1, 1, 1]; S.arcOn = [0.7, 0.7, 0.7, 0.7]; S.slabK = [2, 2, 2, 2]; }
        // the MLPs' parameters are the strengths of their wires: every wire lights alike
        if (k === 2) { S.actFn = (b, c, n) => 0.2 + act(b, c, n); S.podFn = () => 0.9; S.wireK = 1; }
      },
      // training: 'quiz' each position and its answer in turn (loops); 'quizAll' all the answers;
      // 'loss' the losses of a trained model, still; 'loop' forward pass, loss, backward pass, the
      // losses shrinking over four rounds (loops)
      train(ph, st, ct) {
        S.logitsOn = 0;
        S.trainOn = 1;
        if (ph === 'loss') {
          S.trainP = 1;
          return;
        }
        if (ph === 'quizAll') {
          S.lossOn = 0;
          return;
        }
        if (ph === 'quiz') {
          S.lossOn = 0;
          const c = Math.floor((st % 8) / 1.0);
          S.tgtHi = c;
          S.tileHi = c;
          for (let i = 0; i < NT; i++) {
            S.tileK[i] = i <= c ? 1 : 0.3;
            S.colK[i] = i <= c ? 1 : 0.3;
            S.laneK[i] = i === c ? 4 : 0.5;
          }
          return;
        }
        const c12 = ct % 12;
        const it = Math.floor(c12 / 3);
        const w = c12 - 3 * it;
        S.train.it = it;
        S.train.w = w;
        S.trainP = (it + sstep(2.6, 3.0, w)) / 4;
        if (w < 1.2) { S.wave.on = 1; S.wave.f = 9 * w / 1.2; S.waveL = S.wave.f; }
        if (w >= 1.2 && w < 2.6) { S.bwave.on = 1; S.bwave.f = 9 * (1 - (w - 1.2) / 1.4); }
      }
    };
    // The bar heights follow from what the director left: the distribution, how far the scores have
    // grown, the score → probability blend and the temperature.
    HOOK.post = () => {
      let p = S.dist === CAND && S.temp !== 1 ? tempDist(S.temp) : S.dist.map((x) => x[1]);
      // a cut: the kept candidates share 100 % among themselves; the others keep their old height, as outlines
      if (S.cutT > 0) {
        const kept = p.slice(0, S.keep).reduce((a, b) => a + b, 0);
        p = p.map((x, k) => (k < S.keep ? lerp(x, x / kept, S.cutT) : x));
      }
      S.probNow = p;
      S.barH = S.dist.map((x, k) => lerp(logitH(Math.max(1e-4, x[1])), probH(p[k]), S.soft) * S.grow);
    };
