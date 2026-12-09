// scene-3.js: station 3, the caliper (chapter caliper). It straddles the rotor's rim at nine o'clock: two
// see-through halves joined by a bridge outside the rim, a piston in each facing the rotor, a pad in front of
// each piston, brake fluid behind each piston. The pad gap is drawn wider than it is (2.5 mm, not a fraction
// of a millimetre). The camera looks down on it from the hose side, so the stack reads left to right.
{
  const CX = 2.85;
  const CY = 9.5;
  const GAP = 0.25;                                   // pad to rotor at rest, drawn
  const ZE = 2.6;                                     // the end of each fluid chamber
  const PL = 1.0;                                     // piston length
  const az = V(0, 0, 1);
  const zc = (r, len, n) => alignGeo(new T.CylinderGeometry(r, r, len, n || 40), null, az);
  const glassLine = lineMat('caliper', 0xbfd8f2, 0.5);

  // the body: two see-through halves, the bridge that joins them outside the rotor's rim, the pad pin
  const half = roundBoxGeo(2.8, 3.8, 1.9, 0.35);
  [1, -1].forEach((s) => {
    mesh(half, finish('caliper', 'quartz'), CX, CY, s * 1.9);
    edges(half, glassLine, CX, CY, s * 1.9, null, 25);
  });
  const bridge = roundBoxGeo(0.45, 3.4, 2.1, 0.15);
  mesh(bridge, finish('caliper', 'quartz'), 1.68, CY, 0);
  edges(bridge, glassLine, 1.68, CY, 0, null, 25);
  mesh(strutGeo(V(CX + 1.05, CY + 2.0, -2.9), V(CX + 1.05, CY + 2.0, 2.9), 0.08), finish('caliper', 'steel'), 0, 0, 0);
  // the banjo fitting where the hose comes in, and the bleed nipple with a ring that lights when it is open
  mesh(alignGeo(new T.CylinderGeometry(0.5, 0.5, 0.45, 6), V(1.6, CY + 2.12, 0)), finish('caliper', 'steel'), 0, 0, 0);
  mesh(alignGeo(new T.CylinderGeometry(0.3, 0.3, 0.5, 6), V(CX + 0.8, CY + 2.15, 1.5)), finish('caliper', 'steel'), 0, 0, 0);
  mesh(alignGeo(new T.CylinderGeometry(0.16, 0.2, 0.55, 16), V(CX + 0.8, CY + 2.6, 1.5)), finish('caliper', 'steel'), 0, 0, 0);
  const nipM = glow('caliper', 0xffd27a, 0.9);
  mesh(torusGeo(0.32, 0.06, V(CX + 0.8, CY + 2.95, 1.5)), nipM, 0, 0, 0);

  // the mount: an adapter plate with two bolts, on a post standing on the bench behind the rotor
  mesh(roundBoxGeo(2.6, 2.8, 0.35, 0.2), finish('caliper', 'graphite'), CX, CY - 0.5, -3.05);
  mesh(boltsGeo(0.9, 2, 0.42, V(CX, CY - 0.5, -3.25), V(0, 0, -1)), finish('caliper', 'steel'), 0, 0, 0);
  mesh(roundBoxGeo(0.8, 1.2, 1.4, 0.15), finish('caliper', 'graphite'), CX, CY - 1.6, -3.55);
  mesh(strutGeo(V(CX, 0.3, -3.9), V(CX, CY - 1.5, -3.9), 0.3), finish('caliper', 'steel'), 0, 0, 0);
  mesh(roundBoxGeo(2.4, 0.3, 2.4, 0.12), finish('caliper', 'granite'), CX, 0.15, -3.9);
  blobShadow('caliper', CX, 0, -3.7, 1.5);

  // each side: the fluid behind the piston, the piston, its square seal, the pad (lining and backing plate)
  const pistonM = finish('caliper', 'ceramic', { emissive: 0xffd27a, emissiveIntensity: 0 });
  const padM = finish('caliper', 'dark', { emissive: 0xff6a2a, emissiveIntensity: 0 });
  const sealM = solid('caliper', 0x2a2f38, { roughness: 0.8, emissive: 0xffd27a, emissiveIntensity: 0 });
  const fluidM = solid('caliper', 0xd99a2b, { roughness: 0.25, transparent: true, opacity: 0.75, emissive: 0xd99a2b, emissiveIntensity: 0.2 });
  const vaporM = solid('caliper', 0xf4f8ff, { roughness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.25 });
  const sides = [1, -1].map((s) => {
    const fluid = mesh(zc(0.98, 1, 32).translate(0, 0, 0.5), fluidM, CX, CY, s * ZE);
    const piston = mesh(zc(1.0, PL), pistonM, CX, CY, 0);
    mesh(torusGeo(1.04, 0.08, V(CX, CY, s * 1.25), az), sealM, 0, 0, 0);
    const pad = group(CX, CY, 0);
    mesh(roundBoxGeo(1.9, 3.6, 0.22, 0.2), finish('caliper', 'steel'), 0, 0, s * 0.11, pad);
    mesh(roundBoxGeo(1.7, 3.3, 0.35, 0.2), padM, 0, 0, -s * 0.175, pad);
    const vapor = [[-0.45, 0.55], [0.2, 0.7], [0.55, 0.1], [-0.2, -0.3]].map(([x, y], i) =>
      mesh(new T.SphereGeometry(0.2 - i * 0.025, 14, 10), vaporM, CX + x, CY + y, s * (ZE - 0.32)));
    return { s, fluid, piston, pad, vapor };
  });
  // the clamping force on each pad: gold arrows pointing at the rotor, beside the caliper
  const arrowM = glow('caliper', 0xffd27a, 0.95);
  const arrows = [1, -1].map((s) => {
    const a = group(CX + 1.9, CY + 1.2, s * 1.4);
    mesh(zc(0.07, 0.9).translate(0, 0, s * 0.45), arrowM, 0, 0, 0, a);
    mesh(alignGeo(new T.ConeGeometry(0.22, 0.45, 20), V(0, 0, -s * 0.05), V(0, 0, -s)), arrowM, 0, 0, 0, a);
    return a;
  });

  Object.assign(DEF, { caliperPress: 0, caliperHi: 0, caliperForce: 0, caliperSeal: 0, caliperNipple: 0, caliperHeat: 0, caliperBoil: 0 });
  RATE.caliperPress = 6;
  RATE.caliperHi = 4;
  RATE.caliperHeat = 2;
  DIRECT.caliper = (ph, st) => {
    if (ph === 'press') S.caliperPress = sstep(0.5, 1.2, st);
    else if (ph === 'area') { S.caliperPress = 1; S.caliperHi = 1; S.leverPull = 1; }
    else if (ph === 'clamp') { S.caliperPress = 1; S.caliperForce = sstep(0.3, 0.9, st); S.rotorSpeed = 0; }
    else if (ph === 'release') { S.caliperPress = 1 - sstep(0.9, 1.6, st); S.caliperSeal = 1; S.leverPull = 1 - sstep(0.6, 1.4, st); }
  };
  APPLY.push(() => {
    const travel = GAP * Math.min(1, E.caliperPress);
    sides.forEach(({ s, fluid, piston, pad, vapor }) => {
      const face = s * (0.09 + GAP - travel);       // the lining's face; 0.09 is the rotor's half thickness
      pad.position.z = face + s * 0.35;
      piston.position.z = face + s * (0.57 + PL / 2);
      fluid.scale.z = -s * (ZE - Math.abs(piston.position.z) - PL / 2);
      vapor.forEach((v) => v.scale.setScalar(Math.max(0.001, E.caliperBoil)));
    });
    pistonM.emissiveIntensity = 0.55 * E.caliperHi;
    sealM.emissiveIntensity = 0.7 * E.caliperSeal;
    padM.emissiveIntensity = 1.2 * E.caliperHeat;
    fluidM.emissiveIntensity = 0.2 + 0.6 * Math.max(E.caliperPress * 0.5, E.caliperHi);
    setK(nipM, E.caliperNipple);
    setK(arrowM, E.caliperForce);
    arrows.forEach((a, i) => { a.position.z = (i ? -1 : 1) * (1.5 - 0.25 * E.caliperForce); });
  });

  VIEWS.caliper = [V(CX + 0.3, CY + 0.2, 0), -1.4, 0.6, 8.6, 6.8, 'e'];
  ancFn('caliperPiston', () => V(CX - 0.95, CY + 0.3, sides[0].piston.position.z + 0.2));
  ancFn('caliperPad', () => V(CX - 0.85, CY + 0.3, sides[0].pad.position.z + 0.1));
  anc('caliperSeal', V(CX - 0.9, CY + 0.75, 1.25));
  anc('caliperFluid', V(CX - 0.6, CY + 0.8, ZE - 0.25));
  anc('caliperNipple', V(CX + 0.8, CY + 3.0, 1.5));
  anc('caliperArrow', V(CX + 1.9, CY + 1.2, 1.9));
  anc('caliperBridge', V(1.5, CY + 1.7, 0.8));
}
