    // air through the vent hole (in and out as the pressure outside changes), and loose particles inside the
    // pellicle drifting to the sticky inner wall
    const AIR_N = 8;
    const airDots = inst(new T.SphereGeometry(1, 10, 8), basic('duvFx', { color: 0x7fe0b0, transparent: true, depthWrite: false }), AIR_N);
    // all of them nearer the back (north) wall, so that one view shows where they end
    const LOOSE = [[-3.2, 0.25, -3.6], [1.8, 0.4, -4.2], [4.4, 0.3, -3.9], [-1.0, 0.45, -4.4], [2.9, 0.2, -4.8]];
    const looseDots = inst(new T.SphereGeometry(1, 12, 10), solid('duvFx', 0xff6b6b, { roughness: 0.6, emissive: 0x5a1010 }), LOOSE.length);
    // where each loose particle ends: on the nearest inner wall, at its own height
    const LOOSE_END = LOOSE.map((p) => {
      const ix = DF[0] / 2 - DF[2] - 0.03;
      const iz = DF[1] / 2 - DF[2] - 0.03;
      const dx = ix - Math.abs(p[0]);
      const dz = iz - Math.abs(p[2]);
      return dx < dz ? [Math.sign(p[0]) * ix, p[1], p[2]] : [p[0], p[1], Math.sign(p[2]) * iz];
    });

    // ---------- the EUV pellicle ----------
    // Four studs glued to the mask; the frame is held on them by spring-loaded clips, 0.2 mm above the mask, so
    // that the slit under the frame lets the pressure even out while keeping particles out. The membrane is made
    // on a thin silicon border, which sits on the frame. The pellicle can be taken off and put back.
    const euvPel = new T.Group();
    euvPel.position.set(EUV.x, MT, EUV.z);
    scene.add(euvPel);
    const eParts = {};
    ['frame', 'mem'].forEach((k) => { eParts[k] = new T.Group(); euvPel.add(eParts[k]); });
    const studMat = solid('euvPel', 0xb9bec8, { roughness: 0.3, metalness: 0.8 });
    const studGeo = new T.CylinderGeometry(0.11, 0.13, EGAP + EFH * 0.75, 20);
    studGeo.translate(0, (EGAP + EFH * 0.75) / 2, 0);
    // two studs beside each long side of the frame (their places on a real mask are not drawn to a source)
    const STUDS = [[-EF[0] * 0.3, EF[1] / 2 + 0.16], [EF[0] * 0.3, EF[1] / 2 + 0.16], [-EF[0] * 0.3, -EF[1] / 2 - 0.16], [EF[0] * 0.3, -EF[1] / 2 - 0.16]];
    const studGlue = solid('euvPel', 0xc9a86a, { roughness: 0.8 });
    STUDS.forEach((s) => {
      mesh(studGeo, studMat, EUV.x + s[0], MT, EUV.z + s[1]);
      mesh(new T.CylinderGeometry(0.16, 0.16, 0.008, 20), studGlue, EUV.x + s[0], MT + 0.004, EUV.z + s[1]);
    });
    const eFrameMat = solid('euvPel', 0x8f96a3, { roughness: 0.35, metalness: 0.75 });
    const eFrameGeo = frameGeo(EF[0], EF[1], 0.3, EFH);
    mesh(eFrameGeo, eFrameMat, 0, 0, 0, eParts.frame);
    edges(eFrameGeo, lineMat('euvPel', 0x6b7383, 0.6), 0, 0, 0, eParts.frame);
    // the frame's shadow on the mask: it makes the slit under the frame read as a dark line (and is gone
    // while the frame is lifted)
    const gapShadeMat = basic('euvPel', { color: 0x07080c, transparent: true, opacity: 0.85, depthWrite: false });
    mesh(frameGeo(EF[0] + 0.04, EF[1] + 0.04, 0.32, 0.002), gapShadeMat, EUV.x, MT + 0.002, EUV.z);
    // the clips that take hold of the studs, one beside each stud
    const clipGeo = new T.BoxGeometry(0.46, EFH * 0.7, 0.14);
    STUDS.forEach((s) => mesh(clipGeo, eFrameMat, s[0], EFH * 0.4, s[1] - Math.sign(s[1]) * 0.1, eParts.frame));
    const borderMat = solid('euvPel', 0x4a5162, { roughness: 0.3, metalness: 0.5 });
    const borderGeo = frameGeo(EF[0], EF[1], (EF[0] - EM[0]) / 2, EBH);
    mesh(borderGeo, borderMat, 0, 0, 0, eParts.mem);
    // The membrane: free-standing over EM, a few tens of nm thick. Its vertices can bulge (pressure); its colour
    // is set by its material (eMat).
    const MEM_SEG = 32;
    const memGeo = (w, d) => flatGeo(new T.PlaneGeometry(w, d, MEM_SEG, MEM_SEG));
    const eMemGeo = memGeo(EM[0], EM[1]);
    const eMemMat = reg(new T.MeshStandardMaterial({ color: 0x9aa1b2, roughness: 0.3, metalness: 0.65, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }), 'euvPel');
    mesh(eMemGeo, eMemMat, 0, EBH + 0.001, 0, eParts.mem);
    const eMemLineMat = lineMat('euvPel', 0xc9cfda, 0.5);
    staticLine([V(-EM[0] / 2, EBH + 0.002, -EM[1] / 2), V(EM[0] / 2, EBH + 0.002, -EM[1] / 2), V(EM[0] / 2, EBH + 0.002, EM[1] / 2), V(-EM[0] / 2, EBH + 0.002, EM[1] / 2)], eMemLineMat, eParts.mem, true);
    const eRest = { frame: EGAP, mem: EGAP + EFH };
    const eLift = { frame: 0.8, mem: 1.7 };
    // The strip of membrane the slit lights takes up heat: drawn as a glow whose brightness is the light it
    // absorbs (not a temperature: that depends on the membrane's emissivity as well).
    const hotMat = glow('euvFx', 0xff7a3a, 0.75);
    const hotGeo = flatGeo(new T.PlaneGeometry(SLIT_L, ESLIT * 1.3, 1, 1));
    mesh(hotGeo, hotMat, 0, EBH + 0.004, 0, eParts.mem);
    // the colours of the three generations of membrane: polysilicon (brownish), metal silicide (grey, metallic),
    // CNT (dark, matt)
    const MEM_LOOK = [
      { c: new T.Color(0xb59a6a), r: 0.35, m: 0.3, o: 0.5 },
      { c: new T.Color(0x9aa1b2), r: 0.3, m: 0.65, o: 0.5 },
      { c: new T.Color(0x4b505c), r: 0.85, m: 0.1, o: 0.6 }
    ];

    // ---------- the EUV light ----------
    // In at 6° from the normal, out at 6° on the other side (in the plane of the scan, z here); violet is a
    // display colour. The pellicle takes a share of the light at each crossing, so the beam is a little
    // dimmer below the membrane on the way in and above it on the way out: 1 → T → (mirror) → T² (the mirror's
    // own loss is left out, so that what is drawn is the pellicle's part).
    const cEuv = new T.Color('#A99BFF');
    const BL = 7.5;
    const mpt = V(0, MT, 0);
    const dIn = V(0, -Math.cos(CRA), Math.sin(CRA));
    const dOut = V(0, Math.cos(CRA), Math.sin(CRA));
    const memFrac = EH / Math.cos(CRA) / BL;          // where along the beam it crosses the membrane
    const euvBeamGeo = (Tm) => ({
      in: slabGeo(mpt.clone().addScaledVector(dIn, -BL), mpt, SLIT_L, ESLIT, cEuv, (f) => fadeEnds(f, 0.3, 0, 1) * (f < 1 - memFrac ? 1 : Tm)),
      out: slabGeo(mpt, mpt.clone().addScaledVector(dOut, BL), SLIT_L, ESLIT, cEuv, (f) => fadeEnds(f, 0, 0.35, 1) * (f < memFrac ? Tm : Tm * Tm))
    });
    const euvBeamMat = beamMat('euvBeam', 0.55);
    const eb = euvBeamGeo(PEL.euv.T);
    mesh(eb.in, euvBeamMat, EUV.x, 0, EUV.z);
    mesh(eb.out, euvBeamMat, EUV.x, 0, EUV.z);
    // without a pellicle the beam keeps its strength (shown while the pellicle is off)
    const ebBare = euvBeamGeo(1);
    const euvBareMat = beamMat('euvBeam', 0.55);
    mesh(ebBare.in, euvBareMat, EUV.x, 0, EUV.z);
    mesh(ebBare.out, euvBareMat, EUV.x, 0, EUV.z);
    // hydrogen radicals near the membrane (the scanner's hydrogen, split by the EUV light)
    const H_N = 90;
    const hMat = basic('euvFx', { color: 0x7fe0b0, transparent: true, depthWrite: false });
    const hDots = inst(new T.SphereGeometry(1, 10, 8), hMat, H_N);
    const hSeed = Array.from({ length: H_N }, (_, i) => [hash(i, 7, 1), hash(i, 2, 9), hash(i, 5, 3), hash(i, 8, 8)]);
    // One point's light cone at the EUV mask (mask-side NA 0.33 / 4, tilted 6° like the beam), up to the
    // membrane, with a particle on the membrane: the EUV counterpart of P2 (the defocus dive).
    const EUV_HALF = Math.asin(0.33 / 4);
    const EUV_R = EH * Math.tan(EUV_HALF);
    const P3 = V(EUV.x + 3.0, EMY, EUV.z + 1.4);
    const cone3Mat = glow('euvFx', 0xa99bff, 0.3);
    // the cone's apex on the mask lies 6° back along the beam from the point under the particle
    const cone3 = mesh(coneGeo(EUV_R, EH / Math.cos(CRA)), cone3Mat, P3.x, MT + 0.004, P3.z - EH * Math.tan(CRA));
    cone3.rotation.x = CRA;
    const cone3RimMat = lineMat('euvFx', 0xd6d0ff, 0.9);
    const cone3Rim = staticLine(coneRim(EUV_R, 48), cone3RimMat);
    cone3Rim.position.set(P3.x, EMY + 0.003, P3.z);
    const p3Mat = solid('euvFx', 0xff6b6b, { roughness: 0.6, emissive: 0x5a1010 });
    const p3 = mesh(partGeo, p3Mat, P3.x, EMY + 0.002, P3.z);
    p3.scale.setScalar(0.004);

    // ---------- anchors of the two front stations ----------
    const dPartAt = (k, xs) => () => V(DUV.x + xs * DF[0] / 2, MT + dParts[k].position.y + (k === 'frame' ? DFH / 2 : 0), DUV.z + DF[1] / 2);
    ancFn('dxMem', dPartAt('mem', -1));
    ancFn('dxAdhF', dPartAt('adhF', -1));
    ancFn('dxFrame', dPartAt('frame', -1));
    ancFn('dxAdhM', dPartAt('adhM', -1));
    ancFn('dxE', () => V(DUV.x + DF[0] / 2, MT + dParts.frame.position.y + DFH / 2, DUV.z));
    ancFn('duvAdhE', () => V(DUV.x + DF[0] / 2, MT + dParts.adhM.position.y, DUV.z + DF[1] / 2));
    ancFn('p1', () => p1.position.clone());
    ancFn('p2', () => p2.position.clone());
    anc('duvFrameW', V(DUV.x - DF[0] / 2, MT + DH * 0.5, DUV.z + DF[1] / 2));
    anc('duvFrameE', V(DUV.x + DF[0] / 2, MT + DH * 0.5, DUV.z + DF[1] / 2));
    anc('duvVent', V(DUV.x + ventX + 0.35, MT + DADH + DFH * 0.5, DUV.z + DF[1] / 2));
    anc('duvCoatE', V(DUV.x + 2.0, MT + DH * 0.5, DUV.z - DF[1] / 2 + DF[2] + 0.02));
    anc('hazeE', V(DUV.x + SLIT_L / 2, MT + 0.01, DUV.z));
    anc('cone2W', V(P2.x - DUV_R * 0.5, MT + DH * 0.5, P2.z));
    anc('coneAng', V(P2.x + DUV_R * 0.25, MT + DH * 0.25, P2.z));
    anc('shadowE', V(P2.x + DUV_R, MT + 0.006, P2.z));
    anc('p1E', V(P1.x + 0.05, P1.y + 0.03, P1.z));
    anc('duvName', V(DUV.x, MT, DUV.z + MW / 2));
    anc('euvName', V(EUV.x, MT, EUV.z + MW / 2));
    anc('euvMemS', V(EUV.x, EMY, EUV.z + EM[1] / 2));
    anc('hCloud', V(EUV.x - SLIT_L * 0.3, EMY + 0.55, EUV.z - 0.4));
    anc('euvMlW', V(EUV.x - MW / 2, MT * 0.97, EUV.z + MW / 2));
    anc('euvBeamIn', V(EUV.x + SLIT_L / 2, MT + 4.5 * Math.cos(CRA), EUV.z - 4.5 * Math.sin(CRA)));
    anc('euvBeamOut', V(EUV.x + SLIT_L / 2, MT + 4.5 * Math.cos(CRA), EUV.z + 4.5 * Math.sin(CRA)));
    // the light's strength at three places on the east edge of the beams: in, above the membrane; in, under it;
    // out, above it
    anc('eb0', V(EUV.x + SLIT_L / 2, EMY + 0.42, EUV.z - (EH + 0.42) * Math.tan(CRA) - ESLIT * 0.3));
    anc('eb1', V(EUV.x + SLIT_L / 2, MT + EH * 0.45, EUV.z - EH * 0.45 * Math.tan(CRA) - ESLIT * 0.3));
    anc('eb2', V(EUV.x + SLIT_L / 2, EMY + 0.42, EUV.z + (EH + 0.42) * Math.tan(CRA) + ESLIT * 0.3));
    anc('euvPassE', V(EUV.x + SLIT_L / 2, EMY, EUV.z));
    anc('euvGapE', V(EUV.x + EF[0] / 2, MT + EGAP * 0.5, EUV.z + EF[1] / 2));
    anc('euvStudE', V(EUV.x + STUDS[1][0] + 0.13, MT + 0.12, EUV.z + STUDS[1][1]));
    ancFn('exE', () => V(EUV.x + EF[0] / 2, MT + eParts.frame.position.y + EFH / 2, EUV.z));
    ancFn('exMem', () => V(EUV.x - EM[0] / 2, MT + eParts.mem.position.y + EBH, EUV.z));
    ancFn('exBorder', () => V(EUV.x - EF[0] / 2, MT + eParts.mem.position.y, EUV.z + EF[1] / 2));
    ancFn('exFrame', () => V(EUV.x - EF[0] / 2, MT + eParts.frame.position.y + EFH / 2, EUV.z + EF[1] / 2));
    anc('exStud', V(EUV.x + STUDS[0][0], MT + 0.15, EUV.z + STUDS[0][1] + 0.12));
    anc('p3', V(P3.x, EMY + 0.004, P3.z));
    anc('cone3W', V(P3.x - EUV_R * 0.6, MT + EH * 0.5, P3.z - EH * 0.5 * Math.tan(CRA)));
