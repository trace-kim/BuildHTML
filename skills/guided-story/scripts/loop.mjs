#!/usr/bin/env node
// guided-story loop: run a coding agent again and again until next.mjs says the page is DONE.
//   node loop.mjs <name>-src --agent "<command>" [--request "<what the user asked>"] [--rounds 12] [--same 2]
//
// Some agents end their turn long before the work is finished, whatever the instructions say. This is the
// outer loop that does not depend on the agent deciding to continue: each round it runs next.mjs on the
// folder; if the page is not done, it starts the agent with a prompt that carries next.mjs's whole output,
// waits for it to end, and checks again.
//
// --agent   a shell command that runs your agent once, non-interactively, on a prompt. The prompt is written
//           to the command's standard input, and to a file whose path replaces {prompt_file} in the command.
//           Claude Code, for example: --agent "claude -p --permission-mode acceptEdits". Other agents: use
//           their own non-interactive mode, with the permission to edit files and run commands in this folder.
// --request what the user asked for, given to the agent in every round (the page's subject, levels, sources).
// --rounds  the most rounds to run (default 12).
// --same    stop when the agent has changed nothing in the folder or its pictures for this many rounds in a
//           row (default 2): it is stuck or waiting for an answer, and a person should look.
// The folder may not exist yet: the first round then asks the agent to start it.
// Exit code: 0 done, 1 stopped before done (rounds or no progress), 2 bad usage.
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(here, '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const valued = new Set(['--agent', '--request', '--rounds', '--same']);
const srcArg = args.find((a, i) => !a.startsWith('--') && !(i > 0 && valued.has(args[i - 1])));
const agent = opt('agent');
if (!srcArg || !agent) {
  console.error('usage: node loop.mjs <name>-src --agent "<command>" [--request "<what the user asked>"] [--rounds 12] [--same 2]');
  process.exit(2);
}
const SRC = resolve(srcArg);
const request = opt('request', '');
const rounds = Math.max(1, parseInt(opt('rounds', '12'), 10) || 12);
const same = Math.max(1, parseInt(opt('same', '2'), 10) || 2);
const fwd = (p) => p.replace(/\\/g, '/');

const check = () => {
  const r = spawnSync(process.execPath, [join(here, 'next.mjs'), SRC], { encoding: 'utf8', cwd: dirname(SRC) });
  return { code: r.status, out: ((r.stdout || '') + (r.stderr || '')).trim() };
};
const status = (out) => (out.match(/^(?:NOT DONE: step .*|DONE: .*)$/m) || ['(no status)'])[0];
// the state of the work: next.mjs's output and every file of the folder and of the picture record, so that
// work which does not change the counts (a fix to a picture, a better sentence) still counts as progress
const state = (out) => {
  const h = createHash('sha1').update(out);
  const add = (dir) => { if (!existsSync(dir)) return; readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).forEach((e) => { const p = join(dir, e.name); if (e.isDirectory()) add(p); else if (/\.(?:js|md|html|json|css)$/.test(e.name)) h.update(e.name).update(readFileSync(p)); }); };
  add(SRC);
  const rec = join(dirname(SRC), basename(SRC).replace(/-src$/, '') + '-shots', 'record.json');
  if (existsSync(rec)) h.update(readFileSync(rec));
  return h.digest('hex');
};

const prompt = (state) => [
  'You are making a guided-story page with the skill in ' + fwd(SKILL_DIR) + '. Read ' + fwd(join(SKILL_DIR, 'SKILL.md')) + ' first if you have not in this session; SKILL_DIR is ' + fwd(SKILL_DIR) + '.',
  'Work in ' + fwd(dirname(SRC)) + '. The page\'s source folder is ' + fwd(SRC) + '.',
  ...(request ? ['What the user asked for: ' + request] : []),
  '',
  ...(state
    ? ['next.mjs has just checked the folder. Its whole output:', '', state, '',
       'Do the action it names, run it again (node ' + fwd(join(here, 'next.mjs')) + ' ' + fwd(SRC) + '), and keep going until it prints DONE. Read its whole output every time.']
    : ['The folder does not exist yet. Start it with node ' + fwd(join(here, 'new.mjs')) + ' ' + fwd(SRC) + ', then run node ' + fwd(join(here, 'next.mjs')) + ' ' + fwd(SRC) + ' and do what it says until it prints DONE.'])
].join('\n');

const runAgent = (text) => new Promise((done) => {
  const dir = mkdtempSync(join(tmpdir(), 'gs-loop-'));
  const file = join(dir, 'prompt.txt');
  writeFileSync(file, text, 'utf8');
  const command = agent.split('{prompt_file}').join('"' + file + '"');
  const child = spawn(command, { shell: true, cwd: dirname(SRC), stdio: ['pipe', 'inherit', 'inherit'] });
  child.stdin.on('error', () => {}); // an agent that does not read its input
  child.stdin.end(text);
  child.on('close', (code) => { rmSync(dir, { recursive: true, force: true }); done(code); });
  child.on('error', (e) => { console.error('loop: could not start the agent: ' + e.message); rmSync(dir, { recursive: true, force: true }); done(-1); });
});

const seen = [];
for (let round = 1; round <= rounds; round++) {
  const exists = existsSync(join(SRC, 'brief.md'));
  const c = exists ? check() : null;
  if (c && c.code === 0) { console.log('loop: ' + status(c.out) + ' after ' + (round - 1) + ' round' + (round === 2 ? '' : 's')); process.exit(0); }
  const key = c ? state(c.out) : 'none';
  seen.push(key);
  if (seen.length > same && seen.slice(-same - 1).every((k) => k === key)) {
    console.log('loop: stopped, no progress: the agent changed nothing in ' + same + ' round' + (same === 1 ? '' : 's') + ' in a row.\n' + (c ? c.out : ''));
    process.exit(1);
  }
  console.log('loop: round ' + round + ' of ' + rounds + ': ' + (c ? status(c.out) : 'no folder yet') + '. Starting the agent.');
  const code = await runAgent(prompt(c && c.out));
  console.log('loop: the agent ended (exit ' + code + ').');
}
const last = existsSync(join(SRC, 'brief.md')) ? check() : { code: 1, out: 'NOT DONE: the agent did not start the folder' };
console.log('loop: ' + (last.code === 0 ? status(last.out) : 'stopped after ' + rounds + ' round' + (rounds === 1 ? '' : 's') + '. ' + status(last.out)));
process.exit(last.code === 0 ? 0 : 1);
