    // Beat views [target, theta, phi, width, height, dock] (theta from +z toward +x); a beat names its
    // view. width and height are how many scene units the subject spans on screen (a turned mask spans more
    // than its side: 15.2 × (cos θ + sin θ)), centred on target, kept tight
    // so that the note beside the subject stands close to the part it is about. dock is the side of the
    // subject where the note sits: the story reserves that side of the free screen, and flySpot pulls
    // back until the subject fits the rest.
    const VIEWS = {
      all: [V(0, 2.0, -4.5), 0.18, 0.6, 46, 30, 'e'],
      fronts: [V(0, 0.9, 6), 0.0, 0.55, 40, 15, 'e'],
      mats: [V(1, 2.5, -5), 0.25, 0.55, 40, 28, 'e'],
      // the DUV mask and pellicle; close-ups of the particle on the pattern (P1), on the membrane (P2), both
      duv: [V(-11, 0.7, 6), 0.3, 0.5, 19.5, 13, 'e'],
      duvPel: [V(-11, 0.9, 6.2), 0.35, 0.62, 19.5, 11, 'e'],
      duvX: [V(-11, 2.2, 6.2), 0.35, 0.38, 19.5, 9.8, 'e'],
      duvP1: [V(-13.4, 1.2, 6.45), 0.35, 0.4, 3.6, 3.0, 'e'],
      duvP2: [V(-8.6, 1.0, 5.65), 0.35, 0.3, 2.0, 1.6, 'e'],
      duvBoth: [V(-11.1, 1.0, 6.05), 0.12, 0.42, 7.0, 3.0, 'e'],
      duvVent: [V(-6.8, 0.9, 12.1), 0.15, 0.22, 3.4, 1.8, 'e'],
      duvCoat: [V(-10.5, 0.9, 1.4), 0.1, 0.62, 10, 5.5, 'e'],
      duvHaze: [V(-11, 0.7, 6), 0.25, 0.85, 12, 5, 'e'],
      // the EUV mask and pellicle; the beam seen from the side (in and out in one plane); the bulge seen
      // edge-on; a stud; the slit under the frame; the particle and cone of the EUV dive
      euv: [V(11, 3.0, 6), 0.55, 0.32, 20.5, 10, 'e'],
      euvBeam: [V(11, 2.1, 6), 1.45, 0.12, 6.5, 7, 'e'],
      euvPel: [V(11, 0.9, 6.2), 0.35, 0.62, 19.5, 11, 'e'],
      euvX: [V(11, 1.6, 6.2), 0.35, 0.38, 19.5, 7, 'e'],
      euvStud: [V(14.7, 1.2, 11.9), 0.35, 0.3, 3.4, 3.0, 'e'],
      euvGap: [V(18.2, 0.65, 11.6), 0.45, 0.18, 2.4, 1.1, 'e'],
      euvSide: [V(11, 1.0, 6), 0.08, 0.12, 15, 4, 'e'],
      euvP3: [V(14, 0.77, 7.38), 0.35, 0.3, 0.55, 0.45, 'e'],
      // the bench, Si up close, and the metals at its east end
      bench: [V(-11, 1.7, -15), 0.0, 0.28, 14.5, 7.0, 'e'],
      benchSi: [V(-16.0, 1.7, -15), 0.1, 0.28, 4.5, 6.5, 'e'],
      benchAl: [V(-8.0, 1.7, -15), 0.0, 0.28, 7.5, 6.5, 'e'],
      // the magnified samples, and their beams
      mesi: [V(6.8, 5.4, 4.4), 0.4, 0.35, 5.0, 4.0, 'e'],
      mesiBeam: [V(6.8, 4.3, 4.4), 0.4, 0.2, 4.5, 6.5, 'e'],
      cnt: [V(15.2, 5.2, -16.6), 0.4, 0.85, 5.0, 4.2, 'e'],
      cntBeam: [V(15.2, 4.4, -16.6), 0.4, 0.2, 4.5, 6.5, 'e'],
      // the next-generation station
      next: [V(11, 1.2, -15), 0.4, 0.5, 20, 12, 'e'],
      // its slit and beam, closer: the heat the membrane takes
      nextHeat: [V(11.6, 1.8, -15), 0.4, 0.55, 14, 8, 'e']
    };
    // Where each free-mode marker sits: at a corner of its part.
    const MARK = {
      duvMask: V(DUV.x - MW / 2, MT, DUV.z + MW / 2),
      duv: V(DUV.x + DF[0] / 2, DMY, DUV.z + DF[1] / 2),
      euvMask: V(EUV.x - MW / 2, MT, EUV.z + MW / 2),
      euv: V(EUV.x + EF[0] / 2, EMY, EUV.z + EF[1] / 2),
      bench: V(BEN.x - BENCH.length * TGAP / 2, TY - 1.9, BEN.z + 1.1),
      mesi: V(MSB.x - MSW / 2, MSB.y + MSH / 2, MSB.z + MSW / 2),
      cnt: V(CNB.x + CNW / 2, CNB.y + CNH / 2, CNB.z + CNW / 2),
      next: V(NXT.x - MW / 2, MT, NXT.z + MW / 2)
    };
    // Where the model goes on above (n) or to the left (w) of a view's subject: a note placed there would
    // cover it, so the story prefers the other sides.
    HOOK.covers = (key) => {
      if (key === 'all' || key === 'mats' || /^bench/.test(key)) return { n: false, w: false };
      if (key === 'next' || key === 'cnt' || key === 'cntBeam' || key === 'mesi' || key === 'mesiBeam') return { n: false, w: true };
      return { n: true, w: /^(euv|fronts)/.test(key) };
    };
