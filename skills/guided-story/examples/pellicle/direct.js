
    // ---------- per-frame animation state, filled by the beat's director ----------
    // DEF is the finished state of every station (what the overview shows); a director then animates the
    // part its beat is about. The emphasis set comes from the beat (or its chapter) unless a director sets
    // S.emph.
    const DEF = {
      emph: null,
      // DUV: the pellicle mounted (0 lifted away), taken apart (dX), the light's brightness; the particle on the
      // pattern (p1) and the one on the membrane (p2), each 0 (none) → 1 (landed); their light cones and P2's
      // shadow; the part lit ('mem', 'frame', 'adh', 'vent', 'coat'); the haze grown; air through the vent
      // (airOn, and airT its place in the cycle); loose particles drifting to the sticky wall
      dPel: 1, dX: 0, dBeam: 1, p1: 0, p2: 0, cone1: 0, cone2: 0, shadowK: 0, dHi: '', hazeK: 0, airOn: 0, airT: 0, loose: -1,
      // EUV: the pellicle mounted, taken apart (eX), lifted off its studs (eOff), the light's brightness; the heat the membrane absorbs
      // (a multiple of what a 90 % membrane absorbs at 400 W; 0 draws none), its bulge (−1 … 1), hydrogen
      // radicals, the part lit ('mem', 'stud', 'border', 'gap'); the membrane's material (0 polysilicon, 1 metal
      // silicide, 2 CNT); the strengths along the beam shown (passK); the particle and cone of the EUV dive
      ePel: 1, eX: 0, eOff: 0, eBeam: 1, eHeat: 0, bulge: 0, hK: 0, eHi: '', eMat: 1, passK: 0, p3K: 0,
      // bench: the films lit (bit k for film k; 0 all alike), the film framed (-1 none)
      benchLit: 0, benchRing: -1,
      // metal silicide sample: layers apart, the layers lit (bit mask, 0 none), absorbed heat, infrared leaving it
      mLayers: 0, mLit: 0, mHeat: 0, mIR: 0,
      // CNT sample: hydrogen radicals, how far the tubes are etched, the coating, absorbed heat, the DUV light
      cH: 0, cEtch: 0, cCoat: 0, cHeat: 0, cDuv: 0,
      // next station: source power (W), the membrane (1 metal silicide, 2 CNT), the heat glow shown, the
      // pellicle left off (and particles settled on the bare mask)
      nPower: 600, nMat: 2, nHeatK: 0, nBare: 0, nParts: 0
    };
    const S = Object.assign({}, DEF);
    const resetS = () => { Object.assign(S, DEF); };
    const pulse = (t, f) => 0.5 + 0.5 * Math.sin(t * (f || 3));
    // a ramp from w0 to w1 over d seconds, after a rest of t0
    const ramp = (st, t0, d, w0, w1) => lerp(w0, w1, sstep(t0, t0 + d, st));

    // The beat's director (dir) runs with its phase (ph), the beat clock st (which starts again when a beat
    // with a motion to watch has played and rested: LOOPS) and the chapter clock ct.
    const DIRECT = {
      intro() { },
      // 2. what a pellicle is for, on the DUV mask; and the defocus dive
      principle(ph, st) {
        if (ph === 'bare') {
          S.dPel = 0;
        } else if (ph === 'fall1') {
          S.dPel = 0;
          S.p1 = sstep(0.3, 1.4, st);
          S.cone1 = sstep(1.5, 2.2, st);
        } else if (ph === 'mount') {
          S.dPel = sstep(0.3, 2.4, st);
        } else if (ph === 'fall2') {
          S.p2 = sstep(0.3, 1.4, st);
          S.cone2 = sstep(1.6, 2.4, st);
        } else if (ph === 'compare') {
          S.p1 = 1;
          S.p2 = 1;
          S.cone1 = 1;
          S.cone2 = 1;
        } else if (ph === 'path') {
          S.dHi = 'mem';
          S.dBeam = 0.7 + 0.3 * pulse(st, 2.2);
        } else if (ph === 'cone') {
          S.p2 = 1;
          S.cone2 = 1;
        } else if (ph === 'shadow') {
          S.p2 = 1;
          S.cone2 = 1 - 0.6 * sstep(0.2, 1.0, st);
          S.shadowK = sstep(0.3, 1.2, st);
        } else if (ph === 'euvCone') {
          S.p3K = 1;
        } else if (ph === 'sealed') {
          // a defect that was on the pattern before the pellicle went on stays under it
          S.p1 = 1;
          S.cone1 = sstep(0.4, 1.2, st);
        } else if (ph === 'back') {
          // the back of the mask (underneath here): the light comes in through it
          S.dBeam = 0.7 + 0.3 * pulse(st, 2.2);
        }
      },
      // 3. the DUV pellicle's parts
      duv(ph, st) {
        if (ph === 'explode') {
          S.dX = sstep(0.4, 2.0, st);
        } else if (ph === 'frame') {
          S.dHi = 'frame';
        } else if (ph === 'mem' || ph === 'life') {
          S.dHi = 'mem';
        } else if (ph === 'adh') {
          S.dX = sstep(0.1, 1.2, st);
          S.dHi = 'adh';
        } else if (ph === 'vent') {
          S.dHi = 'vent';
          S.dBeam = 0.3;
          S.airOn = 1;
          S.airT = (st % 2.4) / 2.4;
        } else if (ph === 'coat') {
          S.dHi = 'coat';
          S.dBeam = 0.3;
          S.loose = sstep(0.3, 2.8, st);
        } else if (ph === 'haze') {
          S.hazeK = sstep(0.3, 3.4, st);
        }
      },
      // 4. what the EUV light asks of a pellicle; and the heat dive
      euvNeed(ph, st) {
        if (ph === 'mirror') {
          S.ePel = 0;
        } else if (ph === 'mount') {
          S.ePel = sstep(0.3, 2.2, st);
          S.passK = sstep(2.4, 3.0, st);
        } else if (ph === 'pass') {
          S.passK = 1;
        } else if (ph === 'thin') {
          S.eHi = 'mem';
        } else if (ph === 'heat') {
          S.eHeat = ramp(st, 0.3, 2.4, 0, heatOf(PEL.euv.power, PEL.euv.T));
        } else if (ph === 'hydrogen') {
          S.hK = sstep(0.2, 1.0, st);
        } else if (ph === 'bulge') {
          S.bulge = Math.sin(st * 1.6) * sstep(0.2, 0.8, st);
        } else if (ph === 'need' || ph === 'balance' || ph === 'emis') {
          S.eHeat = heatOf(PEL.euv.power, PEL.euv.T);
          if (ph === 'need') S.hK = 0.7;
        }
      },
      // 5. the EUV pellicle's parts
      euv(ph, st) {
        if (ph === 'explode') {
          S.eX = sstep(0.4, 2.0, st);
        } else if (ph === 'border') {
          S.eHi = 'border';
        } else if (ph === 'off') {
          S.eHi = 'stud';
          S.eBeam = 0.3;
          const c = st % 6;
          S.eOff = sstep(0.6, 2.2, c) * (1 - sstep(3.6, 5.2, c));
        } else if (ph === 'inspect') {
          S.eOff = sstep(0.3, 1.6, st);
        } else if (ph === 'gap') {
          S.eHi = 'gap';
          S.eBeam = 0.3;
          S.bulge = 0.25 * Math.sin(st * 1.6);
        } else if (ph === 'mats') {
          // the membrane's material over the years: polysilicon, metal silicide, CNT
          S.eMat = Math.min(2, Math.floor((st % 7.5) / 2.5));
        }
      },
      // 6. the bench; and the absorption-edge dive
      bench(ph) {
        if (ph === 'clear') S.benchLit = MATS.benchClear;
        else if (ph === 'si') { S.benchLit = MATS.benchSi; S.benchRing = 0; }
        else if (ph === 'al') { S.benchLit = MATS.benchAl; S.benchRing = 6; }
        else if (ph === 'moZr') S.benchLit = MATS.benchMoZr;
        else if (ph === 'families') S.benchLit = MATS.benchFam;
      },
      // 7. metal silicide
      mesi(ph, st) {
        if (ph === 'stack') {
          S.mLayers = sstep(0.3, 1.6, st);
        } else if (ph === 'core') {
          S.mLayers = 1;
          S.mLit = MATS.mesi.core;
        } else if (ph === 'cap') {
          S.mLayers = 1;
          S.mLit = MATS.mesi.cap;
        } else if (ph === 'emis') {
          S.mHeat = heatOf(PEL.euv.power, PEL.euv.T);
          S.mIR = 1;
        } else if (ph === 'limit') {
          S.mHeat = ramp(st, 0.3, 2.6, heatOf(PEL.euv.power, PEL.euv.T), heatOf(PEL.next.power, PEL.euv.T));
          S.mIR = 1;
        }
      },
      // 8. CNT
      cnt(ph, st) {
        if (ph === 'heat') {
          S.cHeat = ramp(st, 0.3, 2.4, 0, heatOf(PEL.next.power, MATS.cnt.T));
        } else if (ph === 'etch') {
          S.cH = 1;
          S.cEtch = sstep(0.6, 4.0, st);
        } else if (ph === 'coat') {
          S.cCoat = sstep(0.3, 1.4, st);
          S.cH = 1;
        } else if (ph === 'duv') {
          S.cDuv = 1;
        }
      },
      // 9. the next generation
      next(ph, st) {
        if (ph === 'power') {
          S.nMat = 1;
          S.nPower = ramp(st, 0.5, 3.2, PEL.euv.power, PEL.next.power);
          S.nHeatK = 1;
        } else if (ph === 'cntPower') {
          S.nPower = ramp(st, 0.5, 3.2, PEL.euv.power, PEL.next.power);
          S.nHeatK = 1;
        } else if (ph === 'roadmap') {
          S.nPower = ramp(st, 0.5, 3.2, PEL.next.power, 1000);
          S.nHeatK = 1;
        } else if (ph === 'bare') {
          S.nBare = 1;
          S.nParts = sstep(0.3, 1.6, st);
        }
      },
      recap(ph) {
        if (ph === 'euv') S.eHeat = heatOf(PEL.euv.power, PEL.euv.T);
        else if (ph === 'next') S.nHeatK = 1;
      },
      idle() { }
    };
