/* P3D engine · 20-scene · compile a scene description, evaluate it at any time, solve cameras. No DOM. */
(function (root) {
  "use strict";
  var P3D = root.P3D, M = P3D.math, V = M.V, G = P3D.geom;
  var clamp = M.clamp, isNum = M.isNum, isVec = M.isVec;

  // ---------------------------------------------------------------- vocabulary
  var COMMON = ["id", "type", "label", "info", "color", "opacity", "material", "edges", "position", "place",
    "anchor", "pivot", "rotation", "scale", "grow", "growAxis", "cut", "cutAmount", "cutAt", "glow", "parent",
    "when", "visible", "pickable", "__file"];
  var TYPES = {
    box: { req: ["size"], keys: ["size"] },
    cylinder: { req: ["radius", "height"], keys: ["radius", "radiusTop", "height", "axis", "segments"] },
    cone: { req: ["radius", "height"], keys: ["radius", "height", "axis", "segments"] },
    tube: { req: ["radius", "height"], keys: ["radius", "innerRadius", "wall", "height", "axis", "segments"] },
    sphere: { req: ["radius"], keys: ["radius", "segments"] },
    torus: { req: ["radius", "tube"], keys: ["radius", "tube", "axis", "segments"] },
    extrude: { req: ["shape", "height"], keys: ["shape", "height", "axis"] },
    lathe: { req: ["profile"], keys: ["profile", "axis", "segments"] },
    pipe: { req: ["points", "radius"], keys: ["points", "radius", "smooth", "segments"] },
    coil: { req: ["radius", "height", "turns"], keys: ["radius", "height", "turns", "tube", "axis"] },
    arrow: { req: ["from", "to"], keys: ["from", "to", "radius", "reach"] },
    beam: { req: ["from", "to"], keys: ["from", "to", "radius", "radiusTo", "reach"] },
    particles: { req: ["from", "to"], keys: ["from", "to", "count", "size", "speed", "spread", "spreadTo", "arc", "rate", "via"] },
    point: { req: [], keys: ["radius"] },
    group: { req: [], keys: ["children"] },
    stack: { req: ["layers"], keys: ["layers", "size", "radius"] },
    pattern: { req: ["size", "thickness", "count"], keys: ["size", "thickness", "count", "duty", "axis", "openColor", "openOpacity"] },
    repeat: { req: ["item", "count", "step"], keys: ["item", "count", "step"] }
  };
  var VIEWS = {
    iso: [35, 28], "iso-left": [-35, 28], "iso-back": [145, 28], "iso-back-left": [-145, 28],
    top: [0, 86], front: [0, 6], back: [180, 6], right: [90, 6], left: [-90, 6], side: [90, 6],
    low: [30, 10], high: [30, 55], section: [0, 2],
    bottom: [0, -86], "iso-below": [35, -24], "iso-below-left": [-35, -24]
  };
  var FACES = {
    center: [0, 0, 0], bottom: [0, -1, 0], top: [0, 1, 0], left: [-1, 0, 0], right: [1, 0, 0],
    front: [0, 0, 1], back: [0, 0, -1]
  };
  var CUTS = { front: [0, 0, 1], back: [0, 0, -1], right: [1, 0, 0], left: [-1, 0, 0], top: [0, 1, 0], bottom: [0, -1, 0] };
  var PLACE_KEYS = ["on", "under", "above", "below", "left", "right", "front", "behind", "at", "inside"];
  var PROP_KEYS = { position: "p", rotation: "r", scale: "s", opacity: "o", grow: "g", glow: "w", cutAmount: "ca", color: "c", rate: "rate", reach: "reach" };
  var VERBS = ["show", "hide", "grow", "shrink", "spin", "emit", "beam", "pulse", "move", "rotate"];
  var ACTION_KEYS = ["target", "to", "by", "during", "place", "path", "start", "duration", "ease", "when", "turns", "axis", "color"].concat(VERBS);
  var CUE_KEYS = ["title", "text", "duration", "camera", "anchor", "labels", "actions", "readouts", "figure", "when", "popup"];
  var STAGE_KEYS = ["id", "group", "title", "summary", "objects", "cues", "notes", "sources", "caveats", "when", "skipNote", "__file"];
  var WORLD_KEYS = ["title", "subtitle", "lang", "brand", "scaleNote", "options", "objects", "structure", "sources", "about",
    "theme", "floor", "strings", "__file"];
  var CAMERA_KEYS = ["focus", "view", "zoom", "follow", "move", "at"];

  function editDistance(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[m][n];
  }
  function suggest(word, list) {
    var best = null, bd = 99;
    word = String(word);
    list.forEach(function (c) {
      var d = editDistance(word.toLowerCase(), String(c).toLowerCase());
      if (d < bd) { bd = d; best = c; }
    });
    return best != null && bd < word.length && bd <= Math.max(1, Math.floor(word.length / 3)) ? best : null;
  }

  // ---------------------------------------------------------------- state
  function cloneProps(p) {
    return { p: [p.p[0], p.p[1], p.p[2]], r: [p.r[0], p.r[1], p.r[2]], s: [p.s[0], p.s[1], p.s[2]], o: p.o, g: p.g, w: p.w, ca: p.ca, c: [p.c[0], p.c[1], p.c[2]], rate: p.rate, reach: p.reach };
  }
  function cloneState(s) { var o = new Array(s.length); for (var i = 0; i < s.length; i++) o[i] = cloneProps(s[i]); return o; }

  function pathPoint(tw, e) {
    var pts = tw.path, lens = tw.lens, total = tw.total, d = e * total, i;
    if (total <= 0) return pts[pts.length - 1];
    for (i = 0; i < lens.length; i++) {
      if (d <= lens[i] || i === lens.length - 1) return V.lerp(pts[i], pts[i + 1], lens[i] > 0 ? clamp(d / lens[i], 0, 1) : 1);
      d -= lens[i];
    }
    return pts[pts.length - 1];
  }
  function applyTween(state, tw, t) {
    if (t < tw.t0) return;
    var u = tw.t1 > tw.t0 ? clamp((t - tw.t0) / (tw.t1 - tw.t0), 0, 1) : 1;
    var e = (M.EASE[tw.ease] || M.EASE.inOut)(u), pr = state[tw.n], k = tw.k;
    if (tw.path) { pr.p = pathPoint(tw, e); return; }
    if (typeof tw.to === "number") pr[k] = tw.from + (tw.to - tw.from) * e;
    else pr[k] = [tw.from[0] + (tw.to[0] - tw.from[0]) * e, tw.from[1] + (tw.to[1] - tw.from[1]) * e, tw.from[2] + (tw.to[2] - tw.from[2]) * e];
  }
  function evalTweens(base, tweens, t) {
    var s = cloneState(base);
    for (var i = 0; i < tweens.length; i++) applyTween(s, tweens[i], t);
    return s;
  }

  // ---------------------------------------------------------------- compile
  P3D.compile = function (spec, optionValues) {
    var issues = [];
    function issue(level, where, msg, hint) { issues.push({ level: level, where: where, msg: msg, hint: hint || "" }); }
    var scene = { ok: false, issues: issues, nodes: [], byId: {}, stages: [], options: {}, optionDefs: [], world: {}, lang: "en" };
    var world = spec && spec.world;
    if (!world) {
      issue("error", "scene", "P3D.world({...}) was never called.", "Create 00-world.js that calls P3D.world({ title, objects: [...] }).");
      return scene;
    }
    if (spec.worldCount > 1) issue("error", "scene", "P3D.world() was called " + spec.worldCount + " times.", "Keep exactly one P3D.world() call, in 00-world.js.");
    if (!spec.stages.length) issue("error", "scene", "No stages. P3D.stage({...}) was never called.", "Add one file per stage that calls P3D.stage({ id, title, cues: [...] }).");
    scene.world = world;
    scene.lang = world.lang === "ko" ? "ko" : "en";
    checkKeys(world, WORLD_KEYS, "world");

    // ---- options
    var opt = {};
    (Array.isArray(world.options) ? world.options : []).forEach(function (o, i) {
      var where = "world › options[" + i + "]";
      if (!o || typeof o.id !== "string" || !Array.isArray(o.choices) || !o.choices.length) {
        issue("error", where, "An option needs id and choices: [{ id, label }, ...]."); return;
      }
      var ids = o.choices.map(function (c) { return c && c.id; });
      var chosen = optionValues && optionValues[o.id] != null ? optionValues[o.id] : o.default != null ? o.default : ids[0];
      if (ids.indexOf(chosen) < 0) {
        if (!optionValues || optionValues[o.id] == null) issue("error", where, 'default "' + chosen + '" is not one of the choices: ' + ids.join(", "));
        chosen = ids[0];
      }
      opt[o.id] = chosen;
      scene.optionDefs.push({ id: o.id, label: o.label || o.id, choices: o.choices, stages: o.stages || null, help: o.help || "" });
    });
    scene.options = opt;

    function R(v, where) {
      if (typeof v !== "function") return v;
      try { return v(opt); } catch (e) { issue("error", where || "scene", "A function value threw: " + e.message); return undefined; }
    }
    function whenOk(w, where) {
      if (w == null) return true;
      if (typeof w === "function") return !!R(w, where);
      if (typeof w !== "object") { issue("error", where, "when must be an object like { optionId: 'choice' }."); return true; }
      for (var k in w) {
        if (!(k in opt)) { issue("error", where, 'when refers to unknown option "' + k + '".', "Known options: " + (Object.keys(opt).join(", ") || "none")); continue; }
        var want = Array.isArray(w[k]) ? w[k] : [w[k]];
        var def = scene.optionDefs.filter(function (d) { return d.id === k; })[0];
        want.forEach(function (x) {
          if (def && def.choices.map(function (c) { return c.id; }).indexOf(x) < 0) issue("error", where, 'when.' + k + ' uses unknown choice "' + x + '".');
        });
        if (want.indexOf(opt[k]) < 0) return false;
      }
      return true;
    }
    function checkKeys(obj, allowed, where) {
      for (var k in obj) {
        if (allowed.indexOf(k) < 0) {
          var s = suggest(k, allowed);
          issue("error", where, 'Unknown key "' + k + '".', s ? 'Did you mean "' + s + '"?' : "Allowed: " + allowed.filter(function (x) { return x[0] !== "_"; }).join(", "));
        }
      }
    }

    // ---- nodes
    var nodes = scene.nodes, byId = scene.byId;
    function resolveDef(def, where) {
      var d = {};
      for (var k in def) {
        d[k] = k === "children" || k === "item" || k === "layers" || k === "when" ? def[k] : R(def[k], where);
      }
      return d;
    }
    function addNode(def, parent, stageId, where, coord) {
      if (!def || typeof def !== "object") { issue("error", where, "Object definition must be an object { id, type, ... }."); return -1; }
      if (!whenOk(def.when, where)) return -1;
      var d = resolveDef(def, where);
      var id = d.id;
      where = where + ' › object "' + id + '"';
      if (typeof id !== "string" || !/^[A-Za-z_][\w.-]*$/.test(id)) {
        issue("error", where, "Every object needs an id made of letters, digits, _ or - (starting with a letter).");
        return -1;
      }
      if (byId[id] != null) { issue("error", where, 'Duplicate id "' + id + '".', "Each id must be unique across the world and all stages."); return -1; }
      var T = TYPES[d.type];
      if (!T) {
        var s = suggest(d.type, Object.keys(TYPES));
        issue("error", where, 'Unknown type "' + d.type + '".', s ? 'Did you mean "' + s + '"?' : "Types: " + Object.keys(TYPES).join(", "));
        return -1;
      }
      checkKeys(d, COMMON.concat(T.keys), where);
      var missing = T.req.filter(function (k) { return d[k] == null; });
      if (missing.length) { issue("error", where, 'type "' + d.type + '" needs: ' + missing.join(", ") + "."); return -1; }
      var nd = {
        idx: nodes.length, id: id, type: d.type, d: d, parent: parent, children: [], stage: stageId, where: where,
        coord: coord, kind: "solid", mesh: null, half: [0, 0, 0], a: [0, 0, 0], q: null, growDir: [1, 1],
        label: d.label != null ? String(d.label) : "", info: d.info != null ? String(d.info) : "",
        material: d.material || "matte", edges: d.edges !== false, pickable: d.pickable !== false, cut: null,
        stackIndex: -1, stackRestY: 0, _lay: 0, _F0: null, file: def.__file
      };
      nodes.push(nd);
      byId[id] = nd.idx;
      if (parent >= 0) nodes[parent].children.push(nd.idx);
      buildGeometry(nd, d, where, stageId);
      // initial properties
      var col = P3D.color.parse(d.color != null ? d.color : nd.kind === "seg" ? (d.type === "beam" ? "light" : "accent") : nd.kind === "particles" ? "accent" : "steel");
      if (!col) {
        issue("error", where, 'Unknown color "' + d.color + '".', "Use a hex colour like #88aacc or a name: " + Object.keys(P3D.color.names).slice(0, 24).join(", ") + ", ...");
        col = [0.6, 0.6, 0.6];
      }
      var sc = d.scale == null ? [1, 1, 1] : isNum(d.scale) ? [d.scale, d.scale, d.scale] : d.scale;
      if (!isVec(sc, 3)) { issue("error", where, "scale must be a number or [x, y, z]."); sc = [1, 1, 1]; }
      if (d.scale != null && nd.kind === "group") issue("error", where, "scale is not supported on a group.", "Scale the children, or animate grow / opacity on the group.");
      var rot = d.rotation == null ? [0, 0, 0] : d.rotation;
      if (!isVec(rot, 3)) { issue("error", where, "rotation must be [rx, ry, rz] in degrees."); rot = [0, 0, 0]; }
      if (d.position != null && !isVec(d.position, 3)) { issue("error", where, "position must be [x, y, z] numbers."); d.position = [0, 0, 0]; }
      if (d.position != null && d.place != null) issue("error", where, "Give either position or place, not both.");
      var dynOff = nd.kind === "seg" || nd.kind === "particles";
      nd.init = {
        p: [0, 0, 0], r: rot.slice(), s: sc.slice(),
        o: d.visible === false ? 0 : d.opacity != null ? +d.opacity : nd.kind === "particles" ? 1 : d.type === "beam" ? 0.55 : 1,
        g: d.grow != null ? +d.grow : 1, w: d.glow != null ? +d.glow : 0,
        ca: d.cutAmount != null ? +d.cutAmount : 1, c: col,
        rate: d.rate != null ? +d.rate : 0, reach: d.reach != null ? +d.reach : dynOff && d.type !== "arrow" ? 0 : 1
      };
      ["o", "g", "w", "ca", "rate", "reach"].forEach(function (k) {
        if (!isNum(nd.init[k])) { issue("error", where, "opacity, grow, glow, cutAmount, rate and reach must be numbers."); nd.init[k] = 1; }
      });
      // anchor / pivot / grow axis / cut
      if (nd.kind === "solid") {
        var an = d.anchor != null ? d.anchor : nd.originAnchor ? "origin" : "bottom";
        nd.a = anchorOffset(nd, an, where, "anchor");
        if (d.pivot != null) nd.q = anchorOffset(nd, d.pivot, where, "pivot");
        else nd.q = [0, 0, 0];
        var ga = String(d.growAxis || "y"), sign = ga[0] === "-" ? -1 : 1, ax = "xyz".indexOf(ga.replace("-", ""));
        if (ax < 0) { issue("error", where, 'growAxis must be one of x, y, z, -x, -y, -z.'); ax = 1; }
        nd.growDir = [ax, sign];
      } else if (d.pivot != null) {
        if (!isVec(d.pivot, 3)) issue("error", where, "pivot on a group must be [x, y, z] measured from the group origin.");
        else nd.q = d.pivot.slice();
      }
      if (d.cut != null) {
        var dirs = [];
        String(d.cut).split("-").forEach(function (part) {
          if (!CUTS[part]) issue("error", where, 'Unknown cut "' + d.cut + '".', "Use front, back, left, right, top, bottom, or two joined like front-right.");
          else dirs.push(CUTS[part]);
        });
        if (dirs.length) nd.cut = { dirs: dirs, at: isNum(d.cutAt) ? clamp(d.cutAt, -1, 1) : 0 };
      }
      if (d.parent != null && coord === "local" && parent >= 0) issue("error", where, 'parent is set automatically for children of a group; remove parent: "' + d.parent + '".');
      return nd.idx;
    }
    function anchorOffset(nd, an, where, what) {
      if (an === "origin") return nd.mesh ? nd.mesh.origin.slice() : [0, 0, 0];
      if (typeof an === "string") {
        var f = FACES[an];
        if (!f) { issue("error", where, what + ' "' + an + '" is not valid.', "Use center, bottom, top, left, right, front, back, origin or [x, y, z] factors from -1 to 1."); f = FACES.bottom; }
        return [f[0] * nd.half[0], f[1] * nd.half[1], f[2] * nd.half[2]];
      }
      if (isVec(an, 3)) return [an[0] * nd.half[0], an[1] * nd.half[1], an[2] * nd.half[2]];
      issue("error", where, what + " must be a name or [x, y, z].");
      return [0, 0, 0];
    }
    function num(d, k, where, min) {
      var v = d[k];
      if (!isNum(v) || (min != null && v < min)) { issue("error", where, k + " must be a number" + (min != null ? " ≥ " + min : "") + ' (got ' + JSON.stringify(v) + ").") ; return null; }
      return v;
    }
    function axisOf(d, where) {
      var a = d.axis == null ? "y" : d.axis;
      if (a !== "x" && a !== "y" && a !== "z") { issue("error", where, 'axis must be "x", "y" or "z".'); return "y"; }
      return a;
    }
    function pointList(v, n, where, what) {
      if (!Array.isArray(v) || v.length < 2 || !v.every(function (p) { return isVec(p, n); })) {
        issue("error", where, what + " must be a list of at least 2 " + (n === 2 ? "[a, b]" : "[x, y, z]") + " points.");
        return null;
      }
      return v;
    }
    function endSpec(v, where, what) {
      if (isVec(v, 3)) return { pt: v.slice() };
      if (typeof v === "string") return { ref: v };
      issue("error", where, what + ' must be [x, y, z] or an object reference like "nozzle" or "nozzle.bottom".');
      return { pt: [0, 0, 0] };
    }
    function buildGeometry(nd, d, where, stageId) {
      var t = d.type, r, h, ax, i;
      try {
        if (t === "box") {
          if (!isVec(d.size, 3) || d.size.some(function (x) { return x <= 0; })) { issue("error", where, "size must be [width(x), height(y), depth(z)] with positive numbers."); return; }
          nd.mesh = G.box(d.size[0], d.size[1], d.size[2]);
        } else if (t === "cylinder" || t === "cone") {
          r = num(d, "radius", where, 0); h = num(d, "height", where, 1e-9); ax = axisOf(d, where);
          if (r == null || h == null) return;
          var rt = t === "cone" ? 0 : d.radiusTop != null ? num(d, "radiusTop", where, 0) : r;
          if (rt == null) return;
          if (r === 0 && rt === 0) { issue("error", where, "radius and radiusTop cannot both be 0."); return; }
          nd.mesh = G.cylinder(r, rt, h, ax, d.segments);
        } else if (t === "tube") {
          r = num(d, "radius", where, 1e-9); h = num(d, "height", where, 1e-9); ax = axisOf(d, where);
          if (r == null || h == null) return;
          var ri = d.innerRadius != null ? num(d, "innerRadius", where, 0) : d.wall != null ? r - num(d, "wall", where, 0) : r * 0.8;
          if (ri == null || !(ri < r) || ri <= 0) { issue("error", where, "tube needs 0 < innerRadius < radius (or a wall thinner than the radius)."); return; }
          nd.mesh = G.tube(r, ri, h, ax, d.segments);
        } else if (t === "sphere") {
          r = num(d, "radius", where, 1e-9); if (r == null) return;
          nd.mesh = G.sphere(r, d.segments);
        } else if (t === "torus") {
          r = num(d, "radius", where, 1e-9); h = num(d, "tube", where, 1e-9); if (r == null || h == null) return;
          nd.mesh = G.torus(r, h, axisOf(d, where), d.segments);
        } else if (t === "extrude") {
          h = num(d, "height", where, 1e-9);
          var shp = pointList(d.shape, 2, where, "shape");
          if (h == null || !shp) return;
          if (shp.length < 3 || Math.abs(G.polyArea(shp)) < 1e-12) { issue("error", where, "shape must be an outline of at least 3 points with non-zero area."); return; }
          nd.mesh = G.extrude(shp, h, axisOf(d, where));
          nd.originAnchor = true;
        } else if (t === "lathe") {
          var prof = pointList(d.profile, 2, where, "profile");
          if (!prof) return;
          if (prof.some(function (p) { return p[0] < 0; })) { issue("error", where, "profile radii (first number of each point) must be ≥ 0."); return; }
          nd.mesh = G.lathe(prof, d.segments || 32, axisOf(d, where));
          nd.originAnchor = true;
        } else if (t === "pipe" || t === "coil") {
          var pts;
          if (t === "coil") {
            if (num(d, "radius", where, 1e-9) == null || num(d, "height", where, 1e-9) == null || num(d, "turns", where, 0.1) == null) return;
            pts = G.coilPoints(d.radius, d.height, d.turns, axisOf(d, where));
            r = d.tube != null ? num(d, "tube", where, 1e-9) : d.radius * 0.08;
          } else {
            pts = pointList(d.points, 3, where, "points");
            r = num(d, "radius", where, 1e-9);
            if (pts && d.smooth) pts = G.smoothPath(pts);
          }
          if (!pts || r == null) return;
          nd.mesh = G.pipe(pts, r, d.segments || 10);
          nd.originAnchor = t === "pipe";
        } else if (t === "arrow" || t === "beam") {
          nd.kind = "seg";
          nd.from = endSpec(d.from, where, "from"); nd.to = endSpec(d.to, where, "to");
          nd.radius = d.radius != null ? num(d, "radius", where, 1e-9) || 0.1 : null;
          nd.radiusTo = d.radiusTo != null ? num(d, "radiusTo", where, 0) : null;
          nd.edges = false;
        } else if (t === "particles") {
          nd.kind = "particles";
          nd.from = endSpec(d.from, where, "from"); nd.to = endSpec(d.to, where, "to");
          nd.via = d.via ? pointList(d.via, 3, where, "via") || [] : [];
          nd.count = clamp(Math.round(d.count != null ? d.count : 60), 1, 600);
          nd.psize = d.size != null ? num(d, "size", where, 1e-9) : null;
          nd.speed = d.speed != null ? num(d, "speed", where, 1e-9) : null;
          nd.spread = d.spread != null ? d.spread : 0; nd.spreadTo = d.spreadTo != null ? d.spreadTo : nd.spread;
          [["spread", nd.spread], ["spreadTo", nd.spreadTo]].forEach(function (s) {
            if (!isNum(s[1]) && !isVec(s[1], 3)) issue("error", where, s[0] + " must be a radius number or [x, y, z] half-sizes.");
          });
          nd.arc = isNum(d.arc) ? d.arc : 0;
          nd.edges = false;
        } else if (t === "point") {
          nd.kind = "point";
          nd.radius = isNum(d.radius) ? d.radius : 0;
        } else if (t === "group") {
          nd.kind = "group";
          (Array.isArray(d.children) ? d.children : []).forEach(function (c, k) { addNode(c, nd.idx, stageId, where + " › children[" + k + "]", "local"); });
        } else if (t === "stack") {
          nd.kind = "group"; nd.isStack = true;
          var round = d.radius != null;
          if (!round && !isVec(d.size, 2)) { issue("error", where, "stack needs size: [width(x), depth(z)] or radius."); return; }
          if (!Array.isArray(d.layers) || !d.layers.length) { issue("error", where, "stack needs layers: [{ id, thickness, color }, ...] listed bottom to top."); return; }
          var y = 0;
          d.layers.forEach(function (ly, k) {
            var lw = where + " › layers[" + k + "]";
            if (!ly || !isNum(ly.thickness) || ly.thickness <= 0) { issue("error", lw, "Each layer needs id and a positive thickness."); return; }
            var cdef = { id: ly.id, label: ly.label, info: ly.info, color: ly.color, opacity: ly.opacity, material: ly.material, grow: ly.grow, when: ly.when, glow: ly.glow, edges: ly.edges, __file: nd.file, position: [0, y, 0] };
            if (round) { cdef.type = "cylinder"; cdef.radius = d.radius; cdef.height = ly.thickness; }
            else { cdef.type = "box"; cdef.size = [d.size[0], ly.thickness, d.size[1]]; }
            var ci = addNode(cdef, nd.idx, stageId, lw, "local");
            if (ci >= 0) { nodes[ci].stackIndex = k; nodes[ci].stackRestY = y; nodes[ci].thickness = ly.thickness; y += ly.thickness; }
          });
        } else if (t === "pattern") {
          nd.kind = "group";
          if (!isVec(d.size, 2)) { issue("error", where, "pattern needs size: [width(x), depth(z)]."); return; }
          var n = Math.round(d.count), th = num(d, "thickness", where, 1e-9), duty = d.duty != null ? d.duty : 0.5;
          if (!(n >= 1 && n <= 200) || th == null || !(duty > 0 && duty < 1)) { issue("error", where, "pattern needs count 1–200, positive thickness and 0 < duty < 1."); return; }
          var along = d.axis === "x" ? "x" : "z";     // direction the lines run
          var span = along === "z" ? d.size[0] : d.size[1], length = along === "z" ? d.size[1] : d.size[0];
          var pitch = span / n, lw2 = pitch * duty, sw = pitch - lw2;
          var keep = [], open = [];
          function bar(center, width, k, kind) {
            var b = { id: d.id + "." + kind + "." + k, type: "box", __file: nd.file };
            b.size = along === "z" ? [width, th, length] : [length, th, width];
            b.position = along === "z" ? [center, 0, 0] : [0, 0, center];
            if (kind === "open") { b.color = d.openColor != null ? d.openColor : d.color; if (d.openOpacity != null) b.opacity = d.openOpacity; }
            else b.color = d.color;
            b.material = d.material;
            b.edges = d.edges;
            return b;
          }
          for (i = 0; i < n; i++) keep.push(bar(-span / 2 + pitch * (i + 0.5), lw2, i, "keep"));
          for (i = 0; i <= n; i++) {
            var edge = i === 0 || i === n;
            var w2 = edge ? sw / 2 : sw, c2 = -span / 2 + pitch * i + (i === 0 ? sw / 4 : i === n ? -sw / 4 : 0);
            open.push(bar(c2, w2, i, "open"));
          }
          addNode({ id: d.id + ".keep", type: "group", children: keep, __file: nd.file }, nd.idx, stageId, where, "local");
          addNode({ id: d.id + ".open", type: "group", children: open, __file: nd.file }, nd.idx, stageId, where, "local");
        } else if (t === "repeat") {
          nd.kind = "group";
          var cnt = isNum(d.count) ? [d.count, 1, 1] : d.count;
          if (!isVec(cnt, 3) || !d.item || typeof d.item !== "object") { issue("error", where, "repeat needs item: {type, ...}, count: n or [nx, ny, nz], step: [dx, dy, dz]."); return; }
          if (!isVec(d.step, 3)) { issue("error", where, "repeat.step must be [dx, dy, dz]."); return; }
          var total = cnt[0] * cnt[1] * cnt[2];
          if (!(total >= 1 && total <= 400)) { issue("error", where, "repeat makes " + total + " items; keep it between 1 and 400."); return; }
          var grid = isNum(d.count) ? false : true, k2 = 0;
          for (var ix = 0; ix < cnt[0]; ix++) for (var iy = 0; iy < cnt[1]; iy++) for (var iz = 0; iz < cnt[2]; iz++) {
            var it = {};
            for (var key in d.item) it[key] = d.item[key];
            it.id = d.id + "." + k2;
            var bp = isVec(R(d.item.position), 3) ? R(d.item.position) : [0, 0, 0];
            it.position = grid ? [bp[0] + d.step[0] * ix, bp[1] + d.step[1] * iy, bp[2] + d.step[2] * iz]
              : [bp[0] + d.step[0] * ix, bp[1] + d.step[1] * ix, bp[2] + d.step[2] * ix];
            delete it.place;
            it.__file = nd.file;
            addNode(it, nd.idx, stageId, where + " › item " + k2, "local");
            k2++;
          }
        }
      } catch (e) {
        issue("error", where, "Could not build geometry: " + e.message);
      }
      if (nd.mesh) nd.half = nd.mesh.half.slice();
      else if (nd.kind === "solid") { nd.kind = "point"; }
    }

    (Array.isArray(world.objects) ? world.objects : []).forEach(function (o, i) { addNode(o, -1, null, "world › objects[" + i + "]", "world"); });
    if (world.objects != null && !Array.isArray(world.objects)) issue("error", "world", "objects must be an array.");

    // ---- stages (structure only; nodes first so that layout sees every object)
    var seenStage = {};
    spec.stages.forEach(function (sd, si) {
      var id = sd.id, where = 'stage "' + id + '"';
      if (typeof id !== "string" || !/^[A-Za-z_][\w-]*$/.test(id)) { issue("error", "stages[" + si + "]", "Every stage needs an id (letters, digits, _ or -)."); id = "stage" + si; }
      if (seenStage[id]) { issue("error", where, 'Duplicate stage id "' + id + '".'); return; }
      seenStage[id] = true;
      checkKeys(sd, STAGE_KEYS, where);
      var st = { id: id, def: sd, idx: scene.stages.length, file: sd.__file, where: where, active: whenOk(sd.when, where), cues: [], tweens: [], dur: 0 };
      st.title = String(R(sd.title, where) || id);
      st.group = sd.group != null ? String(R(sd.group, where)) : "";
      st.summary = sd.summary != null ? String(R(sd.summary, where)) : "";
      st.skipNote = sd.skipNote != null ? String(R(sd.skipNote, where)) : "";
      if (!sd.title) issue("error", where, "Stage needs a title.");
      (Array.isArray(sd.objects) ? sd.objects : []).forEach(function (o, i) { addNode(o, -1, id, where + " › objects[" + i + "]", "world"); });
      scene.stages.push(st);
    });

    // ---- flat parent links
    nodes.forEach(function (nd) {
      if (nd.d.parent == null || nd.coord === "local") return;
      var pi = byId[nd.d.parent];
      if (pi == null) { issue("error", nd.where, 'parent "' + nd.d.parent + '" does not exist.', hintId(nd.d.parent)); return; }
      for (var a = pi; a >= 0; a = nodes[a].parent) if (a === nd.idx) { issue("error", nd.where, "parent creates a loop."); return; }
      nd.parent = pi;
      nodes[pi].children.push(nd.idx);
    });
    function hintId(id) {
      var s = suggest(id, Object.keys(byId));
      return s ? 'Did you mean "' + s + '"?' : "Known ids: " + Object.keys(byId).filter(function (k) { return k.indexOf(".") < 0; }).slice(0, 30).join(", ");
    }

    // ---- evaluation order (parents first)
    var order = [];
    (function () {
      var seen = {};
      function visit(i) { if (seen[i]) return; seen[i] = 1; if (nodes[i].parent >= 0) visit(nodes[i].parent); order.push(i); }
      for (var i = 0; i < nodes.length; i++) visit(i);
    })();
    scene.order = order;

    // ---- layout
    function rotOf(r) { return r[0] || r[1] || r[2] ? M.mRotXYZ(r[0], r[1], r[2]) : null; }
    function boxOfPoints(pts) {
      var mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      pts.forEach(function (p) { for (var k = 0; k < 3; k++) { if (p[k] < mn[k]) mn[k] = p[k]; if (p[k] > mx[k]) mx[k] = p[k]; } });
      return { min: mn, max: mx };
    }
    function corners(b) {
      var out = [];
      for (var i = 0; i < 8; i++) out.push([i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]]);
      return out;
    }
    // content box of a group around its origin, before the group's own rotation
    function contentBox(nd) {
      if (nd._content) return nd._content;
      var pts = [];
      nd.children.forEach(function (ci) {
        var c = nodes[ci];
        layout(ci);
        var rb = restBox(c), o = originOf(c);
        if (c.stackIndex >= 0) o = [o[0], c.stackRestY - c.a[1], o[2]];
        corners(rb).forEach(function (p) { pts.push(V.add(p, o)); });
      });
      nd._content = pts.length ? boxOfPoints(pts) : { min: [0, 0, 0], max: [0, 0, 0] };
      return nd._content;
    }
    function pivotOf(nd) {
      if (nd.q) return nd.q;
      if (nd.kind !== "group") return [0, 0, 0];
      var cb = contentBox(nd);
      nd.q = [(cb.min[0] + cb.max[0]) / 2, (cb.min[1] + cb.max[1]) / 2, (cb.min[2] + cb.max[2]) / 2];
      return nd.q;
    }
    // box of a node relative to its frame origin o, in the parent's axes, full size (grow = 1)
    function restBox(nd) {
      return nd._rest || (nd._rest = restBoxWith(nd, nd.init.r, nd.init.s));
    }
    function restBoxWith(nd, rot, s) {
      var base, Rm = rotOf(rot), q;
      if (nd.kind === "solid") {
        var a = nd.a, h = nd.half;
        base = { min: [a[0] + s[0] * (-h[0] - a[0]), a[1] + s[1] * (-h[1] - a[1]), a[2] + s[2] * (-h[2] - a[2])],
          max: [a[0] + s[0] * (h[0] - a[0]), a[1] + s[1] * (h[1] - a[1]), a[2] + s[2] * (h[2] - a[2])] };
        for (var k = 0; k < 3; k++) if (base.min[k] > base.max[k]) { var t = base.min[k]; base.min[k] = base.max[k]; base.max[k] = t; }
        q = nd.q || [0, 0, 0];
      } else if (nd.kind === "group") {
        base = contentBox(nd); q = Rm ? pivotOf(nd) : [0, 0, 0];
      } else {
        var rr = nd.radius || 0, pts2 = [[-rr, -rr, -rr], [rr, rr, rr]];
        if (nd.from && nd.from.pt) pts2.push(nd.from.pt);
        if (nd.to && nd.to.pt) pts2.push(nd.to.pt);
        base = boxOfPoints(pts2); q = [0, 0, 0];
      }
      if (Rm) base = boxOfPoints(corners(base).map(function (p) { return V.add(q, M.mPoint(Rm, V.sub(p, q))); }));
      return base;
    }
    function originOf(nd) { return nd.kind === "solid" ? V.sub(nd.init.p, nd.a) : nd.init.p; }
    function frame0(i) {
      if (i < 0) return M.mIdentity();
      var nd = nodes[i];
      if (nd._F0) return nd._F0;
      layout(i);
      var F = M.mMul(frame0(nd.parent), M.mTranslate.apply(null, originOf(nd)));
      var Rm = rotOf(nd.init.r);
      if (Rm) {
        var q = nd.kind === "group" ? pivotOf(nd) : nd.q || [0, 0, 0];
        F = M.mMul(F, M.mMul(M.mTranslate(q[0], q[1], q[2]), M.mMul(Rm, M.mTranslate(-q[0], -q[1], -q[2]))));
      }
      nd._F0 = F;
      return F;
    }
    function worldRestBox(i) {
      var nd = nodes[i];
      layout(i);
      var PF = frame0(nd.parent), rb = restBox(nd), o = originOf(nd);
      if (nd.stackIndex >= 0) o = [o[0], nd.stackRestY - nd.a[1], o[2]];
      return boxOfPoints(corners(rb).map(function (p) { return M.mPoint(PF, V.add(p, o)); }));
    }
    function placeTarget(rb, tb, pl, where) {
      // rb: reference box, tb: target box relative to its origin (same axes). Returns the target origin.
      var rel = null;
      PLACE_KEYS.forEach(function (k) { if (pl[k] != null) rel = k; });
      var gap = isNum(pl.gap) ? pl.gap : 0, off = isVec(pl.offset, 3) ? pl.offset : [0, 0, 0];
      if (pl.offset != null && !isVec(pl.offset, 3)) issue("error", where, "place.offset must be [dx, dy, dz].");
      var rc = [(rb.min[0] + rb.max[0]) / 2, (rb.min[1] + rb.max[1]) / 2, (rb.min[2] + rb.max[2]) / 2];
      var tc = [(tb.min[0] + tb.max[0]) / 2, (tb.min[1] + tb.max[1]) / 2, (tb.min[2] + tb.max[2]) / 2];
      var o = [rc[0] - tc[0], rc[1] - tc[1], rc[2] - tc[2]];
      var align = pl.align || (rel === "left" || rel === "right" || rel === "front" || rel === "behind" ? "bottom" : "center");
      if (rel === "on" || rel === "above") o[1] = rb.max[1] + gap - tb.min[1];
      else if (rel === "under" || rel === "below") o[1] = rb.min[1] - gap - tb.max[1];
      else if (rel === "left") o[0] = rb.min[0] - gap - tb.max[0];
      else if (rel === "right") o[0] = rb.max[0] + gap - tb.min[0];
      else if (rel === "front") o[2] = rb.max[2] + gap - tb.min[2];
      else if (rel === "behind") o[2] = rb.min[2] - gap - tb.max[2];
      if (rel === "left" || rel === "right" || rel === "front" || rel === "behind") {
        if (align === "bottom") o[1] = rb.min[1] - tb.min[1];
        else if (align === "top") o[1] = rb.max[1] - tb.max[1];
      }
      return [o[0] + off[0], o[1] + off[1], o[2] + off[2]];
    }
    function checkPlace(pl, where) {
      if (!pl || typeof pl !== "object") { issue("error", where, "place must be an object like { on: \"table\" }."); return null; }
      var rels = PLACE_KEYS.filter(function (k) { return pl[k] != null; });
      for (var k in pl) if (PLACE_KEYS.indexOf(k) < 0 && ["gap", "offset", "align"].indexOf(k) < 0) {
        issue("error", where, 'place has unknown key "' + k + '".', "Use one of: " + PLACE_KEYS.join(", ") + " plus optional gap, offset, align.");
      }
      if (rels.length !== 1) { issue("error", where, "place needs exactly one relation: " + PLACE_KEYS.join(", ") + "."); return null; }
      var ref = byId[pl[rels[0]]];
      if (ref == null) { issue("error", where, 'place refers to unknown object "' + pl[rels[0]] + '".', hintId(pl[rels[0]])); return null; }
      return ref;
    }
    function layout(i) {
      var nd = nodes[i];
      if (nd._lay === 2) return;
      if (nd._lay === 1) { issue("error", nd.where, "Placement loop: this object's position depends on itself through place / parent.", "Give one of the objects in the loop an explicit position."); nd._lay = 2; return; }
      nd._lay = 1;
      var d = nd.d;
      if (nd.stackIndex >= 0) { nd.init.p = d.position.slice(); nd._lay = 2; return; }
      if (d.place != null) {
        var ref = checkPlace(d.place, nd.where);
        if (ref != null && ref !== i) {
          var tb = restBox(nd), o;
          if (nodes[ref].parent === nd.parent) {
            layout(ref);
            var rbl = restBox(nodes[ref]), ro = originOf(nodes[ref]);
            if (nodes[ref].stackIndex >= 0) ro = [ro[0], nodes[ref].stackRestY - nodes[ref].a[1], ro[2]];
            o = placeTarget({ min: V.add(rbl.min, ro), max: V.add(rbl.max, ro) }, tb, d.place, nd.where);
          } else {
            var rbw = worldRestBox(ref), PF = frame0(nd.parent);
            var tbw = boxOfPoints(corners(tb).map(function (p) { return M.mDir(PF, p); }));
            o = M.mPoint(M.mInvert(PF), placeTarget(rbw, tbw, d.place, nd.where));
          }
          nd.init.p = nd.kind === "solid" ? V.add(o, nd.a) : o;
        }
      } else {
        var pos = d.position ? d.position.slice() : [0, 0, 0];
        if (nd.coord === "world" && nd.parent >= 0) pos = M.mPoint(M.mInvert(frame0(nd.parent)), pos);
        nd.init.p = pos;
      }
      nd._lay = 2;
    }
    for (var li = 0; li < nodes.length; li++) layout(li);
    nodes.forEach(function (nd) { if (nd.kind === "group") pivotOf(nd); frame0(nd.idx); });

    // endpoint references
    function checkRef(ref, where, what) {
      if (byId[ref] != null) return { node: byId[ref], face: null };
      var k = ref.lastIndexOf(".");
      if (k > 0 && byId[ref.slice(0, k)] != null && FACES[ref.slice(k + 1)]) return { node: byId[ref.slice(0, k)], face: FACES[ref.slice(k + 1)] };
      issue("error", where, what + ' refers to unknown object "' + ref + '".', hintId(ref.split(".")[0]) + ' Faces: id.top, id.bottom, id.left, id.right, id.front, id.back.');
      return null;
    }
    nodes.forEach(function (nd) {
      ["from", "to"].forEach(function (k) {
        if (nd[k] && nd[k].ref) { var r = checkRef(nd[k].ref, nd.where, k); if (r) { nd[k].node = r.node; nd[k].face = r.face; } else nd[k] = { pt: [0, 0, 0] }; }
      });
    });

    scene.init = nodes.map(function (nd) { return cloneProps(nd.init); });

    // ---- scene scale (rest bounds of everything)
    (function () {
      var pts = [];
      nodes.forEach(function (nd) { if (nd.parent < 0) corners(worldRestBox(nd.idx)).forEach(function (p) { pts.push(p); }); });
      scene.bounds = pts.length ? boxOfPoints(pts) : { min: [-1, -1, -1], max: [1, 1, 1] };
      scene.radius = Math.max(1e-6, V.dist(scene.bounds.min, scene.bounds.max) / 2);
    })();

    // ---- helpers used by tween compilation (need live frames at a given state)
    function targetsOf(t, where) {
      var list = Array.isArray(t) ? t : [t], out = [];
      list.forEach(function (id) {
        if (typeof id !== "string") { issue("error", where, "target must be an object id or a list of ids."); return; }
        if (byId[id] == null) { issue("error", where, 'unknown target "' + id + '".', hintId(id)); return; }
        out.push(byId[id]);
      });
      return out;
    }
    function descendants(i, out) {
      out = out || [];
      nodes[i].children.forEach(function (c) { out.push(c); descendants(c, out); });
      return out;
    }
    scene.descendants = descendants;

    // ---- cues and tweens
    var state = cloneState(scene.init);
    scene.stages.forEach(function (st) {
      var sd = st.def, where = st.where;
      st.snapshot = cloneState(state);
      st.notes = R(sd.notes, where); st.sources = R(sd.sources, where) || []; st.caveats = R(sd.caveats, where) || [];
      if (!Array.isArray(sd.cues) || !sd.cues.length) { issue("error", where, "Stage needs cues: [{ title, text, camera, actions }, ...]."); return; }
      var t = 0, protos = [], prevShot = null, ci = 0;
      var stageNodes = nodes.filter(function (nd) { return nd.stage === st.id && nd.parent < 0; }).map(function (nd) { return nd.idx; });
      var globalNodes = nodes.filter(function (nd) { return nd.stage == null && nd.parent < 0; }).map(function (nd) { return nd.idx; });
      sd.cues.forEach(function (cd, rawIdx) {
        var cw = where + " › cue " + (rawIdx + 1);
        if (!cd || typeof cd !== "object") { issue("error", cw, "A cue must be an object."); return; }
        if (!whenOk(cd.when, cw)) return;
        checkKeys(cd, CUE_KEYS, cw);
        var cue = { idx: ci++, raw: rawIdx, where: cw, title: String(R(cd.title, cw) || ""), text: String(R(cd.text, cw) || ""), shots: [], labels: [], readouts: [], figure: R(cd.figure, cw) || "", popup: cd.popup || null };
        if (!cue.title) issue("error", cw, "Cue needs a title (the heading of the explanation card).");
        if (!cue.text) issue("error", cw, "Cue needs text (the explanation shown beside the model).");
        // camera shots
        var cams = cd.camera == null ? [] : Array.isArray(cd.camera) ? cd.camera : [cd.camera];
        cams.forEach(function (c0, k) {
          var kw = cw + " › camera" + (cams.length > 1 ? "[" + k + "]" : "");
          if (!c0 || typeof c0 !== "object") { issue("error", kw, "camera must be an object like { focus: \"id\", view: \"iso\", zoom: 1 }."); return; }
          var c = resolveDef(c0, kw);
          checkKeys(c, CAMERA_KEYS, kw);
          var shot = { at: k === 0 ? 0 : isNum(c.at) ? c.at : null, move: isNum(c.move) ? Math.max(0, c.move) : 1.4, zoom: isNum(c.zoom) && c.zoom > 0 ? c.zoom : 1, follow: !!c.follow };
          if (k > 0 && shot.at == null) { issue("error", kw, "The second and later camera shots of a cue need at: seconds."); shot.at = 0; }
          if (c.zoom != null && !(isNum(c.zoom) && c.zoom > 0)) issue("error", kw, "zoom must be a positive number (1 = fit, 2 = twice as close).");
          if (c.focus != null) {
            shot.focus = targetsOf(c.focus, kw + " › focus");
          } else shot.focus = prevShot ? prevShot.focus : null;
          var vw = c.view != null ? c.view : prevShot ? prevShot.viewSpec : "iso";
          shot.viewSpec = vw;
          if (typeof vw === "string") {
            if (!VIEWS[vw]) { issue("error", kw, 'Unknown view "' + vw + '".', "Views: " + Object.keys(VIEWS).join(", ") + " or { yaw: deg, pitch: deg }."); vw = "iso"; }
            shot.yaw = VIEWS[vw][0]; shot.pitch = VIEWS[vw][1];
          } else if (vw && isNum(vw.yaw) && isNum(vw.pitch)) { shot.yaw = vw.yaw; shot.pitch = clamp(vw.pitch, -89, 89); }
          else { issue("error", kw, "view must be a name or { yaw: degrees, pitch: degrees }."); shot.yaw = 35; shot.pitch = 28; }
          if (!shot.focus || !shot.focus.length) shot.focus = globalNodes.concat(stageNodes);
          cue.shots.push(shot);
          prevShot = shot;
        });
        cue.hasCamera = cue.shots.length > 0;
        if (!cue.shots.length) {
          cue.shots.push(prevShot ? { at: 0, move: 0, zoom: prevShot.zoom, follow: prevShot.follow, focus: prevShot.focus, yaw: prevShot.yaw, pitch: prevShot.pitch, viewSpec: prevShot.viewSpec }
            : (prevShot = { at: 0, move: 0, zoom: 1, follow: false, focus: globalNodes.concat(stageNodes), yaw: 35, pitch: 28, viewSpec: "iso" }));
        }
        cue.lead = cue.idx === 0 ? 0 : cue.hasCamera ? cue.shots[0].move : 0;
        cue.start = t;
        // actions
        var acts = cd.actions == null ? [] : cd.actions, maxEnd = 0, open = [];
        if (!Array.isArray(acts)) { issue("error", cw, "actions must be an array."); acts = []; }
        var explicit = isNum(R(cd.duration, cw)) ? R(cd.duration, cw) : null;
        acts.forEach(function (a0, ai) {
          var aw = cw + " › action " + (ai + 1);
          if (!a0 || typeof a0 !== "object") { issue("error", aw, "An action must be an object."); return; }
          if (!whenOk(a0.when, aw)) return;
          var a = {};
          for (var k in a0) a[k] = k === "when" ? a0[k] : R(a0[k], aw);
          checkKeys(a, ACTION_KEYS, aw);
          var verbs = VERBS.filter(function (v) { return a[v] != null; });
          if (verbs.length > 1) { issue("error", aw, "Use one verb per action (found " + verbs.join(", ") + ")."); return; }
          var verb = verbs[0] || null;
          if (!verb && a.target == null) { issue("error", aw, "An action needs a target, or a verb such as show / hide / grow / shrink / move / rotate / spin / emit / beam / pulse."); return; }
          var tg = targetsOf(verb ? a[verb] : a.target, aw);
          if (!tg.length) return;
          var s0 = a.start == null ? 0 : a.start;
          if (!isNum(s0) || s0 < 0) { issue("error", aw, "start must be seconds ≥ 0 (measured from when the camera arrives)."); s0 = 0; }
          if (a.duration != null && !(isNum(a.duration) && a.duration >= 0)) { issue("error", aw, "duration must be seconds ≥ 0."); a.duration = null; }
          if (a.ease != null && !M.EASE[a.ease]) { issue("error", aw, 'ease must be one of: linear, in, out, inOut.'); a.ease = null; }
          var temp = verb === "emit" || verb === "beam" || verb === "pulse" || (!verb && a.during != null);
          var dur = a.duration != null ? a.duration : temp ? null : verb === "spin" ? 3 : 1.2;
          var pr = { a: a, verb: verb, tg: tg, where: aw, s0: s0, dur: dur };
          if (dur == null) open.push(pr); else maxEnd = Math.max(maxEnd, s0 + dur);
          protos.push(pr);
          pr.cue = cue;
        });
        var act = explicit != null ? explicit : Math.max(2.4, maxEnd + 0.7, open.length ? 4 : 0);
        open.forEach(function (pr) { pr.dur = Math.max(0.2, act - 0.4 - pr.s0); });
        if (explicit != null && maxEnd > explicit + 1e-6) {
          issue("warn", cw, "duration " + explicit + " s is shorter than its actions (" + maxEnd.toFixed(1) + " s); the cue was extended.", "Remove duration, or raise it.");
          act = maxEnd + 0.4;
        }
        cue.shots.forEach(function (sh, k) { if (k > 0 && sh.at > act) { issue("warn", cw, "camera shot at " + sh.at + " s is after the cue ends (" + act.toFixed(1) + " s)."); sh.at = Math.max(0, act - sh.move); } });
        cue.actDur = act; cue.dur = cue.lead + act; cue.end = cue.start + cue.dur;
        t = cue.end;
        // anchor, labels, readouts
        var an = R(cd.anchor, cw);
        cue.anchor = -1;
        if (an != null) { var ar = typeof an === "string" ? checkRef(an, cw, "anchor") : null; if (ar) { cue.anchor = ar.node; cue.anchorFace = ar.face; } }
        else if (cue.shots[cue.shots.length - 1].focus.length <= 3) cue.anchor = cue.shots[cue.shots.length - 1].focus[0];
        var lbs = R(cd.labels, cw);
        (Array.isArray(lbs) ? lbs : []).forEach(function (lb, k) {
          var lw = cw + " › labels[" + k + "]", id = typeof lb === "string" ? lb : lb && lb.on;
          if (typeof id !== "string") { issue("error", lw, 'A label is "id" or { on: "id", text: "..." }.'); return; }
          var rf = checkRef(id, lw, "label");
          if (!rf) return;
          var txt = typeof lb === "object" && lb.text != null ? String(lb.text) : nodes[rf.node].label;
          if (!txt) { issue("error", lw, 'Label on "' + id + '" has no text and the object has no label.', "Add text: \"...\" here or label: \"...\" on the object."); return; }
          cue.labels.push({ node: rf.node, face: rf.face, text: txt });
        });
        var ros = R(cd.readouts, cw);
        (Array.isArray(ros) ? ros : []).forEach(function (ro, k) {
          var rw = cw + " › readouts[" + k + "]";
          if (!ro || ro.label == null) { issue("error", rw, "A readout needs label and value (or from / to)."); return; }
          var item = { label: String(ro.label), unit: ro.unit != null ? String(ro.unit) : "", decimals: isNum(ro.decimals) ? ro.decimals : 0 };
          if (ro.value != null && !isNum(ro.value)) { item.textValue = String(ro.value); }
          else {
            item.from = isNum(ro.from) ? ro.from : isNum(ro.value) ? ro.value : 0;
            item.to = isNum(ro.to) ? ro.to : item.from;
            item.start = isNum(ro.start) ? ro.start : 0;
            item.duration = isNum(ro.duration) ? ro.duration : Math.max(0.1, act - 0.7 - item.start);
          }
          cue.readouts.push(item);
        });
        st.cues.push(cue);
      });
      st.dur = t;
      if (!st.cues.length) { issue("error", where, "Stage has no cue that applies to the current options."); return; }
      if (!st.active) { st.tweens = []; return; }

      // ---- compile tweens in start order; "from" values are the state at each start
      protos.forEach(function (pr, k) { pr.t0 = pr.cue.start + pr.cue.lead + pr.s0; pr.k = k; });
      protos.sort(function (x, y) { return x.t0 - y.t0 || x.k - y.k; });
      var tweens = st.tweens;
      // keep the list ordered by start time so a later-starting tween always wins
      function addTween(tw) {
        var i = tweens.length;
        while (i > 0 && tweens[i - 1].t0 > tw.t0) i--;
        tweens.splice(i, 0, tw);
      }
      protos.forEach(function (pr) {
        var sAt = null;
        function at() { return sAt || (sAt = evalTweens(st.snapshot, tweens, pr.t0)); }
        var a = pr.a, t0 = pr.t0, t1 = pr.t0 + pr.dur, ease = a.ease || "inOut", aw = pr.where;
        function push(n, key, to) {
          var from = at()[n][key];
          from = typeof from === "number" ? from : from.slice();
          addTween({ n: n, k: key, from: from, to: to, t0: t0, t1: t1, ease: ease });
        }
        function temp(n, key, to) {
          var from = at()[n][key], fade = Math.min(0.35, pr.dur / 3);
          addTween({ n: n, k: key, from: from, to: to, t0: t0, t1: t0 + fade, ease: "out" });
          addTween({ n: n, k: key, from: to, to: from, t0: t1 - fade, t1: t1, ease: "in" });
        }
        function toLocal(nd, v, isDelta) {
          if (nd.coord !== "world" || nd.parent < 0) return v.slice();
          var inv = M.mInvert(frame0(nd.parent));
          return isDelta ? M.mDir(inv, v) : M.mPoint(inv, v);
        }
        function bag(obj, mode) {
          if (!obj || typeof obj !== "object" || Array.isArray(obj)) { issue("error", aw, mode + " must be an object of properties, e.g. " + mode + ": { opacity: 1 }."); return; }
          for (var name in obj) {
            var key = PROP_KEYS[name];
            if (!key) { var sg = suggest(name, Object.keys(PROP_KEYS)); issue("error", aw, 'Unknown property "' + name + '" in ' + mode + ".", sg ? 'Did you mean "' + sg + '"?' : "Properties: " + Object.keys(PROP_KEYS).join(", ")); continue; }
            pr.tg.forEach(function (n) { setProp(nodes[n], key, name, obj[name], mode); });
          }
        }
        function setProp(nd, key, name, val, mode) {
          var n = nd.idx, cur = at()[n][key];
          if (key === "c") {
            var col = P3D.color.parse(val);
            if (!col) { issue("error", aw, 'Unknown color "' + val + '".'); return; }
            if (mode === "by") { issue("error", aw, "color cannot be used inside by: {}; use to: {} or during: {}."); return; }
            var list = nd.kind === "group" ? descendants(n).filter(function (c) { return nodes[c].kind !== "group"; }) : [n];
            list.forEach(function (c) { if (mode === "during") temp(c, "c", col); else push(c, "c", col); });
            return;
          }
          if (key === "s" && nd.kind === "group") {
            // a group has no size of its own: scale every solid inside it, each about its own anchor
            var sv2 = isNum(val) ? [val, val, val] : val;
            if (!isVec(sv2, 3)) { issue("error", aw, "scale must be a number or [x, y, z]."); return; }
            descendants(n).filter(function (c) { return nodes[c].kind === "solid"; }).forEach(function (c) {
              var c0 = at()[c].s, v2 = mode === "by" ? V.add(c0, sv2) : sv2;
              if (mode === "during") temp(c, "s", v2); else push(c, "s", v2);
            });
            return;
          }
          if (key === "s" && nd.kind !== "solid") { issue("error", aw, 'scale cannot be animated on "' + nd.id + '" (' + nd.type + ").", "Animate grow or opacity instead."); return; }
          if ((key === "rate" && nd.kind !== "particles") || (key === "reach" && nd.kind !== "seg")) {
            issue("error", aw, name + ' does not apply to "' + nd.id + '" (' + nd.type + ").", key === "rate" ? "rate belongs to particles." : "reach belongs to beam and arrow."); return;
          }
          var v;
          if (key === "p" || key === "r" || key === "s") {
            v = key === "s" && isNum(val) ? [val, val, val] : val;
            if (!isVec(v, 3)) { issue("error", aw, name + " must be [x, y, z]" + (key === "s" ? " or a number." : ".")); return; }
            if (key === "p") v = toLocal(nd, v, mode === "by");
            if (mode === "by") v = V.add(cur, v);
          } else {
            if (!isNum(val)) { issue("error", aw, name + " must be a number."); return; }
            v = mode === "by" ? cur + val : val;
          }
          if (mode === "during") temp(n, key, v); else push(n, key, v);
        }
        var verb = pr.verb;
        if (verb === "show") pr.tg.forEach(function (n) { push(n, "o", isNum(a.to) ? a.to : nodes[n].d.opacity != null && nodes[n].d.visible !== false && nodes[n].d.opacity > 0 ? nodes[n].d.opacity : 1); });
        else if (verb === "hide") pr.tg.forEach(function (n) { push(n, "o", 0); });
        else if (verb === "grow") pr.tg.forEach(function (n) { push(n, "g", isNum(a.to) ? a.to : 1); });
        else if (verb === "shrink") pr.tg.forEach(function (n) { push(n, "g", isNum(a.to) ? a.to : 0); });
        else if (verb === "spin") {
          var axn = a.axis == null ? "y" : a.axis, ai = "xyz".indexOf(axn), turns = isNum(a.turns) ? a.turns : 2;
          if (ai < 0) { issue("error", aw, 'spin axis must be "x", "y" or "z".'); ai = 1; }
          pr.tg.forEach(function (n) { var v = at()[n].r.slice(); v[ai] += turns * 360; push(n, "r", v); });
        } else if (verb === "emit") pr.tg.forEach(function (n) {
          if (nodes[n].kind !== "particles") { issue("error", aw, 'emit needs a particles object; "' + nodes[n].id + '" is a ' + nodes[n].type + "."); return; }
          temp(n, "rate", isNum(a.to) ? a.to : 1);
        });
        else if (verb === "beam") pr.tg.forEach(function (n) {
          if (nodes[n].kind !== "seg") { issue("error", aw, 'beam needs a beam or arrow object; "' + nodes[n].id + '" is a ' + nodes[n].type + "."); return; }
          temp(n, "reach", 1);
        });
        else if (verb === "pulse") pr.tg.forEach(function (n) { temp(n, "w", isNum(a.to) ? a.to : 1); });
        else if (verb === "move" || verb === "rotate") {
          var key = verb === "move" ? "p" : "r";
          pr.tg.forEach(function (n) {
            var nd = nodes[n], cur = at()[n][key];
            if (verb === "move" && a.place != null) {
              var ref = checkPlace(a.place, aw);
              if (ref == null) return;
              var D = derive(scene, at(), st.idx, null);
              var rbw = P3D.worldBox(scene, D, ref, true), PF = nd.parent >= 0 ? D.F[nd.parent] : M.mIdentity();
              var tb = restBoxWith(nd, at()[n].r, at()[n].s);
              var tbw = boxOfPoints(corners(tb).map(function (p) { return M.mDir(PF, p); }));
              var o = M.mPoint(M.mInvert(PF), placeTarget(rbw, tbw, a.place, aw));
              push(n, "p", nd.kind === "solid" ? V.add(o, nd.a) : o);
            } else if (verb === "move" && a.path != null) {
              var pts = pointList(a.path, 3, aw, "path");
              if (!pts) return;
              var full = [cur.slice()].concat(pts.map(function (p) { return toLocal(nd, p, false); })), lens = [], total = 0;
              for (var i = 0; i < full.length - 1; i++) { var l = V.dist(full[i], full[i + 1]); lens.push(l); total += l; }
              addTween({ n: n, k: "p", path: full, lens: lens, total: total, from: cur.slice(), to: full[full.length - 1], t0: t0, t1: t1, ease: a.ease || "inOut" });
            } else if (isVec(a.to, 3)) push(n, key, key === "p" ? toLocal(nd, a.to, false) : a.to.slice());
            else if (isVec(a.by, 3)) push(n, key, V.add(cur, key === "p" ? toLocal(nd, a.by, true) : a.by));
            else issue("error", aw, verb + " needs to: [x, y, z] or by: [x, y, z]" + (verb === "move" ? ", or place: {...}, or path: [...]" : "") + ".");
          });
        } else {
          var used = 0;
          if (a.to != null) { bag(a.to, "to"); used++; }
          if (a.by != null) { bag(a.by, "by"); used++; }
          if (a.during != null) { bag(a.during, "during"); used++; }
          if (!used) issue("error", aw, "Action on target needs to: {...}, by: {...} or during: {...}.");
        }
      });
      state = evalTweens(st.snapshot, tweens, Infinity);
    });
    scene.final = state;

    // structure panel
    if (world.structure) {
      var sp = world.structure, layers = [];
      (Array.isArray(sp.layers) ? sp.layers : []).forEach(function (ly, k) {
        var lw = "world › structure › layers[" + k + "]";
        if (!ly || typeof ly.object !== "string" || byId[ly.object] == null) { issue("error", lw, 'layer.object must be an existing object id (got "' + (ly && ly.object) + '").', ly && ly.object ? hintId(ly.object) : ""); return; }
        layers.push({ node: byId[ly.object], name: String(R(ly.name, lw) || nodes[byId[ly.object]].label || ly.object), thickness: R(ly.thickness, lw), text: ly.text != null ? String(R(ly.text, lw)) : "" });
      });
      scene.structure = { title: sp.title ? String(sp.title) : "", unit: sp.unit ? String(sp.unit) : "", layers: layers };
      if (!Array.isArray(sp.layers)) issue("error", "world › structure", "structure needs layers: [{ object, name, thickness }] listed bottom to top.");
    }

    scene.activeStages = scene.stages.filter(function (s) { return s.active && s.cues.length; }).map(function (s) { return s.idx; });
    if (!scene.activeStages.length && spec.stages.length) issue("error", "scene", "No stage is active for the default options.");
    scene.ok = !issues.some(function (x) { return x.level === "error"; });
    scene.stats = { nodes: nodes.length, tris: nodes.reduce(function (s, n) { return s + (n.mesh ? n.mesh.tris : 0); }, 0) };
    return scene;
  };

  // ---------------------------------------------------------------- evaluate
  P3D.evaluate = function (scene, si, t) {
    var st = scene.stages[si];
    return evalTweens(st.snapshot, st.tweens, t);
  };

  // Derived per-frame data: frames, model matrices, effective opacity / grow / glow, cut planes.
  // fade: { from: stageId, k: 0..1 } cross-fades station objects during a stage change.
  function derive(scene, state, si, fade) {
    var nodes = scene.nodes, n = nodes.length, order = scene.order, stageId = scene.stages[si] ? scene.stages[si].id : null;
    var D = { F: new Array(n), M: new Array(n), Mrest: new Array(n), op: new Float64Array(n), gr: new Float64Array(n), glow: new Float64Array(n), vis: new Uint8Array(n), cutOwner: new Int32Array(n), cutAmt: new Float64Array(n), state: state };
    for (var oi = 0; oi < n; oi++) {
      var i = order[oi], nd = nodes[i], pr = state[i], par = nd.parent;
      var pOp = par >= 0 ? D.op[par] : 1, pGr = par >= 0 ? D.gr[par] : 1, pGl = par >= 0 ? D.glow[par] : 0;
      var stageK = 1;
      if (nd.stage != null && par < 0) {
        if (nd.stage === stageId) stageK = fade ? fade.k : 1;
        else if (fade && nd.stage === fade.from) stageK = 1 - fade.k;
        else stageK = 0;
      }
      D.op[i] = clamp(pr.o, 0, 1) * pOp * stageK;
      D.gr[i] = Math.max(0, pr.g) * pGr;
      D.glow[i] = clamp(pr.w + pGl, 0, 1.5);
      if (nd.cut) { D.cutOwner[i] = i; D.cutAmt[i] = clamp(pr.ca, 0, 1); }
      else if (par >= 0 && D.cutOwner[par] >= 0) { D.cutOwner[i] = D.cutOwner[par]; D.cutAmt[i] = D.cutAmt[par]; }
      else { D.cutOwner[i] = -1; D.cutAmt[i] = 0; }
      var px = pr.p[0], py = pr.p[1], pz = pr.p[2];
      if (nd.stackIndex >= 0) {
        py = 0;
        var sib = nodes[par].children;
        for (var k = 0; k < sib.length; k++) {
          var sn = nodes[sib[k]];
          if (sn.stackIndex >= 0 && sn.stackIndex < nd.stackIndex) py += sn.thickness * Math.max(0, state[sn.idx].g) * state[sn.idx].s[1];
        }
      }
      var ox = px, oy = py, oz = pz;
      if (nd.kind === "solid") { ox -= nd.a[0]; oy -= nd.a[1]; oz -= nd.a[2]; }
      var F = par >= 0 ? M.mMul(D.F[par], M.mTranslate(ox, oy, oz)) : M.mTranslate(ox, oy, oz);
      if (pr.r[0] || pr.r[1] || pr.r[2]) {
        var q = nd.q || [0, 0, 0];
        F = M.mMul(F, M.mMul(M.mTranslate(q[0], q[1], q[2]), M.mMul(M.mRotXYZ(pr.r[0], pr.r[1], pr.r[2]), M.mTranslate(-q[0], -q[1], -q[2]))));
      }
      D.F[i] = F;
      if (nd.kind === "solid") {
        var a = nd.a, s = pr.s;
        var Ms = (s[0] !== 1 || s[1] !== 1 || s[2] !== 1)
          ? M.mMul(F, M.mMul(M.mTranslate(a[0], a[1], a[2]), M.mMul(M.mScale(s[0], s[1], s[2]), M.mTranslate(-a[0], -a[1], -a[2]))))
          : F;
        D.Mrest[i] = Ms;
        var g = D.gr[i];
        if (g !== 1) {
          var ax = nd.growDir[0], sg = nd.growDir[1], g0 = [0, 0, 0], gs = [1, 1, 1];
          g0[ax] = -sg * nd.half[ax]; gs[ax] = Math.max(g, 1e-5);
          D.M[i] = M.mMul(Ms, M.mMul(M.mTranslate(g0[0], g0[1], g0[2]), M.mMul(M.mScale(gs[0], gs[1], gs[2]), M.mTranslate(-g0[0], -g0[1], -g0[2]))));
        } else D.M[i] = Ms;
        D.vis[i] = D.op[i] > 0.004 && g > 1e-4 ? 1 : 0;
      } else {
        D.M[i] = F; D.Mrest[i] = F;
        D.vis[i] = D.op[i] > 0.004 ? 1 : 0;
      }
    }
    return D;
  }
  P3D.derive = derive;

  function growBox(b, p) { for (var k = 0; k < 3; k++) { if (p[k] < b.min[k]) b.min[k] = p[k]; if (p[k] > b.max[k]) b.max[k] = p[k]; } }
  function emptyBox() { return { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; }
  // World-space bounding box. rest = true ignores grow (full size), used for framing and placement.
  P3D.worldBox = function (scene, D, i, rest, into) {
    var nd = scene.nodes[i], b = into || emptyBox(), k;
    if (nd.kind === "solid") {
      var m = rest ? D.Mrest[i] : D.M[i], h = nd.half;
      for (k = 0; k < 8; k++) growBox(b, M.mPoint(m, [k & 1 ? h[0] : -h[0], k & 2 ? h[1] : -h[1], k & 4 ? h[2] : -h[2]]));
    } else if (nd.kind === "group") {
      for (k = 0; k < nd.children.length; k++) P3D.worldBox(scene, D, nd.children[k], rest, b);
    } else if (nd.kind === "point") {
      var c = M.mPoint(D.F[i], [0, 0, 0]), r = nd.radius || 0;
      growBox(b, [c[0] - r, c[1] - r, c[2] - r]); growBox(b, [c[0] + r, c[1] + r, c[2] + r]);
    } else {
      var A = P3D.endPoint(scene, D, nd, nd.from), B = P3D.endPoint(scene, D, nd, nd.to);
      var dir = V.norm(V.sub(B, A)), sa = spreadVec(nd.spread, dir), sb = spreadVec(nd.spreadTo, dir);
      growBox(b, V.sub(A, sa)); growBox(b, V.add(A, sa)); growBox(b, V.sub(B, sb)); growBox(b, V.add(B, sb));
      if (nd.via) nd.via.forEach(function (p) { growBox(b, M.mPoint(D.F[i], p)); });
    }
    return b;
  };
  // A numeric spread is a disc across the flow, so it adds no extent along the flow direction.
  function spreadVec(s, dir) {
    if (s == null) return [0, 0, 0];
    if (!isNum(s)) return s;
    return [s * Math.sqrt(Math.max(0, 1 - dir[0] * dir[0])), s * Math.sqrt(Math.max(0, 1 - dir[1] * dir[1])), s * Math.sqrt(Math.max(0, 1 - dir[2] * dir[2]))];
  }
  // Sample points of a node in world space (full size), for tight camera framing.
  P3D.worldPoints = function (scene, D, i, out) {
    var nd = scene.nodes[i], k;
    if (nd.kind === "solid") {
      var m = D.Mrest[i], f = nd.mesh.fit;
      for (k = 0; k < f.length; k += 3) out.push(M.mPoint(m, [f[k], f[k + 1], f[k + 2]]));
    } else if (nd.kind === "group") {
      for (k = 0; k < nd.children.length; k++) P3D.worldPoints(scene, D, nd.children[k], out);
    } else {
      var b = P3D.worldBox(scene, D, i, true);
      if (b.min[0] !== Infinity) for (k = 0; k < 8; k++) out.push([k & 1 ? b.max[0] : b.min[0], k & 2 ? b.max[1] : b.min[1], k & 4 ? b.max[2] : b.min[2]]);
    }
    return out;
  };
  P3D.endPoint = function (scene, D, nd, spec) {
    if (spec.pt) return M.mPoint(D.F[nd.idx], spec.pt);
    var b = P3D.worldBox(scene, D, spec.node, false);
    if (b.min[0] === Infinity) return M.mPoint(D.F[spec.node], [0, 0, 0]);
    var c = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
    if (spec.face) for (var k = 0; k < 3; k++) c[k] += spec.face[k] * (b.max[k] - b.min[k]) / 2;
    return c;
  };
  P3D.anchorPoint = function (scene, D, i, face) {
    var b = P3D.worldBox(scene, D, i, false);
    if (b.min[0] === Infinity) return M.mPoint(D.F[i], [0, 0, 0]);
    var c = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
    if (face) for (var k = 0; k < 3; k++) c[k] += face[k] * (b.max[k] - b.min[k]) / 2;
    return c;
  };

  // Cut planes of a node in world space: [[nx, ny, nz, d], ...]; fragment is removed when all are > 0.
  P3D.cutPlanes = function (scene, D, i, cache) {
    var owner = D.cutOwner[i];
    if (owner < 0 || D.cutAmt[i] <= 0.001) return null;
    if (cache && cache[owner]) return cache[owner];
    var nd = scene.nodes[owner], b = P3D.worldBox(scene, D, owner, true), amt = D.cutAmt[i], out = [];
    if (b.min[0] === Infinity) return null;
    nd.cut.dirs.forEach(function (d) {
      var k = d[0] ? 0 : d[1] ? 1 : 2, s = d[k], c = (b.min[k] + b.max[k]) / 2, h = (b.max[k] - b.min[k]) / 2;
      var far = c + s * h * 1.02, target = c + s * h * nd.cut.at;
      var pos = far + (target - far) * amt;
      out.push([d[0], d[1], d[2], -s * pos]);
    });
    if (cache) cache[owner] = out;
    return out;
  };

  // ---------------------------------------------------------------- draw list
  function hash(i, salt) {
    var x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  var segMeshes = {};
  function segMesh(ratio) {
    var key = Math.round(ratio * 20) / 20;
    return segMeshes[key] || (segMeshes[key] = G.cylinder(1, key, 1, "y", 16));
  }
  P3D.segMesh = segMesh;
  function segMatrix(A, B, r) {
    var d = V.sub(B, A), len = V.len(d);
    if (len < 1e-9) return null;
    var mid = V.lerp(A, B, 0.5);
    return M.mMul(M.mTranslate(mid[0], mid[1], mid[2]), M.mMul(M.mAlignY(d), M.mScale(r, len, r)));
  }
  P3D.drawList = function (scene, D, time) {
    var nodes = scene.nodes, solids = [], segs = [], parts = [], cutCache = {}, i;
    for (i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      if (!D.vis[i]) continue;
      var pr = D.state[i];
      if (nd.kind === "solid") {
        solids.push({ node: i, mesh: nd.mesh, M: D.M[i], color: pr.c, alpha: D.op[i], glow: D.glow[i], cut: P3D.cutPlanes(scene, D, i, cutCache), material: nd.material, edges: nd.edges });
      } else if (nd.kind === "seg") {
        var reach = clamp(pr.reach, 0, 1);
        if (reach <= 0.001) continue;
        var A = P3D.endPoint(scene, D, nd, nd.from), B0 = P3D.endPoint(scene, D, nd, nd.to), B = V.lerp(A, B0, reach);
        var len = V.dist(A, B0);
        if (len < 1e-9) continue;
        if (nd.type === "beam") {
          var r0 = nd.radius != null ? nd.radius : Math.max(len * 0.012, scene.radius * 0.002);
          var r1 = nd.radiusTo != null ? nd.radiusTo : r0;
          var rEnd = r0 + (r1 - r0) * reach, big = Math.max(r0, rEnd, 1e-9);
          var flip = rEnd > r0;
          var m = flip ? segMatrix(B, A, big) : segMatrix(A, B, big);
          if (m) segs.push({ node: i, mesh: segMesh(flip ? r0 / big : rEnd / big), M: m, color: pr.c, alpha: D.op[i], glow: 1, beam: true });
        } else {
          var w = nd.radius != null ? nd.radius : Math.max(len * 0.02, scene.radius * 0.003);
          var cur = V.dist(A, B), hl = Math.min(cur * 0.45, w * 6), dir = V.norm(V.sub(B0, A));
          var neck = V.sub(B, V.mul(dir, hl));
          var ms = segMatrix(A, neck, w), mh = segMatrix(neck, B, w * 2.6);
          if (ms) segs.push({ node: i, mesh: segMesh(1), M: ms, color: pr.c, alpha: D.op[i], glow: D.glow[i], beam: false });
          if (mh) segs.push({ node: i, mesh: segMesh(0), M: mh, color: pr.c, alpha: D.op[i], glow: D.glow[i], beam: false });
        }
      } else if (nd.kind === "particles") {
        var rate = clamp(pr.rate, 0, 1);
        if (rate <= 0.004) continue;
        var P0 = P3D.endPoint(scene, D, nd, nd.from), P1 = P3D.endPoint(scene, D, nd, nd.to);
        var path = [P0].concat(nd.via.map(function (p) { return M.mPoint(D.F[i], p); }), [P1]);
        var lens = [], total = 0, k;
        for (k = 0; k < path.length - 1; k++) { var l = V.dist(path[k], path[k + 1]); lens.push(l); total += l; }
        // from and to at the same place: a burst that only spreads (spread -> spreadTo), e.g. liquid flung outward
        var sv = isNum(nd.spreadTo) ? nd.spreadTo : Math.max(nd.spreadTo[0], nd.spreadTo[1], nd.spreadTo[2]);
        var reachLen = total > 1e-9 ? total : sv;
        if (reachLen < 1e-9) continue;
        var speed = nd.speed != null ? nd.speed : reachLen / 1.6, T = reachLen / speed;
        var size = nd.psize != null ? nd.psize : Math.max(reachLen * 0.018, scene.radius * 0.004);
        var axis = V.norm(V.sub(P1, P0)), ref = Math.abs(axis[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
        var ux = V.norm(V.cross(ref, axis)), uy = V.cross(axis, ux);
        var buf = new Float32Array(nd.count * 4), cnt = 0;
        for (k = 0; k < nd.count; k++) {
          if (hash(k, 3) > rate) continue;
          var u = (time / T + hash(k, 1)) % 1;
          if (u < 0) u += 1;
          var dd = u * total, s = 0, pt = path[path.length - 1];
          for (; s < lens.length; s++) { if (dd <= lens[s]) { pt = V.lerp(path[s], path[s + 1], lens[s] > 0 ? dd / lens[s] : 0); break; } dd -= lens[s]; }
          var ang = hash(k, 5) * 6.2832, rad = Math.sqrt(hash(k, 7));
          var spA = nd.spread, spB = nd.spreadTo, off;
          if (isNum(spA) && isNum(spB)) {
            var rr = (spA + (spB - spA) * u) * rad;
            off = V.add(V.mul(ux, Math.cos(ang) * rr), V.mul(uy, Math.sin(ang) * rr));
          } else {
            var a3 = isNum(spA) ? [spA, spA, spA] : spA, b3 = isNum(spB) ? [spB, spB, spB] : spB;
            off = [(hash(k, 11) * 2 - 1) * (a3[0] + (b3[0] - a3[0]) * u), (hash(k, 13) * 2 - 1) * (a3[1] + (b3[1] - a3[1]) * u), (hash(k, 17) * 2 - 1) * (a3[2] + (b3[2] - a3[2]) * u)];
          }
          var bulge = nd.arc ? nd.arc * 4 * u * (1 - u) : 0;
          var fadeK = Math.min(1, Math.min(u, 1 - u) * 7);
          buf[cnt * 4] = pt[0] + off[0]; buf[cnt * 4 + 1] = pt[1] + off[1] + bulge; buf[cnt * 4 + 2] = pt[2] + off[2];
          buf[cnt * 4 + 3] = size * (0.35 + 0.65 * fadeK) * (0.7 + 0.6 * hash(k, 19));
          cnt++;
        }
        if (cnt) parts.push({ node: i, data: buf, count: cnt, color: pr.c, alpha: D.op[i], glow: nd.material === "glow" });
      }
    }
    return { solids: solids, segs: segs, parts: parts };
  };

  // ---------------------------------------------------------------- camera
  P3D.FOV = 30;
  function camBasis(yaw, pitch) {
    var cy = Math.cos(yaw * M.DEG), sy = Math.sin(yaw * M.DEG), cp = Math.cos(pitch * M.DEG), sp = Math.sin(pitch * M.DEG);
    var dir = [sy * cp, sp, cy * cp];
    var right = V.norm(V.cross([0, 1, 0], dir)), up = V.cross(dir, right);
    return { dir: dir, right: right, up: up };
  }
  P3D.camBasis = camBasis;
  // view: { aspect, free: [x0, y0, x1, y1] } — free is the part of the viewport not covered by the card.
  // Camera pose that frames a set of world points inside the free part of the view.
  // Each point must satisfy |x| / (dist - depth) <= half-width, so the fit is exact under perspective.
  P3D.fitPoints = function (pts, yaw, pitch, zoom, view, minSize) {
    var bs = camBasis(yaw, pitch), i, k, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (i = 0; i < pts.length; i++) for (k = 0; k < 3; k++) { if (pts[i][k] < mn[k]) mn[k] = pts[i][k]; if (pts[i][k] > mx[k]) mx[k] = pts[i][k]; }
    var c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    var fr = view.free || [0, 0, 1, 1], fw = Math.max(0.2, fr[2] - fr[0]), fh = Math.max(0.2, fr[3] - fr[1]);
    var tanV = Math.tan((P3D.FOV * M.DEG) / 2), tanH = tanV * view.aspect, fill = 0.84;
    var kx = 1 / (tanH * fw * fill), ky = 1 / (tanV * fh * fill), m = minSize || 1e-6, dist = 0;
    for (var iter = 0; iter < 3; iter++) {
      dist = Math.max(m * kx, m * ky);
      var vs = [];
      for (i = 0; i < pts.length; i++) {
        var p = V.sub(pts[i], c), x = V.dot(p, bs.right), y = V.dot(p, bs.up), d = V.dot(p, bs.dir);
        vs.push(x, y, d);
        dist = Math.max(dist, Math.abs(x) * kx + d, Math.abs(y) * ky + d);
      }
      if (iter === 2) break;
      // recentre on the middle of the projected outline
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (i = 0; i < vs.length; i += 3) {
        var w = Math.max(1e-9, dist - vs[i + 2]), sx = vs[i] / w, sy = vs[i + 1] / w;
        if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
      }
      c = V.add(c, V.add(V.mul(bs.right, ((x0 + x1) / 2) * dist), V.mul(bs.up, ((y0 + y1) / 2) * dist)));
    }
    return { t: c, yaw: yaw, pitch: pitch, dist: dist / (zoom || 1) };
  };
  P3D.fitPose = function (box, yaw, pitch, zoom, view, minSize) {
    var pts = [];
    for (var k = 0; k < 8; k++) pts.push([k & 1 ? box.max[0] : box.min[0], k & 2 ? box.max[1] : box.min[1], k & 4 ? box.max[2] : box.min[2]]);
    return P3D.fitPoints(pts, yaw, pitch, zoom, view, minSize);
  };
  P3D.blendPose = function (A, B, e) {
    if (e <= 0) return A;
    if (e >= 1) return B;
    var dy = ((B.yaw - A.yaw + 540) % 360) - 180;
    var la = Math.log(A.dist), lb = Math.log(B.dist), d = Math.exp(la + (lb - la) * e);
    var s = Math.abs(lb - la) > 0.08 ? (d - A.dist) / (B.dist - A.dist) : e;
    return { t: V.lerp(A.t, B.t, s), yaw: A.yaw + dy * e, pitch: A.pitch + (B.pitch - A.pitch) * e, dist: d };
  };
  P3D.cameraMatrices = function (pose, view, sceneRadius) {
    var bs = camBasis(pose.yaw, pose.pitch), eye = V.add(pose.t, V.mul(bs.dir, pose.dist));
    var near = Math.max(pose.dist * 0.02, 1e-5), far = pose.dist + sceneRadius * 4 + 10 * near;
    var P = M.mPerspective(P3D.FOV, view.aspect, near, far);
    var fr = view.free || [0, 0, 1, 1];
    P[8] = -((fr[0] + fr[2]) - 1); P[9] = (fr[1] + fr[3]) - 1;
    var Vw = M.mLookAt(eye, pose.t, [0, 1, 0]);
    return { P: P, V: Vw, VP: M.mMul(P, Vw), eye: eye, near: near, far: far, basis: bs };
  };

  function pointsAt(scene, si, t, focus, out) {
    var D = derive(scene, P3D.evaluate(scene, si, t), si, null);
    focus.forEach(function (i) { P3D.worldPoints(scene, D, i, out); });
    return out;
  }
  function shotPose(scene, si, cue, k, view, liveD) {
    var sh = cue.shots[k], pts = [];
    var minSize = scene.radius * 0.004;
    if (sh.follow && liveD) {
      sh.focus.forEach(function (i) { P3D.worldPoints(scene, liveD, i, pts); });
    } else {
      var key = view.aspect.toFixed(3) + "/" + (view.free || [0, 0, 1, 1]).map(function (x) { return x.toFixed(3); }).join(",");
      sh._cache = sh._cache || {};
      if (sh._cache[key]) return sh._cache[key];
      // frame the whole action: where the focus objects are at the start, middle and end of the shot
      var t0 = cue.start + cue.lead + sh.at, t1 = k + 1 < cue.shots.length ? cue.start + cue.lead + cue.shots[k + 1].at : cue.end;
      if (sh.follow) pointsAt(scene, si, t0, sh.focus, pts);
      else [t0, (t0 + t1) / 2, t1].forEach(function (tt) { pointsAt(scene, si, tt, sh.focus, pts); });
      if (!pts.length) return (sh._cache[key] = P3D.fitPose(scene.bounds, sh.yaw, sh.pitch, sh.zoom, view, minSize));
      return (sh._cache[key] = P3D.fitPoints(pts, sh.yaw, sh.pitch, sh.zoom, view, minSize));
    }
    if (!pts.length) return P3D.fitPose(scene.bounds, sh.yaw, sh.pitch, sh.zoom, view, minSize);
    return P3D.fitPoints(pts, sh.yaw, sh.pitch, sh.zoom, view, minSize);
  }
  P3D.cueAt = function (stage, t) {
    for (var i = 0; i < stage.cues.length; i++) if (t < stage.cues[i].end - 1e-9) return i;
    return stage.cues.length - 1;
  };
  // Guided camera pose at stage time t. cueIdx may be forced (playback holds at a cue's end).
  P3D.guidedPose = function (scene, si, t, view, cueIdx, liveD) {
    var st = scene.stages[si], ci = cueIdx != null ? cueIdx : P3D.cueAt(st, t), cue = st.cues[ci];
    var u = t - cue.start, e = M.EASE.inOut;
    var first = shotPose(scene, si, cue, 0, view, liveD);
    if (u < cue.lead && ci > 0) {
      var pc = st.cues[ci - 1];
      return P3D.blendPose(shotPose(scene, si, pc, pc.shots.length - 1, view, liveD), first, e(clamp(u / cue.lead, 0, 1)));
    }
    var tau = u - cue.lead, pose = first;
    for (var k = 1; k < cue.shots.length; k++) {
      var sh = cue.shots[k];
      if (tau < sh.at) break;
      var nx = shotPose(scene, si, cue, k, view, liveD);
      pose = sh.move > 0 ? P3D.blendPose(pose, nx, e(clamp((tau - sh.at) / sh.move, 0, 1))) : nx;
    }
    return pose;
  };

  P3D.VIEWS = VIEWS;
  P3D.TYPES = TYPES;
  P3D.suggest = suggest;
  P3D.emptyBox = emptyBox;
})(typeof window !== "undefined" ? window : globalThis);
