#!/usr/bin/env node
// process-3d build: check a scene, describe what the viewer will see, and write one offline HTML file.
//
//   node build.mjs <scene-folder | scene.js> [-o out.html] [--check] [--quiet] [--ascii stage[:cue[:start|mid|end]]]
//   node build.mjs --extract <file.html> <folder>      recover the scene files from a built page
//
//   --check   validate and report only, write nothing       --quiet   leave out the LAYOUT table
//   --ascii   also print a character picture of a cue (all cues of a stage when no cue number is given)
//
// Needs only Node.js (no packages). Exit code 0 = HTML written, 1 = errors.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const engineDir = path.resolve(here, "../assets/engine");
const args = process.argv.slice(2);
// Report punctuation is kept ASCII so it survives consoles that are not UTF-8 (Windows code pages).
const ASCII = { "—": "-", "–": "-", "›": ">", "→": "->", "·": "|", "×": "x", "…": "...", "≥": ">=", "“": '"', "”": '"' };
const out = (s = "") => process.stdout.write(String(s).replace(/[—–›→·×…≥“”]/g, (c) => ASCII[c]) + "\n");

function usage(code) {
  out("Usage:");
  out("  node build.mjs <scene-folder | scene.js> [-o out.html] [--check] [--quiet] [--ascii stage[:cue[:start|mid|end]]]");
  out("  node build.mjs --extract <file.html> <folder>");
  out("");
  out("Without -o the page is written next to the scene folder: my-topic-scene/ -> my-topic.html");
  out("  --check   validate and report only     --quiet   leave out the LAYOUT table");
  out("  --ascii   also print a character picture of the cues of a stage, or of one cue");
  process.exit(code);
}
if (!args.length || args.includes("-h") || args.includes("--help")) usage(args.length ? 0 : 1);

// ------------------------------------------------------------------ extract
if (args[0] === "--extract") {
  const [, htmlPath, dest] = args;
  if (!htmlPath || !dest) usage(1);
  const html = fs.readFileSync(htmlPath, "utf8");
  const re = /<script data-p3d-file="([^"]+)">P3D\._spec\.file="[^"]*";([\s\S]*?)\n\/\/# sourceURL=[^\n]*\n<\/script>/g;
  let m, n = 0;
  fs.mkdirSync(dest, { recursive: true });
  while ((m = re.exec(html))) {
    const name = path.basename(m[1]);
    fs.writeFileSync(path.join(dest, name), m[2].replace(/<\\\/script/gi, "</script").replace(/<\\!--/g, "<!--"), "utf8");
    out("extracted " + path.join(dest, name));
    n++;
  }
  if (!n) { out("No embedded scene files found in " + htmlPath + " (was it built by this skill?)."); process.exit(1); }
  out("RESULT: OK — " + n + " scene file(s) written to " + path.resolve(dest));
  process.exit(0);
}

// ------------------------------------------------------------------ arguments
let src = null, outPath = null, checkOnly = false, quiet = false;
const asciiReq = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "-o" || a === "--out") outPath = args[++i];
  else if (a === "--check") checkOnly = true;
  else if (a === "--quiet") quiet = true;
  else if (a === "--ascii") asciiReq.push(args[++i] || "");
  else if (a.startsWith("-")) { out("Unknown flag " + a); usage(1); }
  else if (!src) src = a;
  else { out("Unexpected argument " + a); usage(1); }
}
if (!src) usage(1);
src = path.resolve(src);
if (!fs.existsSync(src)) { out("ERROR: scene path not found: " + src); process.exit(1); }
const isDir = fs.statSync(src).isDirectory();
const files = isDir
  ? fs.readdirSync(src).filter((f) => /\.js$/i.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((f) => path.join(src, f))
  : [src];
if (!files.length) { out("ERROR: no .js scene files in " + src); process.exit(1); }
if (!outPath) {
  const base = isDir ? path.basename(src).replace(/[-_.]scene$/i, "") || "walkthrough" : path.basename(src).replace(/(\.scene)?\.js$/i, "");
  outPath = path.join(path.dirname(src), base + ".html");
}
outPath = path.resolve(outPath);

// ------------------------------------------------------------------ load engine + scene into a sandbox
const ctx = vm.createContext({ console, Math, JSON, Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Int32Array, Map, Set, Object, Array, Number, String, Boolean, Date, RegExp, Error, Infinity, NaN, isFinite, isNaN, parseFloat, parseInt });
const engineFiles = fs.readdirSync(engineDir).filter((f) => /^\d\d-.*\.js$/.test(f)).sort();
const engineSrc = {};
for (const f of engineFiles) {
  engineSrc[f] = fs.readFileSync(path.join(engineDir, f), "utf8");
  if (/^[123]\d-/.test(f)) vm.runInContext(engineSrc[f], ctx, { filename: f });
}
const P3D = ctx.P3D;

const errors = [], sceneSrc = [];
let syntaxErrors = 0;
function firstLines(stack, name) {
  // Node prints "file:line", the source line and a caret line before the error message
  const lines = String(stack || "").split("\n"), outLines = [];
  for (const l of lines) { if (/^\s*at /.test(l)) break; outLines.push(l); }
  return outLines.filter((l) => l.trim()).join("\n      ").replace(new RegExp("^" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ":"), "line ");
}
for (const f of files) {
  const name = path.basename(f);
  let code = fs.readFileSync(f, "utf8");
  if (code.charCodeAt(0) === 0xfeff) code = code.slice(1);
  sceneSrc.push({ name, code });
  let script;
  try { script = new vm.Script(code, { filename: name }); }
  catch (e) { syntaxErrors++; errors.push({ where: name, msg: "JavaScript syntax error — " + firstLines(e.stack, name), hint: "Fix the syntax (missing comma, bracket or quote near that line) before anything else." }); continue; }
  try { P3D._spec.file = name; script.runInContext(ctx, { timeout: 5000 }); }
  catch (e) {
    const at = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ":(\\d+)").exec(String(e && e.stack));
    errors.push({ where: name + (at ? ":" + at[1] : ""), msg: "the file threw while running — " + (e && e.message ? e.message : String(e)), hint: "Scene files may only call P3D.world / P3D.stage and plain JavaScript; there is no document or window here." });
  }
}
P3D._spec.file = null;

// ------------------------------------------------------------------ compile for every option combination
const spec = P3D._spec;
const fileOf = {};
if (spec.world && spec.world.__file) fileOf.world = spec.world.__file;
for (const s of spec.stages) if (s && s.id) fileOf['stage "' + s.id + '"'] = s.__file;
const tagFile = (where) => { for (const k in fileOf) if (where.startsWith(k)) return "[" + fileOf[k] + "] " + where; return where; };

let scene = null;
const warnings = [], notes = [], seen = new Set();
function add(list, it, tag) {
  const key = it.where + "|" + it.msg;
  if (seen.has(key)) return;
  seen.add(key);
  list.push({ where: tagFile(it.where) + (tag ? "  (when " + tag + ")" : ""), msg: it.msg, hint: it.hint });
}
// A file that failed to parse leaves holes that would only produce misleading follow-on errors.
// A file that threw while running has usually registered its stage already, so keep checking.
if (!syntaxErrors) {
  scene = P3D.compile(spec);
  for (const it of scene.issues) add(it.level === "error" ? errors : it.level === "warn" ? warnings : notes, it, "");
  const defs = scene.optionDefs || [];
  let combos = [{}];
  for (const d of defs) { const nx = []; for (const c of combos) for (const ch of d.choices) nx.push({ ...c, [d.id]: ch.id }); combos = nx; if (combos.length > 24) break; }
  combos = combos.slice(0, 24).filter((c) => defs.some((d) => c[d.id] !== scene.options[d.id]));
  const alt = [];
  for (const c of combos) {
    const tag = Object.entries(c).map(([k, v]) => k + "=" + v).join(", ");
    const sc = P3D.compile(spec, c);
    for (const it of sc.issues) add(it.level === "error" ? errors : it.level === "warn" ? warnings : notes, it, tag);
    if (sc.ok) alt.push({ sc, tag });
  }
  if (!errors.length) {
    const insp = P3D.inspect(scene);
    for (const it of insp.warnings) add(warnings, it, "");
    for (const it of insp.info) add(notes, it, "");
    scene._insp = insp;
    for (const a of alt.slice(0, 4)) { const i2 = P3D.inspect(a.sc); for (const it of i2.warnings) add(warnings, it, a.tag); }
  }
}

// ------------------------------------------------------------------ print
out("P3D build · " + src);
out("files: " + files.map((f) => path.basename(f)).join(", "));
if (scene && scene.ok) {
  const active = scene.activeStages.map((i) => scene.stages[i]);
  const cues = active.reduce((s, st) => s + st.cues.length, 0), secs = active.reduce((s, st) => s + st.dur, 0);
  out("scene: " + scene.stages.length + " stages · " + cues + " cues · " + scene.stats.nodes + " objects · " + (scene.stats.tris / 1000).toFixed(1) + "k triangles · " + Math.round(secs) + " s of animation" + (scene.optionDefs.length ? " · options: " + scene.optionDefs.map((o) => o.id).join(", ") : ""));
}
function printList(title, tag, list) {
  if (!list.length) return;
  out("");
  out(title);
  list.forEach((it, i) => { out(" " + tag + (i + 1) + "  " + it.where + " — " + it.msg); if (it.hint) out("      → " + it.hint); });
}
printList("ERRORS (must fix; no HTML is written while these remain)", "E", errors);
printList("WARNINGS (things a viewer would not see or could not read — fix them)", "W", warnings);
printList("NOTES (improve if relevant)", "N", notes);

if (scene && scene.ok && !errors.length) {
  if (!quiet) {
    out("");
    out("LAYOUT (bounding boxes at the start · x = right, y = up, z = toward the viewer · full size even where grow is 0)");
    out(P3D.layoutReport(scene));
  }
  out("");
  out("VIEW REPORT (size = share of the view the object spans; seen = share of it not hidden by other objects)");
  out(P3D.report(scene, scene._insp));
  for (const req of asciiReq) {
    const [sid, cn, when] = req.split(":");
    const targets = sid ? scene.stages.filter((s) => s.id === sid) : scene.activeStages.map((i) => scene.stages[i]);
    if (!targets.length) { out("\n(--ascii: no stage \"" + sid + "\")"); continue; }
    for (const st of targets) {
      if (!st.active || !st.cues.length) continue;
      const list = cn ? [Math.max(0, Math.min(st.cues.length - 1, (+cn || 1) - 1))] : st.cues.map((_, i) => i);
      for (const ci of list) { out(""); out(P3D.ascii(scene, st.idx, ci, when || "end")); }
    }
  }
}

if (errors.length) {
  out("");
  out("RESULT: FAILED — " + errors.length + " error(s). Fix them in the scene files and run this build again.");
  process.exit(1);
}
if (checkOnly) {
  out("");
  out("RESULT: CHECK OK — 0 errors, " + warnings.length + " warning(s). (--check: no HTML written)");
  process.exit(0);
}

// ------------------------------------------------------------------ assemble the single HTML file
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (s) => esc(String(s == null ? "" : s).replace(/<[^>]+>/g, ""));
const css = fs.readFileSync(path.join(engineDir, "p3d.css"), "utf8");
const shell = fs.readFileSync(path.join(engineDir, "shell.html"), "utf8");
const engine = engineFiles.map((f) => engineSrc[f]).join("\n");
for (const [label, text, bad] of [["engine", engine, /<\/script/i], ["css", css, /<\/style/i]]) {
  if (bad.test(text)) { out("ERROR: the " + label + " contains a closing tag sequence and cannot be inlined."); process.exit(1); }
}
const sceneHtml = sceneSrc.map(({ name, code }) =>
  '<script data-p3d-file="' + esc(name) + '">P3D._spec.file=' + JSON.stringify(name) + ";" +
  code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--") + "\n//# sourceURL=" + name + "\n</script>").join("\n");
const world = scene.world;
let outline = "<h1>" + plain(world.title) + "</h1>\n<p>" + (scene.lang === "ko" ? "3D 모형을 보려면 JavaScript가 필요합니다. 아래는 해설 텍스트입니다." : "The 3D model needs JavaScript. The narration text follows.") + "</p>\n";
for (const st of scene.stages) {
  if (!st.cues.length) continue;
  outline += "<h2>" + plain(st.title) + "</h2>\n" + (st.summary ? "<p>" + plain(st.summary) + "</p>\n" : "");
  for (const c of st.cues) outline += "<h3>" + plain(c.title) + "</h3>\n<p>" + plain(c.text) + "</p>\n";
}
const fill = { LANG: scene.lang, VERSION: P3D.version, TITLE: plain(world.title || "3D walkthrough"), DESCRIPTION: plain(world.subtitle || world.title || ""), CSS: css, ENGINE: engine, SCENE: sceneHtml, OUTLINE: outline };
let html = shell;
for (const k of ["LANG", "VERSION", "TITLE", "DESCRIPTION", "OUTLINE", "CSS", "ENGINE", "SCENE"]) html = html.split("%%" + k + "%%").join(fill[k]);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, "utf8");
out("");
out("RESULT: OK — wrote " + outPath + " (" + Math.round(Buffer.byteLength(html) / 1024) + " KB, opens offline). 0 errors, " + warnings.length + " warning(s).");
if (warnings.length) out("NEXT: fix the warnings above, then build again.");
else out("NEXT: open the file in a browser if you can; otherwise read the VIEW REPORT once more against your storyboard.");
