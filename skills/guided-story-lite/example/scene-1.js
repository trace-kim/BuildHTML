// scene-1.js: station 1, the lever and its master cylinder (chapter lever). 1 unit = 10 mm.
// The brake lies on a test bench: the handlebar on two stands (left), the hose (middle), the caliper and
// the rotor on their stands (right). Parts that hold brake fluid are drawn see-through; amber is fluid.
{
  floorGrid(0, 56, 16, 1, -4, 0);                     // the floor under every station: once, in scene-1.js
  const Y = 6;                                         // the bar's axis
  const Z = 1.9;                                       // the master cylinder's axis, in front of the bar
  const XA = -19.2;                                    // the cylinder's back end
  const XB = -13.4;                                    // its outlet end
  const PX0 = -18.25;                                  // the piston's middle at rest
  const ax = V(1, 0, 0);
  const alongX = (r, len, open) => alignGeo(new T.CylinderGeometry(r, r, len, 36, 1, !!open), null, ax);

  // the handlebar, its grip and the lever's clamp; two bench stands hold the bar
  mesh(strutGeo(V(-26, Y, 0), V(-11.5, Y, 0), 1.1, 32), finish('lever', 'graphite'), 0, 0, 0);
  mesh(alignGeo(new T.CylinderGeometry(1.55, 1.55, 4.8, 40), V(-23.6, Y, 0), ax), finish('lever', 'dark'), 0, 0, 0);
  for (let i = 0; i < 9; i++) mesh(torusGeo(1.55, 0.08, V(-25.6 + i * 0.5, Y, 0), ax), finish('lever', 'dark'), 0, 0, 0);
  mesh(torusGeo(1.45, 0.22, V(-21.1, Y, 0), ax), finish('lever', 'steel'), 0, 0, 0);       // the grip's lock ring
  mesh(torusGeo(1.25, 0.32, V(-19.7, Y, 0), ax), finish('lever', 'graphite'), 0, 0, 0);    // the lever's clamp
  mesh(boltsGeo(0, 1, 0.4, V(-19.7, Y - 1.55, 0), V(0, -1, 0)), finish('lever', 'steel'), 0, 0, 0);
  [-22.0, -12.4].forEach((x) => {
    mesh(roundBoxGeo(2.6, 0.3, 2.6, 0.12), finish('lever', 'granite'), x, 0.15, 0);
    mesh(strutGeo(V(x, 0.3, 0), V(x, Y - 1.4, 0), 0.22), finish('lever', 'steel'), 0, 0, 0);
    mesh(roundBoxGeo(0.9, 0.5, 0.9, 0.1), finish('lever', 'graphite'), x, Y - 1.35, 0);
    mesh(torusGeo(1.2, 0.14, V(x, Y, 0), ax), finish('lever', 'steel'), 0, 0, 0);
    blobShadow('lever', x, 0, 0, 1.6);
  });

  // the lever body: a bridge from the clamp, the see-through cylinder, its end caps and the outlet
  mesh(roundBoxGeo(1.4, 1.3, 1.9, 0.25), finish('lever', 'graphite'), -19.3, Y, 0.95);
  const cylGeo = alongX(0.95, XB - XA, true);
  mesh(cylGeo, finish('lever', 'quartz'), (XA + XB) / 2, Y, Z);
  edges(cylGeo, lineMat('lever', 0xbfd8f2, 0.45), (XA + XB) / 2, Y, Z, null, 25);
  mesh(alignGeo(new T.CylinderGeometry(1.05, 1.05, 0.5, 40), V(XA - 0.2, Y, Z), ax), finish('lever', 'graphite'), 0, 0, 0);
  mesh(alignGeo(new T.CylinderGeometry(1.05, 0.7, 0.6, 40), V(XB + 0.25, Y, Z), ax), finish('lever', 'graphite'), 0, 0, 0);
  mesh(alignGeo(new T.CylinderGeometry(0.55, 0.55, 0.5, 6), V(XB + 0.8, Y, Z), ax), finish('lever', 'steel'), 0, 0, 0);

  // inside: the piston with its two seals, the pushrod behind it, the fluid and the return spring ahead
  const piston = group(PX0, Y, Z);
  mesh(alongX(0.52, 1.3), finish('lever', 'steel'), 0, 0, 0, piston);
  [-0.45, 0.45].forEach((x) => mesh(torusGeo(0.52, 0.06, V(x, 0, 0), ax), finish('lever', 'dark'), 0, 0, 0, piston));
  const rod = group(XA - 0.2, Y, Z);
  mesh(alignGeo(new T.CylinderGeometry(0.16, 0.16, 1, 12), V(0.5, 0, 0), ax), finish('lever', 'steel'), 0, 0, 0, rod);
  const fluidM = solid('lever', 0xd99a2b, { roughness: 0.25, transparent: true, opacity: 0.85, emissive: 0xd99a2b, emissiveIntensity: 0.15 });
  const fluid = mesh(alignGeo(new T.CylinderGeometry(0.5, 0.5, 1, 32), V(-0.5, 0, 0), ax), fluidM, XB - 0.1, Y, Z);
  const coil = [];
  for (let i = 0; i <= 120; i++) coil.push(V(-i / 120, 0.32 * Math.cos(i * 0.42), 0.32 * Math.sin(i * 0.42)));
  const spring = mesh(tubeGeo(coil, 0.045, 160, 6), finish('lever', 'steel'), XB - 0.1, Y, Z);

  // the reservoir on top (see-through, its fluid level inside), its cover with two screws, the port below
  const RX = -16.6;
  const resGeo = roundBoxGeo(3.6, 1.2, 1.5, 0.25);
  mesh(resGeo, finish('lever', 'quartz'), RX, Y + 1.55, Z);
  edges(resGeo, lineMat('lever', 0xbfd8f2, 0.45), RX, Y + 1.55, Z, null, 25);
  const resFluid = mesh(new T.BoxGeometry(3.3, 1, 1.25).translate(0, 0.5, 0), fluidM, RX, Y + 1.0, Z);
  mesh(roundBoxGeo(3.8, 0.2, 1.7, 0.25), finish('lever', 'graphite'), RX, Y + 2.25, Z);
  mesh(boltsGeo(1.4, 2, 0.28, V(RX, Y + 2.35, Z)), finish('lever', 'steel'), 0, 0, 0);
  const portM = glow('lever', 0xffd27a, 0.9);
  mesh(strutGeo(V(-17.45, Y + 0.6, Z), V(-17.45, Y + 1.05, Z), 0.09), portM, 0, 0, 0);
  const drops = flowAlong('lever', pathOf([V(-17.45, Y + 1.05, Z), V(-17.45, Y + 0.35, Z)], false), 3, { r: 0.09, color: 0xd99a2b });

  // the blade: it turns about the pivot pin, toward the grip; two gold lines show its long and short arm
  const P = V(-19.0, Y, 3.0);
  mesh(strutGeo(V(P.x, Y - 0.6, P.z), V(P.x, Y + 0.6, P.z), 0.16), finish('lever', 'steel'), 0, 0, 0);
  mesh(roundBoxGeo(1.0, 0.9, 1.6, 0.25), finish('lever', 'graphite'), P.x, Y, 2.35);
  const blade = group(P.x, P.y, P.z);
  mesh(roundBoxGeo(7.0, 0.42, 0.8, 0.2), finish('lever', 'aluminium'), -3.7, -0.25, 0.25, blade);
  mesh(new T.SphereGeometry(0.32, 20, 14), finish('lever', 'aluminium'), -7.15, -0.25, 0.25, blade);
  mesh(roundBoxGeo(0.7, 0.5, 0.9, 0.15), finish('lever', 'aluminium'), 0.25, 0, -0.45, blade);
  const armM = glow('lever', 0xffd27a, 0.95);
  mesh(strutGeo(V(0, 0.75, 0), V(-6.3, 0.75, 0.3), 0.06), armM, 0, 0, 0, blade);
  mesh(strutGeo(V(0, 0.75, 0), V(0.35, 0.75, -0.9), 0.06), armM, 0, 0, 0, blade);
  mesh(new T.SphereGeometry(0.14, 16, 12), armM, 0, 0.75, 0, blade);
  blobShadow('lever', -18.5, 0, 1.2, 3.2, 1.6);

  Object.assign(DEF, { leverPull: 0, leverFlow: 0, leverPort: 0, leverArms: 0 });
  RATE.leverPull = 5;
  RATE.leverPort = 4;
  DIRECT.lever = (ph, st) => {
    if (ph === 'pull') S.leverPull = sstep(0.5, 1.5, st);
    else if (ph === 'ratio') { S.leverPull = 0.4; S.leverArms = 1; }
    else if (ph === 'push') { S.leverPull = sstep(0.4, 1.6, st); S.leverFlow = sstep(0.4, 1.2, st); }
    else if (ph === 'refill') { S.leverPull = 1 - sstep(0.3, 1.2, st); S.leverPort = sstep(1.1, 1.5, st); }
  };
  APPLY.push(() => {
    const pull = Math.min(1.35, E.leverPull);
    blade.rotation.y = -0.18 * pull;
    const px = PX0 + 1.0 * pull;
    piston.position.x = px;
    rod.scale.x = px - 0.65 - (XA - 0.2);
    const len = XB - 0.1 - (px + 0.65);
    fluid.scale.x = len;
    spring.scale.x = len;
    fluidM.emissiveIntensity = 0.15 + 0.75 * E.leverFlow;
    resFluid.scale.y = 0.75 - 0.1 * E.leverPort;
    setK(portM, E.leverPort);
    drops.update(g.time * 0.9, E.leverPort);
    setK(armM, E.leverArms);
  });

  VIEWS.lever = [V(-16.4, Y + 0.6, Z), 0.42, 0.3, 7.6, 4.2, 'e'];
  VIEWS.leverTop = [V(-21.6, Y, 1.4), 0.2, 1.05, 9.8, 5.2, 'e'];
  anc('leverPivot', V(P.x, Y + 0.65, P.z));
  anc('leverFinger', V(-6.2, 0.8, 0.3), blade);
  anc('leverShort', V(0.35, 0.8, -0.9), blade);
  ancFn('leverPiston', () => V(piston.position.x + 0.3, Y + 0.55, Z + 0.4));
  anc('leverFluid', V(-14.4, Y + 0.6, Z + 0.6));
  anc('leverRes', V(RX + 1.8, Y + 1.7, Z + 0.7));
  anc('leverPort', V(-17.3, Y + 0.95, Z + 0.4));
}
