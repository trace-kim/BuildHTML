#!/usr/bin/env node
// guided-story-edit CLI.
// Single entry point for editing standalone guided-story HTML pages in small, checked transactions.
//
// Commands:
//   find   <page.html> <words, address or number>
//   take   <page.html> <id> <part> [--own] [--anchor]
//          <page.html> every "<phrase>"
//          <page.html> lines <file>:<from>-<to>
//   put    <page.html> [--as-asked]
//   undo   <page.html>
//   drop   <page.html>
//   merge  <page.html> [<new file>]
//   list   <page.html>
//   shot   <page.html> <id> [--at <sec>] [--browser <path>]
//   sent   <page.html>
//   since  <page.html>
//   export <page.html> [<folder>]

import { readFileSync, existsSync, rmSync, copyFileSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePage, assemblePage, sha256, readEditsFromPage } from './lib/page.mjs';
import {
  editDirOf, syncStore, saveState, loadState, acquireLock,
  recordHistory, getLatestHistory, buildEditsRecord, atomicWriteFile, saveOutTxt, writeGz
} from './lib/store.mjs';
import { syntaxCheckScript, buildScriptLineMapper, checkTextRules, diffStructureProblems } from './lib/check.mjs';
import { runFind } from './lib/find.mjs';
import { runTake, preparePendingWorkFiles } from './lib/parts.mjs';
import { computeTouchedBeats, runSceneCapture, diffSceneCaptures } from './lib/runtime.mjs';
import { runMerge, runSent, runSince } from './lib/merge.mjs';
import { runShot, findBrowser } from './lib/shot.mjs';
import { runExport, findSiblingSrcDir } from './lib/export.mjs';

const SCRIPT_PATH = fileURLToPath(import.meta.url).replace(/\\/g, '/');
const EDIT_CMD = `node "${SCRIPT_PATH}"`;

// Enforce <= 40 lines output, keeping first line (status) and last line (NEXT:) intact.
function emit(pagePath, lines, exitCode) {
  let outLines = lines.slice();
  if (outLines.length > 40) {
    const head = outLines.slice(0, 38);
    const tail = outLines[outLines.length - 1];
    outLines = [...head, `… (${outLines.length - 39} more lines omitted)`, tail];
  }
  const text = outLines.join('\n');
  if (pagePath) saveOutTxt(pagePath, text);
  if (exitCode === 0) console.log(text);
  else console.error(text);
  process.exit(exitCode);
}

function usage(msg) {
  const lines = [
    `FAILED: ${msg || 'usage: edit.mjs <find|take|put|undo|drop|merge|list|shot|sent|since|export> <page.html> ...'}`,
    `NEXT: ${EDIT_CMD} find "<page.html>" <words, address or number>`
  ];
  console.error(lines.join('\n'));
  process.exit(2);
}

function formatAbilitiesLine(model) {
  const a = model.abilities;
  const caps = [];
  caps.push(a.hasFileMap ? (a.isLite ? 'lite page' : 'full page') : 'older page (no file map)');
  caps.push(a.canSceneCheck ? 'Node scene check' : 'no Node scene check');
  caps.push(a.hasStatic ? 'text-only copy' : 'no text-only copy');
  caps.push(a.hasShotMode ? 'shot mode' : 'no shot mode');
  return caps.join(' · ');
}

function checkNewVersionOverlay(sync, absPage) {
  if (sync.externalChange === 'new-version') {
    emit(absPage, [
      `ASK: a new version was saved over ${basename(absPage)} since your last edit; your earlier fixes are safe in current.html.gz`,
      `NEXT: ${EDIT_CMD} merge "${absPage}"`
    ], 0);
  }
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length < 2) usage('need a command and a page path');

  const cmd = argv[0].toLowerCase();
  const pageArg = argv[1];
  const rest = argv.slice(2);
  const absPage = resolve(pageArg).replace(/\\/g, '/');

  if (!existsSync(absPage)) {
    emit(null, [
      `FAILED: page not found: ${absPage}`,
      `NEXT: check the file path and run ${EDIT_CMD} find "<page.html>" <words>`
    ], 2);
  }

  // Commands that manage their own file loading
  if (cmd === 'merge') {
    const newFile = rest.find((a) => !a.startsWith('--')) || null;
    const unlock = acquireLock(absPage);
    let res;
    try {
      res = await runMerge(absPage, newFile, EDIT_CMD);
    } finally {
      unlock();
    }
    emit(absPage, res.lines, res.code);
    return;
  }

  if (cmd === 'sent') {
    const res = await runSent(absPage, EDIT_CMD);
    emit(absPage, res.lines, res.code);
    return;
  }

  if (cmd === 'since') {
    const res = await runSince(absPage, EDIT_CMD);
    emit(absPage, res.lines, res.code);
    return;
  }

  // Load and parse page
  const rawHtml = readFileSync(absPage, 'utf8');
  const model = await parsePage(rawHtml);

  if (cmd === 'export') {
    const folder = rest.find((a) => !a.startsWith('--')) || null;
    const res = runExport(model, absPage, folder, EDIT_CMD);
    emit(absPage, res.lines, res.code);
    return;
  }

  if (cmd === 'shot') {
    const idArg = rest.find((a) => !a.startsWith('--'));
    if (!idArg) usage('shot requires a beat id');
    const atIdx = rest.indexOf('--at');
    const atSec = atIdx >= 0 && rest[atIdx + 1] ? Number(rest[atIdx + 1]) : 6;
    const brIdx = rest.indexOf('--browser');
    const browserPath = brIdx >= 0 && rest[brIdx + 1] ? rest[brIdx + 1] : null;
    const noBrowser = rest.includes('--no-browser');
    const res = await runShot(model, absPage, idArg, { browserPath, atSec, noBrowser }, EDIT_CMD);
    emit(absPage, res.lines, res.code);
    return;
  }

  if (!model.abilities.canParse) {
    emit(absPage, [
      `FAILED: could not parse this HTML page's script (${model.abilities.parseError || 'no script found'})`,
      'NEXT: tell the user this page cannot be edited automatically by guided-story-edit.'
    ], 1);
  }

  // Sync store (detects new version saved over page!)
  const sync = syncStore(absPage, model);
  const state = sync.state;

  if (cmd === 'list') {
    if (sync.externalChange === 'new-version') {
      emit(absPage, [
        `ASK: a new version was saved over ${basename(absPage)}; earlier fixes are safe in current.html.gz`,
        `abilities ${formatAbilitiesLine(model)}`,
        `NEXT: ${EDIT_CMD} merge "${absPage}"`
      ], 0);
    }
    const ed = readEditsFromPage(model);
    const fixes = (ed && Array.isArray(ed.fixes)) ? ed.fixes : [];
    const pending = Object.keys(state.pending || {});
    const lines = [
      `OK list: ${basename(absPage)} (${fixes.length} fix${fixes.length === 1 ? '' : 'es'}, ${pending.length} pending)`,
      `abilities ${formatAbilitiesLine(model)}`
    ];
    for (const f of fixes.slice(-20)) {
      const partsDesc = (f.parts || []).map((p) => p.part).join('+');
      lines.push(`  fix ${String(f.n).padEnd(3)} ${f.date || ''}  [${partsDesc}]  ${f.asked || ''}`);
    }
    if (pending.length) {
      lines.push(`pending   ${pending.join(', ')}`);
      lines.push(`NEXT: edit the pending work file(s), then: ${EDIT_CMD} put "${absPage}"    (or: drop)`);
    } else {
      lines.push(`NEXT: ${EDIT_CMD} find "${absPage}" <words, address or number>`);
    }
    emit(absPage, lines, 0);
    return;
  }

  if (cmd === 'drop') {
    const dir = editDirOf(absPage);
    const names = Object.keys(state.pending || {});
    for (const n of names) {
      const p = join(dir, n);
      if (existsSync(p)) rmSync(p, { force: true });
    }
    state.pending = {};
    state.failCounts = {};
    saveState(absPage, state);
    emit(absPage, [
      `OK drop: discarded ${names.length} pending work file${names.length === 1 ? '' : 's'}`,
      `NEXT: ${EDIT_CMD} find "${absPage}" <words, address or number>`
    ], 0);
    return;
  }

  if (cmd === 'undo') {
    const unlock = acquireLock(absPage);
    let out = null;
    try {
      const latest = getLatestHistory(absPage);
      if (!latest || !latest.beforeHtml) {
        out = {
          lines: [
            'FAILED: nothing to undo (no previous put in history/)',
            `NEXT: ${EDIT_CMD} find "${absPage}" <words, address or number>`
          ],
          code: 1
        };
      } else {
        const dir = editDirOf(absPage);
        atomicWriteFile(absPage, latest.beforeHtml);
        writeGz(join(dir, 'current.html.gz'), latest.beforeHtml);
        // Restore work files from history slot back into editDir and state.pending
        state.pending = {};
        const restored = [];
        for (const wf of (latest.meta.workFiles || [])) {
          const src = join(latest.slot, wf.name);
          const dst = join(dir, wf.name);
          if (existsSync(src)) {
            copyFileSync(src, dst);
            state.pending[wf.name] = wf.meta;
            restored.push(dst.replace(/\\/g, '/'));
          }
        }
        rmSync(latest.slot, { recursive: true, force: true });
        state.lastHash = sha256(latest.beforeHtml);
        state.failCounts = {};
        saveState(absPage, state);
        out = {
          lines: [
            `OK undo: restored ${basename(absPage)} to before put ${latest.meta.putN}`,
            ...(restored.length ? [`restored  ${restored.join(', ')}`] : []),
            `NEXT: edit the restored file(s) and run ${EDIT_CMD} put "${absPage}", or ${EDIT_CMD} drop "${absPage}"`
          ],
          code: 0
        };
      }
    } finally {
      unlock();
    }
    emit(absPage, out.lines, out.code);
    return;
  }

  // For find, take, put: check if a new version was saved over the page first!
  checkNewVersionOverlay(sync, absPage);

  if (cmd === 'find') {
    const query = rest.join(' ').trim();
    const res = runFind(model, query, EDIT_CMD, absPage);
    const pending = Object.keys(state.pending || {});
    if (pending.length) {
      res.lines.splice(res.lines.length - 1, 0, `pending   ${pending.join(', ')} (finish with put or clear with drop)`);
    }
    emit(absPage, res.lines, res.code);
    return;
  }

  if (cmd === 'take') {
    const res = runTake(model, state, absPage, rest, EDIT_CMD);
    if (res.ok && !res.outlineOnly) {
      saveState(absPage, state);
    }
    emit(absPage, res.lines, res.code);
    return;
  }

  if (cmd === 'put') {
    const asAsked = rest.includes('--as-asked');
    const noBrowser = rest.includes('--no-browser');
    const unlock = acquireLock(absPage);
    let result = null;
    try {
      result = await executePut({ model, state, absPage, rawHtml, asAsked, noBrowser });
    } finally {
      unlock();
    }
    emit(absPage, result.lines, result.code);
    return;
  }

  usage(`unknown command "${cmd}"`);
}

async function executePut({ model, state, absPage, rawHtml, asAsked, noBrowser }) {
  const pendingNames = Object.keys(state.pending || {});
  if (!pendingNames.length) {
    return {
      lines: [
        'FAILED: no pending work files to put',
        `NEXT: ${EDIT_CMD} find "${absPage}" <words, address or number>`
      ],
      code: 1
    };
  }

  const bumpFail = (failLines, culpritFiles) => {
    const files = culpritFiles && culpritFiles.length ? culpritFiles : pendingNames;
    let hitLimit = false;
    for (const f of files) {
      state.failCounts[f] = (state.failCounts[f] || 0) + 1;
      if (state.failCounts[f] >= 3) hitLimit = true;
    }
    saveState(absPage, state);
    if (hitLimit) {
      return {
        lines: [
          ...failLines,
          'limit     3 failed puts on the same work file: stop retrying.',
          `NEXT: ${EDIT_CMD} drop "${absPage}"    (then tell the user what failed)`
        ],
        code: 1
      };
    }
    return {
      lines: [
        ...failLines,
        `NEXT: fix the work file and run: ${EDIT_CMD} put "${absPage}"`
      ],
      code: 1
    };
  };

  // Step 2 & 3: read work files and prepare splices
  const prep = preparePendingWorkFiles(model, state, absPage);
  if (!prep.ok) {
    return bumpFail(
      ['FAILED: ' + prep.errors[0].message, ...prep.errors.slice(1, 5).map((e) => '  ' + e.message)],
      prep.errors.map((e) => e.file)
    );
  }

  // If no files actually changed (all unchanged/skipped)
  if (!prep.appliedFiles.length) {
    const dir = editDirOf(absPage);
    for (const sk of prep.skippedFiles) {
      const p = join(dir, sk.name);
      if (existsSync(p)) rmSync(p, { force: true });
      delete state.pending[sk.name];
      delete state.failCounts[sk.name];
    }
    saveState(absPage, state);
    const mergeKept = prep.mergeResolved.filter((m) => m.keptNew);
    const lines = [];
    if (mergeKept.length) {
      lines.push(`OK put: no changes written; ${mergeKept.length} merge decision${mergeKept.length === 1 ? '' : 's'} left as the new version`);
      for (const m of mergeKept) lines.push(`  left as the new version: fix ${m.meta.mergeDecision.fixN} (${m.meta.mergeDecision.loc})`);
    } else {
      lines.push('OK put: no changes in pending work file(s), removed them (page unchanged)');
    }
    lines.push('NEXT: tell the user the lines above. Another fix: find. Otherwise stop.');
    return { lines, code: 0 };
  }

  // Step 6: Text rules on changed strings (before splicing so line/file names stay crisp)
  const textRes = checkTextRules(prep.textRuleChecks, { asAsked });
  if (textRes.problems.length) {
    const hasLintOnly = textRes.problems.every((p) => !/lost|unclosed|more than one|no Korean|U\+FFFD/i.test(p));
    const hint = hasLintOnly ? ' (use --as-asked if the user dictated this exact wording)' : '';
    return bumpFail(
      [`FAILED: text check found ${textRes.problems.length} problem${textRes.problems.length === 1 ? '' : 's'}${hint}`,
        ...textRes.problems.slice(0, 8).map((p) => '  ' + p)],
      prep.appliedFiles.map((f) => f.name)
    );
  }

  // Step 3 + 4 + 9 preview: assemble with edits record
  const fixN = state.nextFix || 1;
  const fixRecord = {
    n: fixN,
    date: new Date().toISOString().slice(0, 10),
    asked: [...new Set(prep.askedList)].join('; '),
    parts: prep.fixParts
  };
  const editsRecord = buildEditsRecord(model, state, fixRecord);

  let assembled;
  try {
    const rawSplicedScriptOnly = model.mainScript
      ? (() => {
        const msStart = model.mainScript.bodyStart;
        const msEnd = model.mainScript.bodyEnd;
        const scriptEdits = prep.spliceEdits
          .filter((e) => e.start >= msStart && e.end <= msEnd)
          .map((e) => ({ start: e.start - msStart, end: e.end - msStart, text: e.text }))
          .sort((a, b) => b.start - a.start);
        let s = model.mainScript.body;
        for (const e of scriptEdits) s = s.slice(0, e.start) + e.text + s.slice(e.end);
        return s;
      })()
      : null;

    // Step 4: Syntax check of whole script (mapped to work file & line!)
    if (rawSplicedScriptOnly !== null) {
      const lineMapper = buildScriptLineMapper(rawSplicedScriptOnly, prep.spliceRanges);
      const syn = syntaxCheckScript(rawSplicedScriptOnly, lineMapper);
      if (!syn.ok) {
        return bumpFail(
          ['FAILED: ' + syn.error],
          syn.workFile ? [syn.workFile] : prep.appliedFiles.map((f) => f.name)
        );
      }
    }

    assembled = await assemblePage(model, prep.spliceEdits, { editsRecord, textChanges: prep.textChanges });
  } catch (err) {
    return bumpFail(['FAILED: ' + err.message], prep.appliedFiles.map((f) => f.name));
  }

  const afterModel = await parsePage(assembled.html);

  // Step 5: Content / structure check (only NEW problems introduced by this edit stop put!)
  const newStructProbs = diffStructureProblems(model, afterModel);
  if (newStructProbs.length) {
    return bumpFail(
      [`FAILED: content check found ${newStructProbs.length} new problem${newStructProbs.length === 1 ? '' : 's'}`,
        ...newStructProbs.slice(0, 8).map((p) => '  ' + p)],
      prep.appliedFiles.map((f) => f.name)
    );
  }

  // Step 7 & 8: Scene check when anything other than plain text changed
  const pictureLines = [];
  let firstTouchedBeat = null;
  if (prep.needsSceneCheck) {
    if (model.abilities.canSceneCheck) {
      const touched = computeTouchedBeats(afterModel, prep.touchedHints);
      firstTouchedBeat = [...touched.primaryIds][0] || null;
      const afterScript = afterModel.mainScript ? afterModel.mainScript.body : '';
      const lineMapper = buildScriptLineMapper(afterScript, prep.spliceRanges);
      const beforeCap = runSceneCapture(model, { beatIds: touched.allIds, timeBudgetMs: 12000 });
      const afterCap = runSceneCapture(afterModel, { beatIds: touched.allIds, timeBudgetMs: 12000, lineMapper });
      const beforeProbs = new Set(beforeCap.problems);
      const newRuntimeProbs = afterCap.problems.filter((p) => !beforeProbs.has(p));
      if (newRuntimeProbs.length) {
        return bumpFail(
          ['FAILED: scene check error in edited code:', ...newRuntimeProbs.slice(0, 6).map((p) => '  ' + p)],
          prep.appliedFiles.map((f) => f.name)
        );
      }
      const diff = diffSceneCaptures(beforeCap, afterCap, touched);
      pictureLines.push('picture   worked out in Node, no browser, at 6 s of the beat:');
      pictureLines.push(...diff.lines);
      if (afterCap.timedOutSoft) pictureLines.push('  note: time budget reached; remaining beats skipped');
    } else {
      pictureLines.push('picture   not checked in Node (older page without engine scene sandbox)');
    }
  }

  // Step 10: Write page atomically, archive history, clean up applied & skipped work files
  const putN = state.nextPut || 1;
  const dir = editDirOf(absPage);
  atomicWriteFile(absPage, assembled.html);
  recordHistory(absPage, state, {
    putN,
    beforeHtml: rawHtml,
    afterHtml: assembled.html,
    summary: prep.appliedFiles.map((f) => f.meta.target).join(', '),
    workFiles: prep.appliedFiles,
    fixRecord
  });

  for (const sk of prep.skippedFiles) {
    const p = join(dir, sk.name);
    if (existsSync(p)) rmSync(p, { force: true });
  }
  for (const f of [...prep.appliedFiles, ...prep.skippedFiles]) {
    delete state.pending[f.name];
    delete state.failCounts[f.name];
  }
  state.lastHash = sha256(assembled.html);
  state.nextPut = putN + 1;
  state.nextFix = fixN + 1;
  saveState(absPage, state);

  const nChanges = prep.fixParts.length;
  const lines = [];
  lines.push(`OK put ${putN}: ${nChanges} change${nChanges === 1 ? '' : 's'} written to ${basename(absPage)}`);
  lines.push('changed   ' + prep.appliedFiles.map((f) => f.meta.target).join(' · '));
  for (const mk of prep.mergeResolved.filter((m) => m.keptNew)) {
    lines.push(`kept new  fix ${mk.meta.mergeDecision.fixN} (${mk.meta.mergeDecision.loc}) left as the new version`);
  }
  if (textRes.notes.length) {
    lines.push('notes     ' + textRes.notes.slice(0, 3).join('; '));
  }
  for (const n of assembled.notes) lines.push('note      ' + n);
  if (pictureLines.length) lines.push(...pictureLines);

  if (prep.needsSceneCheck) {
    const hasBr = !noBrowser && Boolean(findBrowser());
    if (!hasBr || !model.abilities.hasShotMode) {
      lines.push('not done  no picture was taken (no browser found), so how it looks is unchecked');
    } else if (firstTouchedBeat) {
      lines.push(`not done  no picture was taken yet (optional: ${EDIT_CMD} shot "${absPage}" ${firstTouchedBeat})`);
    }
  }

  const siblingSrc = findSiblingSrcDir(absPage);
  if (siblingSrc) {
    lines.push(`warning   ${basename(siblingSrc)}/ lies beside this page: rebuilding from it would undo this fix`);
  }
  lines.push(`undo      ${EDIT_CMD} undo "${absPage}"`);

  const stillPending = Object.keys(state.pending || {});
  if (stillPending.length) {
    lines.push(`NEXT: ${stillPending.length} pending work file(s) remain; edit them and run ${EDIT_CMD} put "${absPage}"`);
  } else {
    lines.push('NEXT: tell the user the lines above. Another fix: find. Otherwise stop.');
  }
  return { lines, code: 0 };
}

main().catch((err) => {
  console.error('FAILED: ' + (err && err.message ? err.message : String(err)));
  console.error(`NEXT: check the command and try again`);
  process.exit(1);
});
