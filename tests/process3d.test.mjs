// Tests for the process-3d skill's engine and build tool.  Run:  node --test tests/
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skill = path.join(root, "skills", "process-3d");
const engineDir = path.join(skill, "assets", "engine");
const build = path.join(skill, "scripts", "build.mjs");

function engine() {
  const ctx = vm.createContext({ console, Math, JSON, Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Int32Array, Object, Array, Number, String, Infinity, NaN, isFinite, isNaN });
  for (const f of ["10-core.js", "20-scene.js", "30-check.js"]) vm.runInContext(fs.readFileSync(path.join(engineDir, f), "utf8"), ctx, { filename: f });
  return ctx.P3D;
}
function scene(P3D, world, stages) {
  P3D._reset();
  P3D.world(world);
  for (const s of stages) P3D.stage(s);
  return P3D.compile(P3D._spec);
}
const errorsOf = (sc) => sc.issues.filter((i) => i.level === "error").map((i) => i.where + ": " + i.msg + " " + i.hint);
function tmpScene(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "p3d-"));
  for (const [name, code] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), code, "utf8");
  return dir;
}

test("every generated mesh is closed, faces outward and has consistent normals", () => {
  const g = engine().geom;
  const meshes = {
    box: g.box(2, 4, 6), cylinder: g.cylinder(1, 1, 2, "y"), "cylinder-x": g.cylinder(1, 1, 2, "x"), cone: g.cylinder(1, 0, 3, "z"),
    tube: g.tube(2, 1, 1, "y"), sphere: g.sphere(1), torus: g.torus(3, 1, "x"),
    "lathe-down": g.lathe([[1, 2], [2, 0], [0.5, -1]], 24, "y"), "lathe-shell": g.lathe([[2, 0], [2, 4], [1.5, 4], [1.5, 0], [2, 0]], 24, "y"),
    "extrude-y": g.extrude([[0, 0], [4, 0], [4, 1], [1, 1], [1, 3], [0, 3]], 2, "y"), "extrude-z-cw": g.extrude([[0, 0], [0, 3], [1, 3], [1, 1], [4, 1], [4, 0]], 2, "z"),
    pipe: g.pipe([[0, 0, 0], [0, 3, 0], [3, 3, 0], [3, 3, 4]], 0.3, 10), coil: g.pipe(g.coilPoints(2, 4, 5, "y"), 0.15, 8),
  };
  for (const [name, m] of Object.entries(meshes)) {
    let volume = 0, against = 0;
    for (let i = 0; i < m.idx.length; i += 3) {
      const [a, b, c] = [m.idx[i] * 3, m.idx[i + 1] * 3, m.idx[i + 2] * 3], p = m.pos, n = m.nrm;
      const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], w = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
      const gn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.hypot(...gn) > 1e-10 && gn[0] * n[a] + gn[1] * n[a + 1] + gn[2] * n[a + 2] <= 0) against++;
      volume += (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
    }
    assert.ok(volume > 0, name + " faces inward");
    assert.equal(against, 0, name + " has normals against its winding");
  }
  assert.ok(Math.abs(meshes.box.half[1] - 2) < 1e-9);
});

test("placement, stacking and state carried between stages", () => {
  const P3D = engine();
  const sc = scene(P3D, {
    title: "t", objects: [
      { id: "base", type: "box", size: [20, 4, 20], position: [0, 0, 0] },
      { id: "films", type: "stack", size: [20, 20], place: { on: "base" }, parent: "base", layers: [{ id: "l1", thickness: 1, grow: 0 }, { id: "l2", thickness: 2, grow: 0 }] },
      { id: "tool", type: "cylinder", radius: 2, height: 6, place: { above: "films", gap: 5 } },
    ],
  }, [
    { id: "s1", title: "one", cues: [{ title: "a", text: "b", actions: [{ grow: "l1", start: 0, duration: 2 }, { move: "base", by: [0, 10, 0], start: 2, duration: 2 }] }] },
    { id: "s2", title: "two", cues: [{ title: "a", text: "b", actions: [{ grow: "l2", start: 0, duration: 2 }] }] },
  ]);
  assert.equal(errorsOf(sc).join(" | "), "");
  const box = (si, t, id) => P3D.worldBox(sc, P3D.derive(sc, P3D.evaluate(sc, si, t), si, null), sc.byId[id], false);
  assert.ok(Math.abs(box(0, 0, "tool").min[1] - 12) < 1e-6, "tool sits 5 above the full-height stack (4 + 3 + 5)");
  assert.ok(Math.abs(box(0, 2, "l1").max[1] - 5) < 1e-6, "layer 1 grown on the base");
  assert.ok(Math.abs(box(0, 99, "l1").max[1] - 15) < 1e-6, "films ride up with their parent");
  assert.ok(Math.abs(box(1, 0, "l1").max[1] - 15) < 1e-6, "stage 2 starts where stage 1 ended");
  assert.ok(Math.abs(box(1, 99, "l2").max[1] - 17) < 1e-6, "layer 2 stacks on grown layer 1");
});

test("a later-starting action wins, and timed effects switch back off", () => {
  const P3D = engine();
  const sc = scene(P3D, { title: "t", objects: [{ id: "a", type: "box", size: [1, 1, 1] }, { id: "p", type: "particles", from: [0, 5, 0], to: "a.top" }] }, [
    { id: "s", title: "s", cues: [{ title: "a", text: "b", actions: [{ emit: "p", start: 1, duration: 3 }, { target: "a", to: { opacity: 0.2 }, start: 0, duration: 1 }, { show: "a", start: 2, duration: 1 }] }] },
  ]);
  assert.equal(errorsOf(sc).join(" | "), "");
  const at = (t) => P3D.evaluate(sc, 0, t);
  assert.equal(at(0.5)[sc.byId.p].rate, 0);
  assert.equal(at(2)[sc.byId.p].rate, 1);
  assert.equal(at(9)[sc.byId.p].rate, 0);
  assert.ok(Math.abs(at(1.5)[sc.byId.a].o - 0.2) < 1e-9);
  assert.equal(at(9)[sc.byId.a].o, 1);
});

test("mistakes are reported with the place and a suggestion", () => {
  const P3D = engine();
  const sc = scene(P3D, { title: "t", objects: [{ id: "wafer", type: "cylindr", radius: 1, height: 1 }, { id: "plate", type: "box", size: [1, 1, 1], colour: "red" }] }, [
    { id: "s", title: "s", cues: [{ title: "a", text: "b", camera: { focus: "plat", veiw: "iso" }, actions: [{ grow: "plate", durration: 2 }, { emit: "plate" }] }] },
  ]);
  const text = errorsOf(sc).join("\n");
  for (const want of ['Did you mean "cylinder"', 'Did you mean "color"', 'Did you mean "plate"', 'Did you mean "view"', 'Did you mean "duration"', "emit needs a particles object"]) assert.ok(text.includes(want), "missing: " + want + "\n" + text);
  assert.equal(sc.ok, false);
});

test("the inspection flags a hidden focus, an off-frame action and a static camera", () => {
  const P3D = engine();
  const sc = scene(P3D, {
    title: "t", objects: [
      { id: "part", type: "box", size: [10, 10, 10], position: [0, 0, 0] },
      { id: "housing", type: "box", size: [30, 30, 30], position: [0, -5, 0] },
      { id: "far", type: "box", size: [4, 4, 4], position: [400, 0, 0] },
    ],
  }, [{ id: "s", title: "s", cues: [
    { title: "a", text: "b", camera: { focus: "part", view: "front" }, actions: [{ move: "far", by: [0, 5, 0] }] },
    { title: "c", text: "d", camera: { focus: "part", view: "front" }, actions: [{ pulse: "part" }] },
  ] }]);
  assert.equal(errorsOf(sc).join(" | "), "");
  const text = P3D.inspect(sc).warnings.map((w) => w.msg).join("\n");
  assert.match(text, /camera focus "part" is \d+% hidden behind "housing"/);
  assert.match(text, /action on "far" happens outside the camera frame/);
  assert.match(text, /camera never changes/);
});

test("a cutaway makes the hidden part visible to the inspection", () => {
  const P3D = engine();
  const sc = scene(P3D, {
    title: "t", objects: [
      { id: "part", type: "box", size: [10, 10, 10], position: [0, 0, 0] },
      { id: "housing", type: "box", size: [30, 30, 30], position: [0, -5, 0], cut: "front" },
    ],
  }, [{ id: "s", title: "s", cues: [{ title: "a", text: "b", camera: { focus: "part", view: "front" }, actions: [{ pulse: "part" }] }] }]);
  assert.equal(P3D.inspect(sc).warnings.filter((w) => /hidden/.test(w.msg)).length, 0);
});

test("the bundled examples and the starter build without errors or warnings", () => {
  for (const dir of [path.join(skill, "examples", "resist-patterning"), path.join(skill, "examples", "injection-molding"), path.join(skill, "assets", "starter")]) {
    const out = execFileSync(process.execPath, [build, dir, "--check"], { encoding: "utf8" });
    assert.match(out, /RESULT: CHECK OK - 0 errors, 0 warning\(s\)/, dir + "\n" + out);
  }
});

test("the build writes one offline page and --extract returns the scene files unchanged", () => {
  const src = path.join(skill, "examples", "injection-molding"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p3d-")), page = path.join(tmp, "out.html");
  execFileSync(process.execPath, [build, src, "-o", page], { encoding: "utf8" });
  const html = fs.readFileSync(page, "utf8");
  assert.ok(!/<script[^>]+\bsrc=|<link[^>]+href=|@import|url\(\s*["']?https?:/i.test(html), "page must not load anything external");
  execFileSync(process.execPath, [build, "--extract", page, path.join(tmp, "back")], { encoding: "utf8" });
  for (const f of fs.readdirSync(src)) assert.equal(fs.readFileSync(path.join(tmp, "back", f), "utf8"), fs.readFileSync(path.join(src, f), "utf8"), f);
});

test("a syntax error stops the build with the file and line", () => {
  const dir = tmpScene({ "00-world.js": 'P3D.world({ title: "x", objects: [ { id: "a", type: "box" size: [1, 1, 1] } ] });' });
  const run = spawnSync(process.execPath, [build, dir], { encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /00-world\.js - JavaScript syntax error/);
  assert.match(run.stdout, /RESULT: FAILED/);
});
