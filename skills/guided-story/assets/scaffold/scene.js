    // =====================================================================
    // scene.js (SCAFFOLD): a shelf of parts built the way the reference pages build theirs. It is not your
    // model: see how each part is made, then delete everything below and build your subject from the parts
    // sheets in brief.md (references/modeling.md). A real scene is split into scene-1.js, scene-2.js … by
    // station (examples/pellicle) and runs to a thousand lines or more.
    //
    // Every part here is a body plus what holds it, feeds it and joins it to the next part, in a few
    // finishes (finish(grp, 'steel') …), standing on the floor with a shadow. That, not the number of
    // meshes, is what makes a model read as the real thing.
    // 1 unit = 1 m on this shelf (its parts are to no real scale); write down your own unit.
    // =====================================================================

    // ---------- emphasis: the groups kept bright in each beat; the rest fade to DIM ----------
    // A material belongs to one group (the first argument of every material factory and of finish()). A beat
    // names an emphasis set (emph); 'all' keeps everything bright and needs no entry. The floor's group is in
    // no set and never fades (DIMG.floor = 1); a magnified sample leaves entirely (DIMG.zoom = 0).
    const EMPH = {
      vessel: ['vessel'],
      plate: ['plate', 'beam'],
      pipe: ['pipe'],
      field: ['field'],
      zoom: ['sample', 'zoom'],
      data: ['data']
    };
    const DIM = 0.12;
    const DIMG = { floor: 1, zoom: 0 };

    // ---------- layout: every station's place in one table ----------
    const AT = { vessel: -10, plate: -5, pipe: 0, field: 5.5, sample: 10.5, data: 15.5 };
    floorGrid(0, 44, 14, 1, 3);

    // ---------- 1. a process vessel: turned shell, sight glass, flanges with bolts, legs, a nozzle ----------
    // Turned bodies are lathe profiles with a wall thickness (up the outside, back down the inside). The joints
    // carry flanges with bolt circles; the vessel stands on legs on a base plate; a nozzle with a valve leads
    // out. Each of these is one line, and together they say "vessel" where a cylinder says "placeholder".
    const vessel = group(AT.vessel, 0, 0);
    const shellLow = [[0, 0.72], [0.5, 0.74], [0.85, 0.82], [1.0, 0.95], [1.0, 1.25], [0.96, 1.25], [0.96, 0.97], [0.82, 0.86], [0.5, 0.78], [0, 0.76]];
    const shellTop = [[1.0, 2.25], [1.0, 2.45], [0.85, 2.7], [0.5, 2.86], [0.22, 2.9], [0.22, 3.05], [0.18, 3.05], [0.18, 2.88], [0.48, 2.82], [0.82, 2.66], [0.96, 2.45], [0.96, 2.25]];
    mesh(latheGeo(shellLow, 64), finish('vessel', 'steel'), 0, 0, 0, vessel);
    mesh(latheGeo(shellTop, 64), finish('vessel', 'steel'), 0, 0, 0, vessel);
    // the sight glass between the two flanges: see-through, with its outline
    const sightGeo = new T.CylinderGeometry(1.0, 1.0, 1.0, 64, 1, true);
    mesh(sightGeo, finish('vessel', 'quartz'), 0, 1.75, 0, vessel);
    edges(sightGeo, lineMat('vessel', 0xbfd8f2, 0.5), 0, 1.75, 0, vessel, 25);
    // the liquid (apply() sets its height from S.level)
    const liquid = mesh(new T.CylinderGeometry(0.95, 0.95, 1, 48), solid('vessel', 0x4a8fd6, { roughness: 0.2, transparent: true, opacity: 0.85 }), 0, 1.5, 0, vessel);
    // a flange with sixteen bolts at each joint
    [1.25, 2.25].forEach((y) => mesh(flangeGeo(0.97, 1.14, 0.09, 16, V(0, y, 0)), finish('vessel', 'steel'), 0, 0, 0, vessel));
    // a mounting ring, four legs on pads, a base plate
    mesh(torusGeo(1.03, 0.035, V(0, 1.05, 0)), finish('vessel', 'graphite'), 0, 0, 0, vessel);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
      mesh(strutGeo(V(sx * 0.82, 0.1, sz * 0.82), V(sx * 0.73, 1.05, sz * 0.73), 0.045), finish('vessel', 'graphite'), 0, 0, 0, vessel);
      mesh(roundBoxGeo(0.22, 0.04, 0.22, 0.04), finish('vessel', 'steel'), sx * 0.82, 0.1, sz * 0.82, vessel);
    });
    const baseGeo = roundBoxGeo(2.3, 0.08, 2.3, 0.1);
    mesh(baseGeo, finish('vessel', 'dark'), 0, 0.04, 0, vessel);
    // the nozzle on top: a flange, an elbow pipe, a valve with its handwheel, a pressure sensor with a light
    mesh(torusGeo(0.24, 0.03, V(0, 3.05, 0)), finish('vessel', 'steel'), 0, 0, 0, vessel);
    mesh(pipeGeo([V(0, 3.05, 0), V(0, 3.4, 0), V(1.0, 3.4, 0)], 0.1), finish('vessel', 'steel'), 0, 0, 0, vessel);
    mesh(roundBoxGeo(0.26, 0.26, 0.26, 0.04), finish('vessel', 'graphite'), 0.55, 3.4, 0, vessel);
    mesh(strutGeo(V(0.55, 3.53, 0), V(0.55, 3.72, 0), 0.02), finish('vessel', 'steel'), 0, 0, 0, vessel);
    mesh(torusGeo(0.15, 0.022, V(0.55, 3.72, 0)), finish('vessel', 'accent'), 0, 0, 0, vessel);
    mesh(roundBoxGeo(0.22, 0.16, 0.18, 0.03), finish('vessel', 'white'), -0.55, 2.86, 0, vessel);
    ledDot('vessel', 0x7fe0b0, -0.55, 2.88, 0.1, vessel, 0.05);
    blobShadow('vessel', AT.vessel, 0, 0, 1.7);

    // ---------- 2. a patterned plate on a stage, light through it (canvasTex, frameGeo, slabGeo, housing) ----------
    // The plate carries what it carries (a pattern painted on a canvas texture); it rests on a chuck that is a
    // frame (so the light can pass), on carriages on rails on two granite pedestals. The lamp under it sits
    // in a glass cover so its inside shows.
    const PY = 1.1;                                     // the plate's middle
    const plate = group(AT.plate, PY, 0);
    const plateGeo = new T.BoxGeometry(3, 0.16, 3);
    mesh(plateGeo, finish('plate', 'quartz'), 0, 0, 0, plate);
    edges(plateGeo, lineMat('plate', 0xbfd8f2, 0.55), 0, 0, 0, plate);
    const patMat = reg(new T.MeshStandardMaterial({
      map: canvasTex(512, 512, (ctx, w) => {
        ctx.clearRect(0, 0, w, w);
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) ctx.fillRect(40 + i * 112 + k * 14, 40 + j * 112, 7, 84);
      }),
      color: 0x1d2128, roughness: 0.35, metalness: 0.7, transparent: true, alphaTest: 0.5
    }), 'plate');
    mesh(flatGeo(new T.PlaneGeometry(3, 3)), patMat, 0, 0.083, 0, plate);
    // the chuck (a frame under the plate's rim), its carriages, rails and pedestals
    mesh(frameGeo(3.4, 3.4, 0.32, 0.1), finish('plate', 'ceramic'), 0, -0.18, 0, plate);
    [-1, 1].forEach((sx) => {
      const x = AT.plate + sx * 1.55;
      const ped = roundBoxGeo(0.7, PY - 0.36, 3.2, 0.06);
      mesh(ped, finish('plate', 'granite'), x, (PY - 0.36) / 2, 0);
      edges(ped, lineMat('plate', 0x0b0d10, 0.4), x, (PY - 0.36) / 2, 0, null, 25);
      box(0.14, 0.06, 3.1, finish('plate', 'steel'), x, PY - 0.33, 0);
      mesh(roundBoxGeo(0.34, 0.08, 0.6, 0.04), finish('plate', 'graphite'), x, PY - 0.26, 0);
      mesh(boltsGeo(0.12, 4, 0.04, V(x, PY - 0.22, 0)), finish('plate', 'steel'), 0, 0, 0);
    });
    // the lamp under the plate, in a glass cover; the light comes out of its lens
    mesh(roundBoxGeo(1.0, 0.36, 0.8, 0.06), finish('plate', 'graphite'), AT.plate, 0.18, 0);
    mesh(new T.CylinderGeometry(0.28, 0.32, 0.08, 40), finish('plate', 'chrome'), AT.plate, 0.4, 0);
    ledDot('plate', 0xffb35c, AT.plate + 0.36, 0.2, 0.41, null, 0.05);
    housing('plate', new T.BoxGeometry(1.2, 0.56, 1.0), AT.plate, 0.28, 0);
    const cBeam = new T.Color('#6CC8FF');
    const beamM = beamMat('beam', 0.5);
    mesh(slabGeo(V(0, 0.44, 0), V(0, 3.9, 0), 2.2, 0.7, cBeam, (f) => fadeEnds(f, 0.08, 0.4)), beamM, AT.plate, 0, 0);
    blobShadow('plate', AT.plate, 0, 0, 2.4);

    // ---------- 3. pipework with something flowing in it, its supports, a controller (pipeGeo, flowAlong, cabinet) ----------
    // Rigid pipe runs straight and turns in round bends; it is held by supports with clamps; its ends carry
    // flanges; a bellows takes up movement. What flows is drawn as itself, moving (flowAlong). The cabinet
    // and the display are what operates it; the person gives the size.
    const PP = [V(-2.0, 0.6, 0.8), V(-0.6, 0.6, 0.8), V(-0.6, 2.2, 0.8), V(-0.6, 2.2, -0.8), V(1.0, 2.2, -0.8), V(1.0, 2.2, -1.55)].map((q) => q.add(V(AT.pipe, 0, 0)));
    const pipeG = pipeGeo(PP, 0.16, 0.3, 24);
    mesh(pipeG, finish('pipe', 'quartz'), 0, 0, 0);
    // flanges at the joints and the ends; a bellows on the riser
    [[PP[0], V(-1, 0, 0)], [PP[5], V(0, 0, 1)], [V(AT.pipe - 0.6, 1.0, 0.8), V(0, -1, 0)], [V(AT.pipe - 0.6, 1.7, 0.8), V(0, 1, 0)]].forEach(([p, ax]) => {
      mesh(flangeGeo(0.15, 0.3, 0.06, 8, p, ax), finish('pipe', 'steel'), 0, 0, 0);
    });
    mesh(alignGeo(bellowsGeo(0.24, 0.6, 7, 0.05), V(AT.pipe - 0.6, 1.05, 0.8), V(0, 1, 0)), finish('pipe', 'steel'), 0, 0, 0);
    // supports from the floor, each with a clamp round the pipe
    [[V(AT.pipe - 1.4, 0, 0.8), 0.6, V(1, 0, 0)], [V(AT.pipe + 0.3, 0, -0.8), 2.2, V(1, 0, 0)]].forEach(([b, h, ax]) => {
      mesh(strutGeo(b, V(b.x, h - 0.2, b.z), 0.05), finish('pipe', 'graphite'), 0, 0, 0);
      mesh(roundBoxGeo(0.3, 0.04, 0.3, 0.04), finish('pipe', 'steel'), b.x, 0.02, b.z);
      mesh(torusGeo(0.2, 0.03, V(b.x, h, b.z), ax), finish('pipe', 'steel'), 0, 0, 0);
    });
    // what flows: drops travelling along the run (apply() moves them)
    const pipePath = pathOf(PP, false);
    const FLOW_SPEED = 0.12;
    const drops = flowAlong('pipe', pipePath, 12, { r: 0.08, color: 0x7fe0b0 });
    // the controller the pipe runs into, and its display
    cabinet('pipe', 1.4, 2.5, 0.8, { at: V(AT.pipe + 1.0, 0, -1.95), panels: [2, 3] });
    screenPanel('pipe', 0.9, 0.56, (ctx, w, h) => {
      ctx.fillStyle = '#0d1118';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2a3140';
      ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, h * i / 6); ctx.lineTo(w, h * i / 6); ctx.stroke(); }
      ctx.strokeStyle = '#7fe0b0';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * (0.62 - 0.3 * Math.exp(-((x / w - 0.55) ** 2) / 0.02) + 0.03 * Math.sin(x * 0.09)));
      ctx.stroke();
    }, { at: V(AT.pipe + 2.4, 0, 0.6), stand: 1.15, rotY: -0.45 });
    person('pipe', AT.pipe - 2.7, 0, -1.0, 1.75, 0.5);
    blobShadow('pipe', AT.pipe, 0, -0.2, 2.6, 2.0);

    // ---------- 4. a field of arrows over a plate (arrowSet) ----------
    const fieldGeo = roundBoxGeo(3.4, 0.1, 3.4, 0.08);
    mesh(fieldGeo, finish('field', 'dark'), AT.field, 0.45, 0);
    edges(fieldGeo, lineMat('field', 0x5b6070, 0.6), AT.field, 0.45, 0, null, 25);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => mesh(strutGeo(V(AT.field + sx * 1.4, 0, sz * 1.4), V(AT.field + sx * 1.4, 0.4, sz * 1.4), 0.06), finish('field', 'graphite'), 0, 0, 0));
    const NA = 49;
    const arrows = arrowSet(NA, flat('field', 0xa99bff), 0.05, 0.16);
    const arrowAt = (i) => [AT.field - 1.35 + (i % 7) * 0.45, -1.35 + Math.floor(i / 7) * 0.45];
    blobShadow('field', AT.field, 0, 0, 2.3);

    // ---------- 5. a small part, and a spot of it magnified (callout, textTex) ----------
    // What is too small to see is built as a magnified sample floating above the spot it enlarges, tied to it
    // by a call-out; never by drawing the small thing big in place.
    const sampleGeo = roundBoxGeo(2.4, 0.3, 2.4, 0.12);
    mesh(sampleGeo, finish('sample', 'silicon'), AT.sample, 0.5, 0);
    edges(sampleGeo, lineMat('sample', 0x5b6070, 0.6), AT.sample, 0.5, 0, null, 25);
    mesh(roundBoxGeo(2.7, 0.35, 2.7, 0.14), finish('sample', 'graphite'), AT.sample, 0.175, 0);
    const ZB = V(AT.sample - 0.3, 3.1, -0.4);           // the magnified block's middle
    const ZW = 1.8;
    const zLayers = [[0.22, 0xdfe6f2], [0.7, 0x8e86b8], [0.22, 0xdfe6f2]];
    let zy = ZB.y - 0.57;
    zLayers.forEach((l) => {
      const gm = new T.BoxGeometry(ZW, l[0], ZW);
      mesh(gm, solid('zoom', l[1], { roughness: 0.3 }), ZB.x, zy + l[0] / 2, ZB.z);
      edges(gm, lineMat('zoom', 0x9aa3b5, 0.55), ZB.x, zy + l[0] / 2, ZB.z);
      zy += l[0];
    });
    callout('zoom', V(AT.sample + 0.5, 0.66, 0.4), ZB, ZW, 1.14, 0.22);
    const tile = mesh(new T.PlaneGeometry(1.6, 0.8), basic('sample', { map: textTex('견본', '이름표', '#A99BFF') }), AT.sample, 1.6, 1.3);
    tile.rotation.x = -0.35;
    blobShadow('sample', AT.sample, 0, 0, 1.9);

    // ---------- 6. names and values as parts: tiles, a strip of cells, bars (textTex, inst, setColorAt) ----------
    // For subjects made of data rather than matter (a token, a packet, a record, a weight): give each thing a
    // tile with its name, show a list of numbers as a strip of cells whose colours are the values, and a
    // distribution as bars standing on a base. Then move them: tiles travel, cells change, bars grow.
    const WORDS = ['입력', '처리', '출력'];
    const tileGeo = new T.PlaneGeometry(1.3, 0.65);
    WORDS.forEach((w, i) => {
      const m = mesh(tileGeo, basic('data', { map: textTex(w, null, i === 1 ? '#FFC56B' : '#A99BFF') }), AT.data - 1.5 + i * 1.5, 0.36, 1.5);
      m.rotation.x = -0.9;                              // leaning back, so it reads from the front and from above
    });
    const CELLS = 10;
    const cells = inst(new T.BoxGeometry(0.11, 0.1, 0.3), solid('data', 0xffffff, { roughness: 0.5 }), WORDS.length * CELLS);
    const cellVal = (i, k) => hash(i, k, 7) * 2 - 1;    // illustrative values, −1 … 1
    const BARS = 6;
    const BAR_V = [0.05, 0.08, 0.47, 0.22, 0.12, 0.06];
    mesh(roundBoxGeo(3.9, 0.08, 0.7, 0.06), finish('data', 'graphite'), AT.data, 0.04, -0.9);
    const bars = inst(new T.BoxGeometry(0.4, 1, 0.4).translate(0, 0.5, 0), solid('data', 0xffffff, { roughness: 0.4 }), BARS);
    blobShadow('data', AT.data, 0, 0.5, 2.6, 2.2);

    // ---------- pick regions: a click on a part opens the chapter of its place ----------
    proxy('plate', AT.plate, 1.4, 0, 3.4, 2.8, 3.4, () => grpF('plate') > 0.3);
    proxy('pipe', AT.pipe, 1.3, -0.4, 4.6, 2.6, 3.2, () => grpF('pipe') > 0.3);

    // ---------- anchors: where the notes' leaders end and the names sit ----------
    // On the edge that faces the note (most notes stand to the east of their subject).
    anc('vesselE', V(AT.vessel + 1.13, 1.7, 0));
    anc('plateE', V(AT.plate + 1.7, PY, 0));
    anc('beamTop', V(AT.plate + 1.1, 3.2, 0));
    anc('pipeE', V(AT.pipe + 1.0, 2.4, -0.8));
    ancFn('drop', () => pipePath.at((g.time * FLOW_SPEED) % 1));
    anc('fieldE', V(AT.field + 1.7, 0.5, 0));
    anc('sampleE', V(AT.sample + 1.2, 0.6, 0));
    anc('zoomE', V(ZB.x + ZW / 2, ZB.y, ZB.z));
    anc('zoomTop', V(ZB.x, ZB.y + 0.6, ZB.z - ZW / 2));
    anc('dataE', V(AT.data + 2.1, 0.3, 1.5));
    ancEach('bar', BARS, (i) => V(AT.data - 1.5 + i * 0.6, 0.08 + 3.2 * BAR_V[i], -0.9));
