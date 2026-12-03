
    // ---------- apply S to the meshes ----------
    // A material is shown or hidden through userData.k (fadeMats multiplies it into the opacity), so that the
    // emphasis fade and the beat's own showing and hiding never fight.
    const setK = (m, k) => { m.userData.k = k; };
    const grpK = (grp, k) => mats.forEach((m) => { if (m.userData.grp === grp) m.userData.k = k; });
    // the lavender of a highlighted part, and the glow of absorbed heat (dull red → orange → amber as the
    // heat grows, never white, which would read as light; 1 = what a 90 % membrane takes at 400 W)
    const cHi = new T.Color(0x3a3380);
    const cOff = new T.Color(0x000000);
    const hiOn = (m, on, t) => {
      if (on) m.emissive.copy(cHi).multiplyScalar(0.55 + 0.45 * pulse(t, 3));
      else m.emissive.copy(cOff);
    };
    const heatCol = (out, h) => {
      const t = clamp(h / 1.5, 0, 1);
      return out.setRGB(1, 0.25 + 0.4 * t, 0.06 + 0.16 * t * t);
    };
    const heatK = (h) => (h > 0.001 ? clamp(h / 1.25, 0.15, 1) : 0);
    const put = (m, i, x, y, z, s, rx, ry) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx || 0, ry || 0, 0);
      dummy.scale.setScalar(Math.max(1e-5, s));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    };
    // the membrane's vertices as made (flat), for the bulge
    const memBase = eMemGeo.attributes.position.array.slice();
    let lastBulge = null;
    let lastTubes = null;
    let first = true;

    function apply(dt, all) {
      if (all) first = true;
      const t = g.time;

      // ---------- DUV ----------
      duvPel.position.y = MT + (1 - S.dPel) * 3.2;
      grpK('duvPel', S.dPel > 0.001 ? Math.min(1, S.dPel * 3) : 0);
      Object.keys(dParts).forEach((k) => { dParts[k].position.y = dRest[k] + dLift[k] * S.dX; });
      hiOn(dMemMat, S.dHi === 'mem', t);
      hiOn(alMat, S.dHi === 'frame', t);
      hiOn(adhMat, S.dHi === 'adh', t);
      hiOn(filterMat, S.dHi === 'vent', t);
      if (S.dHi !== 'coat') setK(coatMat, 0);
      setK(duvBeamMat, S.dBeam);
      // the particles fall from above (faster as they go)
      p1.visible = S.p1 > 0.001;
      p1.position.y = P1.y + PR + 2.4 * (1 - S.p1 * S.p1);
      p2.visible = S.p2 > 0.001;
      p2.position.y = P2.y + PR + 2.4 * (1 - S.p2 * S.p2);
      setK(cone1Mat, S.cone1);
      setK(cone1RimMat, S.cone1);
      setK(cone2Mat, S.cone2);
      setK(coneEdgeMat, S.cone2);
      setK(plumbMat, Math.max(S.cone2, S.shadowK));
      setK(shadowMat, S.shadowK);
      setK(shadowRimMat, S.shadowK);
      // haze: the crystals grow one after another
      setK(hazeMat, S.hazeK > 0.001 ? 1 : 0);
      if (S.hazeK > 0.001 || first) {
        hazePts.forEach((h, i) => {
          const f = sstep(0.6 * i / HAZE_N, 0.6 * i / HAZE_N + 0.4, S.hazeK);
          put(haze, i, h[0], h[1] + h[3] * f * 0.6, h[2], h[3] * f, i * 0.7, i * 1.3);
        });
        haze.instanceMatrix.needsUpdate = true;
      }
      // air through the vent hole: in during the first half of the cycle, out during the second
      setK(airDots.material, S.airOn);
      if (S.airOn || first) {
        const wz = DUV.z + DF[1] / 2;
        const vy = MT + DADH + DFH * 0.5;
        for (let i = 0; i < AIR_N; i++) {
          const f = (S.airT * 2 + i / AIR_N) % 1;
          const inward = S.airT < 0.5;
          const z = inward ? lerp(wz + 0.9, wz - 0.9, f) : lerp(wz - 0.9, wz + 0.9, f);
          put(airDots, i, DUV.x + ventX + (hash(i, 2, 3) - 0.5) * 0.25, vy + (hash(i, 5, 1) - 0.5) * 0.12, z, 0.022 * Math.sin(Math.PI * f));
        }
        airDots.instanceMatrix.needsUpdate = true;
      }
      // loose particles inside the pellicle drift to the sticky wall and stay there
      setK(looseDots.material, S.loose >= 0 ? 1 : 0);
      if (S.loose >= 0 || first) {
        LOOSE.forEach((p, i) => {
          const f = ease(clamp(S.loose * 1.25 - i * 0.05, 0, 1));
          const e = LOOSE_END[i];
          put(looseDots, i, DUV.x + lerp(p[0], e[0], f), MT + DADH + lerp(p[1], e[1], f) + 0.03 * Math.sin(t * 2 + i) * (1 - f), DUV.z + lerp(p[2], e[2], f), 0.035);
        });
        looseDots.instanceMatrix.needsUpdate = true;
      }

      // ---------- EUV ----------
      euvPel.position.y = MT + (1 - S.ePel) * 3 + S.eOff * 1.4;
      grpK('euvPel', S.ePel > 0.001 ? Math.min(1, S.ePel * 3) : 0);
      eParts.frame.position.y = eRest.frame + eLift.frame * S.eX;
      setK(gapShadeMat, S.ePel > 0.999 && S.eOff < 0.001 && S.eX < 0.001 ? 1 : 0);
      eParts.mem.position.y = eRest.mem + eLift.mem * S.eX;
      const look = MEM_LOOK[S.eMat] || MEM_LOOK[1];
      eMemMat.color.copy(look.c);
      eMemMat.roughness = look.r;
      eMemMat.metalness = look.m;
      eMemMat.userData.o0 = look.o;
      hiOn(eMemMat, S.eHi === 'mem', t);
      hiOn(studMat, S.eHi === 'stud', t);
      hiOn(borderMat, S.eHi === 'border', t);
      hiOn(eFrameMat, S.eHi === 'gap', t);
      // the bulge: highest in the middle, none at the border (drawn many times larger than it is)
      if (S.bulge !== lastBulge || first) {
        const a = eMemGeo.attributes.position.array;
        for (let i = 0; i < a.length; i += 3) {
          const u = 2 * memBase[i] / EM[0];
          const v = 2 * memBase[i + 2] / EM[1];
          a[i + 1] = memBase[i + 1] + S.bulge * 0.32 * (1 - u * u) * (1 - v * v);
        }
        eMemGeo.attributes.position.needsUpdate = true;
        eMemGeo.computeVertexNormals();
        lastBulge = S.bulge;
      }
      setK(hotMat, heatK(S.eHeat) * Math.min(1, S.ePel));
      heatCol(hotMat.color, S.eHeat);
      // the light: through the pellicle while it is on, past it while it is off; none while it is lifted
      setK(euvBeamMat, S.ePel * (1 - S.eOff) * S.eBeam);
      setK(euvBareMat, 1 - S.ePel);
      // hydrogen radicals drift about the membrane, above it and in the thin space under it
      setK(hMat, S.hK);
      if (S.hK > 0.001 || first) {
        hSeed.forEach((h, i) => {
          const below = h[2] < 0.25;
          const y = below ? MT + 0.04 + h[3] * (EH - 0.08) : EMY + 0.06 + h[2] * 0.9;
          put(hDots, i, EUV.x + (h[0] - 0.5) * SLIT_L * 0.9 + 0.2 * Math.sin(t * 0.7 + h[3] * 6), y + 0.04 * Math.sin(t * 1.3 + i),
            EUV.z + (h[1] - 0.5) * 2.6 + 0.15 * Math.cos(t * 0.6 + h[0] * 6), 0.028 * S.hK);
        });
        hDots.instanceMatrix.needsUpdate = true;
      }
      p3.visible = S.p3K > 0.001;
      setK(cone3Mat, S.p3K);
      setK(cone3RimMat, S.p3K);

      // ---------- bench ----------
      BENCH.forEach((b, k) => {
        const lit = (S.benchLit >> k) & 1;
        hiOn(tileMats[k], !!lit && S.benchLit !== 0, t);
        setK(benchColMats[k], S.benchLit === 0 || lit ? 1 : 0.16);
      });
      setK(tileRingMat, S.benchRing >= 0 ? 1 : 0);
      if (S.benchRing >= 0) tileRing.position.x = tileX(S.benchRing);

      // ---------- metal silicide sample ----------
      msLayers.forEach((L) => {
        const y = L.y + (L.i - (msLayers.length - 1) / 2) * 0.55 * S.mLayers;
        L.m.position.y = y;
        L.e.position.y = y;
        const lit = (S.mLit >> L.i) & 1;
        if (lit) hiOn(L.mat, true, t);
        else if (S.mHeat > 0.001) heatCol(L.mat.emissive, S.mHeat).multiplyScalar(0.45 * heatK(S.mHeat));
        else L.mat.emissive.copy(cOff);
      });
      setK(irMat, S.mIR);
      if (S.mIR > 0.001) irLines.forEach((ln, i) => { ln.position.y = (i % 2 ? -1 : 1) * ((t * 0.35 + i * 0.13) % 0.4); });

      // ---------- CNT sample ----------
      const tubesNow = S.cEtch.toFixed(3) + '/' + S.cCoat.toFixed(3);
      if (tubesNow !== lastTubes || first) {
        TUBES.forEach((tb, i) => {
          // etching thins every tube and takes away the thinnest first
          const gone = tb.k < S.cEtch * 0.35;
          putTube(tubes, i, tb, gone ? 0 : 1 - 0.45 * S.cEtch);
          putTube(coats, i, tb, 1 + 0.9 * S.cCoat);
        });
        tubes.instanceMatrix.needsUpdate = true;
        coats.instanceMatrix.needsUpdate = true;
        lastTubes = tubesNow;
      }
      setK(coatMat2, S.cCoat > 0.001 ? S.cCoat : 0);
      if (S.cHeat > 0.001) heatCol(tubeMat.emissive, S.cHeat).multiplyScalar(0.6 * heatK(S.cHeat));
      else tubeMat.emissive.copy(cOff);
      setK(cnH.material, S.cH);
      if (S.cH > 0.001 || first) {
        for (let i = 0; i < 60; i++) {
          put(cnH, i, CNB.x + (hash(i, 9, 2) - 0.5) * CNW * 0.95 + 0.12 * Math.sin(t * 0.8 + i),
            CNB.y + (hash(i, 3, 7) - 0.5) * (CNH + 0.7) + 0.05 * Math.sin(t * 1.4 + i * 2),
            CNB.z + (hash(i, 1, 5) - 0.5) * CNW * 0.95 + 0.12 * Math.cos(t * 0.7 + i), 0.035 * S.cH);
        }
        cnH.instanceMatrix.needsUpdate = true;
      }
      setK(cnDuvMat, S.cDuv);

      // ---------- next station ----------
      const nLook = MEM_LOOK[S.nMat] || MEM_LOOK[2];
      nMemMat.color.copy(nLook.c);
      nMemMat.roughness = nLook.r;
      nMemMat.metalness = nLook.m;
      nMemMat.userData.o0 = nLook.o + 0.05;
      const kp = 0.45 + 0.55 * clamp(S.nPower / 1000, 0, 1);
      setK(nxtBeamS, S.nMat === 1 && !S.nBare ? kp : 0);
      setK(nxtBeamC, S.nMat !== 1 || S.nBare ? kp : 0);
      const nh = heatOf(S.nPower, S.nMat === 2 ? MATS.cnt.T : PEL.euv.T);
      setK(nHotMat, S.nHeatK && !S.nBare ? heatK(nh) : 0);
      heatCol(nHotMat.color, nh);
      nxtPel.visible = !S.nBare;
      setK(nParts.material, S.nBare);
      if (S.nBare || first) {
        NP.forEach((p, i) => {
          const f = clamp(S.nParts * 1.3 - i * 0.07, 0, 1);
          put(nParts, i, NXT.x + p[0], MT + PR + 2.2 * (1 - f * f), NXT.z + p[1], PR);
        });
        nParts.instanceMatrix.needsUpdate = true;
      }
      first = false;
    }
