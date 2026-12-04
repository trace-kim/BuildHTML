#!/usr/bin/env node
// guided-story next: where a topic folder stands, and the one thing to do next.
//   node next.mjs <name>-src
//
// It builds the page (as build.mjs does, to <name>.html beside the folder), reads research.md, brief.md and
// the record shots.mjs keeps of what it photographed (<name>-shots/record.json), and checks every step of
// SKILL.md against its gate:
//   0 reference pictures · 1 research · 2 design · 3 block-out · 4 every chapter · 5 deep dives and levels ·
//   6 review
// It prints one status line, "DONE: <name>" or "NOT DONE: step n of 6 (...), <name>", then the next action and
// what to read for it, then each step's state, and the status line again as the last line. Run it whenever
// you finish something, and do what it says, until it prints DONE.
//
// It checks what can be counted: facts and sources, storyboard rows, beats, pictures of the current version
// of each chapter, the audit at every size, the scale of the accepted pages, a log line for each checkpoint.
// Whether the pictures look right is yours to judge; the log line in brief.md is where you say what you saw.
// Exit code: 0 done, 1 not done (a harness can run it before an agent ends its turn), 2 bad usage.
//
// --hook: for a harness hook that runs before the agent ends its turn (a Claude Code Stop hook). Not done:
// the output goes to stderr and the exit code is 2, which blocks the stop and hands the output to the agent;
// but when the output is the same as at the last blocked stop, the agent has made no progress (it is stuck,
// or it has a question for the user), so the stop is let through with exit 0. Done: exit 0.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, dirname, resolve, basename, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const srcArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const HOOK = process.argv.includes('--hook');
if (!srcArg) { console.error('usage: node next.mjs <name>-src [--hook]'); process.exit(2); }
const SRC = resolve(srcArg);
// paths as the reader types them: relative, forward slashes (they work in every shell, backslashes do not)
const rel = (p) => { const r = (relative(process.cwd(), p) || '.').replace(/\\/g, '/'); return /\s/.test(r) ? '"' + r + '"' : r; };
const SK = (f) => rel(join(here, '..', f));
const cmd = (f) => 'node ' + rel(join(here, f));
if (!existsSync(join(SRC, 'brief.md'))) {
  console.error(rel(SRC) + ' is not a topic folder (no brief.md). Start one with: ' + cmd('new.mjs') + ' <name>-src');
  process.exit(2);
}
const NAME = basename(SRC).replace(/-src$/, '');
const PAGE_PATH = join(dirname(SRC), NAME + '.html');
const SHOTS = join(dirname(SRC), NAME + '-shots');
const page = rel(PAGE_PATH);
const src = rel(SRC);
const SIZES = ['1440x900', '1366x657', '1024x768', '390x844'];
const WIDE = SIZES[0];

// ---------- the build ----------
const tmp = mkdtempSync(join(tmpdir(), 'gs-next-'));
const run = spawnSync(process.execPath, [join(here, 'build.mjs'), SRC, PAGE_PATH, '--quiet', '--report', join(tmp, 'report.json')], { encoding: 'utf8' });
let R;
try { R = JSON.parse(readFileSync(join(tmp, 'report.json'), 'utf8')); } catch (e) { R = { ok: false, problems: [(run.stderr || run.stdout || 'the build gave no report').trim()], warnings: [] }; }
rmSync(tmp, { recursive: true, force: true });
const SMALL = R.scope === 'small';
const LEVELS = R.levels || [1, 2, 3];
const CORE = R.core || 2;
const PL = R.perLevel || {};
const FP = R.fp || { page: null, steps: {} };

// ---------- the record of pictures ----------
let REC = {};
try { REC = JSON.parse(readFileSync(join(SHOTS, 'record.json'), 'utf8')); } catch (e) { /* none yet */ }
const SHOT = REC.shots || {};
const WALK = REC.walks || {};
const AUDIT = REC.audits || {};

// ---------- the notes ----------
const md = (f) => (existsSync(join(SRC, f)) ? readFileSync(join(SRC, f), 'utf8').replace(/\r\n/g, '\n') : '');
const RESEARCH = md('research.md');
const BRIEF = md('brief.md');
const sections = (text) => {
  const out = [{ head: '', lines: [] }];
  text.split('\n').forEach((l) => { if (/^## /.test(l)) out.push({ head: l.slice(3).trim(), lines: [] }); else out[out.length - 1].lines.push(l); });
  return out;
};
// the scaffold's placeholders (<one sentence a reader could repeat afterwards>, <subject>, <…>)
const PLACEHOLDER = /<(?:[a-z][^<>`]*\s[^<>`]*|subject|date|fact|part|size|tag|key|…)>/;
// characters lost in writing: "plasma?s", "25 ?m", "26 ? 33 mm", "??"
const LOST = /\uFFFD|\?\?|\w \? \w|\w\?[A-Za-z0-9]|\s\?[A-Za-z0-9µ]/;
const lostLines = (text) => text.split('\n').map((l, i) => [i + 1, l.replace(/https?:\/\/\S+/g, '').replace(/`[^`]*`/g, '')]).filter(([, l]) => LOST.test(l)).map(([n]) => n);
const cells = (l) => l.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim());
const list = (a, n = 8) => a.slice(0, n).join(', ') + (a.length > n ? ', … (' + a.length + ' in all)' : '');
const B = sections(BRIEF);
const sec = (re) => B.find((s) => re.test(s.head));

// the log: "- key: what was looked at, what was fixed" in brief.md, section 7. A line is written when its
// checkpoint is passed; one that says the checkpoint is not done yet is a to-do note and does not count.
const NOT_YET = /\b(?:not (?:yet )?(?:done|started|finished|photographed|checked|looked at|written|taken|reviewed|audited)|todo|to do|pending|tbd)\b/i;
const LOG = {};
const DEFERRED = new Set();
(sec(/\blog\b|checks done/i) || { lines: [] }).lines.forEach((l) => {
  const m = /^\s*[-*]\s*`?([A-Za-z][A-Za-z0-9]*)`?\s*:\s*(.+)$/.exec(l);
  if (!m || PLACEHOLDER.test(m[2])) return;
  const k = m[1].toLowerCase();
  if (NOT_YET.test(m[2])) DEFERRED.add(k);
  else LOG[k] = ((LOG[k] || '') + ' ' + m[2]).trim();
});
const logged = (k) => (LOG[k.toLowerCase()] || '').length >= 25;
const noLog = (k) => (DEFERRED.has(k.toLowerCase()) ? 'the log line "' + k + '" says it is not done yet (write it once the checkpoint is passed; the log is not a to-do list)' : 'no log line "' + k + '"');
const logLine = (k, what) => 'add to brief.md, section 7 Log: "- ' + k + ': ' + what + '"';

// the chapter table and the storyboard
const PLANNED = (sec(/chapters/i) || { lines: [] }).lines.filter((l) => /^\s*\|\s*\d+\s*\|/.test(l))
  .map((l) => (cells(l)[1] || '').replace(/`/g, '').trim()).filter((id) => /^[A-Za-z][A-Za-z0-9]*$/.test(id));
const BOARD = {};
let cur = null;
(sec(/storyboard/i) || { lines: [] }).lines.forEach((l) => {
  const h = /^###\s+(?:\d+\.\s*)?`?([A-Za-z][A-Za-z0-9]*)`?/.exec(l);
  if (h) { cur = BOARD[h[1]] = BOARD[h[1]] || { rows: [], dives: [] }; return; }
  if (!cur) return;
  if (/^\s*\|\s*(?:[A-Za-z]\w*\.)?\d+\s*\|/.test(l)) { const c = cells(l); cur.rows.push({ n: c[0].replace(/^.*\./, ''), shows: c[3] || '' }); return; }
  const d = /^\s*(?:[-*]\s*)?(?:\*\*)?deep dive\b.*?`([A-Za-z][A-Za-z0-9]*)`.*?\((\d+)\s+beats?\)/i.exec(l);
  if (d) cur.dives.push({ id: d[1], beats: Number(d[2]) });
});
const rowsOf = (id) => (BOARD[id] ? BOARD[id].rows.length : 0);
const PLANNED_DIVES = PLANNED.flatMap((id) => (BOARD[id] ? BOARD[id].dives : []));

// the parts sheets: a heading "### Parts: <station> (<place ids>)" and under it a table, one row per part
// (part | real size → drawn | finish | held by, fed by, joined to | what it does); rows count when their first
// three cells are filled in
const PLACES = [...new Set((sec(/chapters/i) || { lines: [] }).lines.filter((l) => /^\s*\|\s*\d+\s*\|/.test(l))
  .map((l) => (cells(l)[3] || '').replace(/`/g, '').trim()).filter((p) => /^[A-Za-z][A-Za-z0-9]*$/.test(p) && !/^(?:null|none)$/i.test(p)))];
const SHEETS = [];
{
  let cs = null;
  BRIEF.split('\n').forEach((l) => {
    if (/^#{2,3}\s/.test(l)) {
      const m = /^###\s+parts\b[\s:–-]*(.*)$/i.exec(l);
      cs = m ? { head: m[1].trim() || 'a station', rows: 0 } : null;
      if (cs) SHEETS.push(cs);
      return;
    }
    if (!cs || !/^\s*\|/.test(l) || /^\s*\|[\s|:-]+\|?\s*$/.test(l) || PLACEHOLDER.test(l)) return;
    const c = cells(l);
    if (/^part\b/i.test(c[0])) return;
    if (c.length >= 3 && c[0] && c[1] && c[2]) cs.rows++;
  });
}

// ---------- the steps ----------
const steps = [];
const step = (n, title, todo, next, read) => steps.push({ n, title, ok: !todo.length, todo, next, read });

// 0. reference pictures
{
  const todo = [];
  const next = [];
  if (!REC.bar) {
    todo.push('not taken');
    next.push('Take the reference pictures: ' + cmd('new.mjs') + ' --bar ' + src);
  }
  if (!logged('bar')) {
    todo.push(noLog('bar'));
    next.push('Look at the reference pictures (' + rel(join(SHOTS, 'bar')) + '/sheet-*.png) and at ' + SK('references/gallery') + '/*.jpg: this is what a finished page looks like, beat by beat.');
    next.push('Then ' + logLine('bar', 'what a finished page shows that yours must match'));
  }
  step(0, 'reference pictures', todo, next, [SK('references/the-bar.md')]);
}

// 1. research
{
  const tags = RESEARCH.split('\n').filter((l) => !PLACEHOLDER.test(l)).join('\n').match(/\[(?:verified|likely|unverified|derived)\b/gi)?.length || 0;
  const rs = sections(RESEARCH);
  const bib = rs.find((s) => /bibliograph/i.test(s.head)) || rs.find((s) => /^(?:\d+\.\s*)?(?:sources|references|참고 ?문헌|출처)\b/i.test(s.head));
  const sources = bib ? bib.lines.filter((l) => /^\s*(?:[-*]|\d+\.)\s+\S/.test(l) && !PLACEHOLDER.test(l)).length : 0;
  const [gt, gs] = SMALL ? [25, 5] : [90, 12];
  const todo = [];
  const lost = lostLines(RESEARCH);
  if (lost.length) todo.push('characters lost to "?" on lines ' + list(lost) + ': write those lines again as UTF-8 with your file tool, never through a shell');
  if (tags < gt) todo.push(tags + ' tagged facts (the accepted pages have 92-215; never fewer than ' + gt + ')');
  if (sources < gs) todo.push(sources + ' sources under Bibliography (the accepted pages have 13-49; never fewer than ' + gs + ')');
  if (PLACEHOLDER.test(RESEARCH)) todo.push('the scaffold\'s placeholders are still there (' + RESEARCH.match(PLACEHOLDER)[0].slice(0, 40) + ')');
  step(1, 'research', todo, [
    'Fill research.md in the scaffold\'s sections: for every part on the subject\'s path, what it is for, how it works, the numbers that matter, what goes wrong, real dimensions for the model, dated examples, where sources disagree. One fact a line, tagged [verified], [likely] or [unverified], with its source key; the sources listed under Bibliography. ' + SK('examples/pellicle/research.md') + ' is a finished one.',
    'The gate is yours too: you could explain every part\'s mechanism to an expert without opening a source, and you know which claims you cannot make.'
  ], [SK('assets/scaffold/research.md') + ' (its sections)', SK('examples/pellicle/research.md')]);
}

// 2. design
{
  const todo = [];
  const lost = lostLines(BRIEF);
  if (lost.length) todo.push('characters lost to "?" on lines ' + list(lost) + ': write those lines again as UTF-8 with your file tool');
  const gc = SMALL ? 2 : 10;
  if (PLANNED.length < gc) todo.push('the chapter table (section 3) lists ' + PLANNED.length + ' chapters (the accepted pages have 10-11; never fewer than ' + gc + ')');
  const without = PLANNED.filter((id) => rowsOf(id) < (SMALL ? 1 : 3));
  if (PLANNED.length && without.length) todo.push('chapters with no storyboard table, or fewer than 3 rows: ' + list(without));
  const rows = PLANNED.reduce((n, id) => n + rowsOf(id), 0);
  const gr = SMALL ? PLANNED.length : 50;
  if (rows < gr) todo.push(rows + ' storyboard rows (the accepted pages have 51-67 핵심 beats; never fewer than ' + gr + ')');
  const flat = [];
  PLANNED.forEach((id) => (BOARD[id] ? BOARD[id].rows : []).forEach((r, i, a) => {
    const norm = (s) => s.toLowerCase().replace(/[`*_.,;:()\s-]+/g, ' ').trim();
    if (!norm(r.shows) || /^(same|as above|〃|ditto)$/.test(norm(r.shows)) || (i && norm(r.shows) === norm(a[i - 1].shows))) flat.push(id + '.' + r.n);
  }));
  if (flat.length) todo.push('rows whose "the model shows" is empty or repeats the row above: ' + list(flat));
  const diveBeats = PLANNED_DIVES.reduce((n, d) => n + d.beats, 0);
  if (!SMALL && LEVELS.length > 1 && diveBeats < 20) todo.push(diveBeats + ' deep-dive beats planned (the accepted pages have 20-49; never fewer than 20), as lines "Deep dive `id` from beat N (K beats): ..." under their chapter');
  const gp = SMALL ? 3 : 6;
  const noSheet = PLACES.filter((p) => !SHEETS.some((s) => new RegExp('\\b' + p + '\\b').test(s.head)));
  if (noSheet.length) todo.push('places with no parts sheet (a "### Parts: <station> (<place ids>)" heading and its table, in section 2): ' + list(noSheet));
  const thinSheets = SHEETS.filter((s) => s.rows < gp);
  if (thinSheets.length) todo.push('parts sheets with fewer than ' + gp + ' parts (part, size and finish filled in): ' + list(thinSheets.map((s) => s.head.replace(/\s*\(.*$/, '') + ' (' + s.rows + ')')) + '; the reference stations have 10-30');
  const covers = (re) => { const s = sec(re); return s ? PLANNED.filter((id) => new RegExp('\\b' + id + '\\b').test(s.lines.join('\n'))).length : 0; };
  const need = Math.ceil(PLANNED.length * 0.7);
  if (LEVELS.includes(3) && PLANNED.length && covers(/상세|detail/i) < need) todo.push('section 5 (상세) says what ' + covers(/상세|detail/i) + ' of the ' + PLANNED.length + ' chapters add; name each chapter id with its details');
  if (LEVELS.includes(1) && PLANNED.length && covers(/개요|outline|overview/i) < need) todo.push('section 6 (개요) plans ' + covers(/개요|outline|overview/i) + ' of the ' + PLANNED.length + ' chapters; name each chapter id with its beats');
  const ph = BRIEF.split(/^## .*\blog\b|^## .*checks done/im)[0].match(PLACEHOLDER);
  if (ph) todo.push('the scaffold\'s placeholders are still there (' + ph[0].slice(0, 40) + ')');
  // scene code written before the storyboard: the storyboard is the list of what the scene must do
  const ahead = todo.length && R.ok && R.scaffold === false;
  step(2, 'design', todo, [
    ...(ahead ? ['The scene and the beats were started before the storyboard. Stop coding: write the storyboard now, then change the scene to do what its rows say.'] : []),
    'Write brief.md in the scaffold\'s form: the answer and the reader; the term list (which technical terms stay in English, which the field commonly writes in Korean, and the coined forms not to use; ' + SK('references/korean.md') + ', 용어); the picture, with a parts sheet for every station (the parts a person who has seen the real thing would expect, each with its real size, its finish, and what holds it, feeds it or joins it to the next part; ' + SK('references/modeling.md') + ' section 2); the chapter table; under "Storyboard", a "### n. id" heading and one table row per 핵심 beat for every chapter, each with what the model shows that differs from the row above; the deep dives as lines "Deep dive `id` from beat N (K beats): ..."; what 상세 adds to each chapter; the 개요 beats. ' + SK('examples/pellicle/brief.md') + ' is a finished one.'
  ], [SK('references/story.md'), SK('references/levels.md'), SK('references/modeling.md') + ' (sections 1-2)', SK('references/korean.md') + ' (용어)']);
}

// 3. block-out
const built = R.ok && !!R.chapters;
const contentIds = (R.chapters || []).map((c) => c.id);
{
  const todo = [];
  if (!R.ok) todo.push('the build fails: ' + list((R.problems || []).map((p) => p.split('\n')[0]), 6));
  if (R.scaffold) todo.push('page.js still has scaffold: true (the scaffold\'s scene and 견본 text are still in place)');
  if (built) {
    const missing = PLANNED.filter((id) => !contentIds.includes(id));
    const extra = contentIds.filter((id) => !PLANNED.includes(id));
    if (missing.length) todo.push('chapters in the brief but not in content.js: ' + list(missing));
    if (extra.length) todo.push('chapters in content.js but not in the brief: ' + list(extra) + ' (keep the brief\'s chapter table up to date)');
    if (!missing.length && !extra.length && PLANNED.join() !== contentIds.join()) todo.push('the chapters are in a different order in content.js than in the brief');
    const noProxy = (R.warnings || []).filter((w) => /no proxy\(/.test(w)).map((w) => w.replace(/^chapter (\S+):.*/, '$1'));
    if (noProxy.length) todo.push('chapters whose place has no proxy (a click on the model cannot open them): ' + list(noProxy));
    const placed = (R.chapters || []).filter((c) => c.place).length;
    if (R.views < placed + 1) todo.push(R.views + ' camera views (needs one per station and VIEWS.all: ' + (placed + 1) + ')');
    const walked = Object.entries(WALK).some(([k, w]) => k.startsWith(WIDE + '|') && PLANNED.length && PLANNED.every((id) => (w.steps || []).includes(id)));
    if (!walked) todo.push('no pictures of the whole page with every chapter in it');
  }
  if (!logged('blockout')) todo.push(noLog('blockout'));
  step(3, 'block-out', todo, [
    'Block out the whole scene: every station of the model as rough but correctly sized and placed bodies (the main body of each parts sheet\'s station, from the real sizes), the floor, a proxy per clickable part, anchors on the edges that face the notes, a view per station, VIEWS.all; every chapter of the brief in content.js with its card and one beat; then remove scaffold: true from page.js.',
    'Build (' + cmd('build.mjs') + ' ' + src + '), take the pictures (' + cmd('shots.mjs') + ' ' + page + '), and look at the overview and at each station: could someone who knows the subject name each station from its shape and place? Nothing floats or overlaps; the overview fills its room.',
    'Then ' + logLine('blockout', 'what you looked at, what you fixed')
  ], [SK('references/modeling.md'), SK('references/scene.md'), SK('references/format.md')]);
}

// 4. every chapter, one at a time, in order
const chapterTodo = (id) => {
  const t = [];
  const st = PL[CORE] && PL[CORE].steps[id];
  if (!st) return ['not in content.js'];
  if (st.beats < rowsOf(id)) t.push(st.beats + ' of the ' + rowsOf(id) + ' 핵심 beats its storyboard plans');
  const c = (R.chapters || []).find((x) => x.id === id);
  if (c && c.sample) t.push('still holds the scaffold\'s 견본 text');
  const same = (PL[CORE].same || []).filter((x) => x.startsWith(id + '.'));
  if (same.length) t.push('beats that show the same picture as the beat before: ' + list(same));
  const s = SHOT[WIDE + '|' + CORE + '|' + id];
  const fp = FP.steps[CORE] && FP.steps[CORE][id];
  if (!s) t.push('no pictures yet');
  else if (s.fp !== fp) t.push('its pictures are of an earlier version of it');
  else if (st.loops && !s.motion) t.push('no --motion pictures of its moving beats');
  if (!logged(id)) t.push(noLog(id));
  return t;
};
const chapters = PLANNED.map((id) => ({ id, todo: built ? chapterTodo(id) : ['the build fails'] }));
const firstOpen = chapters.find((c) => c.todo.length);
{
  const doneN = chapters.filter((c) => !c.todo.length).length;
  const todo = firstOpen ? [doneN + ' of ' + chapters.length + ' chapters finished; next: ' + firstOpen.id + ' (' + firstOpen.todo.join('; ') + ')'] : (chapters.length ? [] : ['no chapters planned yet']);
  const k = firstOpen ? chapters.indexOf(firstOpen) + 1 : 0;
  step(4, 'chapters', todo, firstOpen ? [
    'Finish chapter ' + firstOpen.id + ' (' + k + ' of ' + chapters.length + '): if its station is not finished yet, build every row of its parts sheet with finish() and the part builders (' + SK('references/modeling.md') + ' section 3; the scaffold\'s scene.js shows each in use), with the inside where the explanation needs it; write its states and its director\'s phases, one per beat; set its views; write its 핵심 beats and its card as the storyboard plans; draw its close-ups.',
    'Then build, take its pictures (' + cmd('shots.mjs') + ' ' + page + ' --only ' + firstOpen.id + ' --motion) and check them with ' + SK('references/modeling.md') + ' section 5 and the questions in ' + SK('references/review.md') + ', beside ' + SK('references/gallery') + ': does each picture show what its sentence says, right beside the note, and would the station look in place among the reference pages? Fix what you see.',
    'Then ' + logLine(firstOpen.id, 'which parts of its sheet the pictures show, what you saw wrong and fixed') + '. Then the next chapter.'
  ] : [], [SK('references/modeling.md'), SK('references/scene.md'), SK('references/korean.md') + ' (before writing the beats)', SK('references/review.md') + ' (the questions)']);
}

// 5. deep dives, 상세, 개요, scale
{
  const todo = [];
  const next = [];
  const read = [];
  const scaleRow = (re) => (R.scale || []).find((r) => re.test(r.what));
  // deep dives at the core level, offered from the trunk
  const dives = Object.entries((PL[CORE] && PL[CORE].steps) || {}).filter(([, s]) => s.dive).map(([id]) => id);
  const dr = scaleRow(/deep-dive beats/);
  const diveTodo = [];
  if (!SMALL && dr && dr.n < dr.gate) diveTodo.push(dr.n + ' deep-dive beats (the accepted pages: ' + dr.ref + '; never fewer than ' + dr.gate + ')');
  const missingDives = PLANNED_DIVES.map((d) => d.id).filter((id) => !(R.dives || []).some((d) => d.id === id));
  if (missingDives.length) diveTodo.push('dives the brief plans that are not written: ' + list(missingDives));
  const staleDives = dives.filter((id) => { const s = SHOT[WIDE + '|' + CORE + '|' + id]; return !s || s.fp !== FP.steps[CORE][id]; });
  if (staleDives.length) diveTodo.push('dives without pictures of their current version: ' + list(staleDives));
  if ((dives.length || PLANNED_DIVES.length) && !logged('dives')) diveTodo.push(noLog('dives'));
  if (diveTodo.length) {
    todo.push('deep dives: ' + diveTodo.join('; '));
    next.push('Add the deep dives (deep.js, each offered by one beat, lv \'23\'): the derivation, calculation, alternatives or failure case behind the beat whose "how exactly" they answer, each with its own phases and close-ups. Build, take their pictures (' + cmd('shots.mjs') + ' ' + page + ' --only ' + ((dives.length ? dives : PLANNED_DIVES.map((d) => d.id)).join(',') || '<dive ids>') + '), look, fix, then ' + logLine('dives', 'what you saw, what you fixed') + '.');
    read.push(SK('references/story.md') + ' (5. Deep dives)');
  }
  const levelTodo = (L, key, row) => {
    const t = [];
    if (!PL[L]) return t;
    const r = scaleRow(row);
    if (!SMALL && r && r.n < r.gate) t.push(r.n + ' beats (the accepted pages: ' + r.ref + '; never fewer than ' + r.gate + ')');
    const stale = Object.keys(PL[L].steps).filter((id) => { const s = SHOT[WIDE + '|' + L + '|' + id]; return !s || s.fp !== FP.steps[L][id]; });
    if (stale.length) t.push('chapters without pictures of their current version at this level: ' + list(stale));
    if (!logged(key)) t.push(noLog(key));
    return t;
  };
  if (LEVELS.includes(3)) {
    const t = levelTodo(3, 'lv3', /상세 beats/);
    if (t.length) {
      todo.push('상세: ' + t.join('; '));
      if (!diveTodo.length) next.push('Write 상세 (lv \'3\'): go through each chapter with research.md and give every parameter, condition, limit, failure case and dated example a beat of its own, right after the 핵심 beat it elaborates, with something on the model or a close-up for it. Build, take the pictures (' + cmd('shots.mjs') + ' ' + page + ' --level 3, or --level 3 --only <ids> per chapter), look, fix, then ' + logLine('lv3', 'what you saw, what you fixed') + '.');
    }
  }
  if (LEVELS.includes(1)) {
    const t = levelTodo(1, 'lv1', /개요 beats/);
    if (t.length) {
      todo.push('개요: ' + t.join('; '));
      if (!next.length) next.push('Write 개요 fresh (lv \'1\'), one or two beats a chapter, for a reader who wants the map: what each part is for and what it hands on, each on the picture that shows the chapter best. Build, take the pictures (' + cmd('shots.mjs') + ' ' + page + ' --level 1), look, fix, then ' + logLine('lv1', 'what you saw, what you fixed') + '.');
    }
  }
  if ((todo.length || next.length) && !read.includes(SK('references/levels.md'))) read.push(SK('references/levels.md'));
  if (!SMALL && LEVELS.length < 3 && !logged('levels')) {
    todo.push('the page has level ' + LEVELS.join(', ') + ' only');
    if (!next.length) next.push('A guided story has all three levels unless the user asked for fewer. Add the missing ones (PAGE.levels in page.js), or, if the user asked for fewer, ' + logLine('levels', 'the user asked for ...') + '.');
  }
  const all = SMALL ? [] : (R.scale || []).filter((r) => r.n < r.gate && !/deep-dive|상세 beats|개요 beats/.test(r.what));
  const keys = all.find((r) => /key phrase/.test(r.what));
  const thin = all.filter((r) => r !== keys);
  if (keys) {
    todo.push(keys.n + '% of the 핵심 beats have a ==key phrase== (the accepted pages: ' + keys.ref + '%; never fewer than ' + keys.gate + '%)');
    if (!next.length) next.push('Mark in each beat the words a skimming reader must not miss, ==like this==, one key phrase a beat at most: the claim, the number or the cause, not a decoration (' + SK('references/story.md') + ', "One key phrase"). Build, then ' + cmd('next.mjs') + ' ' + src + '.');
  }
  if (thin.length) {
    todo.push('thinner than the accepted pages: ' + thin.map((r) => r.what + ' ' + r.n + ' (the accepted pages: ' + r.ref + '; never fewer than ' + r.gate + ')').join('; '));
    if (!next.length) next.push('Bring the model up to the accepted pages (' + thin.map((r) => r.what).join(', ') + '); aim inside their range, not at its floor. This is modelling the research already supports, not padding: put each station beside ' + SK('references/gallery') + ' and give it the parts of its sheet it still lacks (' + SK('references/modeling.md') + '), its surface detail, and its inside where the explanation needs it; give every beat a state of its own (a part moves, lights, opens, is magnified or measured), a view that frames it, and a close-up for each number it states. ' + SK('references/the-bar.md') + ' lists how pages fall short and what to do about each.');
  }
  step(5, 'deep dives and levels', built ? todo : ['the build fails'], next, read);
}

// 6. review
{
  const todo = [];
  if (built) {
    const keep = (R.warnings || []).filter((w) => /^scale:|^PAGE\.scaffold|^level [12] .*same picture/.test(w));
    if (keep.length) todo.push('build warnings to fix: ' + keep.map((w) => w.slice(0, 90)).join(' | '));
    const pics = LEVELS.filter((L) => !WALK[WIDE + '|' + L] || WALK[WIDE + '|' + L].page !== FP.page);
    if (pics.length) todo.push('pictures of every beat of the current build at ' + WIDE + ' for level ' + pics.join(', '));
    const audits = SIZES.flatMap((size) => LEVELS.filter((L) => !AUDIT[size + '|' + L] || AUDIT[size + '|' + L].page !== FP.page).map((L) => size + ' level ' + L));
    if (audits.length) todo.push('audits of the current build: ' + list(audits, 12));
  } else todo.push('the build fails');
  if (!logged('review')) todo.push(noLog('review'));
  const rest = (R.warnings || []).length;
  step(6, 'review', todo, [
    'Review the whole page (' + SK('references/review.md') + '): read every level in order as a native reader (the page carries its text in its no-JavaScript version) with ' + SK('references/korean.md') + ' beside you; take the pictures of every level (' + cmd('shots.mjs') + ' ' + page + ' --level all; a long run, so give it a long timeout or run it level by level); audit at four sizes (' + cmd('shots.mjs') + ' ' + page + ' --audit --level all --size <size> for ' + SIZES.join(', ') + '); use the controls by hand. Fix, rebuild and repeat until nothing would bother a reader.',
    'A change after the pictures and audits makes them out of date, and this will ask for them again.' + (rest ? ' The build has ' + rest + ' warning' + (rest > 1 ? 's' : '') + ' (' + cmd('build.mjs') + ' ' + src + ' lists them): fix each, or say in the log why it stays.' : ''),
    'Then ' + logLine('review', 'what you read and looked at, at which sizes, and what is still rough')
  ], [SK('references/review.md'), SK('references/korean.md')]);
}

// ---------- the report ----------
// The status and the next action come first, because agents often read only the head of a command's output
// (| head, sed -n 1,12p); the overview follows, and the status is repeated as the last line.
const open = steps.find((s) => !s.ok);
const out = [];
const short = (t) => (t.length > 100 ? t.slice(0, 97) + '...' : t);
const overview = () => {
  out.push('', 'guided-story: ' + NAME + '   (build: ' + (R.ok ? 'ok' + ((R.warnings || []).length ? ', ' + R.warnings.length + ' warnings' : '') : 'FAILS') + ')');
  steps.forEach((s) => out.push('  ' + (s.ok ? 'done' : 'TODO') + '  ' + s.n + ' ' + s.title.padEnd(22) + (s.ok ? '' : short(s.todo[0]) + (s.todo.length > 1 ? ' (+' + (s.todo.length - 1) + ' more)' : ''))));
};
if (open) {
  const status = 'NOT DONE: step ' + open.n + ' of 6 (' + open.title + (open.n === 4 && firstOpen ? ', chapter ' + firstOpen.id : '') + '), ' + NAME;
  out.push(status);
  out.push('NEXT, step ' + open.n + ' (' + open.title + '):');
  if (open.n !== 4) open.todo.forEach((t) => out.push('  - ' + t));
  open.next.forEach((t) => out.push('  ' + t));
  if (open.read.length) out.push('  read now: ' + open.read.join('; '));
  out.push('Keep going: do the action above, then run this again (' + cmd('next.mjs') + ' ' + src + '). Read all of this output; do not cut it with head or tail.');
  out.push('Stop before DONE only if the user told you to, you need a decision only the user can make, or something you need is missing and cannot be replaced (SKILL.md, "When to stop"). What is left, however much, is not a reason; neither is not wanting to pad the page. There is no handoff to write: this folder is the state.');
  overview();
  out.push(status);
} else {
  out.push('DONE: ' + NAME);
  overview();
  out.push('');
  out.push('page: ' + page + '   source: ' + src);
  LEVELS.forEach((L) => { const v = PL[L]; if (v) out.push('  ' + L + ' ' + v.name + ': ' + v.beats + ' beats, about ' + Math.round(v.minutes) + ' min' + (v.dives && !v.inline ? '; ' + v.dives + ' deep dives (' + v.diveBeats + ' beats)' : '')); });
  out.push('  audit findings: ' + SIZES.map((size) => size + ' ' + LEVELS.map((L) => (AUDIT[size + '|' + L] || {}).findings).join('/')).join(', '));
  out.push('', 'Hand over (SKILL.md, "Handing over"): your message starts with the line below; then where the page and its source are, the levels with their beats and reading time (above), what the facts rest on and what could not be confirmed (research.md), what you looked at and at which sizes, and what is still rough (the log). Stop any server or browser you started.');
  out.push('DONE: ' + NAME);
}
if (HOOK && open) {
  // block the stop while the agent makes progress; let it through when nothing changed since the last block.
  // Progress is any change to the page, the brief, the research or the pictures, not only to this output.
  const text = out.join('\n');
  const key = createHash('sha1').update([text, FP.page, BRIEF, RESEARCH, JSON.stringify(REC)].join('\n')).digest('hex');
  const file = join(SHOTS, 'hook.json');
  let last = null;
  try { last = JSON.parse(readFileSync(file, 'utf8')).key; } catch (e) { /* the first time */ }
  if (last === key) { console.log('next.mjs --hook: nothing changed since the last check, so the stop is let through. ' + out[0]); process.exit(0); }
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(file, JSON.stringify({ key, time: new Date().toISOString() }) + '\n');
  console.error('The page is not done, so keep working. next.mjs says:\n\n' + text);
  process.exit(2);
}
console.log(out.join('\n'));
process.exit(open ? 1 : 0);
