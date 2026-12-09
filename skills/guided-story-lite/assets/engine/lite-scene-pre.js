    // =====================================================================
    // ENGINE (lite) · lite-scene-pre.js. Runs after kit.js, before the station files (scene-*.js). The
    // registries a station fills; a station never declares these again, it adds to them:
    //   Object.assign(DEF, { brakePull: 0 })        the model at rest: every value a beat can change
    //   DIRECT.brake = (ph, st, ct) => { … }        a chapter's director: writes S for the beat's phase
    //   APPLY.push((dt, all) => { … })              writes E (S eased by RATE) into the meshes every frame
    //   RATE.brakePull = 4                          S.brakePull eases into E.brakePull at this rate
    //   VIEWS.brake = [target, theta, phi, w, h, dock]   EMPH.brake = ['brake', 'fluid']   DIMG.x = 0
    // S (live state) and E (eased copy) are filled from DEF after every station has run; read them only
    // inside DIRECT and APPLY functions.
    // =====================================================================
    const DEF = { emph: null };
    const S = {};
    const E = {};
    const DIRECT = {};
    const APPLY = [];
    const RATE = {};
    const VIEWS = {};
    const MARK = {};
    const EMPH = {};
    const DIMG = { floor: 1 };
    const DIM = PAGE.dim || 0.14;
    // show a material group, or one material, at strength k (0 hidden … 1 its own opacity)
    const grpK = (grp, k) => mats.forEach((m) => { if (m.userData.grp === grp) m.userData.k = k; });
    const setK = (m, k) => { m.userData.k = k; };
