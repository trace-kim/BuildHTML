    // =====================================================================
    // apply.js (SCAFFOLD): writes S into the meshes, every frame after the director.
    //   dt   the frame's seconds;  all  true once when a beat starts (redo anything you skip while idle).
    //   g.time is the page clock: use it for motion that never stops (a flow, a rotation).
    // Show or hide a material through its userData.k (0 hidden, 1 its own opacity): the engine multiplies it
    // with the emphasis fade, so the two never fight. Never set .opacity or .visible on a registered
    // material yourself.
    // E is an eased copy of S: parts travel to their new place between beats instead of jumping there.
    // =====================================================================
    const E = Object.assign({}, DEF);
    const RATE = { level: 3, beam: 5, flow: 4, field: 4, turn: 3, zoom: 5 };
    const cPos = new T.Color(0xa99bff);
    const cNeg = new T.Color(0xffa24c);
    const cZero = new T.Color(0x232833);
    const setK = (m, k) => { m.userData.k = k; };
    const grpK = (grp, k) => mats.forEach((m) => { if (m.userData.grp === grp) m.userData.k = k; });
    const cA = new T.Color(0xa99bff);
    const cB = new T.Color(0xffc56b);

    function apply(dt, all) {
      follow(E, RATE, dt, all);

      // the vessel's liquid: a cylinder of unit height standing on the vessel's floor, scaled from its bottom
      const h = 0.3 + 0.9 * E.level;
      liquid.scale.y = h;
      liquid.position.y = 0.98 + h / 2;

      setK(beamM, E.beam);

      // the drops travel along the pipe without end (g.time); E.flow shows them
      drops.update(g.time * FLOW_SPEED, E.flow);

      // the arrows: one direction for the whole field, longer toward one corner
      for (let i = 0; i < NA; i++) {
        const q = arrowAt(i);
        const len = 0.38 * E.field * (0.4 + 0.6 * (i % 7) / 6);
        putArrow(arrows, i, q[0], 0.52, q[1], len * Math.cos(E.turn), len * Math.sin(E.turn));
        colArrow(arrows, i, tmpC.copy(cA).lerp(cB, (i % 7) / 6));
      }
      doneArrows(arrows);

      grpK('zoom', E.zoom);

      // the cells: violet for positive values, amber for negative, dark near zero
      for (let i = 0; i < WORDS.length; i++) {
        for (let k = 0; k < CELLS; k++) {
          const v = cellVal(i, k) * S.grow;
          putInst(cells, i * CELLS + k, AT.data - 1.5 + i * 1.5 - 0.5 + k * 0.11, 0.07, 2.15, 1, 0, 1, 1);
          cells.setColorAt(i * CELLS + k, tmpC.copy(cZero).lerp(v >= 0 ? cPos : cNeg, Math.abs(v)));
        }
      }
      cells.instanceColor.needsUpdate = true;
      // the bars: heights in proportion to their values, the largest in gold
      for (let i = 0; i < BARS; i++) {
        putInst(bars, i, AT.data - 1.5 + i * 0.6, 0.08, -0.9, 1, 0, 1, Math.max(0.01, 3.2 * BAR_V[i] * S.grow));
        bars.setColorAt(i, i === 2 ? tmpC.set(0xffd27a) : tmpC.set(0x8f84e0));
      }
      bars.instanceColor.needsUpdate = true;
    }
