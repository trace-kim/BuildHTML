    // =====================================================================
    // direct.js (SCAFFOLD): the state the beats animate (S) and one director per chapter or deep dive.
    //
    // Every frame the engine calls resetS(), then DIRECT[the beat's dir](ph, st, ct): ph is the beat's phase
    // (a name you choose), st the beat clock in seconds (it starts again when a looped motion, LOOPS in
    // content.js, has played and rested), ct the chapter clock. Then apply() writes S into the meshes.
    //
    // DEF is the model at rest: what the intro shows. A director writes only what its beat is about, as
    // functions of st with sstep(start, end, st) windows; everything else stays at DEF. Nearly every beat of
    // a finished page has a phase of its own: the phase is what makes the model show what the sentence says.
    // =====================================================================
    const DEF = {
      emph: null,     // a director may set S.emph to override the beat's emphasis set
      level: 0.55,    // the liquid in the vessel, 0 … 1
      beam: 0.6,      // the beam's brightness
      flow: 0,        // drops moving through the pipe (0 none, 1 flowing)
      field: 0.85,    // the arrows' length, 0 … 1
      turn: 0,        // the arrows' direction, radians
      zoom: 1,        // the magnified block shown (0 hidden)
      grow: 1         // the bars' height and the cells' strength, 0 … 1
    };
    const S = Object.assign({}, DEF);
    const resetS = () => { Object.assign(S, DEF); };

    const DIRECT = {
      // chapter 1: the plate and its beam
      plate(ph, st) {
        if (ph === 'dark') {
          S.beam = 0;
        } else if (ph === 'on') {
          // the beam comes on over a second, then holds
          S.beam = sstep(0.3, 1.3, st);
        } else if (ph === 'pulse') {
          S.beam = 0.7 + 0.3 * Math.sin(st * 2.2);
        }
      },
      // chapter 2: the pipe
      pipe(ph, st) {
        if (ph === 'start') S.flow = sstep(0.3, 1.2, st);
        else if (ph === 'run') S.flow = 1;
        else if (ph === 'fill') { S.flow = 1; S.level = 0.55 + 0.4 * sstep(0.4, 3.0, st); }
        else if (ph === 'count') { S.flow = 1; S.grow = sstep(0.3, 2.2, st); }
      },
      // what the model does on the intro and in 자유 탐색
      idle(t) {
        S.flow = 1;
        S.turn = 0.4 * Math.sin(t * 0.5);
      }
    };
