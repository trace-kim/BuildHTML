    // Beat views [target, theta, phi, width, height, dock] (theta from +z toward +x); a beat names its
    // view. width and height are how many scene units the subject spans, centred on target, kept tight
    // so that the note beside the subject stands close to the part it is about. dock is the side of the
    // subject where the note sits: the story reserves that side of the free screen, and flySpot pulls
    // back until the subject fits the rest. ‘는’, the token the tour follows, is the rightmost lane, so
    // most notes sit east of the model, right beside it.
    const VIEWS = {
      all: [V(-1.0, 4.3, 0), 0.3, 0.1, 11.6, 16.4, 'e'],
      bottom: [V(0.52, -3.5, 0), 0.06, 0.1, 10.5, 1.1, 'n'],
      tokens: [V(0, -3.07, 0), 0.08, 0.12, 9.6, 1.8, 'n'],
      tower: [V(0, 4.75, 0), 0.22, 0.1, 9.8, 15.6, 'e'],
      embed: [V(-1.07, -2.6, 0), 0.1, 0.12, 11.5, 3.85, 'n'],
      // ‘는’'s embedding up close, its right end against the note
      vec: [V(colX(NT - 1) - 0.06, LV[0], 0), 0.0, 0.05, 1.08, 0.55, 'e'],
      stream: [V(0, 3.2, 0), 0.22, 0.1, 9.8, 12.4, 'e'],
      layer: [V(0, -0.3, 0), 0.2, 0.18, 9.9, 2.9, 'e'],
      attn: [V(0, -1.55, 0), 0.1, 0.12, 9.9, 2.9, 'e'],
      // ‘는’'s query, key and value at the right edge, ‘도쿄’'s beside them
      qkv: [V(colX(NT - 1) - 0.55, -1.22, 0), 0.12, 0.14, 2.3, 1.0, 'e'],
      // every token's query, key and value from the front, so that their turn (rotary positions) reads
      rope: [V(0.2, yQ(0) + 0.02, 0), 0.0, 0.07, 9.6, 1.2, 'e'],
      // layer 1 with the new token's lane: the kept keys and values, and the new query meeting them
      cache: [V(colX(NT / 2), -1.42, 0), 0.1, 0.12, 10.6, 2.6, 'e'],
      heads: [V(0.4, -0.95, -0.5), 0.62, 0.3, 10.0, 2.4, 'e'],
      mlp: [V(0, 0.28, 0), 0.15, 0.12, 9.9, 1.7, 'e'],
      // ‘는’'s MLP at the right edge, 도쿄's beside it
      pod: [V(colX(NT - 1) - 0.9, yM(0), 0), 0.25, 0.15, 3.0, 1.55, 'e'],
      stack: [V(0, 3.15, 0), 0.45, 0.12, 10.0, 12.4, 'e'],
      recall: [V(colX(6.75), 5.55, 0), 0.25, 0.08, 3.2, 7.6, 'e'],
      lens: [V(1.85, 5.4, 0), 0.22, 0.08, 5.8, 14.2, 'e'],
      logits: [V(0.15, 10.85, 0), 0.1, 0.08, 8.8, 4.0, 'e'],
      // the five bars with room above ‘일본’'s for its label when a low temperature makes it tall
      temperature: [V(1.75, 11.45, 0), 0.06, 0.06, 5.4, 3.1, 'e'],
      // the model with one, two or three new lanes: the newest at the right edge, beside the note
      gen0: [V(0.55, 4.3, 0), 0.25, 0.1, 10.5, 16.6, 'e'],
      gen1: [V(1.12, 4.3, 0), 0.25, 0.1, 11.65, 16.6, 'e'],
      generate: [V(1.7, 4.3, 0), 0.25, 0.1, 12.8, 16.6, 'e'],
      train: [V(0, 4.85, 0), 0.2, 0.08, 9.8, 15.8, 'e'],
      scale: [V(0, 11.2, 0), 0.08, 0.06, 9.8, 2.6, 'e']
    };
    // Where each free-mode marker sits: at the left end of its part, so that the markers read as a list
    // from the bottom of the model to the top.
    const MARK = {
      tokens: V(colX(0) - 0.85, Y_TOK, 0.1),
      embed: V(EMB_X, rowY(NR - 1) + 0.38, 0),
      stream: V(colX(0) - 0.85, LV[2], 0),
      attn: V(colX(0) - 0.85, (LV[0] + LV[1]) / 2, FRONT),
      mlp: V(colX(0) - 0.85, yM(0), 0.2),
      depth: V(colX(0) - 0.85, (LV[4] + LV[5]) / 2, 0),
      logits: V(tailX(TAILN - 1) - 0.45, BAR_Y + 0.3, 0),
      generate: V(colX(NT + 0.2), Y_TOK + 0.55, 0)
    };
    // Where the model goes on above (n) or to the left (w) of a view's subject: a note placed there would
    // cover the rest of the model (the layers above, the table at the left) rather than empty space.
    const MODEL_TOP = LOSS_Y + 1.5;
    const MODEL_LEFT = EMB_X - 0.5;
    HOOK.covers = (key) => {
      const v = VIEWS[key];
      if (!v) return { n: true, w: true };
      return { n: v[0].y + 0.54 * v[4] < MODEL_TOP - 0.4, w: v[0].x - 0.54 * v[3] > MODEL_LEFT + 0.4 };
    };
    // what the close-ups and the value labels read besides S: a vector's drawn values and their count
    HOOK.live = () => ({ val: val, D: D });
