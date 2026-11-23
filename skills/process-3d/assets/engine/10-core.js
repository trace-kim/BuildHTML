/* P3D engine · 10-core · math, colours, mesh generation. No DOM access in this file. */
(function (root) {
  "use strict";
  var P3D = (root.P3D = root.P3D || {});
  P3D.version = "1.0.0";

  // ---------------------------------------------------------------- author API
  P3D._spec = { world: null, stages: [], file: null, worldCount: 0 };
  P3D.world = function (def) {
    def = def || {};
    def.__file = P3D._spec.file;
    P3D._spec.worldCount++;
    P3D._spec.world = def;
  };
  P3D.stage = function (def) {
    def = def || {};
    def.__file = P3D._spec.file;
    P3D._spec.stages.push(def);
  };
  P3D._reset = function () {
    P3D._spec = { world: null, stages: [], file: null, worldCount: 0 };
  };

  // ---------------------------------------------------------------- scalars
  var DEG = Math.PI / 180;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function isNum(x) { return typeof x === "number" && isFinite(x); }
  function isVec(x, n) {
    if (!Array.isArray(x) || x.length !== n) return false;
    for (var i = 0; i < n; i++) if (!isNum(x[i])) return false;
    return true;
  }
  var EASE = {
    linear: function (t) { return t; },
    in: function (t) { return t * t; },
    out: function (t) { return 1 - (1 - t) * (1 - t); },
    inOut: function (t) { return t * t * (3 - 2 * t); }
  };

  // ---------------------------------------------------------------- vectors
  var V = {
    add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
    sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
    mul: function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; },
    dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
    cross: function (a, b) {
      return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    },
    len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); },
    norm: function (a) {
      var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
      return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
    },
    lerp: function (a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    },
    dist: function (a, b) {
      var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
      return Math.sqrt(x * x + y * y + z * z);
    }
  };

  // ---------------------------------------------------------------- 4x4 matrices (column-major, doubles)
  function mIdentity() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mMul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) {
      var b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      o[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return o;
  }
  function mTranslate(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function mScale(x, y, z) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; }
  // Euler angles in degrees. R = Rx · Ry · Rz (the three.js "XYZ" order).
  function mRotXYZ(rx, ry, rz) {
    var a = Math.cos(rx * DEG), b = Math.sin(rx * DEG);
    var c = Math.cos(ry * DEG), d = Math.sin(ry * DEG);
    var e = Math.cos(rz * DEG), f = Math.sin(rz * DEG);
    return [
      c * e, a * f + b * d * e, b * f - a * d * e, 0,
      -c * f, a * e - b * d * f, b * e + a * d * f, 0,
      d, -b * c, a * c, 0,
      0, 0, 0, 1
    ];
  }
  function mPoint(m, p) {
    return [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
    ];
  }
  function mDir(m, p) {
    return [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2]
    ];
  }
  function mInvert(m) {
    var a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    var a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    var b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
    var b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    var b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
    var b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return mIdentity();
    det = 1 / det;
    return [
      (a11 * b11 - a12 * b10 + a13 * b09) * det, (a02 * b10 - a01 * b11 - a03 * b09) * det,
      (a31 * b05 - a32 * b04 + a33 * b03) * det, (a22 * b04 - a21 * b05 - a23 * b03) * det,
      (a12 * b08 - a10 * b11 - a13 * b07) * det, (a00 * b11 - a02 * b08 + a03 * b07) * det,
      (a32 * b02 - a30 * b05 - a33 * b01) * det, (a20 * b05 - a22 * b02 + a23 * b01) * det,
      (a10 * b10 - a11 * b08 + a13 * b06) * det, (a01 * b08 - a00 * b10 - a03 * b06) * det,
      (a30 * b04 - a31 * b02 + a33 * b00) * det, (a21 * b02 - a20 * b04 - a23 * b00) * det,
      (a11 * b07 - a10 * b09 - a12 * b06) * det, (a00 * b09 - a01 * b07 + a02 * b06) * det,
      (a31 * b01 - a30 * b03 - a32 * b00) * det, (a20 * b03 - a21 * b01 + a22 * b00) * det
    ];
  }
  function mPerspective(fovyDeg, aspect, near, far) {
    var f = 1 / Math.tan((fovyDeg * DEG) / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }
  function mLookAt(eye, target, up) {
    var z = V.norm(V.sub(eye, target));
    var x = V.norm(V.cross(up, z));
    var y = V.cross(z, x);
    return [
      x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1
    ];
  }
  // Rotation taking +Y onto the unit direction d (used for beams and arrows).
  function mAlignY(d) {
    var y = V.norm(d);
    var ref = Math.abs(y[1]) > 0.999 ? [1, 0, 0] : [0, 1, 0];
    var x = V.norm(V.cross(ref, y));
    var z = V.cross(x, y);
    return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, 0, 0, 0, 1];
  }

  // ---------------------------------------------------------------- colours
  var COLORS = {
    steel: "#8b99a6", darksteel: "#5a6876", aluminum: "#aeb8c0", iron: "#6d737b", copper: "#c67d4e",
    brass: "#c9a54e", gold: "#d9b24c", silver: "#c9ced3", titanium: "#8e9aa2", chrome: "#b9c4cc",
    silicon: "#6f7f95", glass: "#9fd3e0", quartz: "#cfe6ee", ceramic: "#e6e0d4", rubber: "#33373c",
    plastic: "#d8d3c8", graphite: "#474d55", wood: "#a67c52", concrete: "#9a9a94", paper: "#ece7da",
    water: "#4aa3df", oil: "#c9a227", resist: "#d9a25f", polymer: "#e0b36a", oxide: "#7fb3c8",
    nitride: "#7c8fd0", metal: "#b08968", solder: "#b8bcc2", pcb: "#3f7d5a", fabric: "#b9a58c",
    plasma: "#b48cf2", electron: "#7fe3d0", ion: "#f2a65a", laser: "#ff5a4d", uv: "#9a7bff",
    euv: "#c59bff", light: "#ffe9a8", xray: "#9fe8ff", hot: "#ff7a45", warm: "#ffb066",
    cold: "#6fb7ff", steam: "#dfe9ee", gas: "#b7d7c9", smoke: "#8a9096", fire: "#ff9a3d",
    red: "#e5645d", orange: "#f0934a", amber: "#f0b54a", yellow: "#ecd35a", lime: "#a9d65c",
    green: "#63c383", teal: "#4fbfae", cyan: "#5fcbe0", blue: "#5a9bf0", indigo: "#6f7ff0",
    violet: "#9d7bf0", purple: "#b06fe0", magenta: "#e06fc0", pink: "#f09ab8", brown: "#8d6748",
    white: "#f2f1ef", lightgray: "#c4c8cc", gray: "#8d9399", darkgray: "#50555b", black: "#1b1d20",
    accent: "#ffad74", good: "#7bd88f", bad: "#ff6b6b"
  };
  function parseColor(c) {
    if (Array.isArray(c) && c.length >= 3) {
      var k = c[0] > 1 || c[1] > 1 || c[2] > 1 ? 1 / 255 : 1;
      return [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)];
    }
    if (typeof c !== "string") return null;
    var s = c.trim().toLowerCase();
    if (COLORS[s]) s = COLORS[s];
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
    }
    m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(s);
    if (m) return [clamp(+m[1] / 255, 0, 1), clamp(+m[2] / 255, 0, 1), clamp(+m[3] / 255, 0, 1)];
    return null;
  }
  function colorHex(c) {
    function h(x) { var s = Math.round(clamp(x, 0, 1) * 255).toString(16); return s.length < 2 ? "0" + s : s; }
    return "#" + h(c[0]) + h(c[1]) + h(c[2]);
  }

  // ---------------------------------------------------------------- mesh builder
  function Builder() { this.p = []; this.n = []; this.i = []; this.e = []; }
  Builder.prototype.v = function (x, y, z, nx, ny, nz) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz);
    return this.p.length / 3 - 1;
  };
  Builder.prototype.tri = function (a, b, c) { this.i.push(a, b, c); };
  Builder.prototype.edge = function (a, b) { this.e.push(a[0], a[1], a[2], b[0], b[1], b[2]); };

  // axis: "y" keeps canonical orientation; "x" / "z" rotate +Y onto that axis (cyclic permutation).
  function permute(arr, axis) {
    if (axis === "y" || !axis) return;
    for (var i = 0; i < arr.length; i += 3) {
      var x = arr[i], y = arr[i + 1], z = arr[i + 2];
      if (axis === "x") { arr[i] = y; arr[i + 1] = z; arr[i + 2] = x; }
      else { arr[i] = z; arr[i + 1] = x; arr[i + 2] = y; }
    }
  }

  // Finalise: outward winding, bounds, recentre to the bounding-box centre.
  function finish(b, opts) {
    opts = opts || {};
    var p = b.p, n = b.n, idx = b.i, e = b.e, i;
    if (opts.map) { opts.map(p); opts.map(n); opts.map(e); }
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (i = 0; i < p.length; i += 3) {
      for (var k = 0; k < 3; k++) {
        if (p[i + k] < min[k]) min[k] = p[i + k];
        if (p[i + k] > max[k]) max[k] = p[i + k];
      }
    }
    if (!p.length) { min = [0, 0, 0]; max = [0, 0, 0]; }
    var c = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    for (i = 0; i < p.length; i += 3) { p[i] -= c[0]; p[i + 1] -= c[1]; p[i + 2] -= c[2]; }
    for (i = 0; i < e.length; i += 3) { e[i] -= c[0]; e[i + 1] -= c[1]; e[i + 2] -= c[2]; }
    // signed volume about the centre; flip everything when the surface faces inward
    var vol = 0;
    for (i = 0; i < idx.length; i += 3) {
      var a = idx[i] * 3, bb = idx[i + 1] * 3, cc = idx[i + 2] * 3;
      vol += p[a] * (p[bb + 1] * p[cc + 2] - p[bb + 2] * p[cc + 1]) +
        p[a + 1] * (p[bb + 2] * p[cc] - p[bb] * p[cc + 2]) +
        p[a + 2] * (p[bb] * p[cc + 1] - p[bb + 1] * p[cc]);
    }
    if (vol < 0) {
      for (i = 0; i < idx.length; i += 3) { var t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    }
    // normals must agree with the (now outward) winding; a mirrored axis map or a generator
    // that wound inward leaves them opposed, so flip them as a set when most disagree
    var against = 0, counted = 0;
    for (i = 0; i < idx.length; i += 3) {
      var i0 = idx[i] * 3, i1 = idx[i + 1] * 3, i2 = idx[i + 2] * 3;
      var ux = p[i1] - p[i0], uy = p[i1 + 1] - p[i0 + 1], uz = p[i1 + 2] - p[i0 + 2];
      var wx = p[i2] - p[i0], wy = p[i2 + 1] - p[i0 + 1], wz = p[i2 + 2] - p[i0 + 2];
      var gx = uy * wz - uz * wy, gy = uz * wx - ux * wz, gz = ux * wy - uy * wx;
      if (gx * gx + gy * gy + gz * gz < 1e-20) continue;
      counted++;
      if (gx * n[i0] + gy * n[i0 + 1] + gz * n[i0 + 2] < 0) against++;
    }
    if (against * 2 > counted) for (i = 0; i < n.length; i++) n[i] = -n[i];
    // a thin sample of vertices, used to frame the object tightly with the camera
    var nv = p.length / 3, stride = Math.max(1, Math.ceil(nv / 72)), fit = [];
    for (i = 0; i < nv; i += stride) fit.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    return {
      pos: new Float32Array(p), nrm: new Float32Array(n),
      idx: p.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
      edges: new Float32Array(e), fit: fit,
      half: [(max[0] - min[0]) / 2, (max[1] - min[1]) / 2, (max[2] - min[2]) / 2],
      origin: [-c[0], -c[1], -c[2]],
      tris: idx.length / 3
    };
  }

  function meshBox(w, h, d) {
    var b = new Builder(), hx = w / 2, hy = h / 2, hz = d / 2;
    // each face: normal n and axes u, v with u × v = n, so the quad is CCW seen from outside
    var faces = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
      [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]
    ];
    var hs = [hx, hy, hz];
    faces.forEach(function (f) {
      var n = f[0], u = f[1], v = f[2], q = [];
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) {
        var pt = [0, 0, 0];
        for (var k = 0; k < 3; k++) pt[k] = (n[k] + u[k] * s[0] + v[k] * s[1]) * hs[k];
        q.push(b.v(pt[0], pt[1], pt[2], n[0], n[1], n[2]));
      });
      b.tri(q[0], q[1], q[2]); b.tri(q[0], q[2], q[3]);
    });
    var cs = [];
    for (var i = 0; i < 8; i++) cs.push([(i & 1 ? hx : -hx), (i & 2 ? hy : -hy), (i & 4 ? hz : -hz)]);
    [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (pr) {
      b.edge(cs[pr[0]], cs[pr[1]]);
    });
    return finish(b);
  }

  // Solid of revolution about +Y. profile: [[r, y], ...]. A profile whose first and last points
  // coincide is a closed ring section (tube, torus); otherwise flat caps close both ends.
  function meshLathe(profile, seg, axis, smoothDeg) {
    var b = new Builder(), n = profile.length, i, j;
    seg = seg || 32;
    var smoothCos = Math.cos((smoothDeg == null ? 38 : smoothDeg) * DEG);
    var closed = n > 2 && Math.abs(profile[0][0] - profile[n - 1][0]) < 1e-9 && Math.abs(profile[0][1] - profile[n - 1][1]) < 1e-9;
    var bands = [];
    for (i = 0; i < n - 1; i++) {
      var dr = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1];
      var l = Math.sqrt(dr * dr + dy * dy);
      if (l < 1e-9) continue;
      bands.push({ a: profile[i], b: profile[i + 1], n: [dy / l, -dr / l] });
    }
    function blend(n0, n1) {
      if (!n1) return n0;
      if (n0[0] * n1[0] + n0[1] * n1[1] < smoothCos) return n0;
      var x = n0[0] + n1[0], y = n0[1] + n1[1], l = Math.sqrt(x * x + y * y) || 1;
      return [x / l, y / l];
    }
    var cosT = [], sinT = [];
    for (j = 0; j <= seg; j++) { cosT.push(Math.cos((j / seg) * 2 * Math.PI)); sinT.push(Math.sin((j / seg) * 2 * Math.PI)); }
    function ring(pt) {
      var out = [];
      for (var k = 0; k < seg; k++) out.push([pt[0] * cosT[k], pt[1], pt[0] * sinT[k]]);
      return out;
    }
    function ringEdge(pt) {
      if (pt[0] < 1e-9) return;
      var r = ring(pt);
      for (var k = 0; k < seg; k++) b.edge(r[k], r[(k + 1) % seg]);
    }
    for (i = 0; i < bands.length; i++) {
      var bd = bands[i];
      var prev = i > 0 ? bands[i - 1] : closed ? bands[bands.length - 1] : null;
      var next = i < bands.length - 1 ? bands[i + 1] : closed ? bands[0] : null;
      var na = blend(bd.n, prev && prev.n), nb = blend(bd.n, next && next.n);
      var ra = [], rb = [];
      for (j = 0; j <= seg; j++) {
        ra.push(b.v(bd.a[0] * cosT[j], bd.a[1], bd.a[0] * sinT[j], na[0] * cosT[j], na[1], na[0] * sinT[j]));
        rb.push(b.v(bd.b[0] * cosT[j], bd.b[1], bd.b[0] * sinT[j], nb[0] * cosT[j], nb[1], nb[0] * sinT[j]));
      }
      for (j = 0; j < seg; j++) {
        if (bd.b[0] > 1e-9) b.tri(ra[j], rb[j], rb[j + 1]);
        if (bd.a[0] > 1e-9) b.tri(ra[j], rb[j + 1], ra[j + 1]);
      }
      if (na === bd.n && (prev || !closed)) ringEdge(bd.a);
      if (i === bands.length - 1 && nb === bd.n) ringEdge(bd.b);
    }
    if (!closed && bands.length) {
      var first = bands[0].a, last = bands[bands.length - 1].b;
      [[first, -1], [last, 1]].forEach(function (cap) {
        var pt = cap[0], s = cap[1];
        if (pt[0] < 1e-9) return;
        var c = b.v(0, pt[1], 0, 0, s, 0), rr = [];
        for (j = 0; j <= seg; j++) rr.push(b.v(pt[0] * cosT[j], pt[1], pt[0] * sinT[j], 0, s, 0));
        for (j = 0; j < seg; j++) { if (s < 0) b.tri(c, rr[j], rr[j + 1]); else b.tri(c, rr[j + 1], rr[j]); }
      });
    }
    return finish(b, { map: function (arr) { permute(arr, axis); } });
  }

  function meshCylinder(rBottom, rTop, h, axis, seg) {
    return meshLathe([[rBottom, -h / 2], [rTop, h / 2]], seg || 36, axis);
  }
  function meshTube(rOuter, rInner, h, axis, seg) {
    return meshLathe([[rOuter, -h / 2], [rOuter, h / 2], [rInner, h / 2], [rInner, -h / 2], [rOuter, -h / 2]], seg || 36, axis);
  }
  function meshSphere(r, seg) {
    var prof = [], k = 14;
    for (var i = 0; i <= k; i++) {
      var a = -Math.PI / 2 + (i / k) * Math.PI;
      prof.push([i === 0 || i === k ? 0 : r * Math.cos(a), r * Math.sin(a)]);
    }
    return meshLathe(prof, seg || 28, "y", 60);
  }
  function meshTorus(R, r, axis, seg) {
    var prof = [], k = 12;
    for (var i = 0; i <= k; i++) {
      var a = (i / k) * 2 * Math.PI;
      prof.push([R + r * Math.cos(a), r * Math.sin(a)]);
    }
    prof[k] = [prof[0][0], prof[0][1]];
    return meshLathe(prof, seg || 40, axis, 60);
  }

  // ---- polygon helpers for extrude
  function polyArea(pts) {
    var a = 0;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a / 2;
  }
  function triangulate(pts) {
    // ear clipping for a simple CCW polygon; returns index triples
    var n = pts.length, idx = [], out = [], i;
    for (i = 0; i < n; i++) idx.push(i);
    function cross(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    function inside(a, b, c, p) {
      return cross(a, b, p) >= -1e-12 && cross(b, c, p) >= -1e-12 && cross(c, a, p) >= -1e-12;
    }
    var guard = 0;
    while (idx.length > 3 && guard++ < 10000) {
      var clipped = false;
      for (i = 0; i < idx.length; i++) {
        var i0 = idx[(i + idx.length - 1) % idx.length], i1 = idx[i], i2 = idx[(i + 1) % idx.length];
        var a = pts[i0], b = pts[i1], c = pts[i2];
        if (cross(a, b, c) <= 1e-12) continue;
        var ear = true;
        for (var j = 0; j < idx.length; j++) {
          var k = idx[j];
          if (k === i0 || k === i1 || k === i2) continue;
          if (inside(a, b, c, pts[k])) { ear = false; break; }
        }
        if (!ear) continue;
        out.push(i0, i1, i2);
        idx.splice(i, 1);
        clipped = true;
        break;
      }
      if (!clipped) { idx.splice(0, 1); }
    }
    if (idx.length === 3) out.push(idx[0], idx[1], idx[2]);
    return out;
  }

  // Extrude a 2D outline. axis "y": shape is [x, z] (plan view). axis "z": shape is [x, y] (front view).
  // axis "x": shape is [z, y] (side view).
  function meshExtrude(shape, h, axis) {
    var pts = shape.map(function (p) { return [p[0], p[1]]; });
    if (pts.length > 1) {
      var f = pts[0], l = pts[pts.length - 1];
      if (Math.abs(f[0] - l[0]) < 1e-9 && Math.abs(f[1] - l[1]) < 1e-9) pts.pop();
    }
    if (polyArea(pts) < 0) pts.reverse();
    // axis "y" rises from the outline's plane; "x" and "z" are centred on it
    var b = new Builder(), n = pts.length, i, lo = axis === "x" || axis === "z" ? -h / 2 : 0, hi = lo + h;
    var tris = triangulate(pts);
    var bot = [], top = [];
    for (i = 0; i < n; i++) bot.push(b.v(pts[i][0], lo, pts[i][1], 0, -1, 0));
    for (i = 0; i < n; i++) top.push(b.v(pts[i][0], hi, pts[i][1], 0, 1, 0));
    for (i = 0; i < tris.length; i += 3) {
      b.tri(bot[tris[i]], bot[tris[i + 1]], bot[tris[i + 2]]);
      b.tri(top[tris[i]], top[tris[i + 2]], top[tris[i + 1]]);
    }
    for (i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n], o = pts[(i + n - 1) % n];
      var du = q[0] - p[0], dv = q[1] - p[1], l2 = Math.sqrt(du * du + dv * dv) || 1;
      var nx = dv / l2, nz = -du / l2;
      var a0 = b.v(p[0], lo, p[1], nx, 0, nz), a1 = b.v(q[0], lo, q[1], nx, 0, nz);
      var a2 = b.v(q[0], hi, q[1], nx, 0, nz), a3 = b.v(p[0], hi, p[1], nx, 0, nz);
      b.tri(a0, a2, a1); b.tri(a0, a3, a2);
      b.edge([p[0], lo, p[1]], [q[0], lo, q[1]]);
      b.edge([p[0], hi, p[1]], [q[0], hi, q[1]]);
      var eu = p[0] - o[0], ev = p[1] - o[1], l1 = Math.sqrt(eu * eu + ev * ev) || 1;
      if ((eu * du + ev * dv) / (l1 * l2) < 0.94) b.edge([p[0], lo, p[1]], [p[0], hi, p[1]]);
    }
    return finish(b, {
      map: function (arr) {
        if (axis === "y" || !axis) return;
        for (var k = 0; k < arr.length; k += 3) {
          var u = arr[k], hh = arr[k + 1], v = arr[k + 2];
          if (axis === "z") { arr[k] = u; arr[k + 1] = v; arr[k + 2] = hh; }
          else { arr[k] = hh; arr[k + 1] = v; arr[k + 2] = u; }
        }
      }
    });
  }

  // Round tube swept along a polyline.
  function meshPipe(points, radius, seg, closedEnds) {
    var b = new Builder(), n = points.length, i, j;
    seg = seg || 10;
    if (n < 2) return finish(b);
    var tang = [];
    for (i = 0; i < n; i++) {
      var d0 = i > 0 ? V.norm(V.sub(points[i], points[i - 1])) : null;
      var d1 = i < n - 1 ? V.norm(V.sub(points[i + 1], points[i])) : null;
      tang.push(d0 && d1 ? V.norm(V.add(d0, d1)) : d0 || d1);
    }
    var up = Math.abs(tang[0][1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    var nx = V.norm(V.cross(up, tang[0])), rings = [];
    for (i = 0; i < n; i++) {
      // parallel transport: re-orthogonalise the previous normal against the new tangent
      var t = tang[i];
      nx = V.norm(V.sub(nx, V.mul(t, V.dot(nx, t))));
      var ny = V.cross(t, nx), rg = [];
      // widen the ring at bends so the tube keeps its radius on both legs
      var widen = 1;
      if (i > 0 && i < n - 1) {
        var c = V.dot(V.norm(V.sub(points[i], points[i - 1])), t);
        widen = 1 / Math.max(0.45, c);
      }
      for (j = 0; j <= seg; j++) {
        var a = (j / seg) * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
        var nrm = [nx[0] * ca + ny[0] * sa, nx[1] * ca + ny[1] * sa, nx[2] * ca + ny[2] * sa];
        var pt = V.add(points[i], V.mul(nrm, radius * widen));
        rg.push(b.v(pt[0], pt[1], pt[2], nrm[0], nrm[1], nrm[2]));
      }
      rings.push(rg);
    }
    for (i = 0; i < n - 1; i++) {
      for (j = 0; j < seg; j++) {
        b.tri(rings[i][j], rings[i + 1][j], rings[i + 1][j + 1]);
        b.tri(rings[i][j], rings[i + 1][j + 1], rings[i][j + 1]);
      }
    }
    if (closedEnds !== false) {
      [[0, -1], [n - 1, 1]].forEach(function (cap) {
        var k = cap[0], s = cap[1], t = V.mul(tang[k], s);
        var c = b.v(points[k][0], points[k][1], points[k][2], t[0], t[1], t[2]), rr = [];
        for (j = 0; j <= seg; j++) {
          var src = rings[k][j] * 3;
          rr.push(b.v(b.p[src], b.p[src + 1], b.p[src + 2], t[0], t[1], t[2]));
        }
        for (j = 0; j < seg; j++) { if (s < 0) b.tri(c, rr[j], rr[j + 1]); else b.tri(c, rr[j + 1], rr[j]); }
      });
    }
    return finish(b);
  }

  function coilPoints(radius, height, turns, axis) {
    var pts = [], steps = Math.max(8, Math.round(turns * 20));
    for (var i = 0; i <= steps; i++) {
      var a = (i / steps) * turns * 2 * Math.PI, y = (i / steps) * height;
      var p = [radius * Math.cos(a), y, radius * Math.sin(a)];
      if (axis === "x") p = [p[1], p[2], p[0]];
      else if (axis === "z") p = [p[2], p[0], p[1]];
      pts.push(p);
    }
    return pts;
  }

  // Catmull-Rom smoothing for pipe paths.
  function smoothPath(pts, sub) {
    if (pts.length < 3) return pts;
    var out = [], n = pts.length;
    sub = sub || 6;
    for (var i = 0; i < n - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      for (var s = 0; s < sub; s++) {
        var t = s / sub, t2 = t * t, t3 = t2 * t, pt = [0, 0, 0];
        for (var k = 0; k < 3; k++) {
          pt[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
            (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        }
        out.push(pt);
      }
    }
    out.push(pts[n - 1]);
    return out;
  }

  // ---------------------------------------------------------------- author helpers
  P3D.zigzag = function (center, width, depth, rows) {
    var pts = [], y = center[1];
    rows = Math.max(2, rows || 4);
    for (var i = 0; i < rows; i++) {
      var z = center[2] - depth / 2 + (depth * i) / (rows - 1);
      var x0 = center[0] - width / 2, x1 = center[0] + width / 2;
      if (i % 2) { pts.push([x1, y, z], [x0, y, z]); } else { pts.push([x0, y, z], [x1, y, z]); }
    }
    return pts;
  };
  P3D.circle = function (center, radius, count, axis) {
    var pts = [];
    count = count || 24;
    for (var i = 0; i <= count; i++) {
      var a = (i / count) * 2 * Math.PI, c = Math.cos(a) * radius, s = Math.sin(a) * radius;
      if (axis === "x") pts.push([center[0], center[1] + c, center[2] + s]);
      else if (axis === "z") pts.push([center[0] + c, center[1] + s, center[2]]);
      else pts.push([center[0] + c, center[1], center[2] + s]);
    }
    return pts;
  };
  P3D.range = function (n, fn) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(fn ? fn(i) : i);
    return out;
  };

  P3D.math = {
    DEG: DEG, clamp: clamp, lerp: lerp, isNum: isNum, isVec: isVec, EASE: EASE, V: V,
    mIdentity: mIdentity, mMul: mMul, mTranslate: mTranslate, mScale: mScale, mRotXYZ: mRotXYZ,
    mPoint: mPoint, mDir: mDir, mInvert: mInvert, mPerspective: mPerspective, mLookAt: mLookAt, mAlignY: mAlignY
  };
  P3D.color = { names: COLORS, parse: parseColor, hex: colorHex };
  P3D.geom = {
    box: meshBox, lathe: meshLathe, cylinder: meshCylinder, tube: meshTube, sphere: meshSphere,
    torus: meshTorus, extrude: meshExtrude, pipe: meshPipe, coilPoints: coilPoints, smoothPath: smoothPath,
    polyArea: polyArea
  };
})(typeof window !== "undefined" ? window : globalThis);
