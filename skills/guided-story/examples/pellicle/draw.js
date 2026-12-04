  // ---------- the close-ups (DRAW) ----------
  // Each draws on the 300 × 170 logical canvas from lm.live(): L.S is the state the 3D view drew this frame,
  // L.st the beat clock, L.beat the stage (pb) the beat asks for. Colours as in the 3D view: DUV light sky
  // blue, EUV light violet, particles and defects red, heat orange, what works mint.
  const lerp = (a, b, t) => a + (b - a) * t;
  const CP = { duv: '#6CC8FF', euv: '#A99BFF', bad: '#FF6B6B', ok: '#7FE0B0', heat: '#FF8A4C', part: '#F2C265', si: '#8FD3FF' };
  const plotFrame = (p, x, y, w, h, xl, yl) => {
    p.rect(x, y, w, h, '#10131A', C.grid, 4);
    if (xl) p.text(xl, x + w, y + h + 13, { align: 'right', size: 10.5, color: C.mute });
    if (yl) p.text(yl, x + 2, y - 5, { size: 10.5, color: C.mute });
  };
  // a wafer with its shots (a grid clipped to the circle), and a defect at the same place in every shot
  const wafer = (p, cx, cy, r, sw, sh, defect, a) => {
    p.clipCircle(cx, cy, r);
    p.rect(cx - r, cy - r, 2 * r, 2 * r, '#2B313D');
    for (let x = cx - r - sw / 2; x < cx + r; x += sw) p.line([[x, cy - r], [x, cy + r]], 'rgba(255,255,255,0.18)', 0.7);
    for (let y = cy - r - sh / 2; y < cy + r; y += sh) p.line([[cx - r, y], [cx + r, y]], 'rgba(255,255,255,0.18)', 0.7);
    if (defect > 0.01) {
      for (let x = cx - r - sw / 2; x < cx + r; x += sw) {
        for (let y = cy - r - sh / 2; y < cy + r; y += sh) {
          const dx = x + sw * 0.66;
          const dy = y + sh * 0.35;
          if (Math.hypot(dx - cx, dy - cy) < r - 3) p.dot(dx, dy, 1.9, CP.bad, defect * (a == null ? 1 : a));
        }
      }
    }
    p.unclip();
    p.ring(cx, cy, r, C.line, 1.2);
  };
  // a wavy arrow of infrared leaving a surface
  const irArrow = (p, x, y0, y1, a) => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const f = i / 16;
      pts.push([x + 3 * Math.sin(f * 14), lerp(y0, y1, f)]);
    }
    p.line(pts, CP.heat, 1.4, null, a);
    const dir = y1 > y0 ? 1 : -1;
    p.poly([[x, y1 + dir * 4], [x - 3.5, y1 - dir * 2], [x + 3.5, y1 - dir * 2]], CP.heat);
  };

  const DRAW = {
    // 2. a particle on the pattern prints in every shot; one on the membrane does not
    wafer(p, L) {
      if ((L.beat || 0) < 2) {
        p.text('마스크', 48, 26, { align: 'center', w: 700 });
        p.rect(18, 36, 60, 60, '#3C434F', C.line, 3);
        for (let i = 0; i < 5; i++) p.rect(26, 44 + i * 10, 44, 4, '#22262E');
        p.dot(58, 60, 4, CP.bad, ent(L, 1.2, 0.4));
        p.text('패턴 면의 먼지', 48, 112, { align: 'center', size: 10.5, color: CP.bad, alpha: ent(L, 1.2, 0.4) });
        p.arrow(88, 66, 122, 66, C.mute, 1.2, 6);
        p.text('샷마다 찍음', 105, 56, { align: 'center', size: 10.5, color: C.mute });
        p.text('웨이퍼', 204, 18, { align: 'center', w: 700 });
        wafer(p, 204, 90, 66, 22, 26, ent(L, 1.6, 0.8));
        p.text('모든 샷의 같은 자리에 결함', 150, 164, { align: 'center', size: 11, w: 700, color: CP.bad, alpha: ent(L, 2.0, 0.5) });
        return;
      }
      [[78, '먼지가 패턴 면 위에', 1, CP.bad, '결함이 반복됨'], [222, '먼지가 막 위에', 0, CP.ok, '찍히지 않음']].forEach((c) => {
        p.text(c[1], c[0], 18, { align: 'center', w: 700 });
        wafer(p, c[0], 84, 56, 20, 24, c[2]);
        p.text(c[4], c[0], 162, { align: 'center', size: 11, w: 700, color: c[3] });
      });
    },

    // defocus dive: one point's light cone up to the membrane, a particle on it, and its spread shadow
    shadow(p, L) {
      const pb = L.beat || 0;
      const x0 = 150;
      const yP = 142;               // the pattern
      const yM = 42;                // the membrane, 6.3 mm above it (100 px)
      const r = 100 * Math.tan(Math.asin(1.35 / 4));
      p.line([[20, yP], [280, yP]], C.text, 1.4);
      p.text('패턴 면 (초점면)', 22, yP - 6, { size: 10.5, color: C.mute });
      p.line([[20, yM], [280, yM]], C.si, 1.4, [5, 3]);
      p.text('펠리클 막', 22, yM - 7, { size: 10.5, color: C.si });
      p.line([[268, yM], [268, yP]], C.mute, 0.9);
      p.line([[264, yM], [272, yM]], C.mute, 0.9);
      p.line([[264, yP], [272, yP]], C.mute, 0.9);
      p.text('6.3 mm', 262, (yM + yP) / 2 + 4, { align: 'right', size: 10.5, color: C.mute });
      if (pb < 2) {
        // the cone from one point of the pattern
        p.poly([[x0, yP], [x0 - r, yM], [x0 + r, yM]], 'rgba(108,200,255,0.16)', null);
        p.line([[x0 - r, yM], [x0, yP], [x0 + r, yM]], CP.duv, 1.2);
        p.dot(x0, yP, 2.5, CP.duv);
        if (pb === 0) {
          p.line([[x0, yP], [x0, yM]], C.faint, 0.8, [3, 3]);
          const a0 = -Math.PI / 2 - Math.asin(1.35 / 4);
          const pts = [];
          for (let i = 0; i <= 12; i++) {
            const a = lerp(a0, -Math.PI / 2, i / 12);
            pts.push([x0 + 34 * Math.cos(a), yP + 34 * Math.sin(a)]);
          }
          p.line(pts, C.white, 1.1);
          p.text('약 20°', x0 - 22, yP - 40, { align: 'right', size: 11, w: 700, color: C.white });
          p.text('패턴 한 점의 빛', x0 + 12, yP - 6, { size: 10.5, color: CP.duv });
        } else {
          p.line([[x0 - r, yM - 9], [x0 + r, yM - 9]], C.white, 1);
          p.line([[x0 - r, yM - 13], [x0 - r, yM - 5]], C.white, 1);
          p.line([[x0 + r, yM - 13], [x0 + r, yM - 5]], C.white, 1);
          p.text('지름 약 4.5 mm', x0, yM - 15, { align: 'center', size: 11, w: 700, color: C.white });
          p.dot(x0 + 9, yM, 2.2, CP.bad, ent(L, 0.4, 0.4));
          // (left of the cone: the right holds the 6.3 mm marker)
          const ta = ent(L, 0.8, 0.5);
          p.text('50 µm 먼지:', x0 - r - 8, yM + 24, { align: 'right', size: 10.5, w: 700, color: CP.bad, alpha: ta });
          p.text('면적의 약 1/8,000', x0 - r - 8, yM + 38, { align: 'right', size: 10.5, w: 700, color: CP.bad, alpha: ta });
          p.text('(먼지는 크게 그림)', x0 - r - 8, yM + 52, { align: 'right', size: 10.5, color: C.mute, alpha: ta });
        }
        return;
      }
      // every point of the pattern within r of the point under the particle has the particle in its cone
      const px = x0;
      const k = ent(L, 0.3, 0.8);
      for (let i = -3; i <= 3; i++) {
        const bx = px + i * r / 3;
        p.line([[bx, yP], [px, yM]], CP.duv, 0.8, null, 0.35 + 0.35 * k);
        p.dot(bx, yP, 1.8, CP.duv);
      }
      p.poly([[px, yM], [px - r, yP], [px + r, yP]], 'rgba(255,107,107,0.14)', null, k);
      p.line([[px - r, yP + 5], [px + r, yP + 5]], CP.bad, 3, null, 0.35 + 0.4 * k);
      p.dot(px, yM, 2.6, CP.bad);
      p.text('먼지', px + 6, yM - 6, { size: 10.5, w: 700, color: CP.bad });
      p.text('빛이 조금씩 줄어드는 범위: 지름 약 4.5 mm', px, yP + 22, { align: 'center', size: 10.5, w: 700, color: CP.bad, alpha: k });
    },

    // film dive: the transmission of a lossless film against its thickness, straight through and at 20°
    film(p, L) {
      const pb = L.beat || 0;
      const x = 40;
      const y = 20;
      const w = 248;
      const h = 112;
      const T0 = 0.88;
      plotFrame(p, x, y, w, h, '막 두께 (nm)', '투과율');
      const X = (d) => x + w * d / 1000;
      const Y = (v) => y + h - h * (v - T0) / (1 - T0);
      [0.9, 0.95, 1].forEach((v) => {
        p.line([[x, Y(v)], [x + w, Y(v)]], C.grid, 0.8);
        p.text(Math.round(v * 100) + '%', x - 4, Y(v) + 4, { align: 'right', size: 10.5, color: C.mute });
      });
      [0, 500, 1000].forEach((d) => p.text(String(d), X(d), y + h + 13, { align: d === 0 ? 'left' : 'center', size: 10.5, color: C.mute, alpha: d === 1000 ? 0 : 1 }));
      const curve = (deg) => Array.from({ length: 251 }, (_, i) => [X(i * 4), Y(Math.max(T0, filmT(i * 4, deg)))]);
      p.line(curve(0), CP.duv, 1.6);
      // the legend above the plot, where no curve runs
      p.line([[x + w - 96, y - 9], [x + w - 84, y - 9]], CP.duv, 1.6);
      p.text('수직', x + w - 80, y - 5, { size: 10.5, w: 700, color: CP.duv });
      if (pb >= 1) {
        [278, 833].forEach((d) => {
          p.line([[X(d), Y(1)], [X(d), y + h]], C.white, 0.8, [3, 3], 0.7);
          p.text(d === 278 ? '약 280 nm' : '약 830 nm', X(d), y + h - 6, { align: 'center', size: 10.5, w: 700, color: C.white, bg: true });
        });
      }
      if (pb >= 2) {
        p.line(curve(20), CP.part, 1.4, null, ent(L, 0.2, 0.6));
        p.line([[x + w - 38, y - 9], [x + w - 26, y - 9]], CP.part, 1.4, null, ent(L, 0.2, 0.6));
        p.text('20°', x + w - 22, y - 5, { size: 10.5, w: 700, color: CP.part });
        if (pb === 2) {
          p.text('98.5%', X(278) + 6, Y(filmT(278, 20)) + 14, { size: 10.5, w: 700, color: CP.part, bg: true });
          p.text('91%', X(833) + 6, Y(filmT(833, 20)) + 4, { size: 10.5, w: 700, color: CP.part, bg: true });
        }
      }
      if (pb === 3) {
        // the film thins under the light and slides off its peak
        const f = ent(L, 0.4, 2.2);
        const d = 278 - 30 * f;
        p.dot(X(d), Y(filmT(d, 0)), 3.5, CP.bad);
        p.text('빛에 얇아지면 투과율이 떨어짐', X(278) + 10, Y(0.955), { size: 10.5, w: 700, color: CP.bad, bg: true });
      }
    },

    // EUV double pass: what is left after the membrane once and twice
    passes(p, L) {
      p.text('마스크에서 반사되어 나온 빛 (펠리클 없음 = 100)', 150, 16, { align: 'center', size: 10.5, color: C.mute });
      const rows = (L.beat || 0) === 1 ? [['펠리클 없음', 1], ['투과율 90% 막', 0.9], ['투과율 85% 막', 0.85]] : [['펠리클 없음', 1], ['투과율 95% 막', 0.95], ['투과율 90% 막', 0.9]];
      // (the bars end at 246, so that a value after them, ‘90.3%’, ends inside the 300-wide picture)
      const x0 = 100;
      const W = 146;
      rows.forEach((r, i) => {
        const y = 42 + i * 42;
        const a = ent(L, 0.2 + i * 0.35, 0.5);
        p.text(r[0], x0 - 8, y + 12, { align: 'right', size: 11, w: 700, alpha: a });
        p.rect(x0, y, W, 16, '#1A1F29', C.line, 3);
        const one = r[1];
        const two = r[1] * r[1];
        p.fade(a);
        p.rect(x0, y, W * two, 16, i === 0 ? '#6B6390' : CP.euv, null, 3);
        if (i > 0) {
          p.rect(x0 + W * two, y, W * (one - two), 16, 'rgba(169,155,255,0.35)', null, 0);
          p.text(Math.round(two * 1000) / 10 + '%', x0 + W + 6, y + 12, { size: 11.5, w: 700, color: C.white });
          p.text('한 번 지난 뒤 ' + Math.round(one * 100) + '%', x0 + W * two - 2, y + 30, { align: 'right', size: 10.5, color: C.mute });
        } else {
          p.text('100%', x0 + W + 6, y + 12, { size: 11.5, w: 700, color: C.white });
        }
        p.fade(1);
      });
    },

    // what an EUV membrane must do at once
    criteria(p, L) {
      const items = [
        ['투과율', '한 번에 90% 이상', CP.euv],
        ['내열성', '진공에서 복사로만 식음', CP.heat],
        ['수소 내성', '수소 라디칼에 깎이지 않음', CP.ok],
        ['기계적 강도', '수십 nm로 110 × 144 mm', C.white]
      ];
      items.forEach((it, i) => {
        const x = 8 + (i % 2) * 146;
        const y = 14 + Math.floor(i / 2) * 76;
        p.fade(ent(L, 0.2 + i * 0.3, 0.5));
        p.rect(x, y, 138, 66, '#1A1F29', it[2], 6);
        p.text(it[0], x + 69, y + 28, { align: 'center', size: 13, w: 700, color: it[2] });
        p.text(it[1], x + 69, y + 49, { align: 'center', size: 10.5, color: C.text });
        p.fade(1);
      });
    },

    // heat dive: absorbed EUV in, infrared out of both faces; and two emissivities
    balance(p, L) {
      const pb = L.beat || 0;
      if (pb < 2) {
        const mx = 30;
        const mw = 120;
        const my = 88;
        p.arrow(90, 14, 90, my - 6, CP.euv, 5, 9);
        p.text('EUV', 98, 26, { size: 10.5, w: 700, color: CP.euv });
        p.arrow(90, my + 6, 90, 160, 'rgba(169,155,255,0.75)', 4.4, 8);
        p.glow(90, my, 46, '255,138,76', 0.35 + 0.15 * (0.5 + 0.5 * Math.sin(L.time * 2)));
        p.rect(mx, my - 3, mw, 6, '#9AA1B2', null, 2);
        const a = pb >= 1 ? 1 : ent(L, 0.8, 0.6);
        [[46, -1], [134, -1], [46, 1], [134, 1]].forEach((q) => irArrow(p, q[0], my + q[1] * 8, my + q[1] * 46, a));
        p.text('들어오는 열', 172, 40, { size: 11, w: 700, color: CP.euv });
        p.text('P × (1 − T)', 172, 58, { size: 12.5, w: 700 });
        p.text('P: 광원 출력, T: 투과율', 172, 74, { size: 10.5, color: C.mute });
        if (pb >= 1) {
          p.fade(ent(L, 0.2, 0.5));
          p.text('나가는 열 (두 면)', 172, 106, { size: 11, w: 700, color: CP.heat });
          p.text('2 × ε × σ × T⁴', 172, 124, { size: 12.5, w: 700 });
          p.text('ε: 방사율, T: 절대온도', 172, 140, { size: 10.5, color: C.mute });
          p.text('두 값이 같아지는 온도', 172, 160, { size: 10.5, w: 700, color: C.white });
          p.fade(1);
        }
        return;
      }
      // the same heat into ε and 2ε
      [[78, 'ε', 1000, 0.75, 2], [222, '2ε', 840, 0.42, 4]].forEach((c, i) => {
        const a = ent(L, 0.2 + i * 0.5, 0.5);
        p.fade(a);
        p.text('방사율 ' + c[1], c[0], 18, { align: 'center', size: 12, w: 700 });
        p.arrow(c[0], 28, c[0], 72, CP.euv, 3, 7);
        p.glow(c[0], 82, 40, '255,138,76', c[3]);
        p.rect(c[0] - 52, 79, 104, 6, '#9AA1B2', null, 2);
        for (let k = 0; k < c[4]; k++) {
          const x = c[0] - 40 + k * 80 / Math.max(1, c[4] - 1);
          irArrow(p, x, 74, 46, 1);
          irArrow(p, x, 90, 118, 1);
        }
        p.text(c[2].toLocaleString('en-US') + ' K', c[0], 142, { align: 'center', size: 13, w: 700, color: i ? CP.ok : CP.heat });
        p.text(i ? '약 570 °C' : '약 730 °C', c[0], 158, { align: 'center', size: 10.5, color: C.mute });
        p.fade(1);
      });
      p.text('같은 열', 150, 50, { align: 'center', size: 10.5, color: C.mute });
    },

    // absorption edges: transmission of 50 nm films against photon energy; then attenuation lengths
    edge(p, L) {
      const pb = L.beat || 0;
      if (pb === 3) {
        const rows = [['Si', 588], ['ZrSi₂', 336], ['Zr', 286], ['MoSi₂', 251], ['Mo', 166], ['Si₃N₄', 125], ['Ru', 63]];
        p.text('빛이 37%(1/e)로 줄어드는 두께 (13.5 nm)', 150, 14, { align: 'center', size: 10.5, color: C.mute });
        rows.forEach((r, i) => {
          const y = 24 + i * 20;
          p.text(r[0], 52, y + 11, { align: 'right', size: 11, w: 700 });
          p.rect(58, y + 2, 190 * r[1] / 600 * ent(L, 0.1 + i * 0.1, 0.5), 11, i === 0 ? CP.si : (r[0].indexOf('N') >= 0 ? CP.bad : CP.euv), null, 2);
          p.text(r[1] + ' nm', 62 + 190 * r[1] / 600, y + 12, { size: 10.5, color: C.mute });
        });
        return;
      }
      const x = 36;
      const y = 18;
      const w = 252;
      const h = 118;
      // (the axis title a row under the ticks: beside them it runs into the 100)
      plotFrame(p, x, y, w, h, '', '');
      p.text('빛 알갱이의 에너지 (eV)', x + w, y + h + 27, { align: 'right', size: 10.5, color: C.mute });
      const X = (e) => x + w * (e - 60) / 70;
      const Y = (v) => y + h - h * v / 100;
      [0, 50, 100].forEach((v) => p.text(v + '%', x - 4, Y(v) + 4, { align: 'right', size: 10.5, color: C.mute }));
      [70, 100, 130].forEach((e) => p.text(String(e), X(e), y + h + 13, { align: 'center', size: 10.5, color: C.mute, alpha: e === 130 ? 0 : 1 }));
      p.line([[X(91.84), y], [X(91.84), y + h]], CP.euv, 1.2, [4, 3]);
      p.text('13.5 nm', X(91.84) - 3, y + 12, { align: 'right', size: 10.5, w: 700, color: CP.euv, bg: true });
      const curve = (k, color, a, lw) => {
        const pts = EDGE[k].map((v, i) => [X(EDGE.E0 + i * EDGE.dE), Y(v)]);
        p.line(pts, color, lw || 1.6, null, a);
      };
      curve('Si', CP.si, pb === 0 ? 1 : 0.3);
      // (named past its edge, where it is low and clear of the 13.5 nm marker)
      p.text('Si', X(112), Y(EDGE.Si[26]) - 6, { size: 11, w: 700, color: CP.si, alpha: pb === 0 ? 1 : 0.4 });
      if (pb === 0) {
        p.line([[X(99.8), y + 18], [X(99.8), y + h]], C.white, 0.8, [2, 3], ent(L, 0.6, 0.5));
        p.text('Si 흡수 끝 99.8 eV', X(101), y + 30, { size: 10.5, w: 700, color: C.white, alpha: ent(L, 0.6, 0.5), bg: true });
      } else if (pb === 1) {
        curve('Al', CP.part, ent(L, 0.2, 0.5));
        p.text('Al', X(64), Y(EDGE.Al[2]) + 14, { size: 11, w: 700, color: CP.part });
        p.line([[X(72.7), y + 18], [X(72.7), y + h]], C.white, 0.8, [2, 3]);
        p.text('Al 흡수 끝 72.7 eV', X(74), Y(55), { size: 10.5, w: 700, color: C.white, bg: true });
      } else if (pb === 2) {
        curve('Zr', CP.ok, ent(L, 0.2, 0.5));
        curve('Mo', CP.euv, ent(L, 0.5, 0.5));
        p.text('Zr', X(120), Y(EDGE.Zr[30]) - 6, { size: 11, w: 700, color: CP.ok });
        p.text('Mo', X(120), Y(EDGE.Mo[30]) + 15, { size: 11, w: 700, color: CP.euv });
      }
    },

    // the generations of EUV membranes (the one the model shows is lit while it cycles)
    gens(p, L) {
      const cur = L.dir === 'euv' ? L.S.eMat : -1;
      GENS.forEach((gn, i) => {
        const x = 6 + i * 100;
        const on = cur < 0 || cur === i;
        p.fade(on ? 1 : 0.45);
        p.rect(x, 20, 88, 128, '#1A1F29', on && cur >= 0 ? C.hot : C.line, 6);
        p.text(gn[0], x + 44, 44, { align: 'center', size: i === 1 ? 11 : 12.5, w: 700, color: on ? C.white : C.text });
        p.text(gn[1], x + 44, 62, { align: 'center', size: 10.5, color: C.mute });
        p.text('투과율', x + 44, 88, { align: 'center', size: 10.5, color: C.mute });
        p.text(gn[2], x + 44, 104, { align: 'center', size: 12.5, w: 700, color: CP.euv });
        p.text('광원', x + 44, 124, { align: 'center', size: 10.5, color: C.mute });
        p.text(gn[3], x + 44, 140, { align: 'center', size: 12, w: 700, color: CP.heat });
        p.fade(1);
        if (i < 2) p.arrow(x + 89, 84, x + 99, 84, C.mute, 1.2, 5);
      });
      p.text('한 번 통과 투과율, 견디는 광원 출력 (대략)', 150, 165, { align: 'center', size: 10.5, color: C.mute });
    },

    // the candidates for the next tools against four conditions
    matrix(p, L) {
      const heads = ['투과율', '내열성', '수소 내성', '생산'];
      const cx = (j) => 114 + j * 53;
      heads.forEach((hd, j) => p.text(hd, cx(j), 16, { align: 'center', size: 10.5, w: 700, color: C.mute }));
      const col = (v) => (v === 2 ? CP.ok : v === 1 ? CP.part : v === 0 ? CP.bad : null);
      CANDS.forEach((c, i) => {
        const y = 40 + i * 31;
        p.fade(ent(L, 0.2 + i * 0.25, 0.5));
        p.line([[4, y - 13], [296, y - 13]], C.grid, 0.8);
        p.text(c[0], 4, y + 6, { size: 10.5, w: 700, color: i === 1 ? C.white : C.text });
        c[1].forEach((v, j) => {
          if (col(v)) p.dot(cx(j), y - 3, 4.5, col(v));
          else p.ring(cx(j), y - 3, 4, C.faint, 1.2);
          p.text(c[2][j], cx(j), y + 12, { align: 'center', size: 10.5, color: col(v) ? C.text : C.faint });
        });
        p.fade(1);
      });
      const lg = [['갖춤', CP.ok], ['일부', CP.part], ['약함', CP.bad]];
      lg.forEach((l, k) => {
        p.dot(60 + k * 56, 162, 4, l[1]);
        p.text(l[0], 68 + k * 56, 166, { size: 10.5, color: C.mute });
      });
      p.ring(228, 162, 3.6, C.faint, 1.2);
      p.text('자료 없음', 236, 166, { size: 10.5, color: C.mute });
    },

    // absorbed heat for a few membranes and powers (90 % at 400 W = 1)
    heatBars(p, L) {
      const pb = L.beat || 0;
      const bars = [['90% 막', 400, PEL.euv.T], ['90% 막', 600, PEL.euv.T], ['95% 막', 600, MATS.cnt.T], ['95% 막', 1000, MATS.cnt.T]];
      const n = pb === 0 ? 2 : pb === 1 ? 3 : 4;
      const base = 136;
      const H = 70;
      p.text('막이 흡수하는 열 (90% 막, 400 W = 1)', 150, 14, { align: 'center', size: 10.5, color: C.mute });
      p.line([[14, base], [286, base]], C.line, 1);
      p.line([[14, base - H], [286, base - H]], C.grid, 0.8, [3, 3]);
      p.text('1', 10, base - H + 4, { align: 'right', size: 10.5, color: C.mute });
      bars.forEach((b, i) => {
        if (i >= n) return;
        const x = 30 + i * 66;
        const v = heatOf(b[1], b[2]);
        const a = i === n - 1 ? ent(L, 0.2, 0.6) : 1;
        p.fade(a);
        p.rect(x, base - H * v * a, 44, H * v * a, i < 2 ? '#C9784A' : CP.heat, null, 3);
        p.text('×' + (Math.round(v * 100) / 100), x + 22, base - H * v - 6, { align: 'center', size: 12, w: 700, color: C.white });
        p.text(b[0], x + 22, base + 14, { align: 'center', size: 10.5, w: 700, color: i < 2 ? C.text : CP.ok });
        p.text(b[1].toLocaleString('en-US') + ' W', x + 22, base + 28, { align: 'center', size: 10.5, color: C.mute });
        p.fade(1);
      });
    },

    // High-NA: the same mask field, half the field on the wafer
    highna(p, L) {
      [[78, 'NA 0.33', '4배 × 4배', 33, '26 × 33 mm'], [222, 'High-NA 0.55', '4배 × 8배', 16.5, '26 × 16.5 mm']].forEach((c, i) => {
        const a = ent(L, 0.2 + i * 0.6, 0.5);
        p.fade(i ? a : 1);
        p.text(c[1], c[0], 16, { align: 'center', size: 12, w: 700, color: i ? CP.euv : C.text });
        p.rect(c[0] - 33, 26, 66, 52, '#3C434F', C.line, 3);
        p.text('마스크', c[0], 50, { align: 'center', size: 10.5, color: C.text });
        p.text('104 × 132 mm', c[0], 66, { align: 'center', size: 10.5, color: C.mute });
        p.arrow(c[0], 82, c[0], 98, C.mute, 1.2, 5);
        p.text(c[2], c[0] + 6, 94, { size: 10.5, color: C.mute });
        const fw = 26 * 1.3;
        const fh = c[3] * 1.3;
        p.rect(c[0] - fw / 2, 104, fw, fh, i ? 'rgba(169,155,255,0.45)' : 'rgba(199,204,214,0.35)', i ? CP.euv : C.text, 2);
        p.text(c[4], c[0], 104 + fh + 14, { align: 'center', size: 10.5, w: 700, color: i ? CP.euv : C.text });
        p.fade(1);
      });
    },

    // ---------- 상세 ----------
    // 2. why only the pattern side is covered: the back is a plate's thickness out of focus already
    back(p, L) {
      const cx = 150;
      const yM = 34;
      const yP = 86;
      const yB = 138;
      p.rect(40, yP, 220, yB - yP, 'rgba(207,230,255,0.10)', C.line, 0);
      p.text('석영 기판 6.35 mm', 48, (yP + yB) / 2 + 4, { size: 10.5, color: C.mute });
      // the light of one pattern point: it comes in through the back and leaves through the membrane
      p.poly([[cx, yP], [cx - 26, yB], [cx + 26, yB]], 'rgba(108,200,255,0.20)', null);
      p.poly([[cx, yP], [cx - 26, yM], [cx + 26, yM]], 'rgba(108,200,255,0.20)', null);
      p.line([[40, yM], [260, yM]], CP.duv, 1.2, [5, 4]);
      p.text('펠리클 막', 258, yM - 6, { align: 'right', size: 10.5, color: C.mute });
      p.line([[40, yP], [260, yP]], C.white, 2);
      p.text('패턴 면 (초점면)', 258, yP - 6, { align: 'right', size: 10.5, w: 700, color: C.white });
      p.text('뒷면', 258, yB + 14, { align: 'right', size: 10.5, color: C.mute });
      p.dot(cx, yP, 3, C.white);
      const k = ent(L, 0.4, 0.6);
      p.dot(cx + 10, yM - 3, 4, CP.bad, k);
      p.dot(cx - 8, yB + 3, 4, CP.bad, k);
      p.text('먼지: 약 6 mm 밖', cx - 34, yM + 4, { align: 'right', size: 10.5, w: 700, color: CP.bad, alpha: k });
      p.text('먼지: 6.35 mm 밖', cx - 34, yB + 14, { align: 'right', size: 10.5, w: 700, color: CP.bad, alpha: k });
      p.text('양쪽 모두 초점에서 벗어남', 150, 166, { align: 'center', size: 10.5, w: 700, color: CP.ok, alpha: ent(L, 1.2, 0.5) });
    },

    // 3. the membrane's life as a dose: only the two ends are published, so only they are drawn as facts
    dose(p, L) {
      const x0 = 46;
      const y0 = 30;
      const w = 226;
      const h = 100;
      plotFrame(p, x0, y0, w, h, '쌓인 노광량 (kJ/cm²)', '193 nm 투과율');
      const X = (d) => x0 + w * d / 50;
      const Y = (t) => y0 + h * (100 - t) / 3;
      [100, 99, 98, 97].forEach((t) => { p.line([[x0, Y(t)], [x0 + w, Y(t)]], C.grid, 1); p.text(t + '%', x0 - 5, Y(t) + 4, { align: 'right', size: 10.5, color: C.mute }); });
      [0, 20, 40].forEach((d) => p.text(String(d), X(d), y0 + h + 13, { align: 'center', size: 10.5, color: C.mute }));
      const k = ent(L, 0.3, 1.2);
      p.line([[X(0), Y(99.7)], [lerp(X(0), X(40), k), lerp(Y(99.7), Y(98.0), k)]], CP.duv, 1.6, [5, 4]);
      p.dot(X(0), Y(99.7), 4, CP.duv);
      p.text('99.7%', X(0) + 9, Y(99.7) + 15, { size: 11, w: 700, color: CP.duv });
      p.dot(X(40), Y(98.0), 4, CP.duv, k);
      p.text('40 kJ/cm² 넘게 쬔 뒤 98.0%', X(40) + 6, Y(98.0) + 16, { align: 'right', size: 11, w: 700, color: C.white, alpha: k });
      p.text('두 값은 특허의 수치, 사이의 선은 이은 것', 150, 165, { align: 'center', size: 10.5, color: C.mute });
    },

    // 4. what ASML asked of the membrane; the row a beat is about is lit (pb = its index)
    specs(p, L) {
      const rows = [['한 번 통과 투과율', '90% 이상'], ['막 전체의 투과율 차이', '0.4% 이내'], ['EUV 반사율', '0.04% 미만'], ['압력 차 2 Pa에서 처짐', '0.5 mm 미만']];
      p.text('ASML이 제시한 막의 조건 (2017~2021년)', 150, 18, { align: 'center', size: 10.5, color: C.mute });
      rows.forEach((r, i) => {
        const y = 30 + i * 34;
        const on = i === (L.beat || 0);
        p.rect(10, y, 280, 28, on ? '#221F3A' : '#1A1F29', on ? C.hot : C.line, 6);
        p.text(r[0], 22, y + 18, { size: 11.5, w: on ? 700 : 500, color: on ? C.white : C.text });
        p.text(r[1], 278, y + 18, { align: 'right', size: 12, w: 700, color: on ? CP.euv : C.mute });
      });
    },

    // 5. the three tools around a removable pellicle
    mdr(p, L) {
      const steps = [['1', '스터드 접착', '마스크 앞면에 4개'], ['2', '펠리클 걸기·떼기', '클립으로 스터드에'], ['3', '스터드 제거', '가열해서 떼어 냄']];
      steps.forEach((st, i) => {
        const x = 8 + i * 98;
        const a = ent(L, 0.2 + i * 0.5, 0.5);
        p.fade(a);
        p.rect(x, 26, 88, 104, '#1A1F29', i === 1 ? C.hot : C.line, 6);
        p.dot(x + 16, 44, 9, i === 1 ? CP.euv : C.cell);
        p.text(st[0], x + 16, 48, { align: 'center', size: 11, w: 700, color: C.white });
        // a mask seen from above, its four studs, and (step 2) the frame hooked on them
        p.rect(x + 22, 58, 44, 36, '#3C434F', C.line, 2);
        [[28, 62], [60, 62], [28, 90], [60, 90]].forEach((q) => p.dot(x + q[0], q[1], 2.6, i === 2 ? C.faint : CP.part));
        if (i === 1) p.rect(x + 27, 61, 34, 30, null, CP.euv, 2);
        p.text(st[1], x + 44, 112, { align: 'center', size: 10.5, w: 700, color: C.white });
        p.text(st[2], x + 44, 125, { align: 'center', size: 10.5, color: C.mute });
        p.fade(1);
        if (i < 2) p.arrow(x + 89, 78, x + 97, 78, C.mute, 1.2, 5);
      });
      p.text('세 가지 전용 장비가 맡는 일', 150, 16, { align: 'center', size: 10.5, color: C.mute });
      p.text('2번은 필요할 때마다 되풀이', 150, 152, { align: 'center', size: 10.5, color: CP.euv, alpha: ent(L, 1.8, 0.5) });
    },

    // 6. every element computed, 50 nm thick; beryllium is the one the bench leaves out
    tlist(p, L) {
      const rows = [['Be', 93.1], ['Si', 91.9], ['Zr', 83.9], ['B', 82.8], ['Mo', 74.0], ['C', 72.5], ['Ru', 45.3], ['Al', 25.1], ['Ta', 20.2], ['Ni', 3.4]];
      p.text('50 nm 막의 EUV 투과율 (계산값)', 150, 14, { align: 'center', size: 10.5, color: C.mute });
      rows.forEach((r, i) => {
        const y = 21 + i * 14.6;
        const be = i === 0;
        const k = ent(L, 0.1 + i * 0.08, 0.4);
        p.text(r[0], 34, y + 10, { align: 'right', size: 10.5, w: 700, color: be ? CP.part : C.text });
        p.rect(42, y + 1, 190, 10, '#1A1F29', null, 2);
        p.rect(42, y + 1, 190 * r[1] / 100 * k, 10, be ? CP.part : (r[1] > 70 ? CP.euv : '#5A5778'), null, 2);
        p.text(r[1].toFixed(1) + '%', 238, y + 10, { size: 10.5, w: be ? 700 : 500, color: be ? CP.part : C.mute });
      });
      p.text('독성', 292, 31, { align: 'right', size: 10.5, w: 700, color: CP.part });
    },

    // 6. how thick a film may be: the thickness that leaves 37 % of the light, compounds included
    atten(p, L) {
      const rows = [['Si', 588, 0], ['ZrSi₂', 336, 0], ['MoSi₂', 251, 0], ['Mo', 166, 0], ['C', 156, 0], ['Si₃N₄', 125, 1], ['SiO₂', 100, 1], ['Ru', 63, 0]];
      p.text('EUV가 37%로 줄어드는 두께 (nm, 계산값)', 150, 15, { align: 'center', size: 10.5, color: C.mute });
      rows.forEach((r, i) => {
        const y = 24 + i * 17.6;
        const k = ent(L, 0.1 + i * 0.1, 0.4);
        p.text(r[0], 52, y + 11, { align: 'right', size: 10.5, w: 700, color: r[2] ? CP.heat : C.text });
        p.rect(60, y + 1, 190, 11, '#1A1F29', null, 2);
        p.rect(60, y + 1, 190 * r[1] / 600 * k, 11, r[2] ? CP.heat : CP.euv, null, 2);
        p.text(String(r[1]), 60 + 190 * r[1] / 600 + 6, y + 11, { size: 10.5, w: 700, color: r[2] ? CP.heat : C.mute, alpha: k });
      });
      p.text('질소·산소가 든 층', 292, 24 + 5.5 * 17.6 + 7, { align: 'right', size: 10.5, color: CP.heat, alpha: ent(L, 1.2, 0.5) });
    },

    // 6. the first generation's layers (thickness not to scale)
    gen1(p, L) {
      const layers = [['열 방출층 (금속, 수 nm)', 10, '#8E86B8'], ['질화실리콘 capping layer', 14, '#5E7A8C'], ['폴리실리콘 약 50 nm', 52, '#B9C6D8'], ['질화실리콘 capping layer', 14, '#5E7A8C']];
      p.text('첫 세대 EUV 막의 단면', 150, 17, { align: 'center', size: 10.5, color: C.mute });
      let y = 34;
      layers.forEach((l, i) => {
        const a = ent(L, 0.2 + (3 - i) * 0.3, 0.5);
        p.fade(a);
        p.rect(22, y, 120, l[1], l[2], '#0C0E13', 0);
        p.line([[142, y + l[1] / 2], [158, y + l[1] / 2]], C.line, 1);
        p.text(l[0], 162, y + l[1] / 2 + 4, { size: 10.5, w: i === 2 ? 700 : 500, color: i === 2 ? C.white : C.text });
        p.fade(1);
        y += l[1];
      });
      p.text('방사율 0.3~0.45', 82, 142, { align: 'center', size: 11.5, w: 700, color: CP.heat, alpha: ent(L, 1.4, 0.5) });
      p.text('두께의 비율은 실제와 다릅니다', 150, 164, { align: 'center', size: 10.5, color: C.mute });
    },

    // 7. MoSi₂: emissivity by crystal structure, then the temperature each reached under the same heat
    phase(p, L) {
      const rows = [['비정질', '열처리 전', 0.375, 643], ['육방정', '600 °C 열처리', 0.439, 608], ['정방정', '900 °C 열처리', 0.277, 729]];
      const temp = (L.beat || 0) >= 1;
      p.text('MoSi₂ 막의 방사율' + (temp ? '과 최고 온도 (1.5 W/cm²)' : ''), 150, 16, { align: 'center', size: 10.5, color: C.mute });
      rows.forEach((r, i) => {
        const x = 26 + i * 92;
        const hh = 92 * r[2] / 0.5 * ent(L, 0.2 + i * 0.3, 0.6);
        p.rect(x, 124 - hh, 64, hh, i === 1 ? CP.heat : '#8A5A3C', null, 3);
        p.text(r[2].toFixed(2), x + 32, 124 - hh - 5, { align: 'center', size: 12, w: 700, color: C.white });
        p.text(r[0], x + 32, 139, { align: 'center', size: 11, w: 700, color: C.text });
        p.text(r[1], x + 32, 152, { align: 'center', size: 10.5, color: C.mute });
        if (temp) p.text(r[3] + ' °C', x + 32, 166, { align: 'center', size: 11, w: 700, color: i === 1 ? CP.ok : (i === 2 ? CP.bad : C.text), alpha: ent(L, 0.6 + i * 0.3, 0.5) });
      });
      p.line([[16, 124], [284, 124]], C.line, 1);
    }
  };
