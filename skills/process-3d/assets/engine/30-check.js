/* P3D engine · 30-check · software rasteriser, view inspection and the text report. No DOM. */
(function (root) {
  "use strict";
  var P3D = root.P3D, M = P3D.math, V = M.V, clamp = M.clamp;

  // ---------------------------------------------------------------- rasteriser
  // buf: { W, H, z: Float32Array, id: Int32Array, rgba?: Uint8ClampedArray, zi?: Float32Array }
  // mode 0: opaque (depth test + write).  mode 1: mask (nearest depth into buf.zi, no test).
  // mode 2: blend colour over what is there (depth test, no depth write).
  function rasterItem(item, VP, buf, mode, light) {
    var mesh = item.mesh, pos = mesh.pos, idx = mesh.idx, Mm = item.M, W = buf.W, H = buf.H;
    var nv = pos.length / 3, wp = new Float64Array(nv * 3), cp = new Float64Array(nv * 4), i;
    for (i = 0; i < nv; i++) {
      var x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      var wx = Mm[0] * x + Mm[4] * y + Mm[8] * z + Mm[12], wy = Mm[1] * x + Mm[5] * y + Mm[9] * z + Mm[13], wz = Mm[2] * x + Mm[6] * y + Mm[10] * z + Mm[14];
      wp[i * 3] = wx; wp[i * 3 + 1] = wy; wp[i * 3 + 2] = wz;
      cp[i * 4] = VP[0] * wx + VP[4] * wy + VP[8] * wz + VP[12];
      cp[i * 4 + 1] = VP[1] * wx + VP[5] * wy + VP[9] * wz + VP[13];
      cp[i * 4 + 2] = VP[2] * wx + VP[6] * wy + VP[10] * wz + VP[14];
      cp[i * 4 + 3] = VP[3] * wx + VP[7] * wy + VP[11] * wz + VP[15];
    }
    var cut = item.cut, ncut = cut ? cut.length : 0, eps = 1e-6;
    var zb = buf.z, ib = buf.id, rgba = buf.rgba, zi = buf.zi, col = item.color || [0.6, 0.6, 0.6], alpha = item.alpha == null ? 1 : item.alpha;
    var poly = [], tmp = [];
    function vert(k) { return [cp[k * 4], cp[k * 4 + 1], cp[k * 4 + 2], cp[k * 4 + 3], wp[k * 3], wp[k * 3 + 1], wp[k * 3 + 2]]; }
    for (var t = 0; t < idx.length; t += 3) {
      var ia = idx[t], ibx = idx[t + 1], ic = idx[t + 2];
      var wa = cp[ia * 4 + 3], wb = cp[ibx * 4 + 3], wc = cp[ic * 4 + 3];
      if (wa <= eps && wb <= eps && wc <= eps) continue;
      poly.length = 0; poly.push(vert(ia), vert(ibx), vert(ic));
      if (wa <= eps || wb <= eps || wc <= eps) {
        // clip against the near plane w = eps
        tmp.length = 0;
        for (var e = 0; e < poly.length; e++) {
          var p0 = poly[e], p1 = poly[(e + 1) % poly.length], in0 = p0[3] > eps, in1 = p1[3] > eps;
          if (in0) tmp.push(p0);
          if (in0 !== in1) {
            var f = (eps - p0[3]) / (p1[3] - p0[3]), q = [];
            for (var c = 0; c < 7; c++) q.push(p0[c] + (p1[c] - p0[c]) * f);
            tmp.push(q);
          }
        }
        poly = tmp.slice();
        if (poly.length < 3) continue;
      }
      // flat shade from the world-space triangle normal
      var shade = 1, back = false;
      if (rgba && mode !== 1) {
        var ux = wp[ibx * 3] - wp[ia * 3], uy = wp[ibx * 3 + 1] - wp[ia * 3 + 1], uz = wp[ibx * 3 + 2] - wp[ia * 3 + 2];
        var vx = wp[ic * 3] - wp[ia * 3], vy = wp[ic * 3 + 1] - wp[ia * 3 + 1], vz = wp[ic * 3 + 2] - wp[ia * 3 + 2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        var d = (nx * light[0] + ny * light[1] + nz * light[2]) / nl;
        shade = 0.5 + 0.5 * Math.max(0, d) + 0.12 * Math.max(0, ny / nl);
      }
      for (var k = 1; k < poly.length - 1; k++) {
        var A = poly[0], B = poly[k], C = poly[k + 1];
        var ax = (A[0] / A[3] * 0.5 + 0.5) * W, ay = (1 - (A[1] / A[3] * 0.5 + 0.5)) * H, az = A[2] / A[3];
        var bx = (B[0] / B[3] * 0.5 + 0.5) * W, by = (1 - (B[1] / B[3] * 0.5 + 0.5)) * H, bz = B[2] / B[3];
        var cx = (C[0] / C[3] * 0.5 + 0.5) * W, cy = (1 - (C[1] / C[3] * 0.5 + 0.5)) * H, cz = C[2] / C[3];
        var area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (Math.abs(area) < 1e-9) continue;
        back = area > 0;                    // screen y points down, so CCW (front) triangles have negative area
        if (back && !ncut) continue;        // closed solids: back faces only matter where a cut exposes them
        var x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
        var y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
        if (x0 > x1 || y0 > y1) continue;
        var inv = 1 / area, iwA = 1 / A[3], iwB = 1 / B[3], iwC = 1 / C[3];
        for (var py = y0; py <= y1; py++) {
          for (var px = x0; px <= x1; px++) {
            var sx = px + 0.5, sy = py + 0.5;
            var w0 = ((bx - sx) * (cy - sy) - (by - sy) * (cx - sx)) * inv;
            var w1 = ((cx - sx) * (ay - sy) - (cy - sy) * (ax - sx)) * inv;
            var w2 = 1 - w0 - w1;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            var zz = w0 * az + w1 * bz + w2 * cz;
            if (zz < -1 || zz > 1) continue;
            if (ncut) {
              var iw = w0 * iwA + w1 * iwB + w2 * iwC;
              var qx = (w0 * A[4] * iwA + w1 * B[4] * iwB + w2 * C[4] * iwC) / iw;
              var qy = (w0 * A[5] * iwA + w1 * B[5] * iwB + w2 * C[5] * iwC) / iw;
              var qz = (w0 * A[6] * iwA + w1 * B[6] * iwB + w2 * C[6] * iwC) / iw;
              var removed = true;
              for (var ci = 0; ci < ncut; ci++) { var pl = cut[ci]; if (pl[0] * qx + pl[1] * qy + pl[2] * qz + pl[3] <= 0) { removed = false; break; } }
              if (removed) continue;
            }
            var o = py * W + px;
            if (mode === 1) { if (zz < zi[o]) zi[o] = zz; continue; }
            if (zz >= zb[o]) continue;
            if (mode === 0) { zb[o] = zz; ib[o] = item.id; }
            if (rgba) {
              var s = back ? 0.5 : shade, g = item.glow || 0, o4 = o * 4;
              var r = clamp(col[0] * s + g * 0.3, 0, 1) * 255, gg = clamp(col[1] * s + g * 0.3, 0, 1) * 255, bb = clamp(col[2] * s + g * 0.3, 0, 1) * 255;
              if (mode === 2 && alpha < 1) {
                rgba[o4] += (r - rgba[o4]) * alpha; rgba[o4 + 1] += (gg - rgba[o4 + 1]) * alpha; rgba[o4 + 2] += (bb - rgba[o4 + 2]) * alpha;
              } else { rgba[o4] = r; rgba[o4 + 1] = gg; rgba[o4 + 2] = bb; }
              rgba[o4 + 3] = 255;
            }
          }
        }
      }
    }
  }
  P3D.rasterItem = rasterItem;
  P3D.makeBuffer = function (W, H, withColor) {
    return { W: W, H: H, z: new Float32Array(W * H), id: new Int32Array(W * H), rgba: withColor ? new Uint8ClampedArray(W * H * 4) : null, zi: new Float32Array(W * H) };
  };

  function itemsOf(scene, D, time) {
    var dl = P3D.drawList(scene, D, time), items = [];
    dl.solids.forEach(function (s) { items.push({ mesh: s.mesh, M: s.M, id: s.node, cut: s.cut, alpha: s.alpha, color: s.color, glow: s.glow }); });
    dl.segs.forEach(function (s) { items.push({ mesh: s.mesh, M: s.M, id: s.node, cut: null, alpha: s.beam ? 0.3 : s.alpha, color: s.color, glow: s.beam ? 1 : 0 }); });
    return { items: items, dl: dl };
  }
  P3D.rasterItems = itemsOf;

  // ---------------------------------------------------------------- inspection
  var VIEW = { aspect: 16 / 9, free: [0.36, 0.08, 1, 0.9] }, RW = 176, RH = 99;
  P3D.checkView = VIEW;

  function leafSet(scene, i) {
    var nodes = scene.nodes, out = {};
    out[i] = 1;
    if (nodes[i].kind === "group") scene.descendants(i).forEach(function (c) { out[c] = 1; });
    return out;
  }
  function topName(scene, i) {
    var nd = scene.nodes[i];
    while (nd.parent >= 0 && nd.id.indexOf(".") >= 0) nd = scene.nodes[nd.parent];
    return nd.id;
  }
  function frameSample(scene, si, ci, t, buf) {
    var st = scene.stages[si], state = P3D.evaluate(scene, si, t), D = P3D.derive(scene, state, si, null);
    var pose = P3D.guidedPose(scene, si, t, VIEW, ci, D), cam = P3D.cameraMatrices(pose, VIEW, scene.radius);
    var it = itemsOf(scene, D, t), i;
    buf.z.fill(Infinity); buf.id.fill(-1);
    for (i = 0; i < it.items.length; i++) if (it.items[i].alpha >= 0.5) rasterItem(it.items[i], cam.VP, buf, 0, null);
    return { state: state, D: D, pose: pose, cam: cam, items: it.items, parts: it.dl.parts, stage: st };
  }
  function measure(scene, fs, node, buf) {
    var set = leafSet(scene, node), W = buf.W, H = buf.H, i, covered = 0, visible = 0, occ = {};
    buf.zi.fill(Infinity);
    var any = false;
    for (i = 0; i < fs.items.length; i++) if (set[fs.items[i].id]) { rasterItem(fs.items[i], fs.cam.VP, buf, 1, null); any = true; }
    var x0 = W, x1 = -1, y0 = H, y1 = -1;
    var box = P3D.worldBox(scene, fs.D, node, false), inFrame = 0, psize = 0;
    // A film lying on a surface covers it without hiding it. Only count an occluder that sits
    // clearly in front: further than a fraction of the object's own size.
    var near = fs.cam.near, far = fs.cam.far, tol = box.min[0] === Infinity ? 0 : 0.12 * Math.max(box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]);
    function lin(zn) { return (2 * near * far) / (far + near - zn * (far - near)); }
    for (i = 0; i < W * H; i++) {
      var z = buf.zi[i];
      if (z === Infinity) continue;
      covered++;
      var px = i % W, py = (i / W) | 0;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      if (z <= buf.z[i] + 2e-4 || set[buf.id[i]] || lin(z) - lin(buf.z[i]) < tol) visible++;
      else if (buf.id[i] >= 0) { var nm = topName(scene, buf.id[i]); occ[nm] = (occ[nm] || 0) + 1; }
    }
    // how much of the object lies inside the frame: project its box
    if (box.min[0] !== Infinity) {
      var mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, behind = 0;
      for (var k = 0; k < 8; k++) {
        var p = [k & 1 ? box.max[0] : box.min[0], k & 2 ? box.max[1] : box.min[1], k & 4 ? box.max[2] : box.min[2]];
        var VP = fs.cam.VP, w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
        if (w <= 1e-6) { behind++; continue; }
        var nx = (VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w, ny = (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w;
        if (nx < mnx) mnx = nx; if (nx > mxx) mxx = nx; if (ny < mny) mny = ny; if (ny > mxy) mxy = ny;
      }
      if (behind === 8) inFrame = 0;
      else if (behind) inFrame = covered ? 0.6 : 0;
      else {
        // pad thin boxes (a vertical stream, a single point) so they still have an area to compare
        mnx -= 0.01; mxx += 0.01; mny -= 0.01; mxy += 0.01;
        var aw = mxx - mnx, ah = mxy - mny;
        var iw = Math.max(0, Math.min(1, mxx) - Math.max(-1, mnx)), ih = Math.max(0, Math.min(1, mxy) - Math.max(-1, mny));
        inFrame = (iw * ih) / (aw * ah);
        psize = Math.max(iw, ih) / 2;
      }
    }
    var top = null, tn = 0;
    for (var o in occ) if (occ[o] > tn) { tn = occ[o]; top = o; }
    var nd = scene.nodes[node], ids = Object.keys(set).map(Number);
    var softOnly = ids.every(function (j) { var k = scene.nodes[j].kind; return k === "particles" || k === "point" || k === "group"; });
    if (softOnly) {
      // particles and helper points are not rasterised: judge them by where their box falls in the frame
      var on = ids.some(function (j) { var n2 = scene.nodes[j]; return fs.D.op[j] > 0.004 && (n2.kind === "point" || (n2.kind === "particles" && fs.state[j].rate > 0.004)); });
      var shown = on && inFrame > 0.05;
      // a stream can still be behind a solid: test sample points along it against the depth buffer
      var seenPts = 0, allPts = 0, occ2 = {};
      ids.forEach(function (j) {
        var n3 = scene.nodes[j];
        if (n3.kind !== "particles" || !(fs.state[j].rate > 0.004)) return;
        // use the particles exactly where the renderer draws them at this instant
        var pt = fs.parts.filter(function (x) { return x.node === j; })[0];
        if (!pt) return;
        var stepP = Math.max(1, Math.floor(pt.count / 40));
        for (var s = 0; s < pt.count; s += stepP) {
          var p = [pt.data[s * 4], pt.data[s * 4 + 1], pt.data[s * 4 + 2]], VP = fs.cam.VP, w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
          if (w <= 1e-6) continue;
          var sx = Math.floor(((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w * 0.5 + 0.5) * W), sy = Math.floor((1 - ((VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w * 0.5 + 0.5)) * H);
          if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;
          allPts++;
          var zn = (VP[2] * p[0] + VP[6] * p[1] + VP[10] * p[2] + VP[14]) / w, o = sy * W + sx;
          if (zn <= buf.z[o] + 2e-4) seenPts++;
          else if (buf.id[o] >= 0) { var nm2 = topName(scene, buf.id[o]); occ2[nm2] = (occ2[nm2] || 0) + 1; }
        }
      });
      var top2 = null, tn2 = 0;
      for (var o2 in occ2) if (occ2[o2] > tn2) { tn2 = occ2[o2]; top2 = o2; }
      return { drawn: shown, covered: shown ? 1 : 0, size: shown ? psize : 0, vis: shown ? (allPts ? seenPts / allPts : 1) : 0, inFrame: inFrame, occluder: top2, soft: true };
    }
    return {
      drawn: any, covered: covered, size: covered ? Math.max((x1 - x0 + 1) / W, (y1 - y0 + 1) / H) : 0,
      vis: covered ? visible / covered : 0, inFrame: inFrame, occluder: top
    };
  }
  function whyInvisible(scene, fs, node) {
    var D = fs.D, nd = scene.nodes[node], reasons = [];
    var leaves = Object.keys(leafSet(scene, node)).map(Number).filter(function (i) { return scene.nodes[i].kind !== "group"; });
    if (!leaves.length) return "it has no drawable parts";
    var op = Math.max.apply(null, leaves.map(function (i) { return D.op[i]; }));
    var gr = Math.max.apply(null, leaves.map(function (i) { return scene.nodes[i].kind === "solid" ? D.gr[i] : 1; }));
    if (nd.stage != null && nd.stage !== fs.stage.id) reasons.push('it belongs to stage "' + nd.stage + '" and only exists there');
    else if (op <= 0.004) reasons.push("its opacity is 0 (add a show action, or remove visible: false)");
    if (gr <= 1e-4) reasons.push("its grow is 0 (add a grow action)");
    if (nd.kind === "particles" && fs.state[node].rate <= 0.004) reasons.push("its rate is 0 (add an emit action)");
    if (nd.kind === "seg" && fs.state[node].reach <= 0.004) reasons.push("its reach is 0 (add a beam action)");
    return reasons.join("; ") || "it is outside the camera frame or behind the camera";
  }

  P3D.inspect = function (scene) {
    var out = { stages: [], warnings: [], info: [] }, buf = P3D.makeBuffer(RW, RH, false), nodes = scene.nodes;
    function warn(where, msg, hint) { out.warnings.push({ level: "warn", where: where, msg: msg, hint: hint || "" }); }
    function info(where, msg, hint) { out.info.push({ level: "info", where: where, msg: msg, hint: hint || "" }); }
    var dists = [];
    scene.activeStages.forEach(function (si) {
      var st = scene.stages[si], srec = { id: st.id, title: st.title, dur: st.dur, cues: [] }, poses = [];
      st.cues.forEach(function (cue, ci) {
        var t0 = cue.start + cue.lead + 0.02, t1 = cue.end - 0.02, times = [t0, (t0 + t1) / 2, t1];
        // interest: camera focus plus whatever the actions touch
        var focus = {}, acted = {};
        cue.shots.forEach(function (sh) { if (sh.focus.length <= 8) sh.focus.forEach(function (i) { focus[i] = 1; }); });
        st.tweens.forEach(function (tw) { if (tw.t0 >= cue.start - 1e-6 && tw.t0 < cue.end - 1e-6) acted[tw.n] = (acted[tw.n] || []).concat(tw.k); });
        var ids = Object.keys(focus).map(Number), actIds = Object.keys(acted).map(Number).filter(function (i) { return !focus[i]; });
        // fold generated children (pattern bars, repeat items) into their named ancestor
        var folded = {};
        actIds.forEach(function (i) { var nd = nodes[i]; while (nd.parent >= 0 && /\.\d+$/.test(nd.id)) nd = nodes[nd.parent]; folded[nd.idx] = 1; });
        actIds = Object.keys(folded).map(Number).filter(function (i) { return !focus[i]; });
        var rows = {};
        ids.concat(actIds).forEach(function (i) { rows[i] = { id: nodes[i].id, focus: !!focus[i], acted: !!acted[i] || !!folded[i], size: 0, vis: 0, inFrame: 0, covered: 0, occluder: null, sizes: [] }; });
        var lastFs = null;
        times.forEach(function (t) {
          var fs = frameSample(scene, si, ci, t, buf);
          lastFs = fs;
          ids.concat(actIds).forEach(function (i) {
            var m = measure(scene, fs, i, buf), r = rows[i];
            r.sizes.push(m.size);
            if (m.soft) r.soft = true;
            if (m.size > r.size) r.size = m.size;
            if (m.covered > r.covered) r.covered = m.covered;
            if (m.vis > r.vis) { r.vis = m.vis; }
            if (m.vis < 0.3 && m.occluder && !r.occluder) r.occluder = m.occluder;
            if (m.inFrame > r.inFrame) r.inFrame = m.inFrame;
            // "shown" = drawn by the scene at all (opacity, grow, rate); separates off-frame from switched-off
            var lv = Object.keys(leafSet(scene, i)).map(Number);
            if (lv.some(function (j) { return fs.D.vis[j] && (nodes[j].kind !== "particles" || fs.state[j].rate > 0.004) && (nodes[j].kind !== "seg" || fs.state[j].reach > 0.004); })) r.shown = true;
          });
        });
        var endPose = lastFs.pose;
        poses.push(endPose); dists.push(endPose.dist);
        var cw = st.where + " › cue " + (cue.raw + 1);
        Object.keys(rows).forEach(function (k) {
          var r = rows[k], q = '"' + r.id + '"';
          var kind = nodes[+k].kind;
          if (!r.covered) {
            if (r.focus) warn(cw, "camera focus " + q + " is never visible in this cue: " + whyInvisible(scene, lastFs, +k) + ".", "Focus on something that is on screen, or make it visible first.");
            else if (kind !== "point" && kind !== "group" && r.inFrame < 0.05 && r.shown) warn(cw, "the action on " + q + " happens outside the camera frame.", 'Add "' + r.id + '" to camera.focus, or widen the shot.');
            // in frame and switched on, yet it covers not even one cell of the check picture
            else if (kind !== "point" && kind !== "group" && r.shown && r.acted) warn(cw, "the action on " + q + " is too small to see at this distance.", 'Make "' + r.id + '" larger, or add a close-up cue with focus: "' + r.id + '".');
            return;
          }
          if (r.vis < 0.25) {
            // The things the camera is aimed at must be seen, and so must a spray or a beam while it is on.
            // A chuck under a wafer may stay hidden.
            var effect = !r.focus && r.acted && (kind === "particles" || kind === "seg" || (kind === "group" && r.soft));
            if (r.focus || effect) {
              var fix = "Choose another camera view.";
              if (r.occluder) {
                // an occluder lying above the object, seen from above: the natural fix is to look from underneath
                var ob = scene.byId[r.occluder] != null ? P3D.worldBox(scene, lastFs.D, scene.byId[r.occluder], true) : null, tb = P3D.worldBox(scene, lastFs.D, +k, true);
                var above = ob && tb.min[0] !== Infinity && ob.min[1] >= (tb.min[1] + tb.max[1]) / 2 - 1e-6 && lastFs.pose.pitch > 0;
                fix = (above ? 'It is underneath "' + r.occluder + '": look from below with view: "iso-below" (or { yaw: 30, pitch: -20 }). Or open' : "Open") +
                  ' the view: give "' + r.occluder + '" cut: "front" (cutaway) or opacity 0.25' + (above ? "." : ", or choose another camera view.");
              }
              warn(cw, (r.focus ? "camera focus " : kind === "seg" ? "the beam " : "the particles ") + q + (r.focus ? " is " : " are ") + Math.round((1 - r.vis) * 100) + "% hidden" + (r.occluder ? ' behind "' + r.occluder + '"' : "") + (r.focus ? "." : " while switched on."), fix);
            }
          } else if (r.focus && r.size < 0.06 && kind !== "point") warn(cw, "camera focus " + q + " fills only " + Math.round(r.size * 100) + "% of the view.", "Focus on fewer objects, or raise camera.zoom.");
          else if (!r.focus && r.acted && r.size < 0.025 && kind !== "point") warn(cw, "the action on " + q + " is too small to notice (" + (r.size * 100).toFixed(1) + "% of the view).", 'Add a close-up: a camera shot with focus: "' + r.id + '".');
          else if (!r.focus && r.acted && r.inFrame < 0.35 && kind !== "point") warn(cw, "most of " + q + " is outside the frame while it is being animated.", 'Add "' + r.id + '" to camera.focus.');
        });
        if (cue.text.replace(/<[^>]+>/g, "").length > 380) warn(cw, "text is " + cue.text.length + " characters; the card becomes a wall of text.", "Keep each cue to 1–3 sentences (under about 300 characters). Split the cue, or move detail to stage notes.");
        if (cue.title.length > 48) warn(cw, "title is " + cue.title.length + " characters.", "Use a short noun phrase naming what the learner sees.");
        if (cue.labels.length > 6) warn(cw, cue.labels.length + " labels in one cue will collide.", "Keep at most 5 labels per cue.");
        if (cue.dur > 32) warn(cw, "cue lasts " + cue.dur.toFixed(0) + " s.", "Split long cues so the learner gets a checkpoint every 6–20 s.");
        var moving = Object.keys(acted).length;
        if (!moving && st.cues.length > 1) info(cw, "nothing moves in this cue.", "Fine for an inspection stop; otherwise add an action or merge it into a neighbour.");
        srec.cues.push({ idx: ci, title: cue.title, start: cue.start, end: cue.end, lead: cue.lead, pose: endPose, view: cue.shots[cue.shots.length - 1].viewSpec, zoom: cue.shots[cue.shots.length - 1].zoom, rows: Object.keys(rows).map(function (k) { return rows[k]; }), moving: moving });
      });
      if (poses.length > 1) {
        var same = poses.every(function (p) {
          var a = poses[0];
          return Math.abs(Math.log(p.dist / a.dist)) < 0.14 && V.dist(p.t, a.t) < a.dist * 0.05 && Math.abs(p.yaw - a.yaw) < 4 && Math.abs(p.pitch - a.pitch) < 4;
        });
        if (same) warn(st.where, "the camera never changes across its " + poses.length + " cues.", "Give at least one cue a close-up: camera: { focus: \"<the part where the action happens>\", zoom: 1.5 }.");
      }
      if (st.cues.length > 5) info(st.where, st.cues.length + " cues in one stage.", "Group continuous motion into fewer cues (1–4 is typical), or split the stage.");
      if (!(st.sources && st.sources.length) && !(st.caveats && st.caveats.length) && !st.notes) info(st.where, "no notes, sources or caveats.", "Add sources: [{ label, url }] and caveats: [\"what is simplified or not to scale\"].");
      out.stages.push(srec);
    });
    if (dists.length > 2) {
      var mn = Math.min.apply(null, dists), mx = Math.max.apply(null, dists);
      if (mn / mx > 0.62) warn("scene", "every cue is framed at almost the same distance (closest is " + Math.round((mn / mx) * 100) + "% of the widest).", "A walkthrough needs wide establishing shots and close-ups. Focus some cues on a single small part.");
    }
    // interpenetrating simple solids at the initial layout
    (function () {
      var D = P3D.derive(scene, scene.init, scene.activeStages[0] || 0, null), simple = { box: 1, cylinder: 1, cone: 1, sphere: 1 }, list = [];
      nodes.forEach(function (nd) {
        if (nd.kind !== "solid" || !simple[nd.type] || scene.init[nd.idx].o < 0.99 || scene.init[nd.idx].g < 0.99) return;
        var rootN = nd, cutAny = !!nd.cut, generated = false;
        while (rootN.parent >= 0) { rootN = nodes[rootN.parent]; if (rootN.cut) cutAny = true; if (rootN.isStack || rootN.type === "pattern" || rootN.type === "repeat") generated = true; }
        if (cutAny || nd.material === "glass" || generated) return;
        list.push({ nd: nd, root: rootN.idx, box: P3D.worldBox(scene, D, nd.idx, true) });
      });
      var seen = 0;
      for (var i = 0; i < list.length && seen < 6; i++) for (var j = i + 1; j < list.length && seen < 6; j++) {
        var a = list[i], b = list[j];
        if (a.root === b.root) continue;
        if (a.nd.stage != null && b.nd.stage != null && a.nd.stage !== b.nd.stage) continue;
        var ov = 1, va = 1, vb = 1;
        for (var k = 0; k < 3; k++) {
          ov *= Math.max(0, Math.min(a.box.max[k], b.box.max[k]) - Math.max(a.box.min[k], b.box.min[k]));
          va *= a.box.max[k] - a.box.min[k]; vb *= b.box.max[k] - b.box.min[k];
        }
        var small = Math.min(va, vb);
        if (small > 0 && ov / small > 0.3) {
          seen++;
          warn("layout", '"' + a.nd.id + '" and "' + b.nd.id + '" occupy the same space (' + Math.round((ov / small) * 100) + "% overlap).", 'Move one of them: place: { on: "..." } / { right: "...", gap: 1 }, or fix position.');
        }
      }
    })();
    var anySource = (Array.isArray(scene.world.sources) && scene.world.sources.length) || scene.stages.some(function (s) { return s.sources && s.sources.length; });
    if (!anySource) info("scene", "no sources are recorded anywhere.", 'List what the content is based on: sources: [{ label, url }] or [{ label, path }]. If it is general knowledge, say so in world.about.');
    if (scene.stats.nodes > 700) warn("scene", scene.stats.nodes + " objects; rendering may be slow.", "Lower repeat / pattern counts.");
    if (scene.stats.tris > 400000) warn("scene", scene.stats.tris + " triangles; rendering may be slow.", "Lower segments or counts.");
    return out;
  };

  // ---------------------------------------------------------------- text report
  function pct(x) { return Math.round(x * 100) + "%"; }
  function secs(x) { return x.toFixed(1); }
  P3D.report = function (scene, insp) {
    var L = [];
    insp.stages.forEach(function (s, k) {
      L.push("stage " + (k + 1) + ' "' + s.id + '" — ' + s.title + "  (" + secs(s.dur) + " s, " + s.cues.length + " cue" + (s.cues.length > 1 ? "s" : "") + ")");
      s.cues.forEach(function (c) {
        L.push("  cue " + (c.idx + 1) + "  " + secs(c.start) + "–" + secs(c.end) + " s  view " + (typeof c.view === "string" ? c.view : "custom") + (c.zoom !== 1 ? " zoom×" + c.zoom : "") + "  cam-dist " + c.pose.dist.toPrecision(3) + '  "' + c.title + '"');
        var cells = c.rows.map(function (r) {
          var tag = r.focus ? "focus" : "moves";
          if (!r.covered) return r.id + " [" + tag + "] NOT VISIBLE";
          return r.id + " [" + tag + "] size " + pct(r.size) + " seen " + pct(r.vis);
        });
        for (var i = 0; i < cells.length; i += 3) L.push("      " + cells.slice(i, i + 3).join("   |   "));
      });
    });
    return L.join("\n");
  };

  // Where everything sits at the start: one line per object, so positions can be checked without a picture.
  P3D.layoutReport = function (scene) {
    var D = P3D.derive(scene, scene.init, scene.activeStages[0] || 0, null), nodes = scene.nodes, L = [], groups = {}, order = [];
    function num(x) { var r = Math.round(x * 10) / 10; return String(r === 0 ? 0 : r); }
    function line(nd, depth) {
      var b = P3D.worldBox(scene, D, nd.idx, true);
      if (b.min[0] === Infinity) return;
      var st = scene.init[nd.idx], flags = [];
      if (st.o <= 0.004) flags.push("hidden until shown");
      if (nd.kind === "solid" && st.g <= 1e-4) flags.push("grow 0");
      if (nd.kind === "particles") flags.push("particles, off until emit");
      if (nd.kind === "seg" && st.reach <= 0.004) flags.push(nd.type + ", off until beam");
      if (nd.cut) flags.push("cut " + nd.d.cut);
      var name = (depth ? "  " : "") + nd.id;
      L.push("   " + (name + "                        ").slice(0, 24) + " x " + (num(b.min[0]) + ".." + num(b.max[0]) + "            ").slice(0, 14) +
        " y " + (num(b.min[1]) + ".." + num(b.max[1]) + "            ").slice(0, 14) + " z " + num(b.min[2]) + ".." + num(b.max[2]) + (flags.length ? "   (" + flags.join(", ") + ")" : ""));
    }
    nodes.forEach(function (nd) {
      if (nd.parent >= 0) return;
      var key = nd.stage == null ? "world (always present)" : 'stage "' + nd.stage + '" only';
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(nd);
    });
    order.forEach(function (key) {
      L.push(" " + key);
      groups[key].forEach(function (nd) {
        line(nd, 0);
        // named children: group members, stack layers, and objects attached with parent
        if (nd.type !== "pattern" && nd.type !== "repeat") nd.children.slice(0, 12).forEach(function (c) { line(nodes[c], 1); });
      });
    });
    return L.join("\n");
  };

  // ASCII thumbnail: letters mark top-level objects, so a text-only author can check composition.
  P3D.ascii = function (scene, si, ci, when) {
    var st = scene.stages[si], cue = st.cues[ci], W = 78, H = 22, buf = P3D.makeBuffer(W, H, false);
    var t = when === "start" ? cue.start + cue.lead + 0.02 : when === "mid" ? (cue.start + cue.lead + cue.end) / 2 : cue.end - 0.02;
    var view = { aspect: (W / H) * 0.5, free: VIEW.free };
    var state = P3D.evaluate(scene, si, t), D = P3D.derive(scene, state, si, null);
    var pose = P3D.guidedPose(scene, si, t, VIEW, ci, D), cam = P3D.cameraMatrices(pose, view, scene.radius);
    var it = itemsOf(scene, D, t);
    buf.z.fill(Infinity); buf.id.fill(-1);
    it.items.forEach(function (x) { if (x.alpha >= 0.2) rasterItem(x, cam.VP, buf, 0, null); });
    var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", map = {}, legend = [], rows = [];
    for (var y = 0; y < H; y++) {
      var line = "";
      for (var x = 0; x < W; x++) {
        var id = buf.id[y * W + x];
        if (id < 0) { line += "."; continue; }
        var name = topName(scene, id);
        if (map[name] == null) { map[name] = letters[legend.length % letters.length]; legend.push(map[name] + "=" + name); }
        line += map[name];
      }
      rows.push(line);
    }
    return 'stage "' + st.id + '" cue ' + (ci + 1) + " (" + (when || "end") + ", t=" + t.toFixed(1) + " s) — the explanation card covers the left third\n" + rows.join("\n") + "\n" + legend.join("  ");
  };
})(typeof window !== "undefined" ? window : globalThis);
