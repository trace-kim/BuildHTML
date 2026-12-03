#!/usr/bin/env node
// guided-story shots: pictures of every beat of a built page, as contact sheets, and an audit of what each
// beat shows. It needs only a Chromium-based browser on the machine (Chrome, Edge, Chromium, or one that
// Playwright downloaded): each picture is one headless launch of the page in shot mode.
//
//   node shots.mjs <page.html> [options]
//
//   --level 2          the depth level to walk (default: the page's 핵심, else its first); "all" walks each
//   --only a,b         only these chapters or deep dives (ids)
//   --size 1440x900    the window (default). Laptop 1366x657, tablet 1024x768, phone 390x844
//   --at 6             seconds into each beat (default 6: motions have played and settled)
//   --motion           also catch each looped beat in mid-motion (at 35 % and 70 % of its loop)
//   --intro            the intro only
//   --audit            no pictures: visit every beat and list what would bother a reader (names that found
//                      no room, anchors the scene lacks, close-ups that threw, leaders over 260 px)
//   --out dir          where the pictures go (default: <page>-shots/<size>-lv<level>/)
//   --cols 4           thumbnails per row of a contact sheet (default 4; 3 gives larger ones), 12 per sheet
//   --jobs 4           browsers at once
//   --browser path     the browser to use (or the GS_BROWSER environment variable)
//
// Read the sheets as pictures, beside the reference sheets in references/gallery/: a page whose audit is
// clean can still look crude. The strip at the bottom left of each picture names the beat and repeats the
// audit's findings for it.
//
// Each run also notes what it photographed or audited, and of which version of the page, in
// <page>-shots/record.json (whatever --out says): scripts/next.mjs reads it.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, readdirSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve, dirname, basename } from 'node:path';
import { tmpdir, cpus, homedir } from 'node:os';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const flag = (name, def) => {
  const i = argv.indexOf('--' + name);
  if (i < 0) return def;
  const v = argv[i + 1];
  if (v === undefined || v.startsWith('--')) return true;
  return v;
};
const VALUE_FLAGS = ['level', 'only', 'size', 'at', 'out', 'cols', 'jobs', 'browser'];
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && VALUE_FLAGS.includes(argv[i - 1].replace(/^--/, ''))));
if (!positional.length) {
  console.error('usage: node shots.mjs <page.html> [--level 2|all] [--only ids] [--size 1440x900] [--at 6] [--motion] [--intro] [--audit] [--out dir] [--cols 4] [--jobs 4]');
  process.exit(2);
}
const pagePath = resolve(positional[0]);
if (!existsSync(pagePath)) { console.error('no such page: ' + pagePath); process.exit(2); }

// ---------- the browser ----------
const findBrowser = () => {
  const given = flag('browser', process.env.GS_BROWSER);
  if (given && given !== true) return given;
  const c = [];
  const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  pf.forEach((d) => {
    c.push(join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    c.push(join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    c.push(join(d, 'Chromium', 'Application', 'chrome.exe'));
  });
  c.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium');
  ['/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome'].forEach((d) => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome'].forEach((n) => c.push(join(d, n))));
  // browsers Playwright downloaded (newest first)
  [process.env.PLAYWRIGHT_BROWSERS_PATH, process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ms-playwright'), join(homedir(), '.cache', 'ms-playwright'), join(homedir(), 'Library', 'Caches', 'ms-playwright')].filter(Boolean).forEach((root) => {
    if (!existsSync(root)) return;
    readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse().forEach((d) => {
      ['chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'].forEach((p) => c.push(join(root, d, p)));
    });
  });
  return c.find((p) => existsSync(p)) || null;
};
const BROWSER = findBrowser();
if (!BROWSER) {
  console.error('No Chromium-based browser found. Install Chrome or Edge, or pass --browser <path> (or set GS_BROWSER).\nWith a browser tool of your own (Playwright and the like), open the page with ?shot=lv2/<id>.<beat>@6 and screenshot it; window.lmStory.detail() is the audit.');
  process.exit(3);
}

// ---------- the page's manifest ----------
const html = readFileSync(pagePath, 'utf8');
const mm = /<script type="application\/json" id="st-manifest">([\s\S]*?)<\/script>/.exec(html);
if (!mm) { console.error('this page has no manifest: build it with scripts/build.mjs of this skill'); process.exit(2); }
const manifest = JSON.parse(mm[1]);
const levelsHave = Object.keys(manifest.levels).map(Number);
const lvArg = flag('level', levelsHave.includes(2) ? 2 : levelsHave[0]);
const levels = lvArg === 'all' ? levelsHave : [Number(lvArg)];
levels.forEach((L) => { if (!manifest.levels[L]) { console.error('the page has no level ' + L + ' (it has ' + levelsHave.join(', ') + ')'); process.exit(2); } });
const size = String(flag('size', '1440x900'));
const [W, H] = size.split('x').map(Number);
if (!(W > 200 && H > 200)) { console.error('--size is WIDTHxHEIGHT, e.g. 1366x657'); process.exit(2); }
const AT = Number(flag('at', 6));
const only = flag('only', null);
const onlySet = only && only !== true ? new Set(String(only).split(',')) : null;
if (onlySet) {
  const known = new Set(levels.flatMap((L) => [...manifest.levels[L].path, ...(manifest.levels[L].dives || [])].map((x) => x.split('.')[0])));
  const unknown = [...onlySet].filter((x) => !known.has(x));
  if (unknown.length) {
    console.error('--only: no chapter or deep dive "' + unknown.join('", "') + '" at level ' + levels.join(', ') + ' of this page. Its ids: ' + [...known].join(', '));
    process.exit(2);
  }
}
const cols = Math.max(1, Number(flag('cols', 4)));
const jobs = Math.max(1, Number(flag('jobs', Math.min(4, Math.max(2, Math.floor(cpus().length / 3))))));
const url = pathToFileURL(pagePath).href;

// ---------- one headless launch ----------
const launch = (args, wantStdout) => new Promise((done) => {
  const prof = mkdtempSync(join(tmpdir(), 'gs-shot-'));
  const all = ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--mute-audio',
    '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-device-scale-factor=1', '--user-data-dir=' + prof, ...args];
  const ch = spawn(BROWSER, all, { stdio: ['ignore', wantStdout ? 'pipe' : 'ignore', 'ignore'] });
  let out = '';
  if (wantStdout) ch.stdout.on('data', (d) => { out += d; });
  const timer = setTimeout(() => { try { ch.kill(); } catch (e) { /* gone */ } }, 120000);
  ch.on('close', () => {
    clearTimeout(timer);
    try { rmSync(prof, { recursive: true, force: true }); } catch (e) { /* the browser may still hold it for a moment */ }
    done(out);
  });
  ch.on('error', () => { clearTimeout(timer); done(out); });
});
const pool = async (items, n, fn) => {
  let i = 0;
  const run = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, run));
};
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const reportOf = (dom) => {
  const m = /<pre[^>]*id="st-shot-report"[^>]*hidden[^>]*>([\s\S]*?)<\/pre>/.exec(dom) || /<pre[^>]*hidden[^>]*id="st-shot-report"[^>]*>([\s\S]*?)<\/pre>/.exec(dom);
  if (!m) return null;
  try { return JSON.parse(unesc(m[1])); } catch (e) { return null; }
};

// ---------- the record ----------
// shots: size|level|step → the step's fingerprint when photographed, and whether its motion was caught;
// walks: size|level → the page's fingerprint when every beat of the level was photographed;
// audits: size|level → the page's fingerprint when audited, and the number of findings.
const recordPath = join(dirname(pagePath), basename(pagePath).replace(/\.html?$/, '') + '-shots', 'record.json');
const record = (fn) => {
  if (!manifest.fp) return;
  let r = {};
  try { r = JSON.parse(readFileSync(recordPath, 'utf8')); } catch (e) { /* the first run */ }
  r.shots = r.shots || {};
  r.walks = r.walks || {};
  r.audits = r.audits || {};
  fn(r, new Date().toISOString());
  mkdirSync(dirname(recordPath), { recursive: true });
  writeFileSync(recordPath, JSON.stringify(r, null, 1));
};

// "…/page.html:1658:30" in an error's stack, named by the topic file it came from ("scene.js:20")
const nameLines = (text) => String(text || '').replace(/[^\s(]*\.html[^:\s]*:(\d+):(\d+)/g, (m, line) => {
  const f = (manifest.files || []).find((x) => Number(line) >= x[1] && Number(line) <= x[2]);
  return f ? f[0] + ':' + (Number(line) - f[1] + 1) : m;
});

// ---------- audit ----------
// A headless window given a size keeps part of it for itself when it only reads the page (it does not when
// it takes a picture), so the audit first asks the page how large it really is and widens the window by the
// difference: the audit then runs in the same W × H the pictures show.
let pad = null;
const windowFor = async () => {
  if (pad) return pad;
  const r = reportOf(await launch(['--window-size=' + W + ',' + H, '--virtual-time-budget=2000', '--dump-dom', url + '?shot=_home'], true));
  pad = r && r.size ? [W - r.size[0], H - r.size[1]] : [0, 0];
  return pad;
};
const audit = async (L) => {
  const p = await windowFor();
  const dom = await launch(['--window-size=' + (W + p[0]) + ',' + (H + p[1]), '--virtual-time-budget=60000', '--dump-dom', url + '?shot=lv' + L + '/_audit@' + AT], true);
  const r = reportOf(dom);
  if (!r) { console.log('level ' + L + ': the page gave no report (did it load? open it in a browser and look at the console)'); return 1; }
  if (r.error) { console.log('level ' + L + ': ' + r.error + (r.detail ? '\n' + nameLines(r.detail.split('\n').slice(0, 6).join('\n')) : '')); return 1; }
  const rows = r.beats || [];
  const lens = rows.map((b) => b.leader).filter((x) => x != null).sort((a, b) => a - b);
  let bad = 0;
  const say = (b, what) => { bad++; console.log('  ' + b.at.padEnd(16) + what); };
  console.log('audit · level ' + L + ' ' + manifest.levels[L].name + ' · ' + r.size.join('x') + ' · ' + rows.length + ' beats · layout ' + [...new Set(rows.map((b) => b.mode))].join('/'));
  rows.forEach((b) => {
    if (b.error) { say(b, 'ERROR ' + nameLines(b.error.split('\n').slice(0, 3).join(' | '))); return; }
    if (b.missing && b.missing.length) say(b, 'anchor missing: ' + b.missing.join(', '));
    if (b.drawError) say(b, 'ERROR in the ' + nameLines(String(b.drawError).split('\n').slice(0, 3).join(' | ')));
    if (b.hidden && b.hidden.length) say(b, 'names with no room: ' + b.hidden.join(' | '));
    if (b.leader != null && b.leader > 260) say(b, 'leader ' + b.leader + ' px (the note stands far from its part)');
  });
  console.log('  leaders: median ' + (lens[Math.floor(lens.length / 2)] || 0) + ' px, longest ' + (lens[lens.length - 1] || 0) + ' px (reference pages: median 60–125 px at 1440 × 900)');
  if (r.runError) { bad++; console.log('  an error was thrown while the page ran: ' + nameLines(r.runError.split('\n').slice(0, 4).join(' | '))); }
  console.log(bad ? '  ' + bad + ' finding' + (bad > 1 ? 's' : '') : '  nothing found');
  record((rec, now) => { rec.audits[size + '|' + L] = { page: manifest.fp.page, findings: bad, time: now }; });
  return bad;
};

// ---------- pictures and sheets ----------
const sheetHtml = (title, shots, tw, th) => '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#1b1d22;font:600 12px/16px ui-monospace,Consolas,monospace;color:#ffd866}' +
  '.g{display:grid;grid-template-columns:repeat(' + cols + ',' + tw + 'px);gap:0}.c{height:' + (th + 18) + 'px;overflow:hidden}.c img{display:block;width:' + tw + 'px;height:' + th + 'px}' +
  '.c span{display:block;height:18px;padding:1px 6px;white-space:nowrap;overflow:hidden;box-sizing:border-box}h1{font:600 12px/18px ui-monospace,Consolas,monospace;color:#9aa3b5;margin:0;padding:0 6px;height:18px}</style>' +
  '<h1>' + title + '</h1><div class="g">' + shots.map((s) => '<div class="c"><span>' + s.name + '</span><img src="' + s.file + '"></div>').join('') + '</div>';

const shoot = async (L) => {
  const lv = manifest.levels[L];
  const outDir = resolve(flag('out', join(dirname(pagePath), basename(pagePath).replace(/\.html?$/, '') + '-shots', size + '-lv' + L)));
  mkdirSync(outDir, { recursive: true });
  readdirSync(outDir).filter((f) => /\.(png|html)$/.test(f)).forEach((f) => rmSync(join(outDir, f)));
  const want = (id) => !onlySet || onlySet.has(id.split('.')[0]);
  const stops = [];
  if (flag('intro', false)) stops.push({ q: '_home', name: 'intro screen' });
  else {
    if (!onlySet) stops.push({ q: '_home', name: 'intro screen' });
    const walk = (list, tag) => list.filter(want).forEach((id) => {
      stops.push({ q: 'lv' + L + '/' + id + '@' + AT, name: tag + id });
      if (flag('motion', false) && lv.loops && lv.loops[id]) {
        [0.35, 0.7].forEach((f) => { const t = Math.round(lv.loops[id] * f * 10) / 10; stops.push({ q: 'lv' + L + '/' + id + '@' + t, name: tag + id + ' @' + t + 's' }); });
      }
    });
    walk(lv.path, '');
    walk(lv.dives || [], 'dive ');
  }
  stops.forEach((s, i) => { s.file = String(i).padStart(3, '0') + '-' + s.name.replace(/[^A-Za-z0-9.@]+/g, '_') + '.png'; });
  const t0 = Date.now();
  let failed = 0;
  await pool(stops, jobs, async (s) => {
    const f = join(outDir, s.file);
    await launch(['--window-size=' + W + ',' + H, '--virtual-time-budget=4000', '--screenshot=' + f, url + '?shot=' + encodeURIComponent(s.q).replace(/%2F/g, '/').replace(/%40/g, '@')], false);
    if (!existsSync(f) || statSync(f).size < 2000) { failed++; s.failed = true; }
  });
  const ok = stops.filter((s) => !s.failed);
  // the record: a step counts as photographed only when every one of its pictures came out
  const idOf = (s) => s.q.slice(s.q.indexOf('/') + 1).split('.')[0];
  const steps = [...new Set(stops.filter((s) => s.q !== '_home').map(idOf))];
  const done = steps.filter((id) => !stops.some((s) => s.failed && s.q !== '_home' && idOf(s) === id));
  const motion = !!flag('motion', false);
  const fps = (manifest.fp && manifest.fp.steps[L]) || {};
  record((rec, now) => {
    done.forEach((id) => {
      const k = size + '|' + L + '|' + id;
      const prev = rec.shots[k];
      rec.shots[k] = { fp: fps[id], motion: motion || !!(prev && prev.fp === fps[id] && prev.motion), time: now };
    });
    if (!onlySet && !flag('intro', false) && done.length === steps.length) rec.walks[size + '|' + L] = { page: manifest.fp.page, steps: done, time: now };
  });
  // contact sheets: 12 pictures each, as a page of thumbnails photographed by the same browser
  const tw = Math.round(1920 / cols);
  const th = Math.round(tw * H / W);
  const per = cols * (W < H ? 2 : 3);
  const sheets = [];
  for (let i = 0; i < ok.length; i += per) {
    const part = ok.slice(i, i + per);
    const name = 'sheet-' + String(sheets.length + 1).padStart(2, '0');
    const rows = Math.ceil(part.length / cols);
    writeFileSync(join(outDir, name + '.html'), sheetHtml(basename(pagePath) + ' · lv' + L + ' ' + lv.name + ' · ' + size + ' · ' + part[0].name + ' … ' + part[part.length - 1].name, part, tw, th));
    sheets.push({ name, w: cols * tw, h: 18 + rows * (th + 18) });
  }
  await pool(sheets, Math.min(jobs, 3), async (sh) => {
    await launch(['--window-size=' + sh.w + ',' + sh.h, '--virtual-time-budget=3000', '--screenshot=' + join(outDir, sh.name + '.png'), pathToFileURL(join(outDir, sh.name + '.html')).href], false);
  });
  sheets.forEach((sh) => { try { rmSync(join(outDir, sh.name + '.html')); } catch (e) { /* keep */ } });
  console.log('level ' + L + ' ' + lv.name + ' · ' + size + ': ' + ok.length + ' pictures, ' + sheets.length + ' contact sheets in ' + outDir + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)' + (failed ? '; ' + failed + ' failed' : ''));
  sheets.forEach((sh) => console.log('  ' + join(outDir, sh.name + '.png')));
  return failed;
};

let bad = 0;
for (const L of levels) bad += flag('audit', false) ? await audit(L) : await shoot(L);
process.exit(bad && flag('audit', false) ? 1 : 0);
