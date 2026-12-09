// scene-2.js: station 2, the hydraulic hose (chapter hose). It runs from the lever's outlet down to the
// bench, through a see-through section on two clips, and up into the caliper's banjo fitting.
{
  const Y = 3.4;                                      // the see-through section's axis
  const Z = 1.9;
  const G0 = -9.0;                                    // the section's ends
  const G1 = -3.6;
  const ax = V(1, 0, 0);
  const H1 = [V(-12.6, 6, 1.9), V(-11.4, 6, 1.9), V(-10.2, 5.0, 1.9), V(-9.5, 3.6, 1.9), V(G0, Y, Z)];
  const H2 = [V(G1, Y, Z), V(-2.6, 3.6, 1.8), V(-1.2, 5.6, 1.4), V(-0.4, 9.0, 0.9), V(0.0, 12.0, 0.5), V(0.9, 13.0, 0.1), V(1.6, 12.4, 0), V(1.7, 11.75, 0)];

  // the hose, its fittings, and the see-through section with the fluid core inside
  mesh(tubeGeo(H1, 0.32, 60, 14), finish('hose', 'cable'), 0, 0, 0);
  mesh(tubeGeo(H2, 0.32, 120, 14), finish('hose', 'cable'), 0, 0, 0);
  const glassGeo = alignGeo(new T.CylinderGeometry(0.45, 0.45, G1 - G0, 36, 1, true), V((G0 + G1) / 2, Y, Z), ax);
  mesh(glassGeo, finish('hose', 'quartz'), 0, 0, 0);
  edges(glassGeo, lineMat('hose', 0xbfd8f2, 0.45), 0, 0, 0, null, 25);
  const coreM = solid('hose', 0xd99a2b, { roughness: 0.25, transparent: true, opacity: 0.85, emissive: 0xd99a2b, emissiveIntensity: 0.15 });
  mesh(alignGeo(new T.CylinderGeometry(0.3, 0.3, G1 - G0, 28), V((G0 + G1) / 2, Y, Z), ax), coreM, 0, 0, 0);
  [G0, G1].forEach((x) => {
    mesh(alignGeo(new T.CylinderGeometry(0.62, 0.62, 0.6, 6), V(x, Y, Z), ax), finish('hose', 'steel'), 0, 0, 0);
    mesh(torusGeo(0.5, 0.08, V(x + (x === G0 ? 0.4 : -0.4), Y, Z), ax), finish('hose', 'steel'), 0, 0, 0);
  });
  // two clips on posts hold the section above the bench
  [-7.9, -4.7].forEach((x) => {
    mesh(roundBoxGeo(1.4, 0.24, 1.4, 0.1), finish('hose', 'granite'), x, 0.12, Z);
    mesh(strutGeo(V(x, 0.24, Z), V(x, Y - 0.5, Z), 0.12), finish('hose', 'steel'), 0, 0, 0);
    mesh(torusGeo(0.52, 0.1, V(x, Y, Z), ax), finish('hose', 'graphite'), 0, 0, 0);
    blobShadow('hose', x, 0, Z, 0.9);
  });

  // the pressure front: a gold glow that runs from the lever to the caliper
  const path = pathOf(H1.concat(H2));
  const pulseM = glow('hose', 0xffd27a, 0.9);
  const pulse = mesh(new T.SphereGeometry(0.55, 20, 14), pulseM, 0, 0, 0);

  // air bubbles at the top of the fluid; in bleeding they travel to the caliper's bleed nipple and out
  const bubbleM = solid('hose', 0xeaf4ff, { roughness: 0.1, transparent: true, opacity: 0.9 });
  const BX = [-8.2, -7.2, -6.3, -5.2, -4.3];
  const bubbles = BX.map((x, i) => mesh(new T.SphereGeometry(0.17 - i * 0.012, 16, 12), bubbleM, x, Y + 0.13, Z));
  const out = pathOf([V(-4.0, Y + 0.13, Z)].concat(H2.slice(1), [V(2.4, 11.2, 0.6), V(3.65, 11.6, 1.5), V(3.65, 12.6, 1.5), V(3.65, 14.0, 1.5)]));

  EMPH.chain = ['lever', 'hose', 'caliper'];
  EMPH.bleed = ['hose', 'caliper'];
  Object.assign(DEF, { hosePulse: 0, hosePress: 0, hoseAir: 0, hoseBleed: 0 });
  RATE.hosePress = 4;
  RATE.hoseAir = 4;
  DIRECT.hose = (ph, st) => {
    if (ph === 'pulse') { S.leverPull = sstep(0.3, 1.0, st); S.hosePulse = sstep(0.6, 1.5, st); S.caliperPress = sstep(1.4, 1.8, st); }
    else if (ph === 'pascal') { S.leverPull = 1; S.hosePress = 1; S.caliperPress = 1; }
    else if (ph === 'air') { const p = sstep(0.4, 1.8, st); S.hoseAir = 1; S.leverPull = 1.3 * p; S.hosePress = p; S.caliperPress = 0.35 * p; }
    else if (ph === 'bleed') { S.hoseAir = 1; S.hoseBleed = sstep(0.4, 2.8, st); S.caliperNipple = 1; }
  };
  APPLY.push(() => {
    const u = E.hosePulse;
    path.at(u, pulse.position);
    setK(pulseM, u > 0.005 && u < 0.995 ? 1 : 0);
    coreM.emissiveIntensity = 0.15 + 0.8 * Math.max(E.hosePress, E.leverFlow);
    bubbles.forEach((b, i) => {
      const t = clamp(E.hoseBleed * 1.6 - i * 0.12, 0, 1);
      if (t > 0) out.at(t, b.position);
      else b.position.set(BX[i], Y + 0.13, Z);
      const s = E.hoseAir * (1 - 0.55 * E.hosePress) * (t > 0.97 ? 0 : 1);
      b.scale.setScalar(Math.max(0.001, s));
    });
  });

  VIEWS.hose = [V(-6.3, Y + 0.2, Z), 0.3, 0.28, 7.4, 3.0, 'e'];
  VIEWS.hoseWide = [V(-9.0, 7.6, 1.0), 0.25, 0.32, 27, 12, 'e'];
  VIEWS.hoseBleed = [V(1.8, 11.0, 0.6), -0.55, 0.32, 6.4, 6.4, 'e'];
  anc('hoseEnd', V(G1 + 0.2, Y + 0.5, Z));
  anc('hoseCore', V(-5.6, Y + 0.45, Z + 0.2));
  anc('hoseNearLever', V(-10.6, 5.4, 2.2));
  anc('hoseNearCaliper', V(-0.5, 8.6, 1.3));
  ancFn('hoseBubble', () => bubbles[3].position.clone().add(V(0, 0.25, 0)));
}
