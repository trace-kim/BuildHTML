
    // ---------- the bench: 50 nm of single elements in the EUV light ----------
    // A row of films of the same thickness, each in a column of EUV light; below a film the column is as
    // bright as the share of light the film lets through (MATS.bench, from the CXRO tables). The film itself is
    // drawn much thicker than 50 nm.
    const BENCH = MATS.bench;
    const TILE = 1.15;
    const TGAP = 1.62;
    const TY = 1.5;
    const tileX = (k) => BEN.x + (k - (BENCH.length - 1) / 2) * TGAP;
    const benchBase = new T.BoxGeometry(BENCH.length * TGAP + 0.6, 0.12, 2.2);
    mesh(benchBase, solid('bench', 0x1b2029, { roughness: 0.8 }), BEN.x, TY - 1.9, BEN.z);
    edges(benchBase, lineMat('bench', 0x3a4252, 0.7), BEN.x, TY - 1.9, BEN.z);
    const tileGeo = new T.BoxGeometry(TILE, 0.05, TILE);
    const tileMats = [];
    const benchCols = [];
    const colGeo = (h0, h1, w, bright, c) => {
      c = c || cEuv;
      // a square column of light from y = h1 (top) down to y = h0, w across, bright(f) from the top (0)
      const n = 16;
      const pos = [];
      const col = [];
      const idx = [];
      const faces = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]];
      faces.forEach((fc) => {
        const base = pos.length / 3;
        for (let i = 0; i <= n; i++) {
          const f = i / n;
          const y = h1 + (h0 - h1) * f;
          const br = bright(f);
          fc.forEach((q) => {
            pos.push(q[0] * w / 2, y, q[1] * w / 2);
            col.push(c.r * br, c.g * br, c.b * br);
          });
          if (i < n) {
            const k = base + i * 2;
            idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
          }
        }
      });
      const gm = new T.BufferGeometry();
      gm.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      gm.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      gm.setIndex(idx);
      return gm;
    };
    // each film's column has a material of its own, so that the films a beat is not about can be dimmed
    const benchColMats = [];
    BENCH.forEach((b, k) => {
      const benchBeamMat = beamMat('bench', 0.5);
      benchColMats.push(benchBeamMat);
      const m = solid('bench', b.col, { roughness: 0.35, metalness: b.metal ? 0.7 : 0.2 });
      tileMats.push(m);
      mesh(tileGeo, m, tileX(k), TY, BEN.z);
      // above the film: full light; below it: the share it lets through
      const top = mesh(colGeo(TY, TY + 3.2, 0.78, (f) => 0.15 + 0.85 * sstep(0, 0.25, f)), benchBeamMat, tileX(k), 0, BEN.z);
      const bot = mesh(colGeo(TY - 1.8, TY, 0.78, (f) => b.T * (1 - sstep(0.6, 1, f))), benchBeamMat, tileX(k), 0, BEN.z);
      benchCols.push([top, bot]);
    });
    // the frame of a lit film (the one a beat is about)
    const tileRingMat = lineMat('bench', 0xd6d0ff, 0.95);
    const tileRing = staticLine([V(-0.66, 0, -0.66), V(0.66, 0, -0.66), V(0.66, 0, 0.66), V(-0.66, 0, 0.66)], tileRingMat, null, true);
    tileRing.position.set(tileX(0), TY + 0.04, BEN.z);

    // ---------- magnified samples (callouts) ----------
    // A sample floats above its station, tied to a ring on the membrane by dashed lines: the membrane, magnified.
    // Its thickness is drawn on a scale of its own (the layers' thicknesses in proportion to each other).
    // (callout() is the kit's: a ring on the model and dashed lines up to the corners of the sample)
    // the metal silicide membrane: its layers as slabs, thickness in proportion (MATS.mesi.stack)
    const MSB = V(EUV.x - 4.2, 5.4, EUV.z - 1.6);
    const MSW = 3.4;
    const MSH = 1.25;
    const stack = MATS.mesi.stack;
    const nmTot = stack.reduce((s, l) => s + l[1], 0);
    const msLayers = [];
    let yAcc = MSB.y - MSH / 2;
    stack.forEach((l, i) => {
      const h = MSH * l[1] / nmTot;
      const m = solid('mesi', l[2], { roughness: 0.3, metalness: l[3] || 0.2, emissive: 0x000000 });
      const gm = new T.BoxGeometry(MSW, h, MSW);
      const ms = mesh(gm, m, MSB.x, yAcc + h / 2, MSB.z);
      const e = edges(gm, lineMat('mesi', 0x9aa3b5, 0.55), MSB.x, yAcc + h / 2, MSB.z);
      msLayers.push({ m: ms, e: e, mat: m, y: yAcc + h / 2, h: h, i: i });
      yAcc += h;
    });
    callout('zoomM', V(EUV.x - 2.6, EMY + 0.01, EUV.z + 0.6), MSB, MSW, MSH);
    // the EUV light through the sample: full above, T below
    const msBeamMat = beamMat('mesi', 0.55);
    mesh(colGeo(MSB.y + MSH / 2, MSB.y + MSH / 2 + 2.4, 1.2, (f) => 0.15 + 0.85 * sstep(0, 0.3, f)), msBeamMat, MSB.x, 0, MSB.z);
    mesh(colGeo(MSB.y - MSH / 2 - 2.0, MSB.y - MSH / 2, 1.2, (f) => PEL.euv.T * (1 - sstep(0.55, 1, f))), msBeamMat, MSB.x, 0, MSB.z);
    // heat leaving the sample as infrared from both faces: wavy lines (orange; display colour)
    const IR_N = 14;
    const irMat = lineMat('mesi', 0xff8a5c, 0.85);
    const irLines = [];
    for (let i = 0; i < IR_N; i++) {
      const up = i % 2 === 0;
      const u = (hash(i, 4, 4) - 0.5) * MSW * 0.8;
      const v = (hash(i, 6, 1) - 0.5) * MSW * 0.8;
      const pts = Array.from({ length: 24 }, (_, j) => {
        const f = j / 23;
        return V(MSB.x + u + 0.07 * Math.sin(f * 18), (up ? MSB.y + MSH / 2 + 0.05 + f * 1.2 : MSB.y - MSH / 2 - 0.05 - f * 1.0), MSB.z + v);
      });
      irLines.push(staticLine(pts, irMat));
    }
    // the next station's membrane magnified: a web of carbon nanotube bundles (MATS.cnt)
    const CNB = V(NXT.x + 4.2, 5.4, NXT.z - 1.6);
    const CNW = 3.4;
    const CNH = 0.4;
    const TUBES = (() => {
      const out = [];
      let i = 0;
      while (out.length < 90 && i < 2000) {
        i++;
        const a = hash(i, 1, 1) * Math.PI;
        const cx = (hash(i, 2, 2) - 0.5) * CNW * 0.9;
        const cz = (hash(i, 3, 3) - 0.5) * CNW * 0.9;
        const len = 1.2 + 2.2 * hash(i, 4, 4);
        // clip the tube to the patch
        let x0 = cx - Math.cos(a) * len / 2;
        let z0 = cz - Math.sin(a) * len / 2;
        let x1 = cx + Math.cos(a) * len / 2;
        let z1 = cz + Math.sin(a) * len / 2;
        const lim = CNW / 2 - 0.04;
        const clipT = (p0, p1) => {
          let t0 = 0;
          let t1 = 1;
          [[p0[0], p1[0]], [p0[1], p1[1]]].forEach((ax) => {
            const d = ax[1] - ax[0];
            if (Math.abs(d) < 1e-6) return;
            const ta = (-lim - ax[0]) / d;
            const tb = (lim - ax[0]) / d;
            t0 = Math.max(t0, Math.min(ta, tb));
            t1 = Math.min(t1, Math.max(ta, tb));
          });
          return [t0, t1];
        };
        const tt = clipT([x0, z0], [x1, z1]);
        if (tt[1] - tt[0] < 0.15) continue;
        const nx0 = x0 + (x1 - x0) * tt[0];
        const nz0 = z0 + (z1 - z0) * tt[0];
        x1 = x0 + (x1 - x0) * tt[1];
        z1 = z0 + (z1 - z0) * tt[1];
        x0 = nx0;
        z0 = nz0;
        const y = (hash(i, 5, 5) - 0.5) * CNH * 0.8;
        // a bundle: two to four tubes side by side
        const nb = 1 + Math.floor(hash(i, 6, 6) * 3.2);
        const r = 0.022 + 0.01 * hash(i, 7, 7);
        const px = -Math.sin(a);
        const pz = Math.cos(a);
        for (let b = 0; b < nb; b++) {
          const off = (b - (nb - 1) / 2) * r * 2.1;
          out.push({ x0: x0 + px * off, z0: z0 + pz * off, x1: x1 + px * off, z1: z1 + pz * off, y: y + (b % 2) * r * 0.8, r: r, k: hash(i, 8, b) });
        }
      }
      return out;
    })();
    const cntTubeGeo = new T.CylinderGeometry(1, 1, 1, 10, 1, false);
    cntTubeGeo.rotateZ(Math.PI / 2);
    // carbon: dark, so that the web shows its holes against the light mask below
    const tubeMat = solid('cnt', 0x30343d, { roughness: 0.5, metalness: 0.25, emissive: 0x000000 });
    const tubes = inst(cntTubeGeo, tubeMat, TUBES.length);
    const coatMat2 = solid('cnt', 0xbfe6ff, { roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.5, depthWrite: false });
    const coats = inst(cntTubeGeo, coatMat2, TUBES.length);
    const putTube = (m, i, tb, rk) => {
      const dx = tb.x1 - tb.x0;
      const dz = tb.z1 - tb.z0;
      dummy.position.set(CNB.x + (tb.x0 + tb.x1) / 2, CNB.y + tb.y, CNB.z + (tb.z0 + tb.z1) / 2);
      dummy.rotation.set(0, -Math.atan2(dz, dx), 0);
      dummy.scale.set(Math.max(1e-4, Math.hypot(dx, dz)), Math.max(1e-5, tb.r * rk), Math.max(1e-5, tb.r * rk));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    };
    // the patch's outline (the web has no surface of its own)
    const cnBoxGeo = new T.BoxGeometry(CNW, CNH, CNW);
    edges(cnBoxGeo, lineMat('cnt', 0x5b6475, 0.5), CNB.x, CNB.y, CNB.z);
    callout('zoomC', V(NXT.x + 2.6, EMY + 0.01, NXT.z + 0.6), CNB, CNW, CNH);
    const cnBeamMat = beamMat('cnt', 0.55);
    mesh(colGeo(CNB.y + CNH / 2, CNB.y + CNH / 2 + 2.4, 1.2, (f) => 0.15 + 0.85 * sstep(0, 0.3, f)), cnBeamMat, CNB.x, 0, CNB.z);
    const cnBelow = mesh(colGeo(CNB.y - CNH / 2 - 2.0, CNB.y - CNH / 2, 1.2, (f) => MATS.cnt.T * (1 - sstep(0.55, 1, f))), cnBeamMat, CNB.x, 0, CNB.z);
    // 193 nm light (what mask inspection tools use), which a CNT web lets through
    const cnDuvMat = beamMat('cnt', 0.5);
    const cnDuvX = CNB.x - 1.05;
    mesh(colGeo(CNB.y - CNH / 2 - 2.0, CNB.y + CNH / 2 + 2.4, 0.8, (f) => 0.15 + 0.85 * sstep(0, 0.2, f) - 0.1 * sstep(0.45, 0.6, f) - 0.6 * sstep(0.7, 1, f), cDuv), cnDuvMat, cnDuvX, 0, CNB.z + 0.4);
    // hydrogen radicals around the web
    const cnH = inst(new T.SphereGeometry(1, 10, 8), basic('cnt', { color: 0x7fe0b0, transparent: true, depthWrite: false }), 60);

    // ---------- the next-generation station: more power, High-NA, a CNT membrane ----------
    const nxtMask = new T.Group();
    nxtMask.position.set(NXT.x, 0, NXT.z);
    scene.add(nxtMask);
    mesh(ltemGeo, solid('nxtMask', 0x34363d, { roughness: 0.4 }), 0, MT * 0.47, 0, nxtMask);
    edges(ltemGeo, lineMat('nxtMask', 0x5b6070, 0.6), 0, MT * 0.47, 0, nxtMask);
    box(MW, MT * 0.06, MW, solid('nxtMask', 0x8e86b8, { roughness: 0.18, metalness: 0.85 }), 0, MT * 0.97, 0, nxtMask);
    mesh(flatGeo(new T.PlaneGeometry(MW, MW)), reg(new T.MeshStandardMaterial({ map: absMat.map, color: 0x15171c, roughness: 0.6, metalness: 0.2, transparent: true, alphaTest: 0.5 }), 'nxtMask'), 0, MT + 0.003, 0, nxtMask);
    const nxtPel = new T.Group();
    nxtPel.position.set(NXT.x, MT, NXT.z);
    scene.add(nxtPel);
    const nFrameMat = solid('nxtPel', 0x8f96a3, { roughness: 0.35, metalness: 0.75 });
    mesh(eFrameGeo, nFrameMat, 0, EGAP, 0, nxtPel);
    edges(eFrameGeo, lineMat('nxtPel', 0x6b7383, 0.6), 0, EGAP, 0, nxtPel);
    const nStudMat = solid('nxtPel', 0xb9bec8, { roughness: 0.3, metalness: 0.8 });
    STUDS.forEach((s) => {
      mesh(studGeo, nStudMat, NXT.x + s[0], MT, NXT.z + s[1]);
      mesh(clipGeo, nFrameMat, s[0], EGAP + EFH * 0.4, s[1] - Math.sign(s[1]) * 0.1, nxtPel);
    });
    mesh(borderGeo, solid('nxtPel', 0x4a5162, { roughness: 0.3, metalness: 0.5 }), 0, EGAP + EFH, 0, nxtPel);
    // the membrane: metal silicide or CNT (nMat), drawn as the EUV station draws them
    const nMemMat = reg(new T.MeshStandardMaterial({ color: 0x4b505c, roughness: 0.85, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }), 'nxtPel');
    mesh(memGeo(EM[0], EM[1]), nMemMat, 0, EH + 0.001, 0, nxtPel);
    staticLine([V(-EM[0] / 2, EH + 0.002, -EM[1] / 2), V(EM[0] / 2, EH + 0.002, -EM[1] / 2), V(EM[0] / 2, EH + 0.002, EM[1] / 2), V(-EM[0] / 2, EH + 0.002, EM[1] / 2)], lineMat('nxtPel', 0xc9cfda, 0.5), nxtPel, true);
    const nHotMat = glow('nxtFx', 0xff7a3a, 0.75);
    mesh(hotGeo, nHotMat, 0, EH + 0.004, 0, nxtPel);
    // the beam through either membrane (the one shown follows nMat); its brightness follows the power
    const nxtBeamS = beamMat('nxtBeam', 0.55);
    const nxtBeamC = beamMat('nxtBeam', 0.55);
    const nbS = euvBeamGeo(PEL.euv.T);
    const nbC = euvBeamGeo(MATS.cnt.T);
    mesh(nbS.in, nxtBeamS, NXT.x, 0, NXT.z);
    mesh(nbS.out, nxtBeamS, NXT.x, 0, NXT.z);
    mesh(nbC.in, nxtBeamC, NXT.x, 0, NXT.z);
    mesh(nbC.out, nxtBeamC, NXT.x, 0, NXT.z);
    // particles that settle on the bare mask when the pellicle is left off (the trade-off beat)
    const NP = [[-3.0, 1.6], [1.2, -2.4], [3.6, 0.6], [-0.8, 2.9], [-4.6, -1.1]];
    const nParts = inst(partGeo, solid('nxtFx', 0xff6b6b, { roughness: 0.6, emissive: 0x5a1010 }), NP.length);

    // ---------- pick regions (invisible; a click opens the part's chapter) and the hover outline ----------
    proxy('duvMask', DUV.x, MT / 2, DUV.z, MW, MT, MW, () => grpF('duvMask') > 0.3);
    proxy('duv', DUV.x, MT + DH / 2 + 0.02, DUV.z, DF[0], DH + 0.04, DF[1], () => grpF('duvPel') > 0.3);
    proxy('euvMask', EUV.x, MT / 2, EUV.z, MW, MT, MW, () => grpF('euvMask') > 0.3);
    proxy('euv', EUV.x, MT + EH / 2 + 0.02, EUV.z, EF[0], EH + 0.04, EF[1], () => grpF('euvPel') > 0.3);
    proxy('bench', BEN.x, TY + 0.4, BEN.z, BENCH.length * TGAP + 0.6, 4.6, 2.2, () => grpF('bench') > 0.3);
    proxy('mesi', MSB.x, MSB.y, MSB.z, MSW, MSH, MSW, () => grpF('mesi') > 0.3);
    proxy('next', NXT.x, MT / 2 + EH / 2, NXT.z, MW, MT + EH, MW, () => grpF('nxtMask') > 0.3);
    proxy('cnt', CNB.x, CNB.y, CNB.z, CNW, CNH, CNW, () => grpF('cnt') > 0.3);

    // ---------- anchors: where notes point and names sit ----------
    // the stations' east edges (at the height of their membranes) and other fixed points
    anc('duvE', V(DUV.x + MW / 2, MT, DUV.z));
    anc('duvMemE', V(DUV.x + DF[0] / 2, DMY, DUV.z));
    anc('duvMemN', V(DUV.x, DMY, DUV.z - DF[1] / 2));
    anc('duvPat', V(DUV.x + 4.4, MT, DUV.z + 3.0));
    anc('duvBeamTop', V(DUV.x + SLIT_L / 2, 3.0, DUV.z));
    anc('duvBeamLow', V(DUV.x + SLIT_L / 2, -1.6, DUV.z));
    anc('euvE', V(EUV.x + MW / 2, MT, EUV.z));
    anc('euvMemE', V(EUV.x + EM[0] / 2, EMY, EUV.z));
    anc('euvMemN', V(EUV.x, EMY, EUV.z - EM[1] / 2));
    anc('euvMemC', V(EUV.x + 3.6, EMY, EUV.z + 0.2));
    anc('benchE', V(BEN.x + BENCH.length * TGAP / 2, TY, BEN.z));
    BENCH.forEach((b, k) => {
      anc('tile' + k, V(tileX(k), TY + 0.03, BEN.z + TILE / 2));
      anc('tileB' + k, V(tileX(k), TY - 1.6, BEN.z));
    });
    anc('mesiE', V(MSB.x + MSW / 2, MSB.y, MSB.z + MSW / 2));
    anc('mesiTop', V(MSB.x + MSW / 2, MSB.y + MSH / 2, MSB.z + MSW / 2));
    anc('mesiBot', V(MSB.x + MSW / 2, MSB.y - MSH / 2, MSB.z + MSW / 2));
    anc('mesiBeamUp', V(MSB.x + 0.6, MSB.y + MSH / 2 + 1.7, MSB.z));
    anc('mesiBeamDn', V(MSB.x + 0.6, MSB.y - MSH / 2 - 1.2, MSB.z));
    anc('mesiRing', V(EUV.x - 2.6 + 0.32, EMY, EUV.z + 0.6));
    anc('cntE', V(CNB.x + CNW / 2, CNB.y, CNB.z + CNW / 2));
    anc('cntBeamUp', V(CNB.x + 0.6, CNB.y + CNH / 2 + 1.7, CNB.z));
    anc('cntBeamDn', V(CNB.x + 0.6, CNB.y - CNH / 2 - 1.2, CNB.z));
    anc('cntRing', V(NXT.x + 2.6 + 0.32, EMY, NXT.z + 0.6));
    anc('nxtE', V(NXT.x + MW / 2, MT, NXT.z));
    anc('nxtMemE', V(NXT.x + EM[0] / 2, EMY, NXT.z));
    anc('nxtMemC', V(NXT.x + 2.0, EMY, NXT.z + 0.2));
    anc('nxtMemN', V(NXT.x, EMY, NXT.z - EM[1] / 2));
    anc('nxtName', V(NXT.x, MT, NXT.z + MW / 2));
    anc('benchName', V(BEN.x, TY - 1.9, BEN.z + 1.1));
    anc('mesiName', V(MSB.x, MSB.y + MSH / 2, MSB.z - MSW / 2));
    anc('cntName', V(CNB.x, CNB.y + CNH / 2, CNB.z - CNW / 2));
    anc('mesiIRup', V(MSB.x + 0.4, MSB.y + MSH / 2 + 1.1, MSB.z));
    anc('cntDuv', V(cnDuvX - 0.4, CNB.y + CNH / 2 + 1.6, CNB.z + 0.4));
    anc('cntTop', V(CNB.x + CNW / 2, CNB.y + CNH / 2, CNB.z + CNW / 2));
    // each layer of the magnified metal silicide sample, at its east edge (it moves when the layers part)
    stack.forEach((l, k) => ancFn('mesiL' + k, () => V(MSB.x + MSW / 2, msLayers[k].m.position.y, MSB.z + MSW / 2)));
    anc('nxtBeamIn', V(NXT.x + SLIT_L / 2, MT + 4.2 * Math.cos(CRA), NXT.z - 4.2 * Math.sin(CRA)));
