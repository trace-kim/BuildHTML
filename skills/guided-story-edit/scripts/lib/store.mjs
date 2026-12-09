import {
  readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync,
  rmSync, renameSync, statSync, openSync, closeSync, unlinkSync
} from 'node:fs';
import { join, dirname, basename, resolve } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { sha256, readEditsFromPage } from './page.mjs';

export function editDirOf(pagePath) {
  const abs = resolve(pagePath);
  const name = basename(abs).replace(/\.html?$/i, '');
  return join(dirname(abs), name + '-edit');
}

export function ensureEditDir(pagePath) {
  const dir = editDirOf(pagePath);
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(dir, 'received'), { recursive: true });
  mkdirSync(join(dir, 'history'), { recursive: true });
  return dir;
}

export function statePathOf(pagePath) {
  return join(editDirOf(pagePath), 'state.json');
}

export function loadState(pagePath) {
  const p = statePathOf(pagePath);
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

export function saveState(pagePath, state) {
  const dir = ensureEditDir(pagePath);
  const p = join(dir, 'state.json');
  const tmp = p + '.tmp.' + process.pid;
  writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  renameSync(tmp, p);
}

export function writeGz(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmp = filePath + '.tmp.' + process.pid;
  writeFileSync(tmp, gzipSync(Buffer.from(content, 'utf8')));
  renameSync(tmp, filePath);
}

export function readGz(filePath) {
  if (!existsSync(filePath)) return null;
  return gunzipSync(readFileSync(filePath)).toString('utf8');
}

export function atomicWriteFile(filePath, content) {
  const tmp = filePath + '.tmp.' + process.pid + '.' + Date.now();
  writeFileSync(tmp, content, 'utf8');
  renameSync(tmp, filePath);
}

export function saveOutTxt(pagePath, text) {
  try {
    const dir = editDirOf(pagePath);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'out.txt'), text.endsWith('\n') ? text : text + '\n', 'utf8');
  } catch {
    // best effort
  }
}

export function acquireLock(pagePath) {
  const dir = ensureEditDir(pagePath);
  const lockPath = join(dir, '.lock');
  try {
    const fd = openSync(lockPath, 'wx');
    writeFileSync(fd, JSON.stringify({ pid: process.pid, time: new Date().toISOString() }));
    closeSync(fd);
    return () => { try { unlinkSync(lockPath); } catch { /* ignore */ } };
  } catch (err) {
    // Check if stale (> 5 minutes)
    try {
      const st = statSync(lockPath);
      if (Date.now() - st.mtimeMs > 5 * 60 * 1000) {
        unlinkSync(lockPath);
        const fd = openSync(lockPath, 'wx');
        writeFileSync(fd, JSON.stringify({ pid: process.pid, time: new Date().toISOString() }));
        closeSync(fd);
        return () => { try { unlinkSync(lockPath); } catch { /* ignore */ } };
      }
    } catch { /* ignore */ }
    throw new Error('another edit command is running on this page (lock file: ' + lockPath.replace(/\\/g, '/') + ')');
  }
}

// Initialize or synchronize state on contact with pagePath.
// Returns { state, externalChange: null | 'new-version' | 'external-edit', diskHash, diskHtml }
export function syncStore(pagePath, model) {
  const abs = resolve(pagePath);
  const diskHtml = model.raw;
  const diskHash = sha256(diskHtml);
  let state = loadState(abs);

  if (!state) {
    const dir = ensureEditDir(abs);
    const existingEdits = readEditsFromPage(model);
    const refHash = existingEdits && existingEdits.reference ? existingEdits.reference : diskHash;
    const earlier = existingEdits && Array.isArray(existingEdits.earlier) ? existingEdits.earlier.slice() : [];
    const fixes = existingEdits && Array.isArray(existingEdits.fixes) ? existingEdits.fixes : [];
    const maxN = fixes.reduce((m, f) => Math.max(m, f.n || 0), 0);

    // Save initial copy as reference (only if page has no edits yet, it IS the reference)
    const refFile = refHash.slice(0, 12) + '.html.gz';
    if (!existingEdits) {
      writeGz(join(dir, 'received', refFile), diskHtml);
    }
    writeGz(join(dir, 'current.html.gz'), diskHtml);

    state = {
      page: abs,
      lastHash: diskHash,
      referenceHash: refHash,
      referenceFile: !existingEdits ? refFile : null,
      earlierHashes: earlier,
      nextPut: 1,
      nextFix: maxN + 1,
      abilities: model.abilities,
      regionMatch: model.regionMatch,
      pending: {},
      failCounts: {},
      sent: null
    };
    saveState(abs, state);
    return { state, externalChange: null, diskHash, diskHtml };
  }

  if (state.lastHash === diskHash) {
    return { state, externalChange: null, diskHash, diskHtml };
  }

  // Page changed outside the tool!
  const currentHtml = readGz(join(editDirOf(abs), 'current.html.gz'));
  const hasRecordedFixes = (() => {
    if (!currentHtml) return false;
    const m = /<script type="application\/json" id="st-(?:manifest|edits)">([\s\S]*?)<\/script>/.exec(currentHtml);
    if (!m) return false;
    try {
      const obj = JSON.parse(m[1]);
      const ed = obj.edits || obj;
      return Array.isArray(ed.fixes) && ed.fixes.length > 0;
    } catch { return false; }
  })();

  // Determine whether the file on disk is a new version saved over the page.
  // Heuristics: if current.html.gz has recorded fixes AND the file on disk does NOT have our edits record (or has a different manifest/length/engine), it's a new version saved over!
  const diskEdits = readEditsFromPage(model);
  const diskHasOurRef = diskEdits && diskEdits.reference === state.referenceHash;
  if (hasRecordedFixes && !diskHasOurRef) {
    return { state, externalChange: 'new-version', diskHash, diskHtml };
  }

  return { state, externalChange: 'external-edit', diskHash, diskHtml };
}

export function recordHistory(pagePath, state, { putN, beforeHtml, afterHtml, summary, workFiles, fixRecord }) {
  const dir = editDirOf(pagePath);
  const histDir = join(dir, 'history');
  mkdirSync(histDir, { recursive: true });
  const slot = join(histDir, 'put-' + String(putN).padStart(4, '0'));
  mkdirSync(slot, { recursive: true });
  writeGz(join(slot, 'before.html.gz'), beforeHtml);
  writeFileSync(join(slot, 'meta.json'), JSON.stringify({
    putN,
    date: new Date().toISOString(),
    summary,
    fixN: fixRecord ? fixRecord.n : null,
    workFiles: workFiles.map((w) => ({ name: w.name, meta: w.meta }))
  }, null, 2), 'utf8');

  for (const wf of workFiles) {
    const src = join(dir, wf.name);
    if (existsSync(src)) {
      renameSync(src, join(slot, wf.name));
    }
  }

  // Update current.html.gz
  writeGz(join(dir, 'current.html.gz'), afterHtml);

  // Prune to last 10 puts
  const entries = readdirSync(histDir)
    .filter((d) => /^put-\d+$/.test(d))
    .sort();
  while (entries.length > 10) {
    const oldest = entries.shift();
    rmSync(join(histDir, oldest), { recursive: true, force: true });
  }
}

export function getLatestHistory(pagePath) {
  const histDir = join(editDirOf(pagePath), 'history');
  if (!existsSync(histDir)) return null;
  const entries = readdirSync(histDir)
    .filter((d) => /^put-\d+$/.test(d))
    .sort();
  if (!entries.length) return null;
  const latest = entries[entries.length - 1];
  const slot = join(histDir, latest);
  const metaPath = join(slot, 'meta.json');
  if (!existsSync(metaPath)) return null;
  return {
    name: latest,
    slot,
    meta: JSON.parse(readFileSync(metaPath, 'utf8')),
    beforeHtml: readGz(join(slot, 'before.html.gz'))
  };
}

export function buildEditsRecord(pageModel, state, newFix) {
  const existing = readEditsFromPage(pageModel) || {
    reference: state.referenceHash,
    earlier: state.earlierHashes || [],
    fixes: []
  };
  const fixes = Array.isArray(existing.fixes) ? existing.fixes.slice() : [];
  if (newFix) fixes.push(newFix);
  return {
    reference: existing.reference || state.referenceHash,
    earlier: Array.isArray(existing.earlier) ? existing.earlier : (state.earlierHashes || []),
    fixes
  };
}
