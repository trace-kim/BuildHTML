  // =====================================================================
  // draw.js (SCAFFOLD): the close-ups a beat shows in its note (pic). DRAW[key](p, L) draws on a 300 × 170
  // canvas every frame.
  //   p  the pen: text(s, x, y, {size, w, color, align, alpha, bg}), line(points, color, width, dash, alpha),
  //      poly(points, fill, stroke, alpha), arrow(x1, y1, x2, y2, color, width, head), dot(x, y, r, color, alpha),
  //      ellipse, ring(x, y, r, color, width, alpha, dash), rect(x, y, w, h, fill, stroke, radius),
  //      glow(x, y, r, 'r,g,b', alpha), fade(alpha) for everything after it, clipCircle / unclip.
  //   L  the model's live state: L.S (what the director left), L.st (the beat clock), L.time, L.beat (the
  //      beat's pb: use it to show stages of one picture across beats), L.dir, L.ph, L.sel.
  //   ent(L, t0, d) is 0 → 1 over d seconds from t0 on the beat clock: things appear in the order they are read.
  // A close-up shows what the 3D view cannot: a number, a comparison, a graph, a cross-section, a sequence.
  // One idea per picture, text no smaller than 10.5, the same colour for the same thing as in the model.
  // =====================================================================
  // the topic's colours by meaning, shared by the close-ups (and matching the 3D materials)
  Object.assign(C, { light: '#6CC8FF', part: '#A99BFF', warn: '#FF8A4C' });

  const DRAW = {
    // two bars compared; the second stage (pb: 1) adds a third
    sample(p, L) {
      const rows = [['견본 A', 0.9, C.light], ['견본 B', 0.55, C.part]];
      if ((L.beat || 0) >= 1) rows.push(['견본 C', 0.3, C.warn]);
      p.text('견본: 그림이 무엇을 비교하는지', 150, 18, { align: 'center', size: 10.5, color: C.mute });
      rows.forEach((r, i) => {
        const y = 40 + i * 40;
        const k = ent(L, 0.2 + i * 0.3, 0.5);
        p.text(r[0], 70, y + 13, { align: 'right', size: 11, w: 700 });
        p.rect(80, y, 170, 18, '#1A1F29', C.line, 3);
        p.rect(80, y, 170 * r[1] * k, 18, r[2], null, 3);
        p.text(Math.round(r[1] * 100) + '%', 256, y + 13, { size: 11.5, w: 700, color: C.white, alpha: k });
      });
    }
  };
