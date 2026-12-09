    // =====================================================================
    // ENGINE (lite) · lite-scene-post.js. Runs after the station files, before rig.js. It plays the part of
    // the full skill's direct.js, apply.js and views.js, and fills in what a lite topic may leave out:
    //   S and E from DEF; apply(); a do-nothing director and an emphasis set (the group named after the
    //   chapter) for a chapter that has none; VIEWS.all framing the whole model; a 자유 탐색 marker and a pick
    //   region for every chapter's place, from its view.
    // =====================================================================
    Object.assign(S, DEF);
    Object.assign(E, DEF);
    const resetS = () => { Object.assign(S, DEF); };
    function apply(dt, all) {
      follow(E, RATE, dt, all);
      for (let i = 0; i < APPLY.length; i++) APPLY[i](dt, all);
    }
    CHAPTERS.forEach((c) => {
      if (!DIRECT[c.dir]) DIRECT[c.dir] = () => {};
      if (c.emph && c.emph !== 'all' && !EMPH[c.emph]) EMPH[c.emph] = [c.emph];
    });
    if (!VIEWS.all) {
      // the bounding box of every lit part (not the floor, the pick regions or instanced dots), seen at a
      // three-quarter angle
      const bb = new T.Box3();
      const one = new T.Box3();
      scene.updateMatrixWorld(true);
      scene.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.visible || !o.geometry) return;
        const grp = o.material && o.material.userData ? o.material.userData.grp : null;
        if (!grp || grp === 'floor') return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        bb.union(one);
      });
      if (bb.isEmpty()) bb.set(V(-5, 0, -5), V(5, 3, 5));
      const c = bb.getCenter(new T.Vector3());
      const s = bb.getSize(new T.Vector3());
      const th = 0.3;
      const ph = 0.45;
      const w = s.x * Math.cos(th) + s.z * Math.sin(th);
      const h = s.y * Math.cos(ph) + (s.z * Math.cos(th) + s.x * Math.sin(th)) * Math.sin(ph);
      VIEWS.all = [c, th, ph, Math.max(2, w * 1.05), Math.max(1.5, h * 1.05), 'e'];
    }
    CHAPTERS.forEach((c) => {
      const v = VIEWS[c.view];
      if (!c.place || !v) return;
      if (!MARK[c.place]) MARK[c.place] = v[0].clone();
      if (!pickList.some((m) => m.userData.part === c.place)) {
        const grp = (EMPH[c.emph] || [c.emph])[0];
        proxy(c.place, v[0].x, v[0].y, v[0].z, v[3] * 0.6, v[4] * 0.6, v[3] * 0.6, () => grpF(grp) > 0.3);
      }
    });
    // for the build's check in Node (scripts/runtime.mjs)
    g.lite = { scene: scene, S: S, E: E, mats: mats, finishes: Object.keys(_finCache) };
