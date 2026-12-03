    // =====================================================================
    // views.js (SCAFFOLD): the camera's views and the 자유 탐색 markers.
    //
    // VIEWS[key] = [target, theta, phi, width, height, dock]
    //   target        the point the camera looks at (the middle of the beat's subject)
    //   theta, phi    azimuth and elevation in radians (theta 0 looks along −z, positive from the right;
    //                 phi 0.2 is a low side view, 0.6 a three-quarter view, 0.9 nearly a plan)
    //   width, height how many scene units the subject spans on the screen from that angle: the camera goes
    //                 back until that box fits the room the note leaves. Keep it tight: a subject that fills
    //                 its room puts the note right beside the part. A box w × d wide seen from theta spans
    //                 about w·cos θ + d·sin θ.
    //   dock          the side of the subject the note prefers: 'e', 'w', 'n' or 's'
    // VIEWS.all (required) is the whole model: the intro, 자유 탐색 and the home button use it.
    // A finished page has 25 to 35 views: one for each thing a beat needs the reader to look at.
    // =====================================================================
    const VIEWS = {
      all: [V(2.8, 1.5, 0), 0.25, 0.42, 34, 7, 'e'],
      // the vessel; the plate with its beam; the pattern from above
      vessel: [V(AT.vessel, 1.9, 0), 0.4, 0.3, 3.4, 4.2, 'e'],
      plate: [V(AT.plate, 1.8, 0), 0.35, 0.4, 4.6, 4.4, 'e'],
      pattern: [V(AT.plate, PY, 0), 0.2, 0.9, 3.6, 2.6, 'e'],
      // the pipe; and the pipe with the vessel and the plate beside it
      pipe: [V(AT.pipe, 1.4, -0.3), 0.3, 0.35, 5.6, 3.4, 'e'],
      pipeWide: [V(-5, 1.6, 0), 0.25, 0.4, 15, 4.6, 'e'],
      // the field of arrows from above; the small part with its magnified spot
      field: [V(AT.field, 0.5, 0), 0.2, 0.8, 4.4, 3.2, 'e'],
      zoom: [V(AT.sample - 0.2, 2.0, 0), 0.3, 0.3, 4.6, 4.6, 'e'],
      // tiles, cells and bars
      data: [V(AT.data, 0.8, 0.5), 0.25, 0.55, 4.8, 4.0, 'e']
    };
    // where each 자유 탐색 marker sits (one per place in PARTS, deep.js)
    const MARK = {
      plate: V(AT.plate - 1.7, PY, 1.7),
      pipe: V(AT.pipe - 1.8, 0.7, 0.8)
    };
    // Whether the model goes on above (n) or to the left (w) of a view's subject: a note placed there would
    // cover it, so the story then prefers the other sides.
    HOOK.covers = (key) => ({ n: key === 'pattern', w: key !== 'all' });
