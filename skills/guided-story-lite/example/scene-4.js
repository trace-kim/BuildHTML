// scene-4.js: station 4, the rotor on its hub (chapter rotor). A 160 mm rotor turns on an axle held by a
// stand behind it; the caliper (scene-3.js) grips its rim at nine o'clock. Heat is drawn dull red to orange.
{
  const RC = V(10, 9.5, 0);                           // the axle's centre
  const TH = 0.18;                                    // rotor thickness (1.8 mm)
  const circle = (path, r, x, y, cw) => { path.absarc(x || 0, y || 0, r, 0, Math.PI * 2, !!cw); return path; };
  const plate = (shape) => new T.ExtrudeGeometry(shape, { depth: TH, bevelEnabled: false, curveSegments: 64 }).translate(0, 0, -TH / 2);

  // the rotor: a braking ring drilled with cooling holes, six swept arms, a carrier with six bolts
  const rotor = group(RC.x, RC.y, RC.z);
  const ring = circle(new T.Shape(), 8);
  ring.holes.push(circle(new T.Path(), 6.2, 0, 0, true));
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * Math.PI * 2;
    const r = i % 2 ? 6.75 : 7.45;
    ring.holes.push(circle(new T.Path(), 0.22, r * Math.cos(a), r * Math.sin(a), true));
  }
  const ringM = finish('rotor', 'steel', { emissive: 0xff5a1a, emissiveIntensity: 0 });
  const ringBase = ringM.color.clone();
  mesh(plate(ring), ringM, 0, 0, 0, rotor);
  const carrier = circle(new T.Shape(), 3.0);
  carrier.holes.push(circle(new T.Path(), 1.7, 0, 0, true));
  mesh(plate(carrier), finish('rotor', 'steel'), 0, 0, 0, rotor);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const arm = mesh(roundBoxGeo(0.75, 3.6, TH, 0.3), finish('rotor', 'steel'), 4.6 * Math.cos(a + 0.12), 4.6 * Math.sin(a + 0.12), 0, rotor);
    arm.rotation.z = a + 0.12 - Math.PI / 2 + 0.35;
  }
  mesh(boltsGeo(2.35, 6, 0.38, V(0, 0, TH / 2), V(0, 0, 1)), finish('rotor', 'steel'), 0, 0, 0, rotor);

  // the hub behind it with two spoke flanges, the axle, its nuts, and the stand that holds the axle
  const hubGeo = alignGeo(latheGeo([[0, -3.0], [1.6, -3.0], [1.6, -2.7], [1.1, -2.5], [1.1, -0.6], [1.75, -0.5], [1.75, -0.12], [0, -0.12]], 48), null, V(0, 0, 1));
  mesh(hubGeo, finish('rotor', 'aluminium'), RC.x, RC.y, 0);
  mesh(torusGeo(2.0, 0.18, V(RC.x, RC.y, -2.85), V(0, 0, 1)), finish('rotor', 'aluminium'), 0, 0, 0);
  mesh(strutGeo(V(RC.x, RC.y, -4.4), V(RC.x, RC.y, 0.9), 0.42), finish('rotor', 'steel'), 0, 0, 0);
  mesh(alignGeo(new T.CylinderGeometry(0.75, 0.75, 0.5, 6), V(RC.x, RC.y, 0.75), V(0, 0, 1)), finish('rotor', 'steel'), 0, 0, 0);
  mesh(roundBoxGeo(1.6, 1.6, 1.0, 0.2), finish('rotor', 'graphite'), RC.x, RC.y, -4.4);
  mesh(strutGeo(V(RC.x, 0.3, -4.4), V(RC.x, RC.y - 0.8, -4.4), 0.35), finish('rotor', 'steel'), 0, 0, 0);
  mesh(roundBoxGeo(4.0, 0.3, 2.6, 0.12), finish('rotor', 'granite'), RC.x, 0.15, -4.4);
  blobShadow('rotor', RC.x, 0, -2.2, 4.4, 2.8);

  // heat leaving the ring: orange glints that rise off it
  const NH = 36;
  const heatM = glow('rotor', 0xff8a3c, 0.85);
  const heat = inst(new T.SphereGeometry(0.16, 8, 6), heatM, NH);

  let angle = 0;
  EMPH.brake = ['caliper', 'rotor'];
  Object.assign(DEF, { rotorSpeed: 1.2, rotorHeat: 0, rotorAir: 0 });
  RATE.rotorSpeed = 2.5;
  RATE.rotorHeat = 1.5;
  RATE.rotorAir = 3;
  DIRECT.rotor = (ph, st) => {
    if (ph === 'stop') { S.rotorSpeed = 4 * (1 - sstep(0.9, 2.4, st)); S.caliperPress = sstep(0.6, 0.9, st); S.rotorHeat = 0.15 * sstep(0.9, 2.4, st); }
    else if (ph === 'heat') { S.rotorSpeed = 2; S.caliperPress = 1; S.rotorHeat = sstep(0.3, 3.0, st); S.caliperHeat = sstep(1.5, 3.4, st); }
    else if (ph === 'boil') {
      S.rotorSpeed = 2; S.rotorHeat = 1; S.caliperHeat = 1; S.caliperBoil = sstep(0.4, 1.4, st);
      S.leverPull = 1.35 * sstep(1.2, 2.2, st); S.caliperPress = 1 - 0.7 * sstep(1.2, 2.2, st);
    } else if (ph === 'cool') { S.rotorSpeed = 3; S.rotorHeat = 1 - 0.5 * sstep(0.3, 3.6, st); S.rotorAir = 1; }
  };
  APPLY.push((dt) => {
    angle += dt * E.rotorSpeed;
    rotor.rotation.z = -angle;
    const h = E.rotorHeat;
    const hot = Math.max(0, (h - 0.25) / 0.75);     // steel glows only when it is really hot: none below a quarter
    ringM.color.copy(ringBase).multiplyScalar(1 - 0.55 * h);
    ringM.emissive.setRGB(1, 0.1 + 0.25 * h, 0.02);
    ringM.emissiveIntensity = 1.1 * hot * hot;
    for (let i = 0; i < NH; i++) {
      const a = (i / NH) * Math.PI * 2;
      const f = frac(g.time * 0.35 + hash(i, 3, 1));
      const s = E.rotorAir * (0.4 + 0.6 * E.rotorHeat) * (1 - f);
      putInst(heat, i, RC.x + 7.3 * Math.cos(a), RC.y + 7.3 * Math.sin(a) + 2.2 * f, (i % 2 ? 0.25 : -0.25), Math.max(0.001, s), 0, Math.max(0.001, s), Math.max(0.001, s));
    }
  });

  VIEWS.rotor = [V(9.6, 9.5, 0), 0.3, 0.22, 18.5, 17.5, 'e'];
  VIEWS.rotorHeat = [V(5.6, 10.0, 0), 0.4, 0.25, 11.5, 10.5, 'e'];
  anc('rotorRing', V(RC.x + 7.6 * Math.cos(-0.35), RC.y + 7.6 * Math.sin(-0.35), 0.1));
  anc('rotorContact', V(4.0, 11.7, 0.15));
  anc('rotorHub', V(RC.x + 1.7, RC.y - 0.6, 0.4));
  anc('rotorTop', V(RC.x + 4.6, RC.y + 6.4, 0.1));
}
