  // =====================================================================
  // 3D scene: the decoder stack. Every frame the beat's director fills S, apply() writes S into the
  // meshes, and the close-ups read the same S.
  // Layout: one lane per token along x, the layers up y. The twelve drawn values of a vector sit side
  // by side in its lane, so that every vector faces the camera as a bar of cells and the lanes read as
  // the vectors' paths up the model. z holds what stands in front of a vector or behind it: the query,
  // key and value cells, and the heads of a layer (a plane each, the head the tour follows in front).
  // Attention is one translucent slab across all lanes (the tokens share it); the MLP is the same small
  // network drawn in every lane (each token's vector goes through it on its own).
  // =====================================================================
    // the number of token columns shown now: apply() eases it toward S.frameCols and widens the slabs by it
    g.fc = NT;

    // ---------- layout ----------
    const NC = NT + NG;                                   // prompt columns + generated columns
    const SP = 1.15;
    const colX = (c) => (c - (NT - 1) / 2) * SP;
    const D = 12;                                         // cells drawn per vector (real ones hold hundreds to thousands of values)
    const PX = 0.072;                                     // pitch of a vector's cells
    const VW = D * PX;                                    // width of a drawn vector
    const cx = (c, d) => colX(c) + (d - (D - 1) / 2) * PX;
    const Y_TEXT = -3.55;
    const Y_TOK = -2.6;
    const HH = 1.15;                                      // height of one sub-layer
    const GAP = 1.3;                                      // the layers that are not drawn
    // Ten vector levels: the embedding; layer 1 mid/out; layer 2 mid/out; the input of the last-but-one
    // layer; that layer's mid/out; the last layer's mid/out
    const LV = [];
    for (let l = 0; l < 10; l++) LV.push(-1.45 + (l <= 4 ? l * HH : (l - 1) * HH + GAP));
    const TOP = LV[9];
    const BL = [[0, 1, 2], [2, 3, 4], [5, 6, 7], [7, 8, 9]];   // [in, mid, out] level of each drawn layer
    const yQ = (b) => LV[BL[b][0]] + 0.3;
    const yArc = (b) => LV[BL[b][0]] + 0.37;
    const yM = (b) => (LV[BL[b][1]] + LV[BL[b][2]]) / 2;
    const levelY = (f) => {
      const i = clamp(Math.floor(f), 0, 8);
      return lerp(LV[i], LV[i + 1], clamp(f - i, 0, 1));
    };
    const EMB_X = colX(0) - 2.1;
    const NR = 48;
    const rowY = (r) => -4.35 + r * 0.075;
    const ROW_OF = [7, 31, 12, 40, 19, 3, 25, 44, 36, 40, 19];   // table row of each column's token (same token, same row)
    const SLAB_Y = TOP + 0.7;
    const BAR_Y = TOP + 1.0;
    // ‘일본’ (bar 0) stands over ‘는’, whose vector predicts it; the other four follow to the left
    const barX = (k) => colX(NT - 1 - k);
    const TGT_Y = TOP + 1.3;
    const LOSS_Y = TOP + 1.72;
    const W0 = (NT - 1) * SP + 1.1;
    // The head planes of a layer: the head the tour follows (head 1, ‘도쿄’) in front, the others behind
    // in the order of their numbers.
    const HZ = [0, -0.36, -0.72, -1.08];
    const SLAB_Z = -0.45;
    const SLAB_D = 1.7;
    const FRONT = SLAB_Z + SLAB_D / 2;
    // The rest of the vocabulary: thin bars left of the five, each token with a score of its own.
    const TAILN = 40;
    const tailX = (k) => colX(2.55) - k * 0.085;

    // ---------- values drawn in the vector cells (illustrative) ----------
    const FJP = [0.95, -0.3, 0.1, 0.85, -0.8, 0.15, -0.1, 0.9, -0.55, 0.05, 0.7, -0.85];   // the "일본" direction
    // Each token's embedding; ‘도쿄’'s is mostly ‘서울’'s (two capitals), ‘일본’'s lies between ‘한국’'s and
    // the "일본" direction (two countries).
    const base = [];
    for (let c = 0; c < NC; c++) {
      const v = [];
      for (let d = 0; d < D; d++) v.push((hash(ROW_OF[c], d, 1) * 2 - 1) * 0.85);
      base.push(v);
    }
    for (let d = 0; d < D; d++) {
      base[6][d] = 0.8 * base[0][d] + 0.2 * base[6][d];
      base[8][d] = 0.45 * base[2][d] + 0.55 * FJP[d];
    }
    // How much "일본" a vector carries: ‘도쿄’'s from the middle layers on (its MLPs add it), ‘는’'s from the
    // upper layers' attention on, and the token ‘일본’ itself.
    const jpAt = (c, l) => (c === 6 ? (l >= 5 ? 0.75 : 0) : (c === 7 ? (l >= 7 ? 0.85 : (l >= 6 ? 0.5 : 0)) : (c === 8 ? 0.55 : 0)));
    const VAL = new Float32Array(NC * 10 * D);
    for (let c = 0; c < NC; c++) {
      for (let d = 0; d < D; d++) {
        let v = base[c][d];
        for (let l = 0; l < 10; l++) {
          if (l > 0) v += 0.2 * (hash(c * 13 + l, d, 7) * 2 - 1);
          VAL[(c * 10 + l) * D + d] = clamp(lerp(v, FJP[d], jpAt(c, l)), -1, 1);
        }
      }
    }
    const val = (c, l, d) => VAL[(c * 10 + l) * D + d];

    // ---------- emphasis: the groups kept bright in each beat; the rest fade ----------
    // Groups kept bright in each beat (a beat names its set with emph; an unknown name such as 'all'
    // keeps everything). A director can override the set for a moment with S.emph.
    const EMPH = {
      ask: ['text', 'ask'],
      tokens: ['text', 'tiles'],
      lastLane: ['tiles', 'h0', 'vec', 'lane', 'glint', 'gap', 'unemb', 'logits'],
      embed: ['tiles', 'embMat', 'fly', 'h0'],
      vec: ['h0'],
      lanes: ['tiles', 'h0', 'vec', 'lane', 'glint', 'gap'],
      stream: ['tiles', 'h0', 'vec', 'lane', 'glint', 'plus', 'wave', 'gap'],
      layer: ['tiles', 'h0', 'vec', 'lane', 'attn', 'arcs0', 'mlp', 'neur', 'wave', 'plus'],
      attn: ['tiles', 'h0', 'vec', 'lane', 'attn', 'arcs0', 'plus'],
      qkv: ['tiles', 'h0', 'lane', 'attn', 'qkv0', 'arcs0'],
      gather: ['tiles', 'h0', 'vec', 'lane', 'attn', 'qkv0', 'arcs0', 'flow', 'plus'],
      kv: ['tiles', 'gen', 'h0', 'vec', 'lane', 'attn', 'qkv0', 'arcs0', 'plus'],
      heads: ['tiles', 'h0', 'vec', 'lane', 'attn', 'arcs0', 'heads0'],
      mlp: ['h0', 'vec', 'lane', 'mlp', 'neur', 'plus'],
      stack: ['tiles', 'h0', 'vec', 'lane', 'glint', 'gap', 'attn', 'mlp', 'neur', 'arcs0', 'arcs1', 'arcs2', 'arcs3', 'wave'],
      depth: ['tiles', 'h0', 'vec', 'lane', 'gap', 'attn', 'mlp', 'neur', 'arcs2', 'recall', 'flow'],
      lens: ['tiles', 'h0', 'vec', 'lane', 'gap', 'unemb', 'logits'],
      logits: ['vec', 'lane', 'gap', 'unemb', 'logits', 'tail'],
      generate: ['text', 'tiles', 'gen', 'h0', 'vec', 'lane', 'gap', 'wave', 'unemb', 'logits'],
      quiz: ['tiles', 'h0', 'vec', 'lane', 'gap', 'train'],
      train: ['tiles', 'h0', 'vec', 'lane', 'gap', 'unemb', 'wave', 'bwave', 'train'],
      embMat: ['embMat'],
      attnParts: ['attn', 'qkv0', 'qkv1', 'qkv2', 'qkv3', 'arcs0', 'arcs1', 'arcs2', 'arcs3'],
      mlpParts: ['mlp', 'neur'],
      unemb: ['unemb', 'tail', 'logits']
    };
    // What is not in the set fades almost away, so that it does not smear behind the subject; the slabs,
    // the MLP boxes and the lanes stay faintly visible and keep the shape of the model in view.
    const DIM = 0.045;
    const DIMG = { logits: 0.03, tail: 0.03, unemb: 0.05, attn: 0.4, mlp: 0.4, tiles: 0.14, text: 0.14, gap: 0.3, lane: 0.45, glint: 0, plus: 0, heads0: 0 };

    // ---------- canvas textures for the text on tiles ----------
    // A token's leading space is drawn as a small bracket before its text.
    const tokenText = (ctx, s, x, y, px, color, mark) => {
      const lead = s.charAt(0) === ' ';
      const txt = lead ? s.slice(1) : s;
      ctx.font = '700 ' + px + 'px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const tw = ctx.measureText(txt).width;
      const mw = lead ? px * 0.62 : 0;
      const x0 = x - (tw + mw) / 2;
      if (lead) {
        ctx.strokeStyle = mark;
        ctx.lineWidth = Math.max(2.5, px * 0.08);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0 + 2, y - px * 0.36);
        ctx.lineTo(x0 + 2, y);
        ctx.lineTo(x0 + px * 0.42, y);
        ctx.lineTo(x0 + px * 0.42, y - px * 0.36);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.fillText(txt, x0 + mw, y);
    };
    const tileTex = (s, sub, accent) => canvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#131722';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      tokenText(ctx, s, w / 2, sub ? 70 : 86, sub ? 50 : 64, '#F2F4F8', accent);
      if (sub) {
        ctx.font = '500 25px ' + FONT;
        ctx.fillStyle = '#A3ACBA';
        ctx.textAlign = 'center';
        ctx.fillText(sub, w / 2, 110);
      }
    });

    // ---------- anchors for the leader line and the part names ----------
    // An anchor is a point (in an object's frame when obj is given) or, for the details whose
    // subject moves (the highlighted tile, the swept row, the lit head), a function of S.
    const mtx = new T.Matrix4();
    const ZERO_M = new T.Matrix4().makeScale(0, 0, 0);
    const blackAll = (m, n) => { for (let i = 0; i < n; i++) m.setColorAt(i, tmpC.setRGB(0, 0, 0)); };

    // ---------- 1. sentence and token tiles ----------
    const tileGeo = new T.BoxGeometry(0.98, 0.49, 0.1);
    const tileSide = solid('tiles', 0x1a1f29);
    const genSide = solid('gen', 0x1a1f29);
    const textMat = basic('text', {
      map: canvasTex(1024, 56, (ctx, w, h) => {
        ctx.fillStyle = '#131722';
        ctx.fillRect(0, 0, w, h);
        ctx.font = '600 34px ' + FONT;
        ctx.fillStyle = '#E8EBF1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('서울은 한국의 수도, 도쿄는', w / 2, h / 2 + 2);
      })
    });
    const textSide = solid('text', 0x1a1f29);
    const textPlate = new T.Mesh(new T.BoxGeometry(W0 - 0.1, 0.5, 0.1), [textSide, textSide, textSide, textSide, textMat, textSide]);
    textPlate.position.set(0, Y_TEXT, 0);
    scene.add(textPlate);
    anc('text', V(0, Y_TEXT - 0.27, 0.06));
    anc('text6', V(1.36, Y_TEXT + 0.25, 0.06));            // above "도쿄는" in the sentence
    anc('textL', V(-(W0 - 0.1) / 2 - 0.04, Y_TEXT, 0.06));  // the plate's left end, where a name never covers the sentence

    const tiles = [];
    const tileFront = [];
    for (let c = 0; c < NC; c++) {
      const gen = c >= NT;
      const front = basic(gen ? 'gen' : 'tiles', { map: tileTex(ALL[c], null, gen ? '#7FD8FF' : '#6D5FD6') });
      const side = gen ? genSide : tileSide;
      const m = new T.Mesh(tileGeo, [side, side, side, side, front, side]);
      m.position.set(colX(c), Y_TOK, 0);
      scene.add(m);
      tiles.push(m);
      tileFront.push(front);
      anc('tile' + c, V(0, 0.25, 0.06), m);
      anc('tileB' + c, V(0, -0.25, 0.06), m);
    }
    anc('tileL', V(-0.49, 0, 0.06), tiles[0]);
    // the row's right end, where a note about the whole row (its eight tokens) meets it from the side
    anc('tileR', V(0.49, 0, 0.06), tiles[NT - 1]);
    // The blank after the sentence ("what comes next?"), shown only where a beat asks for it.
    const askSide = solid('ask', 0x1a1f29);
    const askFront = basic('ask', {
      map: canvasTex(256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#131722';
        ctx.fillRect(0, 0, w, h);
        ctx.setLineDash([18, 12]);
        ctx.strokeStyle = '#B7ADFF';
        ctx.lineWidth = 7;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.font = '700 78px ' + FONT;
        ctx.fillStyle = '#D6D0FF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', w / 2, h / 2 + 5);
      })
    });
    const askTile = new T.Mesh(tileGeo, [askSide, askSide, askSide, askSide, askFront, askSide]);
    askTile.position.set(W0 / 2 + 0.56, Y_TEXT, 0);
    askTile.visible = false;
    scene.add(askTile);
    anc('ask', V(0, 0.25, 0.06), askTile);

    // ---------- 2. embedding table (48 rows of twelve cells drawn; real tables have tens of thousands of rows) ----------
    const embCells = new T.InstancedMesh(new T.BoxGeometry(PX - 0.014, 0.056, 0.07), basic('embMat'), NR * D);
    embCells.frustumCulled = false;
    const embBase = [];
    for (let r = 0; r < NR; r++) {
      for (let d = 0; d < D; d++) {
        mtx.makeTranslation(EMB_X + (d - (D - 1) / 2) * PX, rowY(r), 0);
        embCells.setMatrixAt(r * D + d, mtx);
        const c = new T.Color(0x262b38).lerp(new T.Color(0x5b54a6), Math.pow(hash(r, d, 3), 1.4));
        embBase.push(c);
        embCells.setColorAt(r * D + d, c);
      }
    }
    scene.add(embCells);
    const embFrame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(VW + 0.2, NR * 0.075 + 0.12, 0.2)), lineMat('embMat', 0x6b7384, 0.6));
    embFrame.position.set(EMB_X, (rowY(0) + rowY(NR - 1)) / 2, 0);
    scene.add(embFrame);
    anc('embMat', V(EMB_X, rowY(NR - 1) + 0.1, 0.06));
    // the rows handed out, one per token, flying from the table to the bottom of their lanes
    const flyMat = basic('fly', { color: 0xc9c0ff });
    const flyRows = [];
    for (let c = 0; c < NT; c++) {
      const m = new T.Mesh(new T.BoxGeometry(VW, 0.06, 0.08), flyMat);
      m.visible = false;
      scene.add(m);
      flyRows.push(m);
    }

    // ---------- 3. the vectors and their lanes ----------
    const cellGeo = new T.BoxGeometry(PX - 0.012, 0.11, 0.12);
    const h0Mesh = new T.InstancedMesh(cellGeo, basic('h0'), NC * D);
    const vecMesh = new T.InstancedMesh(cellGeo, basic('vec'), NC * 9 * D);
    [h0Mesh, vecMesh].forEach((m) => { m.frustumCulled = false; scene.add(m); });
    blackAll(h0Mesh, NC * D);
    blackAll(vecMesh, NC * 9 * D);
    let placedN = -1;
    const placeVecs = (n) => {
      placedN = n;
      for (let c = 0; c < NC; c++) {
        for (let l = 0; l < 10; l++) {
          for (let d = 0; d < D; d++) {
            if (c < n) mtx.makeTranslation(cx(c, d), LV[l], 0);
            const m = c < n ? mtx : ZERO_M;
            if (l === 0) h0Mesh.setMatrixAt(c * D + d, m);
            else vecMesh.setMatrixAt(((l - 1) * NC + c) * D + d, m);
          }
        }
      }
      h0Mesh.instanceMatrix.needsUpdate = true;
      vecMesh.instanceMatrix.needsUpdate = true;
    };
    // a vector's right end, left end, top and bottom
    for (let c = 0; c < NC; c++) {
      for (let l = 0; l < 10; l++) {
        anc('v' + c + '_' + l, V(colX(c) + VW / 2 + 0.05, LV[l], 0.06));
        anc('vl' + c + '_' + l, V(colX(c) - VW / 2 - 0.05, LV[l], 0.06));
        anc('vt' + c + '_' + l, V(colX(c), LV[l] + 0.075, 0.06));
        anc('vb' + c + '_' + l, V(colX(c), LV[l] - 0.075, 0.06));
      }
    }
    // the cells of ‘는’'s embedding, above and below
    for (let d = 0; d < D; d++) {
      anc('cell' + d, V(cx(NT - 1, d), LV[0] + 0.065, 0.06));
      anc('cellB' + d, V(cx(NT - 1, d), LV[0] - 0.065, 0.06));
    }
    // One lane per token: the path its vector takes up through the layers (each can be lit on its own).
    const laneGeo = new T.PlaneGeometry(VW + 0.14, TOP - LV[0] + 0.5);
    const lanes = [];
    for (let c = 0; c < NC; c++) {
      const m = new T.Mesh(laneGeo, glow('lane', 0x9a8cff, 0.07));
      m.position.set(colX(c), (TOP + LV[0]) / 2, -0.09);
      scene.add(m);
      lanes.push(m);
    }
    anc('laneR', V(colX(NT - 1) + VW / 2 + 0.12, (LV[3] + LV[4]) / 2, 0));
    anc('towerR', V(colX(NT - 1) + 0.7, (LV[4] + LV[5]) / 2, FRONT));
    anc('gapR', V(colX(NT - 1) + 0.7, (LV[4] + LV[5]) / 2, 0));
    anc('gap', V(colX(0) - 0.7, (LV[4] + LV[5]) / 2, 0));
    anc('gap6', V(colX(6) + 0.14, (LV[4] + LV[5]) / 2, 0.05));
    // glints rising along the lanes: the direction the computation runs
    const NGL = 3;
    const glintMesh = new T.InstancedMesh(new T.SphereGeometry(0.05, 10, 8), glow('glint', 0xffffff, 1), NC * NGL);
    glintMesh.frustumCulled = false;
    blackAll(glintMesh, NC * NGL);
    scene.add(glintMesh);
    // a + right under every vector a layer has added to: the vector there is the one that came up the
    // lane plus what the layer below it computed
    const plusMat = basic('plus', { color: 0xd6d0ff });
    const plusH = new T.InstancedMesh(new T.BoxGeometry(0.13, 0.026, 0.026), plusMat, NC * 9);
    const plusV = new T.InstancedMesh(new T.BoxGeometry(0.026, 0.13, 0.026), plusMat, NC * 9);
    [plusH, plusV].forEach((m) => { m.frustumCulled = false; scene.add(m); });
    const plusY = (l) => LV[l] - 0.13;
    for (let c = 0; c < NC; c++) for (let l = 1; l < 10; l++) anc('pl' + c + '_' + l, V(colX(c) - 0.08, plusY(l), 0.05));
    // the layers that are not drawn, as three dots per lane
    const gapDots = new T.InstancedMesh(new T.SphereGeometry(0.034, 8, 6), basic('gap'), NC * 3);
    gapDots.frustumCulled = false;
    blackAll(gapDots, NC * 3);
    scene.add(gapDots);

    // ---------- 4. layers: an attention slab across the lanes, an MLP in each lane ----------
    const widen = [];   // objects whose width follows the visible columns
    const slabs = BL.map((bl, b) => {
      const fill = reg(new T.MeshBasicMaterial({ color: 0x58b6ff, transparent: true, opacity: 0.055, depthWrite: false, side: T.DoubleSide, toneMapped: false }), 'attn');
      const edge = lineMat('attn', 0x6aaee0, 0.3);
      const ya = LV[bl[0]] + 0.12;
      const yb = LV[bl[1]] - 0.2;          // room above for the + under the vector the slab adds to
      const box = new T.BoxGeometry(W0, yb - ya, SLAB_D);
      const grp = new T.Group();
      grp.add(new T.Mesh(box, fill), new T.LineSegments(new T.EdgesGeometry(box), edge));
      grp.position.set(0, (ya + yb) / 2, SLAB_Z);
      scene.add(grp);
      widen.push(grp);
      const ym = (ya + yb) / 2;
      anc('attnL' + b, V(colX(0) - 0.55, ym, FRONT));
      anc('attnR' + b, V(colX(NT - 1) + 0.55, ym, FRONT));
      anc('blk' + b, V(colX(0) - 0.6, (LV[bl[0]] + LV[bl[2]]) / 2, FRONT));
      anc('blkR' + b, V(colX(NT - 1) + 0.6, (LV[bl[0]] + LV[bl[2]]) / 2, FRONT));
      return { grp: grp, fill: fill, edge: edge };
    });
    anc('layerB', V(0, LV[0] - 0.13, 0.06));
    // The MLPs. A layer puts every token's vector through the same small network, each on its own, so
    // every lane holds a copy of it with the same wiring: an orange box with a row of neurons, wires from
    // the vector below into the neurons (each neuron is drawn reading three of the vector's values; a real
    // one reads them all) and wires from the neurons to the + above, where what they put out is added to
    // the vector. One more, of a middle layer, stands in 도쿄's lane in the gap for the recall path.
    // Everything here is additive: black is invisible, so each box, neuron and wire can be lit on its own.
    const NN = 24;                                         // neurons drawn per token and layer (real MLPs have thousands)
    const NWIRE = 3;                                       // values each neuron is drawn reading
    const MLP_W = 0.98;
    const MLP_D = 0.34;
    const N_PITCH = 0.037;
    const mlpU = [];                                       // [layer (4: the middle one), column, level it reads, level it adds to]
    for (let b = 0; b < 4; b++) for (let c = 0; c < NC; c++) mlpU.push([b, c, BL[b][1], BL[b][2]]);
    const MID_U = mlpU.length;
    mlpU.push([4, 6, 4, 5]);
    const NU = mlpU.length;
    const uBot = (u) => LV[mlpU[u][2]] + 0.1;
    const uTop = (u) => LV[mlpU[u][3]] - 0.24;            // room above for the + its result is added at
    const uMid = (u) => (uBot(u) + uTop(u)) / 2;
    const nX = (c, k) => colX(c) + (k - (NN - 1) / 2) * N_PITCH;
    const nY = (u) => uBot(u) + 0.6 * (uTop(u) - uBot(u));
    // the values each neuron reads: one wiring per layer, the same in every lane
    const WIRE = [];
    for (let w = 0; w < 5; w++) {
      const set = [];
      for (let k = 0; k < NN; k++) {
        const cells = [];
        for (let s = 0; cells.length < NWIRE && s < 200; s++) {
          const d = Math.floor(hash(w * 5 + 1, k, 17 + s) * D);
          if (cells.indexOf(d) < 0) cells.push(d);
        }
        set.push(cells);
      }
      WIRE.push(set);
    }
    // How strongly a neuron fires for a vector (illustrative): by how bright the values it reads are. In
    // every MLP at least its two best-matching neurons fire.
    const ACT = mlpU.map((q) => {
      const m = WIRE[q[0]].map((cells) => cells.reduce((s, d) => s + (val(q[1], q[2], d) + 1) / 2, 0) / NWIRE);
      const th = Math.min(0.6, m.slice().sort((x, y) => y - x)[1]);
      return m.map((x) => (x >= th ? 0.55 + 0.45 * clamp((x - 0.6) / 0.15, 0, 1) : 0));
    });
    const actV = (b, c, k) => ACT[b === 4 ? MID_U : b * NC + c][k];
    // the boxes: a faint fill whose faces are shaded a little apart (top light, sides dark), so that a box
    // reads as a solid, and an outline
    const mlpBoxGeo = new T.BoxGeometry(MLP_W, 1, MLP_D);
    (() => {
      const nrm = mlpBoxGeo.attributes.normal;
      const col = new Float32Array(nrm.count * 3);
      for (let i = 0; i < nrm.count; i++) col.fill(nrm.getY(i) > 0.5 ? 1.35 : (Math.abs(nrm.getZ(i)) > 0.5 ? 1 : 0.7), i * 3, i * 3 + 3);
      mlpBoxGeo.setAttribute('color', new T.BufferAttribute(col, 3));
    })();
    const addMat = (grp, o) => reg(new T.MeshBasicMaterial(Object.assign({ color: 0xffffff, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }, o || {})), grp);
    const addLines = (grp) => reg(new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), grp);
    const mlpFill = new T.InstancedMesh(mlpBoxGeo, addMat('mlp', { vertexColors: true }), NU);
    mlpFill.frustumCulled = false;
    blackAll(mlpFill, NU);
    scene.add(mlpFill);
    const EDGE1 = new T.EdgesGeometry(new T.BoxGeometry(MLP_W, 1, MLP_D)).attributes.position.array;
    const EV = EDGE1.length / 3;                           // vertices of one outline
    const edgePos = new Float32Array(NU * EV * 3);
    for (let u = 0; u < NU; u++) {
      for (let v = 0; v < EV; v++) {
        edgePos.set([colX(mlpU[u][1]) + EDGE1[v * 3], uMid(u) + EDGE1[v * 3 + 1] * (uTop(u) - uBot(u)), EDGE1[v * 3 + 2]], (u * EV + v) * 3);
      }
    }
    const edgeCol = new Float32Array(NU * EV * 3);
    const edgeGeo = new T.BufferGeometry();
    edgeGeo.setAttribute('position', new T.BufferAttribute(edgePos, 3));
    edgeGeo.setAttribute('color', new T.BufferAttribute(edgeCol, 3));
    const mlpEdge = new T.LineSegments(edgeGeo, addLines('mlp'));
    mlpEdge.frustumCulled = false;
    scene.add(mlpEdge);
    // the wires of each MLP: NN × NWIRE in (from the top of a value's cell to a neuron), then NN out (from a
    // neuron to the foot of the + above); an in-wire's light follows the value it carries
    const WPU = NN * (NWIRE + 1);
    const wirePos = new Float32Array(NU * WPU * 6);
    const wireVal = new Float32Array(NU * WPU);
    for (let u = 0; u < NU; u++) {
      const q = mlpU[u];
      let s = u * WPU;
      for (let k = 0; k < NN; k++) {
        WIRE[q[0]][k].forEach((d) => {
          wirePos.set([cx(q[1], d), LV[q[2]] + 0.056, 0, nX(q[1], k), nY(u), 0], s * 6);
          wireVal[s] = sstep(0.35, 0.95, (val(q[1], q[2], d) + 1) / 2);
          s++;
        });
      }
      for (let k = 0; k < NN; k++) {
        wirePos.set([nX(q[1], k), nY(u), 0, colX(q[1]), plusY(q[3]) - 0.066, 0], s * 6);
        s++;
      }
    }
    // each wire's own weight, which is what lights when the tour shows the MLP's numbers (its parameters):
    // most weights small, a few large; like the wiring, one set per layer, shared by every lane
    const WIRE_W = [0, 1, 2, 3, 4].map((b) => Float32Array.from({ length: WPU }, (_, i) => Math.pow(hash(b * 7 + 3, i, 29), 2)));
    const wireCol = new Float32Array(NU * WPU * 6);
    const wireGeo = new T.BufferGeometry();
    wireGeo.setAttribute('position', new T.BufferAttribute(wirePos, 3));
    wireGeo.setAttribute('color', new T.BufferAttribute(wireCol, 3));
    const mlpWires = new T.LineSegments(wireGeo, addLines('neur'));
    mlpWires.frustumCulled = false;
    scene.add(mlpWires);
    const nMesh = new T.InstancedMesh(new T.SphereGeometry(0.016, 10, 8), addMat('neur'), NU * NN);
    nMesh.frustumCulled = false;
    blackAll(nMesh, NU * NN);
    scene.add(nMesh);
    // a soft glow around each neuron that fires, so that the few that do stand out from the row
    const haloPos = new Float32Array(NU * NN * 3);
    for (let u = 0; u < NU; u++) for (let k = 0; k < NN; k++) haloPos.set([nX(mlpU[u][1], k), nY(u), 0.01], (u * NN + k) * 3);
    const haloCol = new Float32Array(NU * NN * 3);
    const haloGeo = new T.BufferGeometry();
    haloGeo.setAttribute('position', new T.BufferAttribute(haloPos, 3));
    haloGeo.setAttribute('color', new T.BufferAttribute(haloCol, 3));
    const haloTex = canvasTex(64, 64, (ctx, w, h) => {
      const gr = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.3, 'rgba(255,255,255,0.5)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    });
    const halos = new T.Points(haloGeo, reg(new T.PointsMaterial({ size: 0.11, map: haloTex, vertexColors: true, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: true }), 'neur'));
    halos.frustumCulled = false;
    scene.add(halos);
    for (let c = 0; c < NC; c++) anc('podR' + c, V(colX(c) + MLP_W / 2 + 0.03, uMid(c), MLP_D / 2));
    for (let b = 0; b < 4; b++) {
      anc('mlpL' + b, V(colX(0) - MLP_W / 2 - 0.03, uMid(b * NC), MLP_D / 2));
      anc('mlpR' + b, V(colX(NT - 1) + MLP_W / 2 + 0.03, uMid(b * NC + NT - 1), MLP_D / 2));
    }
    anc('midPodL', V(colX(6) - MLP_W / 2 - 0.03, uMid(MID_U), MLP_D / 2));
    anc('midPodR', V(colX(6) + MLP_W / 2 + 0.03, uMid(MID_U), MLP_D / 2));
    // the rightmost neuron that fires for ‘는’ in layer 1 (the note stands right of the MLP)
    let n7k = NN - 1;
    ACT[NT - 1].forEach((a, k) => { if (a > 0) n7k = k; });
    anc('n7', V(nX(NT - 1, n7k), nY(NT - 1), 0.02));

    // ---------- 5. attention: Q·K·V cells and the links between tokens ----------
    const QKVC = [new T.Color('#FF9BCB'), new T.Color('#6CC8FF'), new T.Color('#7FE0B0')];   // query, key, value
    // Each token's query, key and value: four cells each, side by side above its vector.
    const QX = 0.29;                                      // x offset of the query (−) and the value (+)
    const QP = 0.052;
    const qkvMesh = BL.map((bl, b) => {
      const m = new T.InstancedMesh(new T.BoxGeometry(0.04, 0.085, 0.08), basic('qkv' + b), NC * 12);
      m.frustumCulled = false;
      blackAll(m, NC * 12);
      scene.add(m);
      return m;
    });
    for (let c = 0; c < NC; c++) {
      anc('q' + c, V(colX(c) - QX, yQ(0) + 0.075, 0.05));
      anc('k' + c, V(colX(c), yQ(0) + 0.075, 0.05));
      anc('v' + c + 'q', V(colX(c) + QX, yQ(0) + 0.075, 0.05));
      anc('qkvR' + c, V(colX(c) + QX + 0.13, yQ(0), 0.05));
    }

    // Control-point height; the curve's apex is half of it, so even the longest link stays inside the slab.
    const arcH = (j, i) => 0.18 + 0.98 * (1 - Math.exp(-(j - i) / 3));
    const arcEnds = (b, j, i, z) => {
      const a = V(colX(j) - QX, yArc(b), z);
      const e = V(colX(i), yArc(b), z);
      return [a, V((a.x + e.x) / 2, yArc(b) + arcH(j, i), z), e];
    };
    const arcApex = (b, j, i, z) => {
      const p = arcEnds(b, j, i, z);
      return new T.QuadraticBezierCurve3(p[0], p[1], p[2]).getPoint(0.5);
    };
    // One merged tube mesh per (layer, head); per-pair brightness lives in the vertex colours (additive blending).
    const arcSets = [];
    const buildArcs = (b, h, z, colorHex) => {
      const pos = [];
      const idx = [];
      const ranges = [];
      let vb = 0;
      for (let j = 1; j < NC; j++) {
        for (let i = 0; i < j; i++) {
          const p = arcEnds(b, j, i, z);
          const tube = new T.TubeGeometry(new T.QuadraticBezierCurve3(p[0], p[1], p[2]), 16, 0.018, 5, false);
          const pa = tube.attributes.position.array;
          for (let k = 0; k < pa.length; k++) pos.push(pa[k]);
          const ia = tube.index.array;
          for (let k = 0; k < ia.length; k++) idx.push(ia[k] + vb);
          const nv = pa.length / 3;
          ranges.push({ j: j, i: i, start: vb, count: nv, last: -1 });
          vb += nv;
          tube.dispose();
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      const col = new Float32Array(vb * 3);
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      geo.setIndex(idx);
      const mat = reg(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), 'arcs' + b);
      const mesh = new T.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      arcSets.push({ b: b, h: h, mesh: mesh, col: col, ranges: ranges, base: new T.Color(colorHex) });
    };
    for (let b = 0; b < 4; b++) HEADS.forEach((hd, h) => buildArcs(b, h, HZ[h], hd.color));
    // Layer 1's heads as planes, one behind another, shown where the heads are the subject; each has an
    // outline in its colour, so that the four read as separate layers.
    const headPlanes = HEADS.map((hd, h) => {
      const ya = LV[0] + 0.14;
      const yb = LV[1] - 0.22;
      const geo = new T.PlaneGeometry(W0 - 0.1, yb - ya);
      const hex = new T.Color(hd.color).getHex();
      const m = new T.Mesh(geo, glow('heads0', hex, 0.08));
      const edge = new T.LineSegments(new T.EdgesGeometry(geo), lineMat('heads0', hex, 0.55));
      m.add(edge);
      m.userData.edge = edge;
      m.position.set(0, (ya + yb) / 2, HZ[h] - 0.02);
      m.visible = false;
      scene.add(m);
      return m;
    });
    anc('arcTop', arcApex(0, 7, 6, 0));
    // The last token's links in layer 1 once more, as tubes whose thickness is the share each token
    // gets ("the thicker the line, the more it is consulted"), and the curves the values travel along.
    const lastCurves = [];
    const thick = (() => {
      const pos = [];
      const idx = [];
      const ranges = [];
      let vb = 0;
      for (let i = 0; i < NT - 1; i++) {
        const p = arcEnds(0, NT - 1, i, 0);
        const curve = new T.QuadraticBezierCurve3(p[0], p[1], p[2]);
        lastCurves.push(curve);
        const tube = new T.TubeGeometry(curve, 24, 0.012 + 0.095 * W1[NT - 1][i], 8, false);
        const pa = tube.attributes.position.array;
        for (let k = 0; k < pa.length; k++) pos.push(pa[k]);
        const ia = tube.index.array;
        for (let k = 0; k < ia.length; k++) idx.push(ia[k] + vb);
        const nv = pa.length / 3;
        ranges.push({ i: i, start: vb, count: nv, last: -1 });
        vb += nv;
        tube.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      const col = new Float32Array(vb * 3);
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      geo.setIndex(idx);
      const mesh = new T.Mesh(geo, reg(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), 'arcs0'));
      mesh.frustumCulled = false;
      mesh.visible = false;
      scene.add(mesh);
      return { mesh: mesh, col: col, ranges: ranges, base: new T.Color(HEADS[0].color) };
    })();
    for (let i = 0; i < NT - 1; i++) anc('a7_' + i, arcApex(0, NT - 1, i, 0));
    // The upper layer's link from ‘는’ to ‘도쿄’ along which "일본" travels, drawn in that colour.
    const recallCurve = (() => { const p = arcEnds(2, NT - 1, 6, 0); return new T.QuadraticBezierCurve3(p[0], p[1], p[2]); })();
    const recallMat = glow('recall', 0xffd36e, 0.95);
    const recallMesh = new T.Mesh(new T.TubeGeometry(recallCurve, 24, 0.05, 8, false), recallMat);
    recallMesh.visible = false;
    scene.add(recallMesh);
    anc('recall', recallCurve.getPoint(0.5));
    // packets travelling along those links toward the last token: values in layer 1, "일본" up top
    const flowMesh = new T.InstancedMesh(new T.SphereGeometry(0.05, 12, 8), basic('flow'), (NT - 1) * 3);
    flowMesh.frustumCulled = false;
    flowMesh.visible = false;
    blackAll(flowMesh, (NT - 1) * 3);
    scene.add(flowMesh);
    // the heads of layer 1: at the apex of each head's strongest link from ‘는’, and at the left end of its
    // plane, raised by the plane's depth so that seen from above the four names stand one over another
    // (front plane lowest, so they read 1 to 4 from the bottom up) instead of on top of each other; one
    // step is a label's height at 1024 px
    const HEAD_UP = [0, 0.3, 0.6, 0.9];
    HEADS.forEach((hd, h) => {
      let best = 0;
      const w = h === 0 ? W1[NT - 1] : WH[h][NT - 1];
      w.forEach((x, i) => { if (i < NT - 1 && x > w[best]) best = i; });
      anc('head' + h, arcApex(0, NT - 1, best, HZ[h]));
      anc('headL' + h, V(colX(0) - 0.35, yArc(0) + 0.1 + HEAD_UP[h], HZ[h]));
    });
    // Attention weight of a pair. Layer 1's head 1 is the one the tour works through (SC1); generated
    // columns get a simple pattern of their own.
    const genW = (h, j, i) => {
      const raw = [];
      for (let k = 0; k <= j; k++) raw.push((k === j - 1 ? 2.2 : 0) + (k === 0 ? 1.0 : 0) + (k === 6 ? 1.2 : 0) + 1.2 * hash(j, k, h + 3));
      return softmax(raw)[i];
    };
    const attW = (b, h, j, i) => {
      if (j < NT) return b === 0 && h === 0 ? W1[j][i] : WH[h][j][i];
      return genW(h, j, i);
    };

    // ---------- 6. output layer, the next token's bars, and the training read-outs ----------
    const stripeTex = (() => {
      const n = 256;
      const data = new Uint8Array(n * 4 * 4);
      for (let x = 0; x < n; x++) {
        const v = 40 + Math.round(70 * hash(x, 5, 9));
        for (let y = 0; y < 4; y++) {
          const i = (y * n + x) * 4;
          data[i] = v; data[i + 1] = v - 4; data[i + 2] = v + 30; data[i + 3] = 255;
        }
      }
      const t = new T.DataTexture(data, n, 4, T.RGBAFormat);
      t.encoding = T.sRGBEncoding;
      t.magFilter = T.NearestFilter;
      t.needsUpdate = true;
      return t;
    })();
    const slabGrp = new T.Group();
    const slabSide = solid('unemb', 0x2a2f3b);
    const slabTop = solid('unemb', 0xffffff, { map: stripeTex, roughness: 0.45 });
    slabGrp.add(new T.Mesh(new T.BoxGeometry(W0, 0.14, 1.4), [slabSide, slabSide, slabTop, slabSide, slabTop, slabSide]));
    slabGrp.position.set(0, SLAB_Y, 0);
    scene.add(slabGrp);
    widen.push(slabGrp);
    anc('unembL', V(colX(0) - 0.55, SLAB_Y, 0.7));
    anc('unemb7', V(colX(NT - 1), SLAB_Y + 0.07, 0.5));
    const riserMat = glow('logits', 0xb7adff, 0.8);
    const riser = new T.Mesh(new T.BoxGeometry(0.06, 1, 0.06), riserMat);
    scene.add(riser);
    const barGeo = new T.BoxGeometry(0.46, 1, 0.46);
    const bars = [];
    for (let k = 0; k < 5; k++) {
      // one material per bar, so that the bar a draw lands on can light up on its own
      const mat = solid('logits', k === 0 ? 0xa99bff : 0x6a63a8, { emissive: k === 0 ? 0x6d5fd6 : 0x34305e, emissiveIntensity: k === 0 ? 0.55 : 0.45 });
      mat.userData.e0 = mat.emissiveIntensity;
      const m = new T.Mesh(barGeo, mat);
      m.position.set(barX(k), BAR_Y, 0);
      scene.add(m);
      bars.push(m);
      anc('bar' + k, V(0, 0.5, 0), m);
    }
    const BAR0 = new T.Color(0xa99bff);
    const BAR0E = new T.Color(0x6d5fd6);
    const GOLD = new T.Color('#FFD36E');
    const GOLDE = new T.Color('#8a6420');
    const tailMesh = new T.InstancedMesh(new T.BoxGeometry(0.05, 1, 0.05), solid('tail', 0x5d57a6, { emissive: 0x2c2858, emissiveIntensity: 0.5 }), TAILN);
    tailMesh.frustumCulled = false;
    scene.add(tailMesh);
    anc('tailMid', V(tailX(TAILN / 2), BAR_Y + 0.3, 0));
    // the marker that drops onto the bar of the token a draw picked
    const pickCone = new T.Mesh(new T.ConeGeometry(0.17, 0.32, 4), basic('logits', { color: 0xffffff }));
    pickCone.rotation.x = Math.PI;
    pickCone.visible = false;
    scene.add(pickCone);
    const tgts = [];
    const lossBars = [];
    const lossMat = solid('train', 0xff8a5c, { emissive: 0x803a20, emissiveIntensity: 0.5 });
    const tgtSide = solid('train', 0x1a1f29);
    for (let c = 0; c < NT; c++) {
      const front = basic('train', { map: tileTex(TGT[c], '정답', '#E6BC6A') });
      const t = new T.Mesh(tileGeo, [tgtSide, tgtSide, tgtSide, tgtSide, front, tgtSide]);
      t.position.set(colX(c), TGT_Y, 0);
      t.visible = false;
      scene.add(t);
      tgts.push(t);
      anc('tgt' + c, V(0, 0.25, 0.06), t);
      const lb = new T.Mesh(barGeo, lossMat);
      lb.scale.set(0.8, 1, 0.8);
      lb.visible = false;
      scene.add(lb);
      lossBars.push(lb);
      anc('loss' + c, V(0, 0.5, 0), lb);
    }

    // forward (violet) and backward (orange) sweeps
    const waveMat = glow('wave', 0xb7adff, 0.2);
    const wave = new T.Mesh(new T.BoxGeometry(1, 0.02, 2.0), waveMat);
    const bwaveMat = glow('bwave', 0xff8a5c, 0.42);
    const bwave = new T.Mesh(new T.BoxGeometry(1, 0.02, 2.0), bwaveMat);
    scene.add(wave, bwave);

    // ---------- pick regions (invisible; a click opens the part's chapter) and the hover outline ----------
    // Each region is one part of the model, and the parts follow one another from the bottom up as the
    // chapters do. A region given a condition only counts while that holds (the read-outs of training take
    // the place of the output bars while they are shown).
    const TOWER_W = W0 + 0.2;
    proxy('tokens', 0, (Y_TEXT + Y_TOK) / 2, 0, TOWER_W, 1.7, 1.0);
    proxy('embed', EMB_X, (rowY(0) + rowY(NR - 1)) / 2, 0, VW + 0.36, 3.95, 0.6);
    proxy('embed', 0, LV[0], 0, TOWER_W, 0.3, 0.6);
    proxy('attn', 0, (LV[0] + 0.15 + LV[1] - 0.15) / 2, SLAB_Z, TOWER_W, HH - 0.3, SLAB_D + 0.1);
    proxy('stream', 0, LV[1], 0, TOWER_W, 0.3, 0.6);
    proxy('mlp', 0, yM(0), 0, TOWER_W, HH - 0.3, 1.0);
    proxy('stream', 0, LV[2], 0, TOWER_W, 0.3, 0.6);
    proxy('depth', 0, (LV[2] + 0.15 + TOP + 0.15) / 2, SLAB_Z, TOWER_W, TOP - LV[2], SLAB_D + 0.1);
    // the output layer, the bars and the rest of the vocabulary, up to the top of the tallest bar
    const OUT_B = SLAB_Y - 0.25;
    const OUT_T = BAR_Y + 2.35;
    proxy('logits', 0, (OUT_B + OUT_T) / 2, 0, TOWER_W, OUT_T - OUT_B, 1.5, () => !(S.trainOn > 0));
    proxy('train', 0, (OUT_B + OUT_T) / 2, 0, TOWER_W, OUT_T - OUT_B, 1.5, () => S.trainOn > 0);
    proxy('generate', colX(NT + 1), Y_TOK, 0, 3 * SP + 0.1, 1.0, 1.0);
