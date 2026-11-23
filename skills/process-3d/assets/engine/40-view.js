/* P3D engine · 40-view · WebGL renderer with a software fallback, picking, projection. Browser only. */
(function (root) {
  "use strict";
  if (typeof document === "undefined") return;
  var P3D = root.P3D, M = P3D.math, V = M.V;

  var VS = [
    "attribute vec3 aPos; attribute vec3 aNrm;",
    "uniform mat4 uMVP; uniform mat4 uModel; uniform mat3 uNormal;",
    "varying vec3 vN; varying vec3 vW;",
    "void main(){",
    "  vec4 w = uModel * vec4(aPos, 1.0); vW = w.xyz; vN = uNormal * aNrm; gl_Position = uMVP * vec4(aPos, 1.0);",
    // Two solids side by side with level tops share an edge where a hidden side wall and a top face
    // have equal depth. Nudging walls back a hair lets the top face win instead of flickering.
    "  float wall = 1.0 - abs(normalize(vN).y);",
    "  gl_Position.z += wall * 1.5e-5 * gl_Position.w;",
    "}"
  ].join("\n");
  var FS = [
    "precision highp float;",
    "uniform vec3 uColor; uniform float uAlpha; uniform float uGlow; uniform vec3 uLight; uniform vec3 uEye;",
    "uniform vec4 uCut[3]; uniform float uCutN; uniform float uMode; uniform float uSpec; uniform float uRim; uniform vec3 uSection;",
    "varying vec3 vN; varying vec3 vW;",
    "void main(){",
    "  if (uCutN > 0.5) {",
    "    float keep = 0.0;",
    "    if (dot(uCut[0].xyz, vW) + uCut[0].w <= 0.0) keep = 1.0;",
    "    if (uCutN > 1.5 && dot(uCut[1].xyz, vW) + uCut[1].w <= 0.0) keep = 1.0;",
    "    if (uCutN > 2.5 && dot(uCut[2].xyz, vW) + uCut[2].w <= 0.0) keep = 1.0;",
    "    if (keep < 0.5) discard;",
    "  }",
    "  if (uMode > 1.5) { gl_FragColor = vec4(uColor, uAlpha); return; }",          // flat: edges, grid
    "  vec3 n = normalize(vN); vec3 v = normalize(uEye - vW);",
    "  if (uMode > 0.5) {",                                                         // beam: soft glowing volume
    "    float core = pow(abs(dot(n, v)), 1.4);",
    "    gl_FragColor = vec4(uColor * (0.75 + 0.6 * core), uAlpha * (0.25 + 0.75 * core)); return;",
    "  }",
    "  bool back = !gl_FrontFacing;",
    "  if (back) n = -n;",
    "  float d = max(dot(n, uLight), 0.0);",
    "  float hemi = 0.5 + 0.5 * n.y;",
    "  vec3 c = uColor * (0.40 + 0.52 * d + 0.16 * hemi);",
    "  if (back && uCutN > 0.5) c = mix(uColor, uSection, 0.3) * 0.7;",             // one flat tone: the opening reads as a sectioned solid
    "  else {",
    "    vec3 h = normalize(uLight + v);",
    "    c += uSpec * pow(max(dot(n, h), 0.0), 36.0);",
    "    float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);",
    "    c += uRim * fr;",
    "  }",
    "  c += uGlow * (uColor * 0.55 + 0.16);",
    "  gl_FragColor = vec4(c, uAlpha);",
    "}"
  ].join("\n");
  var PVS = [
    "attribute vec4 aP; uniform mat4 uVP; uniform float uScale;",
    "void main(){ gl_Position = uVP * vec4(aP.xyz, 1.0); gl_PointSize = clamp(aP.w * uScale / max(gl_Position.w, 1e-6), 1.5, 72.0); }"
  ].join("\n");
  var PFS = [
    "precision mediump float; uniform vec4 uColor;",
    "void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; float a = smoothstep(0.5, 0.18, r); gl_FragColor = vec4(uColor.rgb, uColor.a * a); }"
  ].join("\n");
  var BVS = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos; gl_Position = vec4(aPos, 0.999, 1.0); }";
  var BFS = [
    "precision mediump float; uniform vec3 uA; uniform vec3 uB; uniform vec2 uC; varying vec2 vUv;",
    "void main(){ float r = length((vUv - uC) * vec2(1.0, 0.82)); gl_FragColor = vec4(mix(uA, uB, smoothstep(0.05, 1.25, r)), 1.0); }"
  ].join("\n");

  var MATERIALS = {
    matte: { spec: 0.04, rim: 0.03 }, metal: { spec: 0.42, rim: 0.10 }, glass: { spec: 0.5, rim: 0.34 },
    liquid: { spec: 0.36, rim: 0.2 }, plastic: { spec: 0.16, rim: 0.05 }, glow: { spec: 0, rim: 0.1 }
  };

  function Renderer(canvas, theme) {
    this.canvas = canvas;
    this.theme = theme;
    this.w = 1; this.h = 1; this.dpr = 1;
    this.gl = null; this.mode = "none";
    this.buffers = new Map();
    this.grid = null;
    var self = this, opts = { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: "high-performance" };
    var gl = null, forceSoft = /[?&]renderer=software\b/.test(String(root.location && root.location.search));
    if (!forceSoft) { try { gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts); } catch (e) { gl = null; } }
    if (gl) {
      this.gl = gl; this.mode = "webgl";
      try { this.initGL(); } catch (e2) { this.gl = null; this.mode = "none"; this.error = String(e2.message || e2); }
      canvas.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); self.lost = true; });
      canvas.addEventListener("webglcontextrestored", function () { self.lost = false; self.buffers = new Map(); self.grid = null; self.initGL(); if (self.onRestore) self.onRestore(); });
    }
    if (!this.gl) {
      // software path: draw into a small image and scale it up
      var c2 = document.createElement("canvas");
      c2.className = canvas.className; c2.id = canvas.id; c2.tabIndex = canvas.tabIndex;
      c2.setAttribute("aria-label", canvas.getAttribute("aria-label") || "");
      if (canvas.parentNode) canvas.parentNode.replaceChild(c2, canvas);
      this.canvas = c2;
      this.ctx = c2.getContext("2d");
      this.mode = this.ctx ? "software" : "none";
      this.soft = document.createElement("canvas");
    }
  }
  Renderer.prototype.program = function (vs, fs) {
    var gl = this.gl;
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("shader: " + gl.getShaderInfoLog(s));
      return s;
    }
    var p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link: " + gl.getProgramInfoLog(p));
    var info = { p: p, a: {}, u: {} }, i, n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (i = 0; i < n; i++) { var a = gl.getActiveAttrib(p, i); info.a[a.name] = gl.getAttribLocation(p, a.name); }
    n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (i = 0; i < n; i++) { var u = gl.getActiveUniform(p, i), nm = u.name.replace("[0]", ""); info.u[nm] = gl.getUniformLocation(p, u.name); }
    return info;
  };
  Renderer.prototype.initGL = function () {
    var gl = this.gl;
    this.main = this.program(VS, FS);
    this.points = this.program(PVS, PFS);
    this.bg = this.program(BVS, BFS);
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.pbuf = gl.createBuffer();
    this.uintOk = !!gl.getExtension("OES_element_index_uint");
  };
  Renderer.prototype.meshBuffers = function (mesh) {
    var gl = this.gl, b = this.buffers.get(mesh);
    if (b) return b;
    b = { pos: gl.createBuffer(), nrm: gl.createBuffer(), idx: gl.createBuffer(), edges: null, count: mesh.idx.length, type: mesh.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, edgeCount: mesh.edges.length / 3 };
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.nrm); gl.bufferData(gl.ARRAY_BUFFER, mesh.nrm, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
    if (mesh.edges.length) { b.edges = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.edges); gl.bufferData(gl.ARRAY_BUFFER, mesh.edges, gl.STATIC_DRAW); }
    this.buffers.set(mesh, b);
    return b;
  };
  Renderer.prototype.resize = function (w, h) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, Math.round(w)); this.h = Math.max(1, Math.round(h)); this.dpr = dpr;
    var c = this.canvas, pw = Math.round(this.w * dpr), ph = Math.round(this.h * dpr);
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
  };

  function f32(m) { return new Float32Array(m); }
  function normalMatrix(m) {
    // inverse transpose of the upper 3x3
    var a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    var A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
    if (!det) return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    det = 1 / det;
    return new Float32Array([A * det, B * det, C * det, (c * h - b * i) * det, (a * i - c * g) * det, (b * g - a * h) * det, (b * f - c * e) * det, (c * d - a * f) * det, (a * e - b * d) * det]);
  }

  // list: P3D.drawList(...), cam: P3D.cameraMatrices(...), pose: camera pose, opts: { floorY, gridStep, gridExtent, showGrid }
  Renderer.prototype.render = function (list, cam, pose, opts) {
    if (this.mode === "webgl" && !this.lost) this.renderGL(list, cam, pose, opts);
    else if (this.mode === "software") this.renderSoft(list, cam, pose, opts);
  };

  Renderer.prototype.renderGL = function (list, cam, pose, opts) {
    var gl = this.gl, th = this.theme, c = this.canvas, self = this;
    gl.viewport(0, 0, c.width, c.height);
    gl.clearColor(th.bg[0], th.bg[1], th.bg[2], 1);
    gl.clearDepth(1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // background wash
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(this.bg.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(this.bg.a.aPos);
    gl.vertexAttribPointer(this.bg.a.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(this.bg.u.uA, th.bgGlow); gl.uniform3fv(this.bg.u.uB, th.bg);
    gl.uniform2f(this.bg.u.uC, opts.center ? opts.center[0] : 0, opts.center ? opts.center[1] : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // everything is drawn relative to the camera target so deep zooms keep float precision
    var T = pose.t, rel = M.mTranslate(-T[0], -T[1], -T[2]);
    var VPrel = M.mMul(cam.VP, M.mTranslate(T[0], T[1], T[2]));
    var eyeRel = V.sub(cam.eye, T), bs = cam.basis;
    var light = V.norm(V.add(V.add(V.mul(bs.right, -0.42), V.mul(bs.up, 0.72)), V.mul(bs.dir, 0.62)));
    var mp = this.main, u = mp.u;
    gl.useProgram(mp.p);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.uniform3fv(u.uLight, light); gl.uniform3fv(u.uEye, eyeRel); gl.uniform3fv(u.uSection, th.section);
    gl.enableVertexAttribArray(mp.a.aPos);

    function setCut(cut) {
      if (!cut) { gl.uniform1f(u.uCutN, 0); return; }
      var arr = new Float32Array(12);
      for (var k = 0; k < cut.length && k < 3; k++) {
        var p = cut[k];
        arr[k * 4] = p[0]; arr[k * 4 + 1] = p[1]; arr[k * 4 + 2] = p[2];
        arr[k * 4 + 3] = p[3] + p[0] * T[0] + p[1] * T[1] + p[2] * T[2];
      }
      gl.uniform4fv(u.uCut, arr); gl.uniform1f(u.uCutN, Math.min(3, cut.length));
    }
    function bindMesh(b, withNormals) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
      gl.vertexAttribPointer(mp.a.aPos, 3, gl.FLOAT, false, 0, 0);
      if (mp.a.aNrm >= 0) {
        if (withNormals) { gl.enableVertexAttribArray(mp.a.aNrm); gl.bindBuffer(gl.ARRAY_BUFFER, b.nrm); gl.vertexAttribPointer(mp.a.aNrm, 3, gl.FLOAT, false, 0, 0); }
        else { gl.disableVertexAttribArray(mp.a.aNrm); gl.vertexAttrib3f(mp.a.aNrm, 0, 1, 0); }
      }
    }
    function drawSolid(it, alpha) {
      var b = self.meshBuffers(it.mesh);
      if (b.type === gl.UNSIGNED_INT && !self.uintOk) return;
      var mat = MATERIALS[it.material] || MATERIALS.matte;
      var Mrel = M.mMul(rel, it.M);
      gl.uniformMatrix4fv(u.uMVP, false, f32(M.mMul(cam.VP, it.M)));
      gl.uniformMatrix4fv(u.uModel, false, f32(Mrel));
      gl.uniformMatrix3fv(u.uNormal, false, normalMatrix(it.M));
      gl.uniform3fv(u.uColor, it.color); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uGlow, it.glow || 0);
      gl.uniform1f(u.uSpec, mat.spec); gl.uniform1f(u.uRim, mat.rim); gl.uniform1f(u.uMode, 0);
      setCut(it.cut);
      bindMesh(b, true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
      if (it.cut) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); }
      gl.drawElements(gl.TRIANGLES, b.count, b.type, 0);
    }
    function drawEdges(it, alpha) {
      var b = self.meshBuffers(it.mesh);
      if (!b.edges || !it.edges) return;
      // outline lighter than a dark part and darker than a light part, so it shows on both
      var lum = 0.3 * it.color[0] + 0.59 * it.color[1] + 0.11 * it.color[2];
      var tone = lum > 0.62 ? th.edgeDark : th.edge, k = lum > 0.62 ? 0.5 : th.edgeMix;
      var col = [it.color[0] + (tone[0] - it.color[0]) * k, it.color[1] + (tone[1] - it.color[1]) * k, it.color[2] + (tone[2] - it.color[2]) * k];
      gl.uniformMatrix4fv(u.uMVP, false, f32(M.mMul(cam.VP, it.M)));
      gl.uniformMatrix4fv(u.uModel, false, f32(M.mMul(rel, it.M)));
      gl.uniform3fv(u.uColor, col); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uMode, 2);
      setCut(it.cut);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.edges);
      gl.vertexAttribPointer(mp.a.aPos, 3, gl.FLOAT, false, 0, 0);
      if (mp.a.aNrm >= 0) { gl.disableVertexAttribArray(mp.a.aNrm); gl.vertexAttrib3f(mp.a.aNrm, 0, 1, 0); }
      gl.drawArrays(gl.LINES, 0, b.edgeCount);
    }

    var opaque = [], clear = [], i;
    for (i = 0; i < list.solids.length; i++) (list.solids[i].alpha >= 0.995 ? opaque : clear).push(list.solids[i]);
    var solidArrows = list.segs.filter(function (s) { return !s.beam; }), beams = list.segs.filter(function (s) { return s.beam; });

    // floor grid
    if (opts.showGrid && opts.gridStep > 0) {
      var g = this.gridFor(opts);
      gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      var GM = M.mTranslate(Math.round(T[0] / opts.gridStep) * opts.gridStep, opts.floorY, Math.round(T[2] / opts.gridStep) * opts.gridStep);
      gl.uniformMatrix4fv(u.uMVP, false, f32(M.mMul(cam.VP, GM)));
      gl.uniformMatrix4fv(u.uModel, false, f32(M.mMul(rel, GM)));
      gl.uniform3fv(u.uColor, th.grid); gl.uniform1f(u.uAlpha, th.gridAlpha); gl.uniform1f(u.uMode, 2); gl.uniform1f(u.uCutN, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.buf);
      gl.vertexAttribPointer(mp.a.aPos, 3, gl.FLOAT, false, 0, 0);
      if (mp.a.aNrm >= 0) { gl.disableVertexAttribArray(mp.a.aNrm); gl.vertexAttrib3f(mp.a.aNrm, 0, 1, 0); }
      gl.drawArrays(gl.LINES, 0, g.count);
      gl.depthMask(true);
    }

    // opaque
    gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    for (i = 0; i < opaque.length; i++) drawSolid(opaque[i], 1);
    for (i = 0; i < solidArrows.length; i++) drawSolid({ mesh: solidArrows[i].mesh, M: solidArrows[i].M, color: solidArrows[i].color, glow: 0.35 + (solidArrows[i].glow || 0), material: "plastic", cut: null }, 1);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);
    for (i = 0; i < opaque.length; i++) drawEdges(opaque[i], th.edgeAlpha);

    // translucent solids, far to near
    function depthOf(it) { var m = it.M; return (m[12] - cam.eye[0]) * bs.dir[0] + (m[13] - cam.eye[1]) * bs.dir[1] + (m[14] - cam.eye[2]) * bs.dir[2]; }
    clear.sort(function (a, b) { return depthOf(a) - depthOf(b); });
    gl.depthMask(false);
    for (i = 0; i < clear.length; i++) {
      var it = clear[i];
      gl.enable(gl.POLYGON_OFFSET_FILL);
      drawSolid(it, it.alpha);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.disable(gl.CULL_FACE);
      drawEdges(it, th.edgeAlpha * Math.min(1, it.alpha * 2.2));
    }

    // beams: additive, soft
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.disable(gl.CULL_FACE);
    for (i = 0; i < beams.length; i++) {
      var bm = beams[i], bb = this.meshBuffers(bm.mesh);
      gl.uniformMatrix4fv(u.uMVP, false, f32(M.mMul(cam.VP, bm.M)));
      gl.uniformMatrix4fv(u.uModel, false, f32(M.mMul(rel, bm.M)));
      gl.uniformMatrix3fv(u.uNormal, false, normalMatrix(bm.M));
      gl.uniform3fv(u.uColor, bm.color); gl.uniform1f(u.uAlpha, bm.alpha); gl.uniform1f(u.uMode, 1); gl.uniform1f(u.uCutN, 0);
      bindMesh(bb, true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bb.idx);
      gl.drawElements(gl.TRIANGLES, bb.count, bb.type, 0);
    }

    // particles
    if (list.parts.length) {
      var pp = this.points;
      gl.useProgram(pp.p);
      gl.uniformMatrix4fv(pp.u.uVP, false, f32(VPrel));
      gl.uniform1f(pp.u.uScale, c.height / (2 * Math.tan((P3D.FOV * M.DEG) / 2)));
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf);
      gl.enableVertexAttribArray(pp.a.aP);
      gl.vertexAttribPointer(pp.a.aP, 4, gl.FLOAT, false, 0, 0);
      for (i = 0; i < list.parts.length; i++) {
        var pt = list.parts[i], d = new Float32Array(pt.count * 4);
        for (var k = 0; k < pt.count; k++) { d[k * 4] = pt.data[k * 4] - T[0]; d[k * 4 + 1] = pt.data[k * 4 + 1] - T[1]; d[k * 4 + 2] = pt.data[k * 4 + 2] - T[2]; d[k * 4 + 3] = pt.data[k * 4 + 3]; }
        gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
        gl.blendFunc(gl.SRC_ALPHA, pt.glow ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform4f(pp.u.uColor, pt.color[0], pt.color[1], pt.color[2], pt.alpha * 0.95);
        gl.drawArrays(gl.POINTS, 0, pt.count);
      }
      gl.disableVertexAttribArray(pp.a.aP);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  Renderer.prototype.gridFor = function (opts) {
    var key = opts.gridStep + "/" + opts.gridExtent;
    if (this.grid && this.grid.key === key) return this.grid;
    var gl = this.gl, n = Math.ceil(opts.gridExtent / opts.gridStep), e = n * opts.gridStep, arr = [];
    for (var i = -n; i <= n; i++) { var p = i * opts.gridStep; arr.push(p, 0, -e, p, 0, e, -e, 0, p, e, 0, p); }
    if (this.grid) gl.deleteBuffer(this.grid.buf);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    this.grid = { key: key, buf: buf, count: arr.length / 3 };
    return this.grid;
  };

  // Software path: same scene through the CPU rasteriser at reduced resolution.
  Renderer.prototype.renderSoft = function (list, cam, pose, opts) {
    var th = this.theme, W = Math.min(520, this.w), H = Math.max(1, Math.round((W * this.h) / this.w));
    if (!this.sbuf || this.sbuf.W !== W || this.sbuf.H !== H) {
      this.sbuf = P3D.makeBuffer(W, H, true);
      this.soft.width = W; this.soft.height = H;
      this.simg = this.soft.getContext("2d").createImageData(W, H);
    }
    var b = this.sbuf, bs = cam.basis, i;
    var light = V.norm(V.add(V.add(V.mul(bs.right, -0.42), V.mul(bs.up, 0.72)), V.mul(bs.dir, 0.62)));
    b.z.fill(Infinity); b.id.fill(-1);
    var r = Math.round(th.bg[0] * 255), g = Math.round(th.bg[1] * 255), bl = Math.round(th.bg[2] * 255);
    for (i = 0; i < W * H; i++) { b.rgba[i * 4] = r; b.rgba[i * 4 + 1] = g; b.rgba[i * 4 + 2] = bl; b.rgba[i * 4 + 3] = 255; }
    var items = [];
    list.solids.forEach(function (s) { items.push({ mesh: s.mesh, M: s.M, id: s.node, cut: s.cut, alpha: s.alpha, color: s.color, glow: s.glow }); });
    list.segs.forEach(function (s) { items.push({ mesh: s.mesh, M: s.M, id: s.node, cut: null, alpha: s.beam ? Math.min(0.45, s.alpha) : s.alpha, color: s.color, glow: s.beam ? 1 : 0.3 }); });
    for (i = 0; i < items.length; i++) if (items[i].alpha >= 0.995) P3D.rasterItem(items[i], cam.VP, b, 0, light);
    var clear = items.filter(function (x) { return x.alpha < 0.995; });
    function depth(it) { var m = it.M; return (m[12] - cam.eye[0]) * bs.dir[0] + (m[13] - cam.eye[1]) * bs.dir[1] + (m[14] - cam.eye[2]) * bs.dir[2]; }
    clear.sort(function (a, c) { return depth(a) - depth(c); });
    for (i = 0; i < clear.length; i++) P3D.rasterItem(clear[i], cam.VP, b, 2, light);
    this.simg.data.set(b.rgba);
    this.soft.getContext("2d").putImageData(this.simg, 0, 0);
    var ctx = this.ctx, cw = this.canvas.width, ch = this.canvas.height;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.soft, 0, 0, cw, ch);
    // particles as dots (no depth test on this path)
    var VP = cam.VP, scale = ch / (2 * Math.tan((P3D.FOV * M.DEG) / 2));
    list.parts.forEach(function (pt) {
      ctx.fillStyle = P3D.color.hex(pt.color);
      ctx.globalAlpha = Math.min(1, pt.alpha) * 0.85;
      for (var k = 0; k < pt.count; k++) {
        var x = pt.data[k * 4], y = pt.data[k * 4 + 1], z = pt.data[k * 4 + 2];
        var w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
        if (w <= 1e-6) continue;
        var sx = ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * 0.5 + 0.5) * cw, sy = (1 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * 0.5 + 0.5)) * ch;
        var rad = Math.max(1, Math.min(30, (pt.data[k * 4 + 3] * scale) / w / 2));
        ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.2832); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  };

  // ---------------------------------------------------------------- projection and picking
  P3D.projectPoint = function (cam, p, w, h) {
    var VP = cam.VP, cw = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
    if (cw <= 1e-6) return null;
    return { x: ((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / cw * 0.5 + 0.5) * w, y: (1 - ((VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / cw * 0.5 + 0.5)) * h, w: cw };
  };
  P3D.screenRay = function (cam, x, y, w, h) {
    var inv = M.mInvert(cam.VP), nx = (x / w) * 2 - 1, ny = 1 - (y / h) * 2;
    function un(z) {
      var X = inv[0] * nx + inv[4] * ny + inv[8] * z + inv[12], Y = inv[1] * nx + inv[5] * ny + inv[9] * z + inv[13];
      var Z = inv[2] * nx + inv[6] * ny + inv[10] * z + inv[14], W = inv[3] * nx + inv[7] * ny + inv[11] * z + inv[15];
      return [X / W, Y / W, Z / W];
    }
    var a = un(-1), b = un(1);
    return { o: a, d: V.norm(V.sub(b, a)) };
  };
  // Nearest solid under the pointer; returns { node, point, t } or null.
  P3D.pick = function (scene, list, cam, x, y, w, h) {
    return P3D.castRay(scene, list, P3D.screenRay(cam, x, y, w, h), 0.12, true);
  };
  // First solid a world-space ray meets. minAlpha skips see-through parts; t is the distance along the ray.
  P3D.castRay = function (scene, list, ray, minAlpha, pickableOnly) {
    var best = null, bestT = Infinity;
    for (var s = 0; s < list.solids.length; s++) {
      var it = list.solids[s], nd = scene.nodes[it.node];
      if ((pickableOnly && !nd.pickable) || it.alpha < minAlpha) continue;
      var inv = M.mInvert(it.M), o = M.mPoint(inv, ray.o), d = M.mDir(inv, ray.d), hf = it.mesh.half;
      // slab test against the local box
      var tmin = -Infinity, tmax = Infinity, miss = false;
      for (var k = 0; k < 3; k++) {
        if (Math.abs(d[k]) < 1e-12) { if (o[k] < -hf[k] - 1e-9 || o[k] > hf[k] + 1e-9) { miss = true; break; } continue; }
        var t1 = (-hf[k] - o[k]) / d[k], t2 = (hf[k] - o[k]) / d[k];
        if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; }
        if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
      }
      if (miss || tmin > tmax || tmax < 0) continue;
      var pos = it.mesh.pos, idx = it.mesh.idx;
      for (var i = 0; i < idx.length; i += 3) {
        var a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
        var e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
        var pv = V.cross(d, e2), det = V.dot(e1, pv);
        if (Math.abs(det) < 1e-14) continue;
        var idet = 1 / det, tv = [o[0] - pos[a], o[1] - pos[a + 1], o[2] - pos[a + 2]], uu = V.dot(tv, pv) * idet;
        if (uu < 0 || uu > 1) continue;
        var qv = V.cross(tv, e1), vv = V.dot(d, qv) * idet;
        if (vv < 0 || uu + vv > 1) continue;
        var t = V.dot(e2, qv) * idet;
        if (t <= 1e-9) continue;
        var wp = M.mPoint(it.M, [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]), tw = V.dot(V.sub(wp, ray.o), ray.d);
        if (tw >= bestT) continue;
        if (it.cut) {
          var removed = true;
          for (var ci = 0; ci < it.cut.length; ci++) { var pl = it.cut[ci]; if (pl[0] * wp[0] + pl[1] * wp[1] + pl[2] * wp[2] + pl[3] <= 0) { removed = false; break; } }
          if (removed) continue;
        }
        bestT = tw; best = { node: it.node, point: wp, t: tw };
      }
    }
    return best;
  };

  P3D.Renderer = Renderer;
})(typeof window !== "undefined" ? window : globalThis);
