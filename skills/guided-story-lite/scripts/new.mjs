#!/usr/bin/env node
// guided-story-lite new: starts a topic folder from the starter and builds it once.
//   node new.mjs <name>-src
// The folder gets a starter that builds as it is (one station, one chapter, placeholder 견본 text): replace
// it file by file. Building it at once proves Node and the build work on this machine. No browser is used.
import { cpSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname, resolve, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dest = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!dest) { console.error('usage: node new.mjs <name>-src'); process.exit(2); }
const out = resolve(dest);
// never inside the skill: a failed cd once put a topic there
const slash = (p) => p.replace(/\\/g, '/') + '/';
if (slash(out).toLowerCase().startsWith(slash(resolve(here, '..')).toLowerCase())) {
  console.error('refusing to make the topic folder inside the skill (' + out + '): give the full path of the user\'s output folder, e.g. node new.mjs /path/to/output/' + basename(out));
  process.exit(2);
}
// paths as the reader types them: relative, forward slashes (they work in every shell)
const rel = (p) => { const r = (relative(process.cwd(), p) || '.').replace(/\\/g, '/'); return /\s/.test(r) ? '"' + r + '"' : r; };
const build = 'node ' + rel(join(here, 'build.mjs')) + ' ' + rel(out);

if (existsSync(out) && readdirSync(out).length) {
  console.error(rel(out) + ' exists and is not empty: this is a session to resume. Read its notes.md, list its files, then build it:\n  ' + build);
  process.exit(1);
}
mkdirSync(out, { recursive: true });
cpSync(join(here, '..', 'assets', 'starter'), out, { recursive: true });
const b = spawnSync(process.execPath, [join(here, 'build.mjs'), out, '--quiet'], { encoding: 'utf8' });
if (b.status !== 0) { console.error('the starter did not build on this machine:\n' + (b.stdout || '') + (b.stderr || '')); process.exit(1); }
const page = join(dirname(out), basename(out).replace(/-src$/, '') + '.html');
console.log('created ' + out.replace(/\\/g, '/') + ' (the starter builds: ' + rel(page) + ')\n' +
  '  notes.md     write first: the answer, terms, facts with sources, layout, one line a beat\n' +
  '  page.js      the title, intro and sources\n' +
  '  scene-1.js + ch-1.js, then scene-2.js + ch-2.js, …   one station and its chapter at a time, a build after each file\n' +
  '  about.html   last: what the page is based on, what it enlarges or leaves out\n' +
  'build: ' + build);
