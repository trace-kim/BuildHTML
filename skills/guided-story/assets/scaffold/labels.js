  // =====================================================================
  // labels.js (SCAFFOLD): sets of names and values a beat pins on the model (data). DATA[key](L) returns the
  // labels of this frame: [text, anchor, side(s), class?]. L is the live state, as in draw.js, so a set can
  // follow the model (a value that counts up, a name that lights with its part).
  //   side: 'n', 's', 'e' or 'w' of the anchor; several letters ('es') are tried in order.
  //   class: is-num (a value, no dot), is-hot (the one the beat is about), is-dim, is-att (attention, sky),
  //          is-gold, is-bad, is-cat (a group's name), is-wrap (two lines with \n). Add colours of your own
  //          in style.css.
  // A name that belongs to one beat goes in that beat's look instead. Keep sets small: a label that fits
  // nowhere is hidden, and one nobody reads is clutter.
  // =====================================================================
  const DATA = {
    values: (L) => [
      ['빛 ' + Math.round(L.S.beam * 100) + '%', 'beamTop', 'e', 'is-att'],
      ['견본 값', 'plateE', 's', 'is-num']
    ],
    // the bars' values over them, once they have grown; the largest marked as the one the beat is about
    shares: (L) => (L.S.grow < 0.95 ? [] : [5, 8, 47, 22, 12, 6].map((v, i) => [v + '%', 'bar' + i, 'n', i === 2 ? 'is-num is-hot' : 'is-num']))
  };
