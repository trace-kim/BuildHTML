#!/usr/bin/env node
// guided-story new: starts a topic folder from the scaffold, and takes the reference pictures.
//   node new.mjs <name>-src          a new folder, then the reference pictures
//   node new.mjs --bar <name>-src    the reference pictures only (for a folder started earlier)
// The folder gets the scaffold's files (they build as they are: a shelf of the kit's parts, with
// placeholder text) and two notes to write before any code: research.md and brief.md. The reference pictures
// are two chapters of the worked example (examples/pellicle), photographed the way your own page will be, in
// <name>-shots/bar/: what "done" looks like, and proof that the build and the pictures work on this machine.
import { cpSync, existsSync, readdirSync, mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname, resolve, basename, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const barOnly = args.includes('--bar');
const dest = args.find((a) => !a.startsWith('--'));
if (!dest) { console.error('usage: node new.mjs <name>-src  |  node new.mjs --bar <name>-src'); process.exit(2); }
const out = resolve(dest);
// paths as the reader types them: relative, forward slashes (they work in every shell, backslashes do not)
const rel = (p) => { const r = (relative(process.cwd(), p) || '.').replace(/\\/g, '/'); return /\s/.test(r) ? '"' + r + '"' : r; };
const next = 'node ' + rel(join(here, 'next.mjs')) + ' ' + rel(out);

if (!barOnly) {
  if (existsSync(out) && readdirSync(out).length) { console.error(rel(out) + ' exists and is not empty. To continue it: ' + next); process.exit(1); }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, '..', 'assets', 'scaffold'), out, { recursive: true });
  console.log('created ' + rel(out) + '\n  research.md  write first: the facts, each with its source and how sure it is\n  brief.md     then: the picture, the chapters and every beat, before any scene code');
} else if (!existsSync(join(out, 'brief.md'))) {
  console.error(rel(out) + ' is not a topic folder (no brief.md)'); process.exit(2);
}

// ---------- the reference pictures ----------
const name = basename(out).replace(/-src$/, '');
const shotsDir = join(dirname(out), name + '-shots');
const barDir = join(shotsDir, 'bar');
const tmp = mkdtempSync(join(tmpdir(), 'gs-bar-'));
const page = join(tmp, 'pellicle.html');
console.log('taking the reference pictures (two chapters of examples/pellicle, about half a minute) …');
const b = spawnSync(process.execPath, [join(here, 'build.mjs'), join(here, '..', 'examples', 'pellicle'), page, '--quiet'], { encoding: 'utf8' });
if (b.status !== 0) {
  console.error('the worked example did not build:\n' + (b.stderr || b.stdout));
  rmSync(tmp, { recursive: true, force: true });
  process.exit(1);
}
const s = spawnSync(process.execPath, [join(here, 'shots.mjs'), page, '--only', 'principle,euvNeed', '--out', barDir], { encoding: 'utf8' });
rmSync(tmp, { recursive: true, force: true });
const sheets = existsSync(barDir) ? readdirSync(barDir).filter((f) => /^sheet-\d+\.png$/.test(f)) : [];
if (s.status !== 0 || !sheets.length) {
  console.error((s.stderr || s.stdout || '').trim() + '\n\nThe pictures could not be taken on this machine. A guided story is checked by looking at it, so this is a reason to stop and tell the user (SKILL.md, "When to stop", 3) unless you can point shots.mjs at a Chromium-based browser with --browser <path> or GS_BROWSER, then run: node ' + rel(join(here, 'new.mjs')) + ' --bar ' + rel(out));
  process.exit(3);
}
let rec = {};
try { rec = JSON.parse(readFileSync(join(shotsDir, 'record.json'), 'utf8')); } catch (e) { /* the first run */ }
rec.bar = { dir: 'bar', sheets, time: new Date().toISOString() };
writeFileSync(join(shotsDir, 'record.json'), JSON.stringify(rec, null, 1));
console.log('reference pictures: ' + sheets.map((f) => rel(join(barDir, f))).join(', ') + '\n\nnext: ' + next + '\n(run it whenever you finish something; it names the next action, until it prints DONE)');
