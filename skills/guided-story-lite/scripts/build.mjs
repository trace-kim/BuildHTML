#!/usr/bin/env node
// guided-story-lite build. Usage: node build.mjs <name>-src [out.html] [--strict] [--quiet] [--probe key,key]
//
// Joins the engine (../assets/engine) and the topic's files into one offline HTML page, in a fixed order:
//
//   head.html (+ the topic's style.css)  body.html (the topic's PAGE text and about.html)  <script> IIFE:
//   base.js · lite-content-pre · data.js? · page.js · ch-*.js · lite-content-post · prep.js · draw.js? ·
//   labels.js? · kit.js · lite-scene-pre · scene-*.js · lite-scene-post · rig.js · story.js  </script> three.js
//
// ch-*.js and scene-*.js are joined in number order (ch-2 before ch-10). Then it syntax-checks the script
// (an error is reported at its file and line), evaluates the content with prep.js to check it against the
// scene (anchors, directors, views, emphasis sets, close-ups, value sets, sources), lints the Korean text,
// runs the scene in Node with three.js and no browser (scripts/runtime.mjs: every beat is played; errors
// are reported at their file and line), writes the text-only version, and inlines three.js r149
// (SHA-256 checked).
//
// Problems stop the build and leave the last good page in place. Warnings do not, unless --strict.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { runtimeCheck } from './runtime.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const ENGINE = join(here, '..', 'assets', 'engine');
const THREE_PATH = join(here, '..', 'assets', 'vendor', 'three.min.js');
const EXPECTED = '8a5f7249903b54d30f79f708699d2fed2d6a1d0741a4cd41377d1f01bb5a2271'; // three@0.149.0/build/three.min.js
const MARK = '/*@@THREE_JS@@*/';
const STATIC = '<!--@@STATIC@@-->';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const quiet = args.includes('--quiet');
// --probe a,b: print the model's eased values E.a, E.b at 0.6, 2.5 and 6 s of every beat (no browser needed)
const pi = args.indexOf('--probe');
const probe = pi >= 0 && args[pi + 1] ? args[pi + 1].split(',').map((k) => k.trim()).filter(Boolean) : [];
const [srcArg, outArg] = args.filter((a, i) => !a.startsWith('--') && !(pi >= 0 && i === pi + 1));
if (!srcArg) {
  console.error('usage: node build.mjs <name>-src [out.html] [--strict] [--quiet] [--probe key,key]');
  process.exit(2);
}
const SRC = resolve(srcArg);
if (!existsSync(SRC)) { console.error('no such folder: ' + SRC + '\n(start one with: node ' + join(here, 'new.mjs').replace(/\\/g, '/') + ' <name>-src)'); process.exit(2); }
const outPath = resolve(outArg || join(SRC, '..', basename(SRC).replace(/-src$/, '') + '.html'));
const fail = (msg) => { console.error('BUILD FAILED, ' + msg + '\n(the page was not written; fix this and build again)'); process.exit(1); };
const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const topic = (f) => join(SRC, f);
const has = (f) => existsSync(topic(f));
const eng = (f) => read(join(ENGINE, f));

// ---------- the topic's files ----------
// ch-1.js, ch-2.js … and scene-1.js, scene-2.js … in number order (so ch-10 comes after ch-9)
const byNumber = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const files = readdirSync(SRC);
const chFiles = files.filter((f) => /^ch-?\d+[a-z]?\.js$/.test(f)).sort(byNumber);
const sceneFiles = files.filter((f) => /^scene-?\d+[a-z]?\.js$/.test(f)).sort(byNumber);
const missingFiles = ['page.js'].filter((f) => !has(f));
if (!chFiles.length) missingFiles.push('ch-1.js');
if (!sceneFiles.length) missingFiles.push('scene-1.js');
if (missingFiles.length) fail('missing files in ' + SRC + ': ' + missingFiles.join(', ') + '\n(start a topic with: node ' + join(here, 'new.mjs').replace(/\\/g, '/') + ' <name>-src)');
const strays = files.filter((f) => /\.js$/.test(f) && !chFiles.includes(f) && !sceneFiles.includes(f) && !['page.js', 'data.js', 'draw.js', 'labels.js'].includes(f));
const opt = (f) => (has(f) ? [f] : []);

// A name the topic defines (const/let/var/function at any depth: the check is only "did the topic write it").
const defines = (srcs, name) => srcs.some((s) => new RegExp('(?:^|[\\s;])(?:const|let|var|function)\\s+' + name + '\\b').test(s));

// ---------- assemble the script ----------
// Each piece: [label, text]. Labels map script lines back to files for syntax errors.
const pieces = [];
const add = (label, text) => pieces.push([label, text.endsWith('\n') ? text : text + '\n']);
const contentFiles = [...opt('data.js'), 'page.js', ...chFiles];
const drawFiles = [...opt('draw.js'), ...opt('labels.js')];
const sceneTopic = [...sceneFiles];
const T = {};
[...contentFiles, ...drawFiles, ...sceneTopic].forEach((f) => { T[f] = read(topic(f)); });
const allTopic = Object.values(T);

// the registries are the engine's: a topic adds to them, it never declares them
const REGISTRY = {
  content: ['SOURCES', 'LOOPS', 'CHAPTERS', 'DEEP', 'PARTS', 'LOOP_REST'],
  scene: ['DEF', 'S', 'E', 'DIRECT', 'APPLY', 'RATE', 'VIEWS', 'MARK', 'EMPH', 'DIMG', 'DIM', 'grpK', 'setK', 'resetS', 'apply']
};
{
  const bad = [];
  contentFiles.forEach((f) => REGISTRY.content.forEach((n) => { if (defines([T[f]], n)) bad.push(f + ' declares ' + n); }));
  sceneTopic.forEach((f) => REGISTRY.scene.concat(REGISTRY.content).forEach((n) => { if (defines([T[f]], n)) bad.push(f + ' declares ' + n); }));
  if (bad.length) fail(bad.join('; ') + '.\nThese are the engine\'s registries: add to them instead (CHAPTERS.push({...}), SOURCES.key = [...], Object.assign(DEF, {...}), DIRECT.id = (ph, st) => {...}, VIEWS.id = [...]). See reference.md.');
}
const drawDefaults = [
  ['DRAW', 'const DRAW = {};'],
  ['DATA', 'const DATA = {};']
].filter(([n]) => !defines(drawFiles.map((f) => T[f]), n)).map(([, s]) => s);

add('engine/base.js', eng('base.js'));
add('engine/lite-content-pre.js', eng('lite-content-pre.js'));
contentFiles.forEach((f) => add(f, T[f]));
add('engine/lite-content-post.js', eng('lite-content-post.js'));
add('engine/prep.js', eng('prep.js'));
drawFiles.forEach((f) => add(f, T[f]));
if (drawDefaults.length) add('(defaults)', '  ' + drawDefaults.join('\n  '));
add('engine/kit.js', eng('kit.js'));
add('engine/lite-scene-pre.js', eng('lite-scene-pre.js'));
sceneTopic.forEach((f) => add(f, T[f]));
add('engine/lite-scene-post.js', eng('lite-scene-post.js'));
add('engine/rig.js', eng('rig.js'));
add('engine/story.js', eng('story.js'));

let body = eng('body.html');
const scriptOpen = body.slice(body.lastIndexOf('<script>'));
const preScript = body.slice(0, body.lastIndexOf('<script>'));
const script = scriptOpen.replace(/^<script>\n?/, '') + pieces.map((p) => p[1]).join('');

// syntax check, with the error mapped to the file it is in
const openLines = scriptOpen.replace(/^<script>\n?/, '').split('\n').length - 1;
const lineToFile = (line) => {
  let at = openLines + 1;
  for (const [label, text] of pieces) {
    const n = text.split('\n').length - 1;
    if (line < at + n) return label + ':' + (line - at + 1);
    at += n;
  }
  return 'end of script';
};
try {
  new vm.Script(script, { filename: 'page-script.js' });
} catch (err) {
  const m = /page-script\.js:(\d+)/.exec(err.stack || '');
  const at = m ? lineToFile(Number(m[1])) : '?';
  const hint = /has already been declared/.test(err.message)
    ? (/^scene/.test(at) ? '\nEvery scene-N.js is one block { … } so that its names stay inside it; a name two stations share must be declared in only one, or renamed.' : '\nTwo files declare the same top-level name: rename one (prefix it with the chapter id).')
    : '';
  fail('syntax error in ' + at + ': ' + err.message + hint);
}

// ---------- evaluate the content ----------
let C;
try {
  const contentSrc = [eng('lite-content-pre.js'), ...contentFiles.map((f) => T[f]), eng('lite-content-post.js'), eng('prep.js')].join('\n');
  C = vm.runInNewContext('(function () {' + contentSrc +
    '\nreturn { PAGE, CHAPTERS, DEEP, PARTS, SOURCES, LOOPS, LV, LEVELS, LEVEL_NAMES, LEVEL_HINTS, atLv, pickLv };})()', {}, { filename: 'content' });
} catch (err) {
  fail('the content does not run on its own (page.js and ch-*.js are plain data: no THREE, no V(), no scene names): ' + err.message);
}
const { PAGE, CHAPTERS, DEEP, PARTS, SOURCES, LV, LEVELS, LEVEL_NAMES } = C;
const STEPS = CHAPTERS.concat(DEEP);

// ---------- names the scene and the close-ups define ----------
const sceneSrc = sceneTopic.map((f) => T[f]).join('\n');
const drawSrc = drawFiles.map((f) => T[f]).join('\n');
// the top-level keys of an object literal `const NAME = {` (strings and comments skipped)
const keysOf = (src, name, opener) => {
  const m = (opener || new RegExp('const ' + name + '\\s*=\\s*\\{')).exec(src);
  if (!m) return null;
  const keys = new Set();
  let depth = 0;
  let expectKey = false;
  for (let i = m.index + m[0].length - 1; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (c === '\'' || c === '"' || c === '`') {
      const start = i;
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
      if (depth === 1 && expectKey) {
        const after = src.slice(i + 1).match(/^\s*:/);
        if (after) keys.add(src.slice(start + 1, i));
        expectKey = false;
      }
      continue;
    }
    if (c === '{' || c === '[' || c === '(') { depth++; if (depth === 1) expectKey = true; continue; }
    if (c === '}' || c === ']' || c === ')') { depth--; if (depth === 0) return keys; continue; }
    if (depth === 1 && c === ',') { expectKey = true; continue; }
    if (depth === 1 && expectKey && /[A-Za-z_$]/.test(c)) {
      const w = /^([A-Za-z_$][\w$]*)\s*(:|\()/.exec(src.slice(i));
      if (w) keys.add(w[1]);
      expectKey = false;
    } else if (depth === 1 && expectKey && !/\s/.test(c)) expectKey = false;
  }
  return keys;
};
// Registry keys a file adds: NAME.key = …, NAME['key'] = …, and Object.assign(NAME, { key: … }) (every one
// in the file); for DRAW and DATA also the literal const NAME = { … }. Returns [key, file] pairs.
const added = (f, name) => {
  const src = T[f];
  const out = [];
  const re = new RegExp('\\b' + name + '(?:\\.([A-Za-z_$][\\w$]*)|\\[\\s*[\'"]([^\'"]+)[\'"]\\s*\\])\\s*=(?!=)', 'g');
  for (const m of src.matchAll(re)) out.push(m[1] || m[2]);
  const opener = new RegExp('Object\\.assign\\(\\s*' + name + '\\s*,\\s*\\{', 'g');
  for (const m of src.matchAll(opener)) {
    const ks = keysOf(src.slice(m.index), name, new RegExp('Object\\.assign\\(\\s*' + name + '\\s*,\\s*\\{'));
    if (ks) ks.forEach((k) => out.push(k));
  }
  const lit = keysOf(src, name);
  if (lit) lit.forEach((k) => out.push(k));
  return out.map((k) => [k, f]);
};
const reg = (fs, name) => fs.flatMap((f) => added(f, name));
const keySet = (pairs) => new Set(pairs.map((p) => p[0]));
// the same key added by two files: the later one silently replaces the earlier
const clash = (pairs, what, why) => {
  const first = new Map();
  pairs.forEach(([k, f]) => {
    if (!first.has(k)) first.set(k, f);
    else if (first.get(k) !== f) problemsEarly.push(what + ' "' + k + '" is set in ' + first.get(k) + ' and again in ' + f + ' (' + why + ')');
  });
};
const problemsEarly = [];
const defPairs = reg(sceneTopic, 'DEF').filter(([k]) => k !== 'emph');
clash(defPairs, 'state value', 'prefix state values with the station\'s id: brakePull, not pull');
const dirPairs = reg(sceneTopic, 'DIRECT');
clash(dirPairs, 'director', 'one director per chapter, in its own station file');
const viewPairs = reg(sceneTopic, 'VIEWS');
clash(viewPairs, 'view', 'name extra views after their station: brakePad, not pad');
const DIRS = keySet(dirPairs);
const VIEWS = keySet(viewPairs);
VIEWS.add('all');
const EMPH = keySet(reg(sceneTopic, 'EMPH'));
// a chapter without an emphasis set of its own keeps the material group named after its id bright
CHAPTERS.forEach((c) => EMPH.add(c.id));
const DRAW = keySet(reg(drawFiles, 'DRAW'));
const DATA = keySet(reg(drawFiles, 'DATA'));
// anchors: anc('name', …), ancFn('name', …), ancEach('stem', n, …) and names built as 'stem' + i
const ANCHORS = new Set();
const STEMS = [];
const numOf = (tok) => {
  if (/^\d+$/.test(tok)) return Number(tok);
  const m = new RegExp('const ' + tok.replace(/[^\w$]/g, '') + '\\s*=\\s*(\\d+)\\s*;').exec(sceneSrc);
  return m ? Number(m[1]) : null;
};
// The first argument of every anc( / ancFn( call: string pieces are taken as written, anything else (a counter,
// an index) as a run of letters and digits. 'tile' + k, 'v' + c + '_' + l and 'v' + c + 'q' all make patterns.
for (const m of sceneSrc.matchAll(/\banc(?:Fn)?\(\s*/g)) {
  let i = m.index + m[0].length;
  let depth = 0;
  let quote = null;
  let arg = '';
  for (; i < sceneSrc.length; i++) {
    const ch = sceneSrc[i];
    if (quote) { arg += ch; if (ch === '\\') { arg += sceneSrc[++i]; } else if (ch === quote) quote = null; continue; }
    if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; arg += ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    if (ch === ')' || ch === ']' || ch === '}') { if (depth === 0) break; depth--; }
    if (ch === ',' && depth === 0) break;
    arg += ch;
  }
  const parts = [];
  let cur = '';
  depth = 0;
  quote = null;
  for (const ch of arg) {
    if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
    if (ch === '\'' || ch === '"') { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === '+' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  parts.push(cur.trim());
  const lit = (x) => /^'[^']*'$/.test(x) || /^"[^"]*"$/.test(x);
  if (!parts.length || !parts.some(lit)) continue;
  if (parts.every(lit)) { ANCHORS.add(parts.map((x) => x.slice(1, -1)).join('')); continue; }
  STEMS.push(new RegExp('^' + parts.map((x) => (lit(x) ? x.slice(1, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '[A-Za-z0-9]+')).join('') + '$'));
}
for (const m of sceneSrc.matchAll(/\bancEach\(\s*'([\w-]+)'\s*,\s*([\w$.]+)/g)) {
  const n = numOf(m[2]);
  if (n != null) for (let i = 0; i < n; i++) ANCHORS.add(m[1] + i);
  else STEMS.push(new RegExp('^' + m[1] + '\\d+$'));
}
const anchorOk = (k) => ANCHORS.has(k) || STEMS.some((re) => re.test(k));
// anchors written as a key in the scene (an object of anchors fed to anc in a loop): accept 'key' passed to
// anc through a variable only if the topic lists them in ANCHOR_NAMES = [...]
const listed = /const ANCHOR_NAMES\s*=\s*\[([^\]]*)\]/.exec(sceneSrc);
if (listed) listed[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')).filter(Boolean).forEach((k) => ANCHORS.add(k));

// anchors with a literal name set in two files: the later one moves the first one's notes
{
  const pairs = [];
  sceneTopic.forEach((f) => { for (const m of T[f].matchAll(/\banc(?:Fn)?\(\s*'([\w-]+)'\s*,/g)) pairs.push([m[1], f]); });
  clash(pairs, 'anchor', 'name anchors after their station: brakePad, not pad');
}

const problems = problemsEarly.slice();
const warnings = [];
const P = (s) => problems.push(s);
const W = (s) => warnings.push(s);
const plain = (t) => String(t || '').replace(/\*\*|==/g, '');

// ---------- the page ----------
['title', 'h1', 'intro'].forEach((k) => { if (!PAGE[k]) P('PAGE.' + k + ' is missing (page.js)'); });
if (!Array.isArray(PAGE.levels) || !PAGE.levels.length || PAGE.levels.some((L) => [1, 2, 3].indexOf(L) < 0)) P('PAGE.levels must list depth levels from 1, 2, 3 (a lite page leaves it out: [2])');
if (PAGE.startLevel != null && LEVELS.indexOf(PAGE.startLevel) < 0) P('PAGE.startLevel ' + PAGE.startLevel + ' is not one of PAGE.levels');
if (strays.length) W('files the build does not use: ' + strays.join(', ') + ' (a lite topic has page.js, ch-N.js, scene-N.js and optionally draw.js; delete these or move their code there)');
CHAPTERS.forEach((c) => { if (c.dir === c.id && !DIRS.has(c.id)) W('chapter ' + c.id + ': no DIRECT.' + c.id + ' in any scene file, so its model never moves (give each beat a phase: reference.md, "Directors")'); });
CHAPTERS.forEach((c) => { if (c.view === c.id && !VIEWS.has(c.id)) P('chapter ' + c.id + ': no VIEWS.' + c.id + ' in any scene file (its station\'s camera view)'); });

// ---------- every step ----------
const ids = new Set();
const usedPics = new Set();
const usedData = new Set();
const usedViews = new Set(['all']);
const offered = new Map();
const lvOk = (lv) => lv == null || (typeof lv === 'string' && /^[123]+$/.test(lv) && [...lv].every((c) => LEVELS.indexOf(Number(c)) >= 0));
STEPS.forEach((s) => {
  const dive = DEEP.includes(s);
  const what = (dive ? 'deep dive ' : 'chapter ') + s.id;
  if (!s.id || !/^[A-Za-z][A-Za-z0-9]*$/.test(s.id) || /^lv\d/.test(s.id)) P(what + ': ids are letters and digits, starting with a letter, not lv<n> (they make the #id.beat links)');
  if (ids.has(s.id)) P('duplicate step id ' + s.id);
  ids.add(s.id);
  if (!dive && s.lv != null) P(what + ': a chapter is at every level (put lv on its beats instead)');
  if (!lvOk(s.lv)) P(what + ': lv "' + s.lv + '" must list levels of PAGE.levels, e.g. "23"');
  if (!s.name || !s.brief) P(what + ': needs a name and a brief');
  if (!s.short) P(what + ': needs a short name (strip, buttons)');
  if (dive && !s.label) P(what + ': a deep dive needs a label (what its button says)');
  if (!dive && !s.group) P(what + ': needs a group');
  if (!dive && !Array.isArray(s.src)) P(what + ': src must list source keys ([] when the text needs none)');
  (s.src || []).forEach((k) => { if (!SOURCES[k]) P(what + ': unknown source ' + k); });
  if (!dive && s.io != null && !(Array.isArray(s.io) && s.io.length === 2 && s.io[0] && s.io[1])) P(what + ': io must be [what goes in, what comes out] or left out');
  if (s.methods && !s.methods.every((m) => Array.isArray(m) && m.length === 2 && m[0] && m[1])) P(what + ': methods must be [what is chosen, the choices] pairs');
  if (s.brief && typeof s.brief === 'object') Object.keys(s.brief).forEach((k) => { if (!/^[123]$/.test(k)) P(what + ': brief keys must be levels 1, 2, 3'); });
  (s.terms || []).forEach((t) => {
    if (!Array.isArray(t) || !t[0] || !t[1]) P(what + ': a term is [name, meaning, levels?]');
    else if (t[2] != null && !lvOk(t[2])) P(what + ': term ' + t[0] + ': levels "' + t[2] + '"');
  });
  if (!s.beats || !s.beats.length) { P(what + ': no beats'); return; }
  s.beats.forEach((b, i) => {
    // beats are named id.n, n counting from 1 over the step's whole beats list (every level)
    const where = s.id + '.' + (i + 1);
    if (!lvOk(b.lv)) P(where + ': lv "' + b.lv + '" must list levels of PAGE.levels');
    if (b.deep) {
      if (dive) P(where + ': a deep dive cannot offer another one');
      else if (!DEEP.some((d) => d.id === b.deep)) P(where + ': unknown deep dive ' + b.deep);
      else if (offered.has(b.deep)) P(where + ': deep dive ' + b.deep + ' is already offered by ' + offered.get(b.deep));
      else offered.set(b.deep, where);
    }
    if (!b.t) P(where + ': no text');
    else {
      const marks = b.t.split('==').length - 1;
      if (marks % 2 || marks > 2) P(where + ': ' + (marks % 2 ? 'unclosed ==' : 'more than one ==key phrase=='));
      if ((b.t.split('**').length - 1) % 2) P(where + ': unclosed **');
    }
    const dir = b.dir || s.dir;
    const view = b.view || s.view;
    const emph = b.emph || s.emph;
    if (!b.at) P(where + ': no anchor (at)');
    else if (!anchorOk(b.at)) P(where + ': unknown anchor ' + b.at);
    if (b.lead && !anchorOk(b.lead)) P(where + ': unknown lead anchor ' + b.lead);
    (b.look || []).forEach((l) => {
      if (!Array.isArray(l) || l.length < 3) P(where + ': a look entry is [text, anchor, sides, class?, from?, to?]');
      else if (!anchorOk(l[1])) P(where + ': a name is pinned to an unknown anchor ' + l[1]);
    });
    if (!DIRS.has(dir) && dir !== s.id) P(where + ': unknown director ' + dir);
    if (!VIEWS.has(view)) { if (view !== s.view || view !== s.id) P(where + ': unknown view ' + view); }
    else usedViews.add(view);
    if (emph && emph !== 'all' && !EMPH.has(emph)) P(where + ': unknown emphasis set ' + emph);
    if (b.side && !/^[nsew]$/.test(b.side)) P(where + ': side must be n, s, e or w');
    if (b.pic) { usedPics.add(b.pic); if (!DRAW.has(b.pic)) P(where + ': unknown close-up ' + b.pic); }
    if (b.data) { usedData.add(b.data); if (!DATA.has(b.data)) P(where + ': unknown value set ' + b.data); }
  });
});
DEEP.forEach((d) => {
  if (!offered.has(d.id)) { P('deep dive ' + d.id + ' is not offered by any beat'); return; }
  // 개요 has no deep dives; a dive without lv is at every level, so a page with 개요 needs lv on its dives
  if (LEVELS.indexOf(1) >= 0 && C.atLv(d, 1)) P('deep dive ' + d.id + ' is at 개요 (lv ' + (d.lv ? '"' + d.lv + '"' : 'missing') + '): give it lv "23" or "3"');
  // a dive is shown only where the beat that offers it is
  const parent = CHAPTERS.find((c) => c.id === d.parent);
  const from = parent ? parent.beats[d.from] : null;
  LEVELS.forEach((L) => { if (L > 1 && C.atLv(d, L) && from && !C.atLv(from, L)) W('deep dive ' + d.id + ' is at level ' + L + ' but the beat that offers it (' + offered.get(d.id) + ') is not, so it does not show there'); });
});
// one chapter per clickable place, and every place a chapter
const places = new Map();
// (a chapter about the whole model, such as an opening or a recap, has no place: place: null)
CHAPTERS.forEach((s) => {
  if (!s.place) return;
  if (places.has(s.place)) P('chapters ' + places.get(s.place) + ' and ' + s.id + ' describe the same place ' + s.place + ' (one chapter per clickable part)');
  places.set(s.place, s.id);
});
PARTS.forEach((r) => {
  if (!Array.isArray(r) || r.length !== 4) { P('PARTS entries are [place, marker label, aria name, chapter id]'); return; }
  const ch = CHAPTERS.find((s) => s.id === r[3]);
  if (!ch) P('PARTS: place ' + r[0] + ' opens an unknown chapter ' + r[3]);
  else if (ch.place !== r[0]) P('PARTS: place ' + r[0] + ' opens ' + r[3] + ', whose place is ' + ch.place);
});
DRAW.forEach((k) => { if (!usedPics.has(k)) W('close-up ' + k + ' is not used by any beat (remove it, or give it to the beat it was drawn for)'); });
DATA.forEach((k) => { if (!usedData.has(k)) W('value set ' + k + ' is not used by any beat'); });
VIEWS.forEach((k) => { if (!usedViews.has(k)) W('view ' + k + ' is not used by any beat'); });
Object.keys(SOURCES).forEach((k) => { if (!STEPS.some((s) => (s.src || []).includes(k))) W('source ' + k + ' is not cited by any chapter or deep dive (src)'); });

// ---------- every level ----------
const L1 = LEVELS.indexOf(1) >= 0;
LEVELS.forEach((L) => {
  const lv = LV[L];
  const name = L + ' ' + LEVEL_NAMES[L];
  lv.CH.forEach((c) => { if (!c.beats.length) P('level ' + name + ': chapter ' + c.id + ' has no beat at this level (every chapter needs one at every level)'); });
  if (L === 1 && lv.dives) P('level ' + name + ': deep dives ' + lv.DP.map((d) => d.id).join(', ') + ' are at 개요 (개요 has none: give them lv "23" or "3")');
  // size guides
  const per = lv.CH.map((c) => c.beats.length);
  if (L === 1 && per.some((n) => n > 3)) W('level ' + name + ': chapters ' + lv.CH.filter((c) => c.beats.length > 3).map((c) => c.id).join(', ') + ' have more than 3 beats (개요 keeps one or two per chapter, three at most)');
  if (L === 2 && per.some((n) => n > 8)) W('level ' + name + ': chapters ' + lv.CH.filter((c) => c.beats.length > 8).map((c) => c.id).join(', ') + ' have more than 8 beats (split the chapter, or move detail to a deep dive)');
  lv.DP.forEach((d) => { if (d.beats.length > 8) W('level ' + name + ': deep dive ' + d.id + ' has ' + d.beats.length + ' beats (more than 8 reads as a chapter)'); });
  // two beats in a row that put the same picture on the screen (same anchor, view, director phase, emphasis,
  // close-up, names and values): the sentence changed and nothing else did
  lv.same = [];
  const sig = (st, b) => JSON.stringify([b.at, b.view || st.view, b.dir || st.dir, b.ph != null ? b.ph : st.ph, b.emph || st.emph, b.pic || null, b.pb || null, b.data || null, (b.look || []).map((l) => l[0] + l[1])]);
  lv.CH.concat(lv.DP).forEach((st) => st.beats.forEach((b, k) => { if (k && sig(st, b) === sig(st, st.beats[k - 1])) lv.same.push(st.id + '.' + (k + 1)); }));
  // the card's brief does not repeat the first beat
  lv.CH.forEach((c) => {
    if (!c.beats.length) return;
    const sim = bigramSim(plain(c.brief), plain(c.beats[0].t));
    if (sim > 0.5) W('level ' + name + ': ' + c.id + ': the brief repeats beat 1 (' + Math.round(sim * 100) + '% alike); the card says what the chapter is about, the beats explain it');
  });
});
if (L1 && LEVELS.length > 1) {
  const ov = LV[1].CH.reduce((n, c) => n + c.beats.filter((b) => !b.lv).length, 0);
  if (ov > LV[1].beats / 2) W('개요: ' + ov + ' of its ' + LV[1].beats + ' beats have no lv and so are also in 핵심/상세; 개요 beats are usually written for 개요 (lv "1")');
}
function bigramSim(a, b) {
  const grams = (s) => { const g = new Set(); const x = s.replace(/\s+/g, ''); for (let i = 0; i < x.length - 1; i++) g.add(x.slice(i, i + 2)); return g; };
  const A = grams(a);
  const B = grams(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  A.forEach((g) => { if (B.has(g)) n++; });
  return n / Math.min(A.size, B.size);
}

// ---------- Korean lint ----------
// Hard rules (problems): narrator phrases, hype, second person, exclamations. Style guides (warnings):
// the rest. Each names the beat. See references/korean.md for why and what to write instead.
const LINT = [
  [/(알아보|살펴보|따라가 보|짚어 보|정리해 보)(겠습니다|겠습니다\.|ㅂ시다|봅시다|볼까요)/, 'P', 'narrator phrase (설명을 예고하지 말고 바로 설명합니다)'],
  [/(볼까요|할까요|일까요|될까요|있을까요)\?/, 'P', 'a question to the reader (질문 대신 답을 씁니다)'],
  [/(해 봅시다|봅시다|합시다)/, 'P', 'narrator phrase (~봅시다)'],
  [/(놀랍게도|흥미롭게도|재미있게도|쉽게 말해|간단히 말해|한마디로 말하면|다시 말해|요컨대)/, 'P', 'filler or hype (내용 없는 안내·강조)'],
  [/(혁신적|획기적|마법|비밀은|핵심은 바로|바로 이것|게임 체인저|극대화)/, 'P', 'hype word'],
  [/여러분/, 'P', 'second person (여러분)'],
  [/!/, 'P', 'exclamation mark'],
  [/—/, 'W', 'em dash (한국어 문장에서는 쉼표나 괄호, 또는 문장을 나눕니다)'],
  [/…|\.\.\./, 'W', 'ellipsis'],
  [/(이라고|라고) 할 수 있습니다/, 'W', '~라고 할 수 있습니다 (단정할 수 있으면 단정합니다)'],
  [/(것이 중요합니다|매우 중요한|아주 중요한|중요한 역할을)/, 'W', '"중요" without saying why (무엇이 어떻게 달라지는지 씁니다)'],
  [/에 대한 [^\s,.]+의 |의 [^\s,.]+에 대한 /, 'W', 'noun chain (~에 대한 ~의): 동사로 풉니다'],
  [/를 통해|을 통해/, 'W', '~을 통해 (주어와 동사로 씁니다: "A가 B를 …합니다")'],
  [/^(이번에는|여기서는|이 단계에서는|이 장에서는|먼저 살펴|다음으로는)/, 'W', 'narrator opening (주어로 시작합니다)'],
  [/(되어집니다|되어진|되어지는)/, 'W', 'double passive (되어지다 → 되다)'],
  [/(진정한|진짜 의미|본질적으로|궁극적으로)/, 'W', 'grand word without content']
];
const sentences = (t) => plain(t).split(/(?<=[.?!])\s+/).filter((x) => x.trim());
const lintText = (where, text, isBeat) => {
  if (!text) return;
  const t = plain(text);
  sentences(t).forEach((s) => {
    LINT.forEach(([re, kind, why]) => {
      if (re.test(s.trim())) (kind === 'P' ? P : W)(where + ': ' + why + ' — "' + s.trim().slice(0, 60) + '"');
    });
    if (s.length > 120 && isBeat !== 'more') W(where + ': a sentence of ' + s.length + ' characters (나눕니다)');
  });
  if (isBeat === true) {
    const n = sentences(t).length;
    if (n > 2) W(where + ': ' + n + ' sentences (a beat holds one or two)');
    if (t.length > 150) W(where + ': ' + t.length + ' characters (a beat is read beside the model: up to ~150)');
  }
};
STEPS.forEach((s) => {
  const briefs = typeof s.brief === 'object' ? Object.values(s.brief) : [s.brief];
  briefs.forEach((b) => lintText(s.id + ' brief', b, false));
  lintText(s.id + ' note', s.note, false);
  (Array.isArray(s.more) ? s.more : [s.more]).forEach((m) => lintText(s.id + ' more', m && typeof m === 'object' ? m.t : m, 'more'));
  s.beats.forEach((b, i) => lintText(s.id + '.' + (i + 1), b.t, true));
});
['intro', 'staticIntro'].forEach((k) => lintText('PAGE.' + k, PAGE[k], false));
{
  // a sentence ending in 것입니다 is fine; a page where one beat in six ends that way has a habit
  const all = STEPS.flatMap((st) => st.beats.map((b) => plain(b.t)));
  const n = all.filter((t) => /것입니다\.?$/.test(t.trim())).length;
  if (all.length >= 12 && n / all.length > 0.16) W(n + ' of ' + all.length + ' beats end in "것입니다": say what the subject does (…합니다, …입니다) instead of wrapping it (…하는 것입니다)');
}
const aboutHtml = has('about.html') ? read(topic('about.html')) : '';
if (!aboutHtml) W('about.html is missing: the 근거와 한계 dialog then lists only the sources (say what is simplified, enlarged, or invented)');
aboutHtml.replace(/<[^>]+>/g, '\n').split('\n').map((x) => x.trim()).filter(Boolean).forEach((x, i) => lintText('about.html', x, false));
// one Korean word per thing: the same term must not be introduced under two definitions
const termDefs = new Map();
STEPS.forEach((s) => (s.terms || []).forEach((t) => {
  // (the same meaning worded for its chapter is fine: only definitions that really differ are reported)
  if (termDefs.has(t[0]) && termDefs.get(t[0]) !== t[1] && bigramSim(termDefs.get(t[0]), t[1]) < 0.7) W('term ' + t[0] + ' has two different definitions (the second in ' + s.id + ')');
  termDefs.set(t[0], t[1]);
}));

// ---------- words the brief rules out ----------
// Technical terms are written as the field writes them: in English unless Korean is common (references/korean.md,
// 용어). notes.md lists the coined or translated forms the page must not use, on one line:
//   - 쓰지 않는 말: 빈틈 (space), 봉우리 (peak), 바닥 신호 (dark signal)
// None may be left anywhere a reader sees text: every string of the topic's script files (beats, briefs, 3D
// names, canvas figures, instrument screens, aria labels) and about.html. Comments are skipped.
{
  const brief = has('notes.md') ? read(topic('notes.md')) : '';
  const lines = brief.split('\n');
  const KEY = /^\s*(?:[-*]\s*)?쓰지 않는 말\s*[:：]/;
  const at = lines.findIndex((l) => KEY.test(l));
  let val = at < 0 ? '' : lines[at].replace(KEY, '');
  if (at >= 0) {
    // a list item wrapped onto the next lines (indented deeper, not a new item)
    const ind = lines[at].search(/\S/);
    for (let i = at + 1; i < lines.length && lines[i].trim() && lines[i].search(/\S/) > ind && !/^\s*[-*]\s/.test(lines[i]); i++) val += ' ' + lines[i].trim();
  }
  // a line still holding the scaffold's <placeholder> is next.mjs's to report
  const words = /</.test(val) ? [] : val.replace(/\([^)]*\)|（[^）]*）/g, ' ').split(/[,，、·;]/)
    .map((w) => w.replace(/[`'"‘’“”*]/g, '').trim()).filter((w) => w && !/^(없음|none|n\/a|-)$/i.test(w));
  // code comments become spaces, so offsets and line numbers stay those of the file
  const uncomment = (s) => {
    let out = '';
    let q = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) {
        out += c;
        if (c === '\\') { out += s[i + 1] || ''; i++; } else if (c === q) q = null;
        continue;
      }
      if (c === '/' && (s[i + 1] === '/' || s[i + 1] === '*')) {
        const line = s[i + 1] === '/';
        const stop = line ? s.indexOf('\n', i) : s.indexOf('*/', i + 2);
        const end = stop < 0 ? s.length : line ? stop : stop + 2;
        out += s.slice(i, end).replace(/[^\n]/g, ' ');
        i = end - 1;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') q = c;
      out += c;
    }
    return out;
  };
  const texts = Object.keys(T).map((f) => [f, uncomment(T[f])]);
  if (aboutHtml) texts.push(['about.html', aboutHtml.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '))]);
  const KO = /[가-힣]/;
  words.forEach((w) => {
    if (w.replace(/\s+/g, '').length < 2) { W('notes.md, 쓰지 않는 말: "' + w + '" is one letter, part of too many words to check: reword the line or check it by reading'); return; }
    const body = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');
    const re = new RegExp((KO.test(w[0]) ? '(?<![가-힣])' : '(?<![A-Za-z])') + body + (KO.test(w[w.length - 1]) ? '' : '(?![A-Za-z])'), KO.test(w) ? 'g' : 'gi');
    const hits = [];
    texts.forEach(([f, s]) => {
      let m;
      while ((m = re.exec(s))) {
        const ln = s.slice(0, m.index).split('\n').length;
        hits.push(f + ':' + ln + ' "' + s.split('\n')[ln - 1].trim().slice(0, 50) + '"');
      }
    });
    if (hits.length) P('term "' + w + '" is on the 쓰지 않는 말 line of notes.md but a reader still sees it (' + hits.length + '×): ' + hits.slice(0, 4).join(', ') + (hits.length > 4 ? ' …' : '') + '. Write the term notes.md chose (korean.md, 용어)');
  });
}

// ---------- text lost in writing ----------
// A file written through a shell that does not write UTF-8 (Windows PowerShell 5.1 piping text into a program,
// for one) turns every character it cannot encode into "?": the Korean is gone, and so are ×, µ, ², —. It
// cannot be converted back, only written again.
const HANGUL = /[가-힣]/;
const LOST = /�|\?\?|\s\?\s|\?(?=[^\s)\]}"'」』.,:;!?|])/;
const lostIn = (where, text) => {
  if (text == null || text === '') return;
  const t = plain(String(text)).replace(/https?:\/\/\S+/g, '');
  const at = t.search(LOST);
  if (at >= 0) P(where + ': "?" where a character should be ("' + t.slice(Math.max(0, at - 24), at + 24).trim() + '"): the file lost characters when it was written. Write it again as UTF-8 with your file tool, never through a shell (SKILL.md, "Rules")');
};
STEPS.forEach((s) => {
  [s.name, s.short, s.label, s.note].forEach((x) => lostIn(s.id, x));
  (s.brief && typeof s.brief === 'object' ? Object.values(s.brief) : [s.brief]).forEach((b) => lostIn(s.id + ' brief', b));
  (Array.isArray(s.more) ? s.more : [s.more]).forEach((m) => lostIn(s.id + ' more', m && typeof m === 'object' ? m.t : m));
  (s.terms || []).forEach((t) => Array.isArray(t) && lostIn(s.id + ' term', t[0] + ' ' + t[1]));
  s.beats.forEach((b, i) => {
    const where = s.id + '.' + (i + 1);
    lostIn(where, b.t);
    (b.look || []).forEach((l) => Array.isArray(l) && lostIn(where + ' name', l[0]));
    if (b.t && !HANGUL.test(b.t)) P(where + ': no Korean letters in the text (written in another language, or lost when the file was written: SKILL.md, Rules)');
  });
});
['title', 'h1', 'intro', 'brand', 'kicker', 'staticIntro'].forEach((k) => lostIn('PAGE.' + k, PAGE[k]));
lostIn('about.html', aboutHtml.replace(/<[^>]+>/g, ' '));

// A short list: an agent reads all of it, so the first problems are the ones to fix first.
const listOut = (title, a, n) => (a.length ? title + ' (' + a.length + '):\n  ' + a.slice(0, n).join('\n  ') + (a.length > n ? '\n  … and ' + (a.length - n) + ' more (fix these first, then build again)' : '') : '');
const stop = () => {
  console.error('BUILD FAILED: ' + problems.length + ' problem' + (problems.length > 1 ? 's' : '') + '. The page was not written; fix them and build again.');
  console.error(listOut('problems', problems, 12));
  if (warnings.length) console.error(listOut('warnings', warnings, 5));
  process.exit(1);
};
if (problems.length) stop();

// ---------- the page's text ----------
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = (s) => esc(s).replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const U = PAGE.unit || '단계';
const groups = [];
CHAPTERS.forEach((c) => { if (groups.indexOf(c.group) < 0) groups.push(c.group); });
const flow = PAGE.flow || groups;
const how = [
  '설명은 3D 모델 안에서, 가리키는 부분 바로 옆에 한두 문장씩 나타납니다. <kbd>→</kbd> 키로 넘기고 <kbd>←</kbd> 키로 돌아갑니다. 모델의 움직임은 잠시 쉬었다가 되풀이됩니다.',
  ...(PAGE.how || []),
  ...(LEVELS.length > 1 ? ['@lv읽는 깊이는 아래에서 고르고, 읽는 중에도 화면 위쪽에서 바꿀 수 있습니다. 바꿔도 보던 자리에서 이어집니다.'] : []),
  '모델은 드래그로 돌리고 휠로 확대합니다. <kbd>R</kbd> 키는 안내 시점으로 돌아가고, 모델의 부분을 누르면 그 부분의 설명으로 이동합니다.'
];
const fill = {
  TITLE: esc(PAGE.title),
  DESCRIPTION: esc(PAGE.description || plain(PAGE.intro)),
  BRAND: esc(PAGE.brand || PAGE.h1),
  KICKER: esc(PAGE.kicker || '3D 투어'),
  H1: esc(PAGE.h1),
  INTRO: rich(PAGE.intro),
  FLOW_LABEL: esc(PAGE.flowLabel || '전체 흐름'),
  FLOW: flow.map((x) => '      <li>' + esc(x) + '</li>').join('\n'),
  // the line about levels is hidden in short windows, where the level chips speak for themselves
  HOW: how.map((x) => (x.startsWith('@lv') ? '      <li class="st-how-lv">' + x.slice(3) : '      <li>' + x) + '</li>').join('\n'),
  UNIT: esc(U),
  CANVAS_LABEL: esc(PAGE.canvasLabel || (PAGE.h1 + '의 3D 모델. 드래그하면 회전하고, 스크롤하면 확대·축소되며, 부분을 누르면 그 부분의 설명으로 이동합니다.')),
  ABOUT: aboutHtml.trim(),
  STATIC_INTRO: rich(PAGE.staticIntro || (plain(PAGE.intro) + ' 자바스크립트를 켠 브라우저에서 열면 3D 모델과 함께 볼 수 있으며, 아래는 같은 내용을 글로 옮긴 것입니다.')),
  TOPIC_CSS: has('style.css') ? read(topic('style.css')).trim() : ''
};
const fillIn = (html) => html.replace(/\{\{([A-Z0-9_]+)\}\}/g, (m, k) => {
  if (!(k in fill)) throw new Error('unknown placeholder ' + m);
  return fill[k];
});

// ---------- the text-only version: every level, chosen with radio buttons ----------
// A beat, a brief or a deep dive missing at a level carries sx-x<level>, which that level's radio hides.
const notAt = (x) => LEVELS.filter((L) => !C.atLv(x, L)).map((L) => 'sx-x' + L).join(' ');
const cls = (base, x) => { const n = notAt(x); return ' class="' + (base ? base + (n ? ' ' : '') : '') + n + '"'; };
const tagOf = (x) => (LEVELS.length > 1 && x.lv ? '<span class="sx-lvtag">' + [...x.lv].map((c) => LEVEL_NAMES[c]).join('·') + '</span>' : '');
const briefHtml = (s) => {
  if (typeof s.brief !== 'object') return '<p>' + rich(s.brief) + '</p>\n';
  // one paragraph per distinct level text
  const out = new Map();
  LEVELS.forEach((L) => { const t = C.pickLv(s.brief, L); out.set(t, (out.get(t) || []).concat(L)); });
  let h = '';
  out.forEach((ls, t) => { h += '<p' + cls('', { lv: ls.join('') }) + '>' + rich(t) + '</p>\n'; });
  return h;
};
// a deep dive sits inside the beat that offers it, where a reader of 상세 meets it
const diveHtml = (d) => '<section' + cls('sx-deep', d) + '>\n<p class="sx-deep-tag">' + (d.method ? '방법 자세히 보기' : '더 깊이 보기') + ' · ' + esc(d.label) + tagOf(d) + '</p>\n<h4>' + esc(d.name) + '</h4>\n' + briefHtml(d) + stepBody(d) + '</section>\n';
const stepBody = (s) => {
  let h = '<ol>\n';
  s.beats.forEach((b) => {
    const d = b.deep ? DEEP.find((x) => x.id === b.deep) : null;
    h += '<li' + cls('', b) + '>' + rich(b.t) + tagOf(b) + (d ? '\n' + diveHtml(d) : '') + '</li>\n';
  });
  h += '</ol>\n';
  if (s.terms && s.terms.length) h += '<dl>\n' + s.terms.map((t) => '<dt' + cls('', { lv: t[2] }) + '>' + esc(t[0]) + '</dt><dd' + cls('', { lv: t[2] }) + '>' + esc(t[1]) + '</dd>').join('\n') + '\n</dl>\n';
  (Array.isArray(s.more) ? s.more : [s.more]).filter(Boolean).forEach((m) => { h += '<p' + cls('sx-more', typeof m === 'object' ? m : {}) + '>' + rich(typeof m === 'object' ? m.t : m) + '</p>\n'; });
  if (s.links) h += '<ul class="sx-more">\n' + s.links.map((l) => '<li><a href="' + esc(l[1]) + '">' + esc(l[0]) + '</a></li>').join('\n') + '\n</ul>\n';
  if (s.src && s.src.length) h += '<p class="sx-src">출처: ' + s.src.map((k) => '<a href="' + esc(SOURCES[k][1]) + '">' + esc(SOURCES[k][0]) + '</a>').join(' · ') + '</p>\n';
  return h;
};
let html = '';
const start = LEVELS.indexOf(PAGE.startLevel) >= 0 ? PAGE.startLevel : LEVELS[0];
if (LEVELS.length > 1) {
  html += LEVELS.map((L) => '<input type="radio" class="sx-lvin" name="sx-lv" id="sx-lv' + L + '"' + (L === start ? ' checked' : '') + '>').join('\n') + '\n';
  html += '<p class="sx-lvpick">읽을 깊이: ' + LEVELS.map((L) => '<label for="sx-lv' + L + '">' + esc(LEVEL_NAMES[L]) + '</label>').join(' ') + '</p>\n';
}
html += '<div class="sx-body">\n';
groups.forEach((g) => {
  html += '<section class="sx-part">\n<h2>' + esc(g) + '</h2>\n';
  CHAPTERS.filter((c) => c.group === g).forEach((s) => {
    html += '<article class="sx-step">\n<h3>' + s.n + '. ' + esc(s.name) + '</h3>\n' + briefHtml(s);
    if (s.io) html += '<p class="sx-io"><strong>입력</strong> ' + esc(s.io[0]) + ' → <strong>결과</strong> ' + esc(s.io[1]) + '</p>\n';
    if (s.methods) html += '<p class="sx-io"><strong>이 ' + esc(U) + '에서 고를 수 있는 방법</strong> ' + s.methods.map((m) => esc(m[0]) + ': ' + esc(m[1])).join(' / ') + '</p>\n';
    html += stepBody(s);
    html += '</article>\n';
  });
  html += '</section>\n';
});
html += '</div>\n';

// what scripts/shots.mjs needs to visit every beat: each level's reading path and its optional deep dives
const manifest = { title: PAGE.title, levels: {} };
LEVELS.forEach((L) => {
  const v = LV[L];
  manifest.levels[L] = {
    name: LEVEL_NAMES[L],
    path: v.path.map((x) => x[0] + '.' + (x[1] + 1)),
    dives: v.inline ? [] : v.DP.map((d) => d.beats.map((b, k) => d.id + '.' + (k + 1))).flat(),
    // the beats whose motion repeats, with the seconds it takes
    loops: Object.fromEntries(v.path.concat(v.inline ? [] : v.DP.map((d) => d.beats.map((b, k) => [d.id, k])).flat()).map((x) => {
      const st = v.CH.find((c) => c.id === x[0]) || v.DP.find((d) => d.id === x[0]);
      const b = st.beats[x[1]];
      return [x[0] + '.' + (x[1] + 1), C.LOOPS[(b.dir || st.dir) + '.' + (b.ph != null ? b.ph : st.ph)] || 0];
    }).filter((x) => x[1] > 0))
  };
});
// Fingerprints: one per step and level (its card and its beats at that level) and one for the whole page.
// shots.mjs records which version of each step it photographed, and next.mjs compares: pictures of a chapter
// count only while the chapter is as it was when they were taken.
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);
manifest.fp = { page: hash(script + '\n' + aboutHtml + '\n' + fill.TOPIC_CSS), steps: {} };
LEVELS.forEach((L) => {
  manifest.fp.steps[L] = {};
  LV[L].CH.concat(LV[L].DP).forEach((st) => { manifest.fp.steps[L][st.id] = hash(JSON.stringify(st)); });
});
// The page is put together twice: once to find the line its script starts on, then again with that written
// into the manifest (one line either way), so that an error's "page.html:1658" can be named "scene.js:20".
const scriptHead = '<script>\n' + script.slice(0, 160);
const assemble = () => {
  const tag = '<script type="application/json" id="st-manifest">' + JSON.stringify(manifest).replace(/</g, '\\u003c') + '</script>\n';
  const pg = fillIn(eng('head.html')) + fillIn(preScript) + tag + '<script>\n' + script + eng('tail.html');
  if (pg.split(STATIC).length !== 2) throw new Error('marker ' + STATIC + ' must appear exactly once');
  return pg.replace(STATIC, () => html);
};
let page = assemble();
{
  let at = page.slice(0, page.indexOf(scriptHead)).split('\n').length + 1 + openLines;
  manifest.files = pieces.map(([label, text]) => { const n = text.split('\n').length - 1; const r = [label, at, at + n - 1]; at += n; return r; });
  page = assemble();
}
if (/\{\{[A-Z0-9_]+\}\}/.test(page.slice(0, page.indexOf('<script>')))) throw new Error('a placeholder was left in the page');

const libBytes = readFileSync(THREE_PATH);
const sha = createHash('sha256').update(libBytes).digest('hex');
if (sha !== EXPECTED) throw new Error('three.min.js hash mismatch: ' + sha);
const lib = libBytes.toString('utf8');

// ---------- the scene, run in Node (no browser, no GPU) ----------
// Builds the model with three.js, plays every beat of every level for a few seconds, and draws every close-up
// and value set: an error is reported at its file and line, and a note whose anchor lies off its view is
// named. A page that fails here shows an error instead of its model in a browser.
const RT = runtimeCheck({ pieces: pieces.filter(([label]) => label !== 'engine/story.js'), three: lib, probe });
if (probe.length) console.log('probe (E at 0.6 / 2.5 / 6 s of each beat):\n' + RT.probed.join('\n'));
RT.problems.forEach((p) => P(p));
RT.warnings.forEach((w) => W(w));

// ---------- size: what a lite page is ----------
const codeLines = (t) => t.split('\n').filter((l) => l.trim() && !/^\s*\/\//.test(l)).length;
const sceneLines = sceneTopic.reduce((n, f) => n + codeLines(T[f]), 0);
const core = LV[2] || LV[LEVELS[LEVELS.length - 1]];
const phasesUsed = new Set();
const viewsUsed = new Set();
let picBeats = 0;
let keyed = 0;
core.CH.forEach((st) => st.beats.forEach((b) => {
  phasesUsed.add((b.dir || st.dir) + '.' + (b.ph != null ? b.ph : st.ph) + (b.pb != null ? '#' + b.pb : ''));
  viewsUsed.add(b.view || st.view);
  if (b.pic) picBeats++;
  if (/==/.test(b.t || '')) keyed++;
}));
if (CHAPTERS.length > 8) W(CHAPTERS.length + ' chapters: a lite page has 4–6 (more is the full guided-story skill\'s job)');
CHAPTERS.forEach((c) => { if (c.beats.length > 6) W('chapter ' + c.id + ': ' + c.beats.length + ' beats (a lite chapter has 3–5: split it, or cut to one idea a beat)'); });
CHAPTERS.forEach((c) => { if (/견본/.test(JSON.stringify(c))) W('chapter ' + c.id + ' still holds the starter\'s 견본 text: write its card and beats'); });
if (/견본/.test(JSON.stringify(PAGE))) W('page.js still holds the starter\'s 견본 text');
if (/견본/.test(aboutHtml)) W('about.html still holds the starter\'s 견본 lines: say what the page is based on and what it enlarges or leaves out');
if (has('notes.md') && /견본/.test(read(topic('notes.md')))) W('notes.md still holds the starter\'s 견본 lines: write the plan (SKILL.md, step 2) before the chapters');
if (!has('notes.md')) W('notes.md is missing: write the plan first (SKILL.md, step 2); a resumed session starts from it');
LEVELS.forEach((L) => {
  const v = LV[L];
  if (v.same && v.same.length) W(v.same.length + ' beat' + (v.same.length > 1 ? 's show' : ' shows') + ' the same picture as the beat before (' + v.same.slice(0, 8).join(', ') + (v.same.length > 8 ? ', …' : '') + '): give each beat its own phase (ph), view, names (look) or close-up (pic)');
});
if (problems.length) stop();

const out = page.replace(MARK, () => lib);
if (page.split(MARK).length !== 2) throw new Error('marker ' + MARK + ' must appear exactly once');
writeFileSync(outPath, out);

const min = (s) => (s / 60).toFixed(1);
console.log('OK: wrote ' + outPath.replace(/\\/g, '/') + ' (' + Math.round(Buffer.byteLength(out) / 1024) + ' KB)');
console.log('  ' + CHAPTERS.length + ' ' + U + ', ' + core.beats + ' beats, about ' + min(core.secs) + ' min of autoplay; ' +
  phasesUsed.size + ' model states, ' + viewsUsed.size + ' views, ' + picBeats + ' close-ups, ==key phrase== in ' + keyed + ' of ' + core.beats + ' beats');
console.log('  model: ' + RT.info.meshes + ' meshes, ' + RT.info.finishes + ' finish kinds; scene code ' + sceneLines + ' lines in ' + sceneTopic.length + ' station file' + (sceneTopic.length > 1 ? 's' : '') + '; checked in Node: ' + RT.info.beats + ' beats played');
console.log('  chapters: ' + CHAPTERS.map((c) => c.id + ' ' + c.beats.length).join(' · '));
if (warnings.length) {
  console.log(listOut('warnings', warnings, 10));
  if (strict) process.exit(1);
}
