  // =====================================================================
  // 3D scene: photomasks with their pellicles, as they would sit in a scanner, turned pattern side up (in a
  // scanner the pattern side faces down; the model is turned over so that the pellicle is seen from above).
  //   front left   the DUV (ArF) mask: quartz, chrome pattern, light passing through from below;
  //   front right  the EUV mask: a mirror (Mo/Si multilayer), light coming in at 6° and going back out;
  //   above it     the metal silicide membrane magnified (its cross-section);
  //   back left    the bench: 50 nm films of single elements in the EUV light (why the membranes are what they are);
  //   back right   a next-generation EUV mask (more power, High-NA) with a CNT membrane, the CNT web above it.
  // 1 unit = 10 mm at the masks (the magnified samples have their own scale). Every frame the beat's director
  // fills S, apply() writes S into the meshes, and the close-ups read the same S.
  // This file: the layout, the emphasis sets, the floor, the two masks and the DUV pellicle with its light and
  // particles. scene-2.js: the EUV pellicle and its light. scene-3.js: the bench, the magnified samples, the
  // next-generation station, the pick regions and the anchors. (The renderer, light, materials and builders
  // are the kit's: assets/engine/kit.js.)
  // =====================================================================
    // ---------- layout ----------
    const PLACES = ['duvMask', 'duv', 'euvMask', 'euv', 'bench', 'mesi', 'next', 'cnt'];
    const MW = PEL.mask[0] / 10;          // mask width and thickness (152 mm, 6.35 mm)
    const MT = PEL.mask[1] / 10;
    // the stations' middles (x, z); the masks lie with their bottom at y = 0
    const DUV = { x: -11, z: 6 };
    const EUV = { x: 11, z: 6 };
    const BEN = { x: -11, z: -15 };
    const NXT = { x: 11, z: -15 };
    const FLOOR = -2.6;
    // the pellicles: frame outer size (x, z), wall, frame height; the standoff is from the pattern to the membrane
    const DF = PEL.duv.frame.map((v) => v / 10);
    const DH = PEL.duv.stand / 10;
    const DADH = 0.03;                    // each adhesive layer, drawn 0.3 mm thick
    const DFH = DH - 2 * DADH;            // the frame itself
    const EF = PEL.euv.frame.map((v) => v / 10);
    const EM = PEL.euv.mem.map((v) => v / 10);
    const EH = PEL.euv.stand / 10;
    const EGAP = PEL.euv.gap / 10 * 2.5;  // the slit between the mask and the frame (0.2 mm, drawn 2.5× so it shows)
    const EBH = 0.04;                     // the silicon border the membrane is made on, drawn 0.4 mm
    const EFH = EH - EBH - EGAP;          // the frame under it
    const DMY = MT + DH;                  // the DUV membrane's height
    const EMY = MT + EH;                  // the EUV membranes' height
    // The light. DUV: a slit 104 mm long at the mask, coming up through it (mask-side NA = 1.35 / 4). EUV: a
    // slit coming down at 6° and going back up at 6° (mask-side NA 0.33 / 4).
    const SLIT_L = 10.4;
    const DSLIT = 3.2;
    const ESLIT = 1.0;
    const CRA = 6 * Math.PI / 180;
    const DUV_HALF = Math.asin(1.35 / 4);
    const DUV_R = DH * Math.tan(DUV_HALF);      // a mask point's light cone where it crosses the membrane

    // ---------- emphasis: the groups kept bright in each beat; the rest fade ----------
    // Groups kept bright in each beat; the rest fade to DIM (or to DIMG[group]).
    const EMPH = {
      duv: ['duvMask', 'duvPel', 'duvBeam', 'duvFx'],
      euv: ['euvMask', 'euvPel', 'euvBeam', 'euvFx'],
      mesi: ['mesi', 'euvPel', 'zoomM'],
      cnt: ['cnt', 'nxtPel', 'zoomC'],
      bench: ['bench'],
      next: ['nxtMask', 'nxtPel', 'nxtBeam', 'nxtFx'],
      mats: ['mesi', 'cnt', 'zoomM', 'zoomC', 'euvPel', 'nxtPel'],
      fronts: ['duvMask', 'duvPel', 'duvBeam', 'euvMask', 'euvPel', 'euvBeam'],
      membranes: ['euvPel', 'mesi', 'zoomM', 'bench', 'nxtPel', 'cnt', 'zoomC']
    };
    const DIM = 0.1;
    // the floor never fades; magnified samples and their links fade out of the way entirely
    const DIMG = { floor: 1, zoomM: 0, zoomC: 0, mesi: 0.06, cnt: 0.06 };

    // ---------- the floor ----------
    const floorMat = reg(new T.MeshStandardMaterial({ color: 0x10131a, roughness: 0.95, metalness: 0 }), 'floor');
    mesh(flatGeo(new T.PlaneGeometry(90, 70)), floorMat, 0, FLOOR, -4);
    const gridPts = [];
    for (let i = -44; i <= 44; i += 2) gridPts.push(V(i, FLOOR + 0.005, -39), V(i, FLOOR + 0.005, 31));
    for (let j = -38; j <= 30; j += 2) gridPts.push(V(-45, FLOOR + 0.005, j), V(45, FLOOR + 0.005, j));
    staticSegs(gridPts, lineMat('floor', 0x1e2430, 0.6));

    // ---------- the masks ----------
    // A mask's pattern: dies in the 104 × 132 mm field (here 132 along x), drawn as blocks of lines. dark: the
    // colour of the opaque film (chrome or absorber); the rest is clear (quartz) or the mirror.
    const PAT = 1024;
    const patTex = (dark, clear) => canvasTex(PAT, PAT, (ctx, w) => {
      ctx.clearRect(0, 0, w, w);
      if (clear) { ctx.fillStyle = clear; ctx.fillRect(0, 0, w, w); }
      const s = w / 152;           // px per mm
      const fx = 132 * s;
      const fz = 104 * s;
      const x0 = (w - fx) / 2;
      const z0 = (w - fz) / 2;
      // the opaque border around the field
      ctx.fillStyle = dark;
      ctx.fillRect(x0 - 6 * s, z0 - 6 * s, fx + 12 * s, 6 * s);
      ctx.fillRect(x0 - 6 * s, z0 + fz, fx + 12 * s, 6 * s);
      ctx.fillRect(x0 - 6 * s, z0, 6 * s, fz);
      ctx.fillRect(x0 + fx, z0, 6 * s, fz);
      // three by two dies, each with blocks of lines of different pitch and a pad ring
      const nx = 3;
      const nz = 2;
      const gap = 3 * s;
      const dw = (fx - gap * (nx + 1)) / nx;
      const dd = (fz - gap * (nz + 1)) / nz;
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < nz; j++) {
          const dx = x0 + gap + i * (dw + gap);
          const dz = z0 + gap + j * (dd + gap);
          ctx.fillStyle = dark;
          ctx.globalAlpha = 0.9;
          for (let p = 0; p < 18; p++) {
            ctx.fillRect(dx + p * dw / 18, dz, dw / 40, dd * 0.06);
            ctx.fillRect(dx + p * dw / 18, dz + dd * 0.94, dw / 40, dd * 0.06);
          }
          for (let b = 0; b < 6; b++) {
            const bx = dx + dw * (0.05 + (b % 3) * 0.31);
            const bz = dz + dd * (0.12 + Math.floor(b / 3) * 0.42);
            const bw = dw * 0.27;
            const bd = dd * 0.34;
            const pitch = [3, 5, 4, 6, 3.5, 4.5][b] * s * 0.25;
            const vert = b % 2 === 0;
            for (let q = 0; vert ? q * pitch < bw : q * pitch < bd; q++) {
              if (vert) ctx.fillRect(bx + q * pitch, bz, pitch * 0.5, bd);
              else ctx.fillRect(bx, bz + q * pitch, bw, pitch * 0.5);
            }
          }
          ctx.globalAlpha = 1;
        }
      }
    });
    // DUV: a quartz plate, the chrome pattern on its top
    const duvMask = new T.Group();
    duvMask.position.set(DUV.x, 0, DUV.z);
    scene.add(duvMask);
    const quartzMat = solid('duvMask', 0xcfe6ff, { roughness: 0.08, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false });
    const quartzGeo = new T.BoxGeometry(MW, MT, MW);
    mesh(quartzGeo, quartzMat, 0, MT / 2, 0, duvMask);
    edges(quartzGeo, lineMat('duvMask', 0xbfd8f2, 0.55), 0, MT / 2, 0, duvMask);
    const chromeMat = reg(new T.MeshStandardMaterial({ map: patTex('#ffffff', null), color: 0x1d2128, roughness: 0.35, metalness: 0.7, transparent: true, alphaTest: 0.5 }), 'duvMask');
    mesh(flatGeo(new T.PlaneGeometry(MW, MW)), chromeMat, 0, MT + 0.002, 0, duvMask);
    // EUV: a low-expansion glass plate, the Mo/Si mirror on its top, the absorber pattern on the mirror
    const euvMask = new T.Group();
    euvMask.position.set(EUV.x, 0, EUV.z);
    scene.add(euvMask);
    const ltemGeo = new T.BoxGeometry(MW, MT * 0.94, MW);
    mesh(ltemGeo, solid('euvMask', 0x34363d, { roughness: 0.4 }), 0, MT * 0.47, 0, euvMask);
    edges(ltemGeo, lineMat('euvMask', 0x5b6070, 0.6), 0, MT * 0.47, 0, euvMask);
    const mlMat = solid('euvMask', 0x8e86b8, { roughness: 0.18, metalness: 0.85 });
    box(MW, MT * 0.06, MW, mlMat, 0, MT * 0.97, 0, euvMask);
    const absMat = reg(new T.MeshStandardMaterial({ map: patTex('#ffffff', null), color: 0x15171c, roughness: 0.6, metalness: 0.2, transparent: true, alphaTest: 0.5 }), 'euvMask');
    mesh(flatGeo(new T.PlaneGeometry(MW, MW)), absMat, 0, MT + 0.003, 0, euvMask);

    // ---------- the DUV pellicle ----------
    // Built in its own group so that it can be lowered onto the mask and taken apart (exploded): the mask
    // adhesive, the frame (with the sticky coat on its inner walls and the vent hole with its filter), the
    // membrane adhesive and the membrane, from the bottom up.
    const duvPel = new T.Group();
    duvPel.position.set(DUV.x, MT, DUV.z);
    scene.add(duvPel);
    const dParts = {};
    ['adhM', 'frame', 'adhF', 'mem'].forEach((k) => { dParts[k] = new T.Group(); duvPel.add(dParts[k]); });
    const adhMat = solid('duvPel', 0xc9a86a, { roughness: 0.8 });
    const adhMGeo = frameGeo(DF[0], DF[1], DF[2], DADH);
    mesh(adhMGeo, adhMat, 0, 0, 0, dParts.adhM);
    const alMat = solid('duvPel', 0x2a2e36, { roughness: 0.42, metalness: 0.55 });
    const dFrameGeo = frameGeo(DF[0], DF[1], DF[2], DFH);
    mesh(dFrameGeo, alMat, 0, 0, 0, dParts.frame);
    edges(dFrameGeo, lineMat('duvPel', 0x59606e, 0.6), 0, 0, 0, dParts.frame);
    // the sticky coat on the inner walls: it holds particles that come loose inside
    const coatMat = solid('duvPel', 0xd7b46a, { roughness: 0.9, transparent: true, opacity: 0.8, depthWrite: false });
    const coatGeo = frameGeo(DF[0] - 2 * DF[2] + 0.02, DF[1] - 2 * DF[2] + 0.02, 0.012, DFH * 0.9);
    mesh(coatGeo, coatMat, 0, DFH * 0.05, 0, dParts.frame);
    // the vent hole in the front wall, with its filter on the outside
    const ventX = DF[0] * 0.28;
    const filterMat = solid('duvPel', 0xe8ebf1, { roughness: 0.95 });
    box(0.7, DFH * 0.62, 0.012, filterMat, ventX, DFH * 0.5, DF[1] / 2 + 0.006, dParts.frame);
    const holeMat = basic('duvPel', { color: 0x0b0d10 });
    mesh(new T.CircleGeometry(0.06, 20), holeMat, ventX, DFH * 0.5, DF[1] / 2 + 0.014, dParts.frame);
    mesh(adhMGeo, adhMat, 0, 0, 0, dParts.adhF);
    // The membrane: a thin film stretched over the frame. Its colours are the interference of light in a film
    // a few hundred nm thick (as a soap film), which is also what sets its thickness (DUV dive).
    const dMemMat = reg(new T.MeshPhysicalMaterial({
      color: 0xdbe9ff, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.26, depthWrite: false, side: T.DoubleSide,
      iridescence: 1, iridescenceIOR: 1.34, iridescenceThicknessRange: [300, 900]
    }), 'duvPel');
    mesh(flatGeo(new T.PlaneGeometry(DF[0], DF[1])), dMemMat, 0, 0.001, 0, dParts.mem);
    const dMemEdge = lineMat('duvPel', 0xbfd8f2, 0.45);
    staticLine([V(-DF[0] / 2, 0.002, -DF[1] / 2), V(DF[0] / 2, 0.002, -DF[1] / 2), V(DF[0] / 2, 0.002, DF[1] / 2), V(-DF[0] / 2, 0.002, DF[1] / 2)], dMemEdge, dParts.mem, true);
    // where each part sits when mounted (y in the pellicle's group)
    const dRest = { adhM: 0, frame: DADH, adhF: DADH + DFH, mem: DH };
    // how far each part rises when the pellicle is taken apart
    const dLift = { adhM: 0.35, frame: 1.15, adhF: 2.25, mem: 3.2 };

    // ---------- the DUV light ----------
    // The slit of light comes up through the mask (from the illuminator) and goes on through the membrane
    // toward the projection lens. Sky blue is a display colour: 193 nm light is invisible.
    const cDuv = new T.Color('#6CC8FF');
    const duvBeamMat = beamMat('duvBeam', 0.5);
    const duvBeam = mesh(slabGeo(V(0, -2.4, 0), V(0, 3.6, 0), SLIT_L, DSLIT, cDuv, (f) => fadeEnds(f, 0.25, 0.35, 1)), duvBeamMat, DUV.x, 0, DUV.z);

    // ---------- particles and light cones (the principle) ----------
    // P1 falls on the pattern; P2 falls on the membrane. Both inside the slit, so that they are in the light.
    const P1 = V(DUV.x - 2.6, MT + 0.004, DUV.z + 0.45);
    const P2 = V(DUV.x + 2.4, DMY, DUV.z - 0.35);
    const partGeo = new T.SphereGeometry(1, 20, 14);
    const partMat = solid('duvFx', 0xff6b6b, { roughness: 0.6, emissive: 0x5a1010 });
    const PR = 0.03;                      // a particle drawn 0.6 mm across (a real one is tens of µm)
    const p1 = mesh(partGeo, partMat, P1.x, P1.y + PR, P1.z);
    p1.scale.setScalar(PR);
    const p2 = mesh(partGeo, partMat, P2.x, P2.y + PR, P2.z);
    p2.scale.setScalar(PR);
    // The light one point of the pattern sends toward the lens: a cone whose half-angle is the mask-side NA.
    // Under P1 the cone starts at the particle, so all of it is blocked (drawn red); under P2 it has spread to
    // DUV_R by the time it reaches the membrane, so the particle covers a small part of it.
    const cone1Mat = glow('duvFx', 0xff6b6b, 0.22);
    const cone1 = mesh(coneGeo(DUV_R, DH), cone1Mat, P1.x, P1.y, P1.z);
    const cone2Mat = glow('duvFx', 0x6cc8ff, 0.3);
    const cone2 = mesh(coneGeo(DUV_R, DH), cone2Mat, P2.x, MT + 0.004, P2.z);
    const coneEdgeMat = lineMat('duvFx', 0xa9dcff, 0.9);
    const coneRim = (r, n) => Array.from({ length: n + 1 }, (_, i) => V(r * Math.cos(2 * Math.PI * i / n), 0, r * Math.sin(2 * Math.PI * i / n)));
    const cone2Rim = staticLine(coneRim(DUV_R, 64), coneEdgeMat);
    cone2Rim.position.set(P2.x, DMY + 0.003, P2.z);
    const cone1RimMat = lineMat('duvFx', 0xff9b9b, 0.9);
    const cone1Rim = staticLine(coneRim(DUV_R, 64), cone1RimMat);
    cone1Rim.position.set(P1.x, DMY + 0.003, P1.z);
    // P2's shadow on the pattern: every point within DUV_R of the point under P2 has the particle somewhere
    // in its cone, so each of them loses a small share of its light
    const shadowMat = glow('duvFx', 0xff6b6b, 0.16);
    const shadow = mesh(flatGeo(new T.CircleGeometry(DUV_R, 48)), shadowMat, P2.x, MT + 0.006, P2.z);
    const shadowRimMat = dashMat('duvFx', 0xff9b9b, 0.9, 0.03);
    const shadowRim = staticLine(coneRim(DUV_R, 64), shadowRimMat);
    shadowRim.position.set(P2.x, MT + 0.008, P2.z);
    // a plumb line from P2 down to the pattern
    const plumbMat = dashMat('duvFx', 0xe8ebf1, 0.7, 0.025);
    staticLine([V(P2.x, DMY, P2.z), V(P2.x, MT + 0.006, P2.z)], plumbMat);
    // haze: small crystals that grow on the pattern under the pellicle over many exposures
    const HAZE_N = 70;
    const hazeMat = solid('duvFx', 0xf2f4f8, { roughness: 0.3, emissive: 0x3a4250 });
    const haze = inst(new T.OctahedronGeometry(1, 0), hazeMat, HAZE_N);
    const hazePts = Array.from({ length: HAZE_N }, (_, i) => [
      DUV.x + (hash(i, 1, 2) - 0.5) * SLIT_L * 0.95, MT + 0.01, DUV.z + (hash(i, 3, 4) - 0.5) * DSLIT * 0.9, 0.025 + 0.03 * hash(i, 5, 6)]);
