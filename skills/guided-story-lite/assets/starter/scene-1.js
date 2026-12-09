// scene-1.js: station 1, the model of chapter part1. Replace it with your first station
// (reference.md, "A station"; example/scene-*.js are finished ones). The whole file is one block { … }:
// names declared inside stay inside, so stations never clash.
{
  const X = 0;                                       // this station's place on the floor
  floorGrid(0, 24, 12, 1);                           // the floor: once, in scene-1.js, as big as the model

  // the parts: a body plus what holds it and joins it, in finishes (reference.md, "Modelling: what makes it look made")
  mesh(roundBoxGeo(3, 0.3, 2, 0.08), finish('part1', 'granite'), X, 0.15, 0);
  const lid = group(X, 0.3, 0);
  mesh(roundBoxGeo(2.2, 0.8, 1.4, 0.1), finish('part1', 'steel'), 0, 0.4, 0, lid);
  mesh(boltsGeo(0.5, 6, 0.05, V(0, 0.8, 0)), finish('part1', 'steel'), 0, 0, 0, lid);
  blobShadow('part1', X, 0, 0, 2.0, 1.4);

  // what the beats change, the director that changes it, and how it is drawn
  Object.assign(DEF, { part1Lift: 0 });              // the lid's lift, 0 … 1
  RATE.part1Lift = 4;
  DIRECT.part1 = (ph, st) => {
    if (ph === 'lift') S.part1Lift = sstep(0.3, 1.4, st);
  };
  APPLY.push(() => { lid.position.y = 0.3 + 1.0 * E.part1Lift; });

  // the camera's view of this station, and the anchors the notes point at
  VIEWS.part1 = [V(X, 0.9, 0), 0.35, 0.45, 4, 2.8, 'e'];
  anc('part1Top', V(X, 1.25, 0));
  ancFn('part1Lid', () => V(X + 1.1, lid.position.y + 0.4, 0));
}
