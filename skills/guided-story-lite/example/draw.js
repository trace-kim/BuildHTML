// draw.js: the close-ups drawn in a beat's note (pic). DRAW.key(p, L) draws a 300 × 170 picture every
// frame; p is the pen, L the model's live state (L.st the beat clock). ent(L, t0, d) brings a part in over
// d seconds from t0, in the order the sentence reads it. Colours keep their meaning from the model.
Object.assign(C, { fluid: '#D99A2B', force: '#FFD27A', metal: '#8D95A3' });

const DRAW = {
  // Pascal's law: a push on the piston raises the pressure everywhere in the closed fluid, the same on every wall
  pascal(p, L) {
    p.text('닫힌 액체를 누를 때', 150, 16, { align: 'center', size: 10.5, color: C.mute });
    p.rect(80, 52, 140, 84, 'rgba(217,154,43,0.32)', C.fluid, 8);
    const push = ent(L, 0.2, 0.5);
    p.rect(128, 34 + 12 * push, 44, 16, C.metal, null, 3);
    p.arrow(150, 22, 150, 32 + 12 * push, C.white, 2, 6);
    const k = ent(L, 0.8, 0.6);
    p.fade(k);
    [70, 94, 118].forEach((y) => { p.arrow(84, y, 62, y, C.force, 2, 6); p.arrow(216, y, 238, y, C.force, 2, 6); });
    [104, 150, 196].forEach((x) => p.arrow(x, 132, x, 154, C.force, 2, 6));
    [100, 200].forEach((x) => p.arrow(x, 56, x, 38, C.force, 2, 6));
    p.fade(1);
    p.text('모든 벽에 같은 압력', 150, 99, { align: 'center', size: 11.5, w: 700, color: C.white, alpha: k });
  },
  // the same pressure on a small and a large piston (an example: 10 mm and 22 mm across), drawn to scale
  area(p, L) {
    p.text('예: 지름 10 mm와 22 mm의 피스톤', 150, 16, { align: 'center', size: 10.5, color: C.mute });
    const a = ent(L, 0.2, 0.5);
    const b = ent(L, 0.8, 0.6);
    const c = ent(L, 1.5, 0.5);
    p.dot(62, 88, 20 * a, 'rgba(141,149,163,0.85)');
    p.ring(62, 88, 20, '#C6CCD5', 1.2, a);
    p.text('마스터', 62, 132, { align: 'center', size: 10.5, alpha: a });
    p.text('79 mm²', 62, 147, { align: 'center', size: 11.5, w: 700, color: C.white, alpha: a });
    p.dot(222, 86, 44 * b, 'rgba(217,154,43,0.5)');
    p.ring(222, 86, 44, C.fluid, 1.4, b);
    p.text('캘리퍼', 222, 146, { align: 'center', size: 10.5, alpha: b });
    p.text('380 mm²', 222, 161, { align: 'center', size: 11.5, w: 700, color: C.white, alpha: b });
    p.fade(c);
    p.arrow(92, 88, 168, 88, C.force, 2.2, 7);
    p.fade(1);
    p.text('힘 약 4.8배', 130, 78, { align: 'center', size: 11.5, w: 700, color: C.force, alpha: c });
  }
};
