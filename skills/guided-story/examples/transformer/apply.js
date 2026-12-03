    // ---------- apply S to the meshes ----------
    // A vector cell is brighter the larger its number: dark slate, violet, pale lavender. Where a vector
    // holds the "일본" information, its cells turn gold by that much (their brightness still follows
    // their numbers).
    const cLO = new T.Color('#232838');
    const cMD = new T.Color('#6A5FC4');
    const cHI = new T.Color('#EDE9FF');
    const cOFF = new T.Color('#14171D');
    // the MLPs orange (a neuron dim brown at rest, bright orange when it fires), so that the gold of the
    // "일본" information stands apart from them
    const cN0 = new T.Color('#5C3518');
    const cN1 = new T.Color('#FFB46E');
    const cHi = new T.Color('#C9C0FF');
    const cGLD = new T.Color('#FFD36E');
    const cFILL = new T.Color('#331A09');
    const cEDGE = new T.Color('#F2A65A').multiplyScalar(0.42);
    const cWIRE = new T.Color('#FFB46E').multiplyScalar(0.5);
    const cWGLD = new T.Color('#FFD36E').multiplyScalar(0.8);
    const cGAP = new T.Color('#7A8090');
    const cVAL = new T.Color('#7FE0B0');
    const vS = new T.Vector3();
    const tmpC2 = new T.Color();
    const setCol = (arr, i, col) => { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; };
    const ramp = (out, v) => {
      const t = clamp((v + 1) / 2, 0, 1);
      return t < 0.5 ? out.copy(cLO).lerp(cMD, t * 2) : out.copy(cMD).lerp(cHI, (t - 0.5) * 2);
    };
    // the slabs and the output layer span the columns shown (8 for the prompt, up to 11 while writing)
    const setWidth = (obj, cols) => {
      const w = (cols - 1) * SP + 1.1;
      obj.scale.x = w / W0;
      obj.position.x = (colX(0) + colX(cols - 1)) / 2;
    };
    const goldAt = (c, l) => (S.goldOf ? jpAt(c, l) * S.goldOf(c, l) : 0);
    // The rest of the vocabulary: its scores lie under the five drawn bars and fall off toward the bulk of
    // the tokens (as tall as the scores, like the five), and as probabilities its tens of thousands of
    // tokens share 13 %, so that each bar all but disappears.
    const TAIL_S = [];
    const TAIL_P = [];
    for (let k = 0; k < TAILN; k++) {
      TAIL_S.push(SCORE_H * (14.2 - 9.2 * Math.pow(k / (TAILN - 1), 0.55) * (0.92 + 0.08 * hash(k, 3, 11))));
      TAIL_P.push(0.006 + 0.01 * (1 - k / TAILN));
    }
    // what each MLP's outline and wires were last written with (they change only when that does)
    const uLast = new Float32Array(NU).fill(-1);
    const wireLast = new Float32Array(NU * WPU).fill(-1);
    const aNow = new Float32Array(NN);
    let placedMid = null;
    const flyFrom = V(0, 0, 0);
    const flyTo = V(0, 0, 0);
    let plusSig = '';
    function apply(dt, all) {
      const n = S.n;
      const midOn = S.midPod > 0.01;
      if (n !== placedN || midOn !== placedMid) {
        placeVecs(n);
        placedMid = midOn;
        for (let c = 0; c < NC; c++) {
          for (let k = 0; k < 3; k++) {
            mtx.makeTranslation(colX(c), LV[4] + GAP * (k + 1) / 4, 0);
            // in 도쿄's lane the middle layer's MLP takes the dots' place while it is shown
            gapDots.setMatrixAt(c * 3 + k, c < n && !(midOn && c === 6) ? mtx : ZERO_M);
          }
        }
        gapDots.instanceMatrix.needsUpdate = true;
        for (let u = 0; u < NU; u++) {
          const q = mlpU[u];
          const on = u === MID_U ? midOn : q[1] < n;
          mtx.makeScale(1, uTop(u) - uBot(u), 1).setPosition(colX(q[1]), uMid(u), 0);
          mlpFill.setMatrixAt(u, on ? mtx : ZERO_M);
          for (let k = 0; k < NN; k++) {
            mtx.makeTranslation(nX(q[1], k), nY(u), 0);
            nMesh.setMatrixAt(u * NN + k, on ? mtx : ZERO_M);
          }
        }
        mlpFill.instanceMatrix.needsUpdate = true;
        nMesh.instanceMatrix.needsUpdate = true;
        plusSig = '';
      }
      // the + under the vectors a layer adds to: all columns, or one; every level, or the one the beat is about
      const pSig = n + '|' + S.plusCol + '|' + S.plusLv + '|' + (S.plus > 0 ? 1 : 0);
      if (pSig !== plusSig) {
        plusSig = pSig;
        for (let c = 0; c < NC; c++) {
          for (let l = 1; l < 10; l++) {
            const on = S.plus > 0 && c < n && (S.plusCol < 0 || S.plusCol === c) && (S.plusLv < 0 || S.plusLv === l);
            if (on) mtx.makeTranslation(colX(c), plusY(l), 0.03);
            plusH.setMatrixAt(c * 9 + l - 1, on ? mtx : ZERO_M);
            plusV.setMatrixAt(c * 9 + l - 1, on ? mtx : ZERO_M);
          }
        }
        plusH.instanceMatrix.needsUpdate = true;
        plusV.instanceMatrix.needsUpdate = true;
      }
      plusMat.userData.k = Math.max(0.001, S.plus);
      // tiles, the sentence and the blank after it
      for (let c = 0; c < NC; c++) {
        const t = tiles[c];
        const on = S.tileOn[c];
        const flying = c === S.flyTile;
        t.visible = on > 0.01 || flying;
        tileFront[c].userData.k = S.tileK[c];
        if (flying) {
          const p = ease(S.flyP);
          flyFrom.set(barX(0), BAR_Y + S.barH[0] + 0.4, 0);
          flyTo.set(colX(c), Y_TOK, 0);
          t.position.lerpVectors(flyFrom, flyTo, p);
          t.position.x += Math.sin(p * Math.PI) * 1.6;
          t.scale.setScalar(1);
        } else {
          t.position.set(colX(c), S.tileY[c], 0);
          t.scale.setScalar((0.55 + 0.45 * on) * (c === S.tileHi ? 1.12 : 1) * S.tileS[c]);
        }
      }
      textMat.userData.k = S.textK;
      askTile.visible = S.askOn > 0;
      if (askTile.visible) askTile.scale.setScalar(1 + 0.04 * Math.sin(g.time * 3));
      // the embedding table's rows (the one being read out lights) and the rows in flight
      const eA = embCells.instanceColor.array;
      for (let r = 0; r < NR; r++) {
        const hi = S.rowHi[r];
        for (let d = 0; d < D; d++) {
          tmpC.copy(embBase[r * D + d]);
          if (hi > 0) tmpC.lerp(cHi, hi);
          setCol(eA, r * D + d, tmpC);
        }
      }
      embCells.instanceColor.needsUpdate = true;
      for (let c = 0; c < NT; c++) {
        const m = flyRows[c];
        const p = S.fly[c];
        m.visible = p >= 0;
        if (p >= 0) {
          const e = ease(p);
          m.position.set(lerp(EMB_X, colX(c), e), lerp(rowY(ROW_OF[c]), LV[0], e) + Math.sin(e * Math.PI) * 0.6, 0);
        }
      }
      // vector cells
      const wv = S.wave;
      const hA = h0Mesh.instanceColor.array;
      const vA = vecMesh.instanceColor.array;
      for (let c = 0; c < n; c++) {
        for (let l = 0; l < 10; l++) {
          const lit = S.lit[c * 10 + l];
          let k = S.colK[c];
          if (wv.on && c >= wv.c0 && c <= wv.c1) k *= 1 + 0.9 * wv.on * Math.exp(-((wv.f - l) * (wv.f - l)) / 0.12);
          if (S.glow) k *= 1 + S.glow(c, l);
          const gold = Math.min(1, goldAt(c, l) * 1.15);
          for (let d = 0; d < D; d++) {
            const v = val(c, l, d);
            ramp(tmpC, v);
            if (gold > 0.001) {
              tmpC2.copy(cGLD).multiplyScalar(0.3 + 0.7 * clamp((v + 1) / 2, 0, 1));
              tmpC.lerp(tmpC2, gold);
            }
            tmpC.lerp(cOFF, 1 - lit).multiplyScalar(k);
            if (l === 0) setCol(hA, c * D + d, tmpC);
            else setCol(vA, ((l - 1) * NC + c) * D + d, tmpC);
          }
        }
      }
      h0Mesh.instanceColor.needsUpdate = true;
      vecMesh.instanceColor.needsUpdate = true;
      lanes.forEach((m, c) => {
        m.visible = c < n;
        m.material.userData.k = S.laneK[c];
      });
      // light rising along the lanes
      const gA = glintMesh.instanceColor.array;
      for (let c = 0; c < NC; c++) {
        for (let q = 0; q < NGL; q++) {
          const i = c * NGL + q;
          const on = S.glint > 0 && c < n && (S.glintCol < 0 || S.glintCol === c);
          if (!on) {
            glintMesh.setMatrixAt(i, ZERO_M);
            gA[i * 3] = 0; gA[i * 3 + 1] = 0; gA[i * 3 + 2] = 0;
            continue;
          }
          const u = (g.time * 0.3 + q / NGL + c * 0.137) % 1;
          mtx.makeTranslation(colX(c), lerp(LV[0], TOP, u), -0.03);
          glintMesh.setMatrixAt(i, mtx);
          const a = S.glint * Math.sin(Math.PI * u) * 0.85;
          gA[i * 3] = 0.82 * a; gA[i * 3 + 1] = 0.78 * a; gA[i * 3 + 2] = a;
        }
      }
      glintMesh.instanceMatrix.needsUpdate = true;
      glintMesh.instanceColor.needsUpdate = true;
      // the layers that are not drawn; in 도쿄's lane the gold rises through them
      const dA = gapDots.instanceColor.array;
      for (let c = 0; c < NC; c++) {
        for (let k = 0; k < 3; k++) {
          tmpC.copy(cGAP);
          if (c === 6 && S.goldOf) {
            const gk = clamp(S.goldOf(6, 4 + (k + 1) / 4), 0, 1);
            if (gk > 0) tmpC.lerp(cGLD, gk).multiplyScalar(1 + 0.4 * gk);
          }
          setCol(dA, c * 3 + k, tmpC);
        }
      }
      gapDots.instanceColor.needsUpdate = true;
      // the attention slabs and the output layer: brightness per layer, width by the columns shown
      slabs.forEach((s, b) => {
        s.fill.userData.k = S.slabK[b];
        s.edge.userData.k = Math.min(2.2, S.slabK[b]);
      });
      g.fc += (S.frameCols - g.fc) * Math.min(1, dt * 5);
      widen.forEach((w) => setWidth(w, g.fc));
      // The MLPs, and the middle layer's one of the recall path: a box as present as the beat makes it
      // (podFn, or midPod), its neurons as bright as they fire (actFn), and the wires faint at rest. While
      // values flow in (inFn) the wires into the neurons that fire light up, as bright as the values they
      // carry; while results flow out (outFn) the wires out of them do, as bright as their neuron fires.
      // Lighting only those keeps a box from turning into a tangle: what shows is which values made which
      // neurons fire. A wire is a little brighter at its neuron end, so that its direction shows.
      const boxA = mlpFill.instanceColor.array;
      const nA = nMesh.instanceColor.array;
      const gOut = S.goldOf ? clamp(S.goldOf(6, 4.5), 0, 1) : 0;
      let eDirty = false;
      let wDirty = false;
      // A wire is a pixel wide however far away the camera is, so the smaller a box is on screen, the more
      // of its wires overlap, and added light turns a far box into a white star (a phone's whole-model views).
      // Its wires dim with its size on screen, which keeps a box's glow the same at any distance; at the
      // size of the MLP step's row and closer they are as set.
      const wireF = clamp(MLP_W * g.vh / (UNIT * camS.r) / 60, 0.15, 1);
      const wire = (i, br0, col, k0, k1, force) => {
        const br = br0 * wireF;
        const last = wireLast[i];
        // a change too small to see is skipped, but a wire going dark is always written: on a phone a
        // generated lane's faint wires were skipped on their way to 0, and 72 of them overlapping left a web
        // lit beside the model after the lane was gone
        if (!force && Math.abs(br - last) < 0.002 && (br > 0 || last === 0)) return;
        wireLast[i] = br;
        wDirty = true;
        const o = i * 6;
        wireCol[o] = col.r * br * k0; wireCol[o + 1] = col.g * br * k0; wireCol[o + 2] = col.b * br * k0;
        wireCol[o + 3] = col.r * br * k1; wireCol[o + 4] = col.g * br * k1; wireCol[o + 5] = col.b * br * k1;
      };
      for (let u = 0; u < NU; u++) {
        const q = mlpU[u];
        const b = q[0];
        const c = q[1];
        const on = u === MID_U ? midOn : c < n;
        const k = on ? Math.max(0, u === MID_U ? S.midPod : (S.podFn ? S.podFn(b, c) : 0.22)) : 0;
        const kk = Math.min(1, k);
        // the fill fades faster than the outline, so that a box at rest is an outline rather than a panel
        tmpC.copy(cFILL).multiplyScalar(Math.pow(k, 1.6));
        setCol(boxA, u, tmpC);
        if (Math.abs(k - uLast[u]) > 0.003 || (k === 0 && uLast[u] !== 0)) {
          uLast[u] = k;
          eDirty = true;
          tmpC.copy(cEDGE).multiplyScalar(k);
          for (let v = 0; v < EV; v++) setCol(edgeCol, u * EV + v, tmpC);
        }
        for (let m = 0; m < NN; m++) {
          const a = on ? clamp(S.actFn(b, c, m), 0, 1.6) : 0;
          aNow[m] = a;
          tmpC.copy(cN0).multiplyScalar(kk).lerp(cN1, Math.min(1, a)).multiplyScalar(Math.max(1, a));
          setCol(nA, u * NN + m, tmpC);
          tmpC.copy(cN1).multiplyScalar(0.6 * sstep(0.2, 0.9, a));
          setCol(haloCol, u * NN + m, tmpC);
        }
        const fin = on && S.inFn ? S.inFn(b, c) : 0;
        const fout = on && S.outFn ? S.outFn(b, c) : 0;
        const i0 = u * WPU;
        const act0 = ACT[u];
        const wW = WIRE_W[b];
        for (let i = 0; i < NN * NWIRE; i++) {
          // (dozens of faint lines add up on screen: the wires of a neuron that stays dark must stay
          // nearly dark, or from afar a box turns into an even glow that hides which ones fired)
          // (S.oneN: only that neuron's wires carry what flows in)
          const fires = S.oneN >= 0 ? (Math.floor(i / NWIRE) === S.oneN ? 1 : 0) : (act0[Math.floor(i / NWIRE)] > 0 ? 1 : 0.04);
          wire(i0 + i, on ? 0.03 * kk + fin * fires * wireVal[i0 + i] + 0.1 * S.wireK * wW[i] : 0, cWIRE, 0.55, 1);
        }
        // the middle layer's MLP puts out the gold: its wires out change colour, not only brightness
        const mid = u === MID_U;
        const oc = mid && gOut > 0 ? tmpC2.copy(cWIRE).lerp(cWGLD, gOut) : cWIRE;
        for (let m = 0; m < NN; m++) wire(i0 + NN * NWIRE + m, on ? 0.025 * kk + fout * aNow[m] + 0.08 * S.wireK * wW[NN * NWIRE + m] : 0, oc, 1, 0.6, mid);
      }
      mlpFill.instanceColor.needsUpdate = true;
      nMesh.instanceColor.needsUpdate = true;
      haloGeo.attributes.color.needsUpdate = true;
      if (eDirty) edgeGeo.attributes.color.needsUpdate = true;
      if (wDirty) wireGeo.attributes.color.needsUpdate = true;
      // Q·K·V cells (a brightness of 0 leaves a cell out). While S.rot is on, each token's query and key
      // turn about their middle by an angle that grows with the token's position, as the rotary position
      // encoding turns them; the values never turn.
      qkvMesh.forEach((m, b) => {
        const on = S.qkv[b];
        m.visible = on > 0.01;
        if (!m.visible) return;
        const ca = m.instanceColor.array;
        for (let c = 0; c < NC; c++) {
          const gr = c < n ? S.qgrow[b * NC + c] : 0;
          const y0 = lerp(LV[BL[b][0]], yQ(b), gr);
          for (let k = 0; k < 3; k++) {
            const a = k < 2 ? S.rot * c * ROPE_STEP : 0;
            const x0 = colX(c) + (k - 1) * QX;
            for (let q = 0; q < 4; q++) {
              const i = (c * 3 + k) * 4 + q;
              const hi = S.qkvHi ? S.qkvHi(b, c, k, q) : 1;
              const off = (q - 1.5) * QP;
              if (gr <= 0.001 || hi <= 0) m.setMatrixAt(i, ZERO_M);
              else {
                if (a) mtx.makeRotationZ(a).scale(vS.set(gr, gr, gr)).setPosition(x0 + Math.cos(a) * off, y0 + Math.sin(a) * off, 0.02);
                else mtx.makeScale(gr, gr, gr).setPosition(x0 + off, y0, 0.02);
                m.setMatrixAt(i, mtx);
              }
              tmpC.copy(QKVC[k]).multiplyScalar((0.45 + 0.55 * hash(c, k * 4 + q, b)) * on * Math.max(0, hi));
              setCol(ca, i, tmpC);
            }
          }
        }
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      });
      // Attention links. Unless the beat says otherwise only the main head's links from the last token
      // are drawn: the links of every head and token at once would be a tangle.
      const arcW = S.arcFn || ((b, h, j, i) => (h === 0 && j === n - 1 ? attW(b, h, j, i) * 1.15 : 0));
      arcSets.forEach((set) => {
        const on = S.arcOn[set.b];
        set.mesh.visible = on > 0.001;
        if (!set.mesh.visible) return;
        let dirty = false;
        set.ranges.forEach((r) => {
          let w = r.j < n ? arcW(set.b, set.h, r.j, r.i) : 0;
          // brightness ~ sqrt(weight): a 0.04 link still shows, and 0.6 still clearly outshines it
          w = Math.min(1.25, Math.sqrt(Math.max(0, w))) * on;
          if (Math.abs(w - r.last) < 0.004) return;
          r.last = w;
          dirty = true;
          const cr = set.base.r * w;
          const cg = set.base.g * w;
          const cb = set.base.b * w;
          for (let v = r.start; v < r.start + r.count; v++) {
            set.col[v * 3] = cr; set.col[v * 3 + 1] = cg; set.col[v * 3 + 2] = cb;
          }
        });
        if (dirty) set.mesh.geometry.attributes.color.needsUpdate = true;
      });
      headPlanes.forEach((m, h) => {
        m.visible = S.headsOn > 0.01;
        m.material.userData.k = S.headsOn * (h === S.head ? 1.6 : 0.5);
        m.userData.edge.material.userData.k = S.headsOn * (h === S.head ? 1.5 : 0.45);
      });
      // the last token's links in layer 1 as tubes whose thickness is the share
      thick.mesh.visible = !!S.thick && S.arcOn[0] > 0.001;
      if (thick.mesh.visible) {
        let dirty = false;
        thick.ranges.forEach((r) => {
          const w = clamp(S.thick(r.i), 0, 1.2);
          if (Math.abs(w - r.last) < 0.004) return;
          r.last = w;
          dirty = true;
          for (let v = r.start; v < r.start + r.count; v++) {
            thick.col[v * 3] = thick.base.r * w; thick.col[v * 3 + 1] = thick.base.g * w; thick.col[v * 3 + 2] = thick.base.b * w;
          }
        });
        if (dirty) thick.mesh.geometry.attributes.color.needsUpdate = true;
      }
      // What travels to ‘는’: the values along layer 1's links (green), or the "일본" information along
      // the upper layer's link from 도쿄 (gold).
      flowMesh.visible = S.flow > 0;
      if (flowMesh.visible) {
        const fA = flowMesh.instanceColor.array;
        for (let i = 0; i < NT - 1; i++) {
          for (let q = 0; q < 3; q++) {
            const idx = i * 3 + q;
            if (S.flowSet === 1 && i > 0) {
              flowMesh.setMatrixAt(idx, ZERO_M);
              continue;
            }
            const u = (g.st * (S.flowSet === 1 ? 0.5 : 0.42) + q / 3 + i * 0.13) % 1;
            (S.flowSet === 1 ? recallCurve : lastCurves[i]).getPoint(1 - u, tmpV);
            const s = (S.flowSet === 1 ? 1.5 : 0.55 + 2.1 * Math.sqrt(W1[NT - 1][i])) * Math.sin(Math.PI * u);
            mtx.makeScale(s, s, s).setPosition(tmpV.x, tmpV.y, tmpV.z + 0.02);
            flowMesh.setMatrixAt(idx, mtx);
            setCol(fA, idx, S.flowSet === 1 ? cGLD : cVAL);
          }
        }
        flowMesh.instanceMatrix.needsUpdate = true;
        flowMesh.instanceColor.needsUpdate = true;
      }
      recallMesh.visible = S.recall > 0.01;
      recallMat.userData.k = S.recall;
      // the bars above the output layer (‘일본’ in gold where the vector it comes from carries the
      // gold), the rest of the vocabulary beside them, and the marker of the token a draw picked; a bar
      // with no height yet is not drawn (it would show as a flat plate)
      const g0 = S.goldOf && S.dist[0][0] === '일본' ? 1 : 0;
      bars.forEach((m, k) => {
        const h = Math.max(0.002, S.barH[k] || 0);
        m.visible = S.logitsOn > 0 && h > 0.004;
        m.scale.y = h;
        m.position.y = BAR_Y + h / 2;
        // a candidate a cut leaves out fades to a ghost of the probability it had
        m.material.userData.k = k < S.keep ? 1 : 1 - 0.8 * S.cutT;
        m.material.emissiveIntensity = m.material.userData.e0 + (k === S.pick ? 1.1 * Math.exp(-S.pickT * 1.2) + 0.25 : 0);
        if (k === 0) {
          m.material.color.copy(BAR0).lerp(GOLD, g0);
          m.material.emissive.copy(BAR0E).lerp(GOLDE, g0);
        }
      });
      tailMesh.visible = S.logitsOn > 0 && S.tail > 0 && S.grow > 0.01 && S.dist === CAND;
      if (tailMesh.visible) {
        for (let k = 0; k < TAILN; k++) {
          const h = Math.max(0.002, lerp(TAIL_S[k], TAIL_P[k], S.soft) * S.grow * S.tail);
          mtx.makeScale(1, h, 1).setPosition(tailX(k), BAR_Y + h / 2, 0);
          tailMesh.setMatrixAt(k, mtx);
        }
        tailMesh.instanceMatrix.needsUpdate = true;
      }
      pickCone.visible = S.logitsOn > 0 && S.pick >= 0;
      if (pickCone.visible) {
        const drop = 1 - Math.min(1, S.pickT / 0.25);
        pickCone.position.set(barX(S.pick), BAR_Y + (S.barH[S.pick] || 0) + 0.3 + drop * 0.6, 0);
        pickCone.rotation.y = g.time * 1.5;
      }
      riserMat.userData.k = S.riser;
      riser.visible = S.riser > 0.01;
      riser.scale.y = SLAB_Y - TOP - 0.1;
      riser.position.set(colX(n - 1), (TOP + SLAB_Y) / 2, 0);
      // training read-outs
      tgts.forEach((t, c) => {
        t.visible = S.trainOn > 0;
        t.scale.setScalar(c === S.tgtHi ? 1.15 : 1);
      });
      lossBars.forEach((m, c) => {
        const h = 0.13 * lossAt(c, S.trainP);
        m.visible = S.trainOn > 0 && S.lossOn > 0;
        m.scale.y = h;
        m.position.set(colX(c), LOSS_Y + h / 2, 0);
      });
      // sweeps
      wave.visible = wv.on > 0;
      if (wave.visible) {
        const x0 = colX(wv.c0) - 0.55;
        const x1 = colX(wv.c1) + 0.55;
        wave.scale.x = x1 - x0;
        wave.position.set((x0 + x1) / 2, levelY(wv.f), 0);
        waveMat.userData.k = wv.on;
      }
      bwave.visible = S.bwave.on > 0;
      if (bwave.visible) {
        bwave.scale.x = W0;
        bwave.position.set(0, levelY(S.bwave.f), 0);
      }
    }
