import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  parsePage, assemblePage, encodeJsString, sha256, readEditsFromPage
} from './page.mjs';
import { syntaxCheckScript, diffStructureProblems, checkTextRules } from './check.mjs';
import { computeTouchedBeats, runSceneCapture } from './runtime.mjs';
import { fuzzyScore } from './find.mjs';
import {
  editDirOf, ensureEditDir, readGz, writeGz, atomicWriteFile, saveState, loadState
} from './store.mjs';

// Pure-JS 3-way line merge (LCS-based diff against base).
// Returns { ok: true, text } or { ok: false }.
export function diff3Lines(baseStr, oursStr, theirsStr) {
  const base = baseStr.replace(/\r\n/g, '\n').split('\n');
  const ours = oursStr.replace(/\r\n/g, '\n').split('\n');
  const theirs = theirsStr.replace(/\r\n/g, '\n').split('\n');

  const diffHunks = (a, b) => {
    const n = a.length;
    const m = b.length;
    if (n * m > 250000) return null; // too big for DP
    const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    // Extract edit hunks: { a0, a1, rep: string[] }
    const hunks = [];
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { i++; j++; continue; }
      const a0 = i, b0 = j;
      while ((i < n || j < m) && !(i < n && j < m && a[i] === b[j])) {
        if (i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1])) i++;
        else j++;
      }
      hunks.push({ a0, a1: i, rep: b.slice(b0, j) });
    }
    return hunks;
  };

  const hOurs = diffHunks(base, ours);
  const hTheirs = diffHunks(base, theirs);
  if (!hOurs || !hTheirs) return { ok: false };

  // Check for overlapping or touching hunks with differing replacements
  for (const ho of hOurs) {
    for (const ht of hTheirs) {
      const overlaps = ho.a0 <= ht.a1 && ht.a0 <= ho.a1;
      if (overlaps) {
        if (ho.a0 === ht.a0 && ho.a1 === ht.a1 && ho.rep.join('\n') === ht.rep.join('\n')) {
          continue; // identical change on both sides
        }
        return { ok: false };
      }
    }
  }

  // Merge non-overlapping hunks
  const all = [];
  for (const h of hOurs) all.push({ ...h, src: 'ours' });
  for (const h of hTheirs) {
    const dup = hOurs.some((ho) => ho.a0 === h.a0 && ho.a1 === h.a1 && ho.rep.join('\n') === h.rep.join('\n'));
    if (!dup) all.push({ ...h, src: 'theirs' });
  }
  all.sort((a, b) => a.a0 - b.a0 || a.a1 - b.a1);

  const out = [];
  let cursor = 0;
  for (const h of all) {
    if (h.a0 < cursor) return { ok: false };
    while (cursor < h.a0) out.push(base[cursor++]);
    for (const l of h.rep) out.push(l);
    cursor = h.a1;
  }
  while (cursor < base.length) out.push(base[cursor++]);
  return { ok: true, text: out.join('\n') };
}

// Compare two PageModels part by part and return a list of differences (used for out-of-tool edits & `since`).
export function diffPageParts(refModel, curModel) {
  const diffs = [];

  // 1. PAGE properties
  for (const [k, rp] of Object.entries(refModel.index.pageProps)) {
    const cp = curModel.index.pageProps[k];
    if (rp.isString && cp && cp.isString && rp.value !== cp.value) {
      diffs.push({ label: `PAGE.${k}`, part: 'page', kind: 'text', where: { scope: 'PAGE', field: k }, before: rp.value, after: cp.value });
    }
  }

  // 2. Chapters and Deep Dives (card fields + beats)
  const refSteps = new Map([...refModel.index.chapters, ...refModel.index.deep].map((s) => [s.id, s]));
  const curSteps = new Map([...curModel.index.chapters, ...curModel.index.deep].map((s) => [s.id, s]));

  for (const [id, cs] of curSteps) {
    const rs = refSteps.get(id);
    if (!rs) {
      diffs.push({ label: `chapter ${id} (added)`, part: 'card', kind: 'info', where: { step: id, field: 'added' }, before: '', after: id });
      continue;
    }
    for (const k of ['name', 'short', 'label', 'note', 'lead', 'fact']) {
      const rp = rs.props[k];
      const cp = cs.props[k];
      if (rp && rp.isString && cp && cp.isString && rp.value !== cp.value) {
        diffs.push({ label: `${id} ${k}`, part: 'card', kind: 'text', where: { step: id, field: k }, before: rp.value, after: cp.value });
      }
    }
    if (rs.props.brief && cs.props.brief) {
      if (rs.props.brief.isString && cs.props.brief.isString && rs.props.brief.value !== cs.props.brief.value) {
        diffs.push({ label: `${id} brief`, part: 'card', kind: 'text', where: { step: id, field: 'brief' }, before: rs.props.brief.value, after: cs.props.brief.value });
      } else if (rs.props.brief.entries && cs.props.brief.entries) {
        for (const [lv, rv] of Object.entries(rs.props.brief.entries)) {
          const cv = cs.props.brief.entries[lv];
          if (rv.isString && cv && cv.isString && rv.value !== cv.value) {
            diffs.push({ label: `${id} brief.${lv}`, part: 'card', kind: 'text', where: { step: id, field: `brief.${lv}` }, before: rv.value, after: cv.value });
          }
        }
      }
    }
    // Beats: align by exact text first, then pair remaining beats by position/similarity
    const rBeats = rs.beats.map((b, i) => ({ i, t: b.props.t && b.props.t.isString ? b.props.t.value : '' }));
    const cBeats = cs.beats.map((b, i) => ({ i, t: b.props.t && b.props.t.isString ? b.props.t.value : '' }));
    const rMatched = new Set();
    const cMatched = new Set();
    for (const rb of rBeats) {
      const match = cBeats.find((cb) => !cMatched.has(cb.i) && cb.t === rb.t);
      if (match) { rMatched.add(rb.i); cMatched.add(match.i); }
    }
    const rUn = rBeats.filter((rb) => !rMatched.has(rb.i));
    const cUn = cBeats.filter((cb) => !cMatched.has(cb.i));
    for (const rb of rUn) {
      // Find best match in cUn
      let best = null, bestSc = 0.25;
      for (const cb of cUn) {
        if (cMatched.has(cb.i)) continue;
        const sc = fuzzyScore(rb.t, cb.t) + (rb.i === cb.i ? 0.15 : 0);
        if (sc > bestSc) { bestSc = sc; best = cb; }
      }
      if (best && rb.t && best.t) {
        cMatched.add(best.i);
        diffs.push({ label: `${id}.${best.i + 1} text`, part: 'text', kind: 'text', where: { step: id, field: 't' }, before: rb.t, after: best.t });
      }
    }
    // Look labels
    if (rs.beats.length === cs.beats.length) {
      for (let i = 0; i < rs.beats.length; i++) {
        const rl = rs.beats[i].props.look && rs.beats[i].props.look.items;
        const cl = cs.beats[i].props.look && cs.beats[i].props.look.items;
        if (rl && cl && rl.length === cl.length) {
          for (let j = 0; j < rl.length; j++) {
            const ra = rl[j] && rl[j].elements && rl[j].elements[0];
            const ca = cl[j] && cl[j].elements && cl[j].elements[0];
            if (ra && ca && ra.type === 'string' && ca.type === 'string' && ra.value !== ca.value) {
              diffs.push({ label: `${id}.${i + 1} look`, part: 'text', kind: 'text', where: { step: id, field: 'look' }, before: ra.value, after: ca.value });
            }
          }
        }
      }
    }
  }
  for (const [id] of refSteps) {
    if (!curSteps.has(id)) {
      diffs.push({ label: `chapter ${id} (removed)`, part: 'card', kind: 'info', where: { step: id, field: 'removed' }, before: id, after: '' });
    }
  }

  // 3. About dialog
  if (refModel.regions.about && curModel.regions.about && refModel.regions.about.text !== curModel.regions.about.text) {
    diffs.push({ label: 'about (근거와 한계)', part: 'about', kind: 'about', where: { scope: 'about' }, before: refModel.regions.about.text, after: curModel.regions.about.text });
  }

  // 4. Named tables: VIEWS, DIRECT, DRAW, DATA, EMPH, ANCHOR, LOOPS, SOURCES
  const cmpNamed = (scope, part, refMap, curMap, rawRef, rawCur) => {
    for (const [k, ce] of curMap) {
      const re = refMap.get(k);
      if (!re) {
        diffs.push({ label: `${scope}.${k} (added)`, part, kind: 'info', where: { scope, name: k }, before: '', after: rawCur.slice(ce.start, ce.end) });
        continue;
      }
      const rTxt = rawRef.slice(re.start, re.end);
      const cTxt = rawCur.slice(ce.start, ce.end);
      if (rTxt !== cTxt) {
        diffs.push({ label: `${scope}.${k}`, part, kind: 'named', where: { scope, name: k }, before: rTxt, after: cTxt });
      }
    }
  };
  cmpNamed('VIEWS', 'camera', refModel.index.views, curModel.index.views, refModel.raw, curModel.raw);
  cmpNamed('DRAW', 'closeup', refModel.index.draw, curModel.index.draw, refModel.raw, curModel.raw);
  cmpNamed('DATA', 'labels', refModel.index.data, curModel.index.data, refModel.raw, curModel.raw);
  cmpNamed('EMPH', 'labels', refModel.index.emph, curModel.index.emph, refModel.raw, curModel.raw);
  cmpNamed('ANCHOR', 'anchor', refModel.index.anchors, curModel.index.anchors, refModel.raw, curModel.raw);
  for (const [k, cl] of curModel.index.loops) {
    const rl = refModel.index.loops.get(k);
    if (rl && String(rl.value) !== String(cl.value)) {
      diffs.push({ label: `LOOPS.${k}`, part: 'loop', kind: 'named', where: { scope: 'LOOPS', name: k }, before: String(rl.value), after: String(cl.value) });
    }
  }
  for (const [k, cs] of curModel.index.sources) {
    const rs = refModel.index.sources.get(k);
    if (rs) {
      if (rs.label !== cs.label) diffs.push({ label: `SOURCES.${k}.label`, part: 'sources', kind: 'named', where: { scope: 'SOURCES', name: k, field: 'label' }, before: rs.label, after: cs.label });
      if (rs.url !== cs.url) diffs.push({ label: `SOURCES.${k}.url`, part: 'sources', kind: 'named', where: { scope: 'SOURCES', name: k, field: 'url' }, before: rs.url, after: cs.url });
    }
  }
  // DIRECT phases
  for (const [dName, cd] of curModel.index.direct) {
    const rd = refModel.index.direct.get(dName);
    if (!rd) continue;
    for (const [ph, cp] of cd.phases) {
      const rp = rd.phases.get(ph);
      if (!rp) continue;
      const rTxt = refModel.raw.slice(rp.start, rp.end);
      const cTxt = curModel.raw.slice(cp.start, cp.end);
      if (rTxt !== cTxt) {
        diffs.push({ label: `DIRECT.${dName}.${ph}`, part: 'motion', kind: 'named', where: { scope: 'DIRECT', dir: dName, phase: ph }, before: rTxt, after: cTxt });
      }
    }
  }

  return diffs;
}

// Find a string literal matching `needle` inside newModel, preferring `where.step` / `where.scope`.
function findStringInModel(model, needle, where) {
  const candidates = [];
  const collectStep = (step) => {
    const out = [];
    for (const k of ['name', 'short', 'label', 'note', 'lead', 'fact']) {
      const p = step.props[k];
      if (p && p.isString) out.push({ ...p, locLabel: `${step.id} ${k}`, isBeat: false, allowRich: false });
    }
    if (step.props.brief) {
      if (step.props.brief.isString) out.push({ ...step.props.brief, locLabel: `${step.id} brief`, isBeat: false, allowRich: true });
      else if (step.props.brief.entries) {
        for (const [lv, v] of Object.entries(step.props.brief.entries)) {
          if (v.isString) out.push({ ...v, locLabel: `${step.id} brief.${lv}`, isBeat: false, allowRich: true });
        }
      }
    }
    if (step.props.terms && step.props.terms.items) {
      step.props.terms.items.forEach((it) => {
        if (!it || !it.elements) return;
        it.elements.slice(0, 2).forEach((el) => {
          if (el && el.type === 'string') out.push({ ...el, piece: step.piece, line: step.line, locLabel: `${step.id} term`, isBeat: false, allowRich: false });
        });
      });
    }
    if (step.props.more && step.props.more.items) {
      step.props.more.items.forEach((it) => {
        if (it && it.type === 'string') out.push({ ...it, piece: step.piece, line: step.line, locLabel: `${step.id} more`, isBeat: false, allowRich: true });
        else if (it && it.type === 'object' && it.props.t && it.props.t.isString) out.push({ ...it.props.t, locLabel: `${step.id} more`, isBeat: false, allowRich: true });
      });
    }
    for (const b of step.beats) {
      if (b.props.t && b.props.t.isString) out.push({ ...b.props.t, locLabel: `${step.id}.${b.k0 + 1} text`, isBeat: true, allowRich: true });
      if (b.props.look && b.props.look.items) {
        b.props.look.items.forEach((it) => {
          const el = it && it.elements && it.elements[0];
          if (el && el.type === 'string') out.push({ ...el, piece: b.piece, line: b.line, locLabel: `${step.id}.${b.k0 + 1} look`, isBeat: false, allowRich: false });
        });
      }
    }
    return out;
  };

  // 1. Preferred scope first
  if (where && where.scope === 'PAGE' && where.field && model.index.pageProps[where.field]) {
    const p = model.index.pageProps[where.field];
    if (p.isString && p.value === needle) {
      return { ...p, locLabel: `PAGE.${where.field}`, isBeat: false, allowRich: where.field === 'intro' || where.field === 'staticIntro' };
    }
  }
  if (where && where.step) {
    const step = [...model.index.chapters, ...model.index.deep].find((s) => s.id === where.step);
    if (step) {
      const hit = collectStep(step).find((x) => x.value === needle);
      if (hit) return hit;
    }
  }
  // 2. Anywhere in chapters/deep
  for (const step of [...model.index.chapters, ...model.index.deep]) {
    const hit = collectStep(step).find((x) => x.value === needle);
    if (hit) return hit;
  }
  // 3. Any PAGE prop or raw string literal
  for (const [k, p] of Object.entries(model.index.pageProps)) {
    if (p.isString && p.value === needle) return { ...p, locLabel: `PAGE.${k}`, isBeat: false, allowRich: k === 'intro' };
  }
  for (const s of model.index.strings) {
    if (s.value === needle) return { ...s, locLabel: `${s.piece}:${s.line}`, isBeat: false, allowRich: false };
  }
  return null;
}

// Find closest text candidate in newModel when both sides edited the same sentence (for a merge decision).
function findBestModifiedText(model, beforeText, where) {
  // Exact field match for PAGE or card fields
  if (where && where.scope === 'PAGE' && where.field && model.index.pageProps[where.field] && model.index.pageProps[where.field].isString) {
    const p = model.index.pageProps[where.field];
    return { ...p, locLabel: `PAGE.${where.field}`, isBeat: false, allowRich: where.field === 'intro' };
  }
  if (where && where.step) {
    const step = [...model.index.chapters, ...model.index.deep].find((s) => s.id === where.step);
    if (step) {
      if (where.field && ['name', 'short', 'label', 'note', 'lead', 'fact'].includes(where.field) && step.props[where.field] && step.props[where.field].isString) {
        return { ...step.props[where.field], locLabel: `${step.id} ${where.field}`, isBeat: false, allowRich: false };
      }
      if (where.field === 'brief' && step.props.brief && step.props.brief.isString) {
        return { ...step.props.brief, locLabel: `${step.id} brief`, isBeat: false, allowRich: true };
      }
      if (where.field && where.field.startsWith('brief.') && step.props.brief && step.props.brief.entries) {
        const lv = where.field.split('.')[1];
        if (step.props.brief.entries[lv] && step.props.brief.entries[lv].isString) {
          return { ...step.props.brief.entries[lv], locLabel: `${step.id} ${where.field}`, isBeat: false, allowRich: true };
        }
      }
      // Best beat in this step
      let best = null, bestSc = 0.2;
      for (const b of step.beats) {
        if (b.props.t && b.props.t.isString) {
          const sc = fuzzyScore(beforeText, b.props.t.value);
          if (sc > bestSc) { bestSc = sc; best = { ...b.props.t, locLabel: `${step.id}.${b.k0 + 1}`, isBeat: true, allowRich: true }; }
        }
      }
      if (best) return best;
    }
  }
  // Global fuzzy search across beats
  let best = null, bestSc = 0.35;
  for (const step of [...model.index.chapters, ...model.index.deep]) {
    for (const b of step.beats) {
      if (b.props.t && b.props.t.isString) {
        const sc = fuzzyScore(beforeText, b.props.t.value);
        if (sc > bestSc) { bestSc = sc; best = { ...b.props.t, locLabel: `${step.id}.${b.k0 + 1}`, isBeat: true, allowRich: true }; }
      }
    }
  }
  return best;
}

// Look up a named entry in newModel.
function findNamedEntry(model, where) {
  if (!where || !where.scope) return null;
  if (where.scope === 'VIEWS') {
    const e = model.index.views.get(where.name);
    return e ? { start: e.start, end: e.end, text: model.raw.slice(e.start, e.end), piece: e.piece, locLabel: `view ${where.name}`, touchedHint: { view: where.name } } : null;
  }
  if (where.scope === 'DRAW') {
    const e = model.index.draw.get(where.name);
    return e ? { start: e.start, end: e.end, text: model.raw.slice(e.start, e.end), piece: e.piece, locLabel: `DRAW.${where.name}`, touchedHint: { pic: where.name } } : null;
  }
  if (where.scope === 'DATA') {
    const e = model.index.data.get(where.name);
    return e ? { start: e.start, end: e.end, text: model.raw.slice(e.start, e.end), piece: e.piece, locLabel: `DATA.${where.name}`, touchedHint: { data: where.name } } : null;
  }
  if (where.scope === 'EMPH') {
    const e = model.index.emph.get(where.name);
    return e ? { start: e.start, end: e.end, text: model.raw.slice(e.start, e.end), piece: e.piece, locLabel: `EMPH.${where.name}`, touchedHint: { emph: where.name } } : null;
  }
  if (where.scope === 'ANCHOR') {
    const e = model.index.anchors.get(where.name);
    return e ? { start: e.start, end: e.end, text: model.raw.slice(e.start, e.end), piece: e.piece, locLabel: `anchor ${where.name}`, touchedHint: { anchor: where.name } } : null;
  }
  if (where.scope === 'LOOPS') {
    const e = model.index.loops.get(where.name);
    return e ? { start: e.valueStart, end: e.valueEnd, text: String(e.value), piece: e.piece, locLabel: `LOOPS.${where.name}`, touchedHint: { dir: where.name.split('.')[0], ph: where.name.split('.')[1] }, isLoop: true } : null;
  }
  if (where.scope === 'SOURCES') {
    const e = model.index.sources.get(where.name);
    if (!e) return null;
    const node = where.field === 'url' ? e.urlNode : e.labelNode;
    if (!node) return null;
    return { start: node.start, end: node.end, text: node.value, quote: node.quote, piece: e.piece, locLabel: `SOURCES.${where.name}.${where.field}`, isString: true };
  }
  if (where.scope === 'DIRECT') {
    const d = model.index.direct.get(where.dir);
    if (!d) return null;
    const target = where.phase ? d.phases.get(where.phase) : d;
    if (!target) return null;
    return { start: target.start, end: target.end, text: model.raw.slice(target.start, target.end), piece: target.piece, locLabel: `DIRECT.${where.dir}${where.phase ? '.' + where.phase : ''}`, touchedHint: { dir: where.dir, ph: where.phase } };
  }
  return null;
}

// Evaluate one fix part against newModel.
// Returns { status: 'carry' | 'already' | 'decide', spliceEdit?, textChange?, textCheck?, touchedHint?, locLabel?, decisionInfo? }
function matchPartAgainstNew(newModel, part) {
  const { kind, where, before, after } = part;

  if (kind === 'text') {
    const hitBefore = findStringInModel(newModel, before, where);
    if (hitBefore) {
      const enc = encodeJsString(after, hitBefore.quote || "'");
      return {
        status: 'carry',
        locLabel: hitBefore.locLabel,
        spliceEdit: { start: hitBefore.start, end: hitBefore.end, text: enc },
        textChange: { oldText: before, newText: after },
        textCheck: { where: hitBefore.locLabel, text: after, oldText: before, isBeat: hitBefore.isBeat, allowRich: hitBefore.allowRich }
      };
    }
    const hitAfter = findStringInModel(newModel, after, where);
    if (hitAfter) {
      return { status: 'already', locLabel: hitAfter.locLabel };
    }
    const modified = findBestModifiedText(newModel, before, where);
    return {
      status: 'decide',
      locLabel: modified ? modified.locLabel : (where && where.step ? where.step : 'removed text'),
      decisionInfo: {
        kind: 'text',
        before,
        after,
        target: modified
      }
    };
  }

  if (kind === 'about') {
    if (!newModel.regions.about) {
      return { status: 'decide', locLabel: 'about (removed)', decisionInfo: { kind: 'about', before, after, target: null } };
    }
    const cur = newModel.regions.about.text;
    if (cur === before) {
      return {
        status: 'carry',
        locLabel: 'about',
        spliceEdit: { start: newModel.regions.about.start, end: newModel.regions.about.end, text: after },
        textCheck: { where: 'about', text: after, oldText: before, isHtml: true }
      };
    }
    if (cur === after) return { status: 'already', locLabel: 'about' };
    const m3 = diff3Lines(before, after, cur);
    if (m3.ok) {
      return {
        status: 'carry',
        locLabel: 'about (merged)',
        spliceEdit: { start: newModel.regions.about.start, end: newModel.regions.about.end, text: m3.text },
        textCheck: { where: 'about', text: m3.text, oldText: cur, isHtml: true },
        mergedAfter: m3.text
      };
    }
    return {
      status: 'decide',
      locLabel: 'about',
      decisionInfo: { kind: 'about', before, after, target: newModel.regions.about }
    };
  }

  if (kind === 'named') {
    const entry = findNamedEntry(newModel, where);
    if (!entry) {
      return {
        status: 'decide',
        locLabel: where ? `${where.scope}.${where.name || where.dir}` : 'named entry',
        decisionInfo: { kind: 'code-missing', before, after, where }
      };
    }
    if (entry.text === before) {
      const rep = entry.isString ? encodeJsString(after, entry.quote || "'") : after;
      return {
        status: 'carry',
        locLabel: entry.locLabel,
        spliceEdit: { start: entry.start, end: entry.end, text: rep },
        touchedHint: entry.touchedHint || null,
        isCode: !entry.isString
      };
    }
    if (entry.text === after) {
      return { status: 'already', locLabel: entry.locLabel };
    }
    if (!entry.isString && !entry.isLoop) {
      const m3 = diff3Lines(before, after, entry.text);
      if (m3.ok) {
        return {
          status: 'carry',
          locLabel: entry.locLabel + ' (merged)',
          spliceEdit: { start: entry.start, end: entry.end, text: m3.text },
          touchedHint: entry.touchedHint || null,
          isCode: true,
          mergedAfter: m3.text
        };
      }
    }
    return {
      status: 'decide',
      locLabel: entry.locLabel,
      decisionInfo: { kind: entry.isString ? 'text' : 'code', before, after, target: entry, where }
    };
  }

  if (kind === 'beat-prop' && where && where.beatText) {
    // Find the beat in newModel by beatText
    const hit = findStringInModel(newModel, where.beatText, { step: where.step });
    const step = [...newModel.index.chapters, ...newModel.index.deep].find((s) => s.id === where.step);
    const beat = step && hit ? step.beats.find((b) => b.props.t && b.props.t.start === hit.start) : null;
    if (!beat) {
      return { status: 'decide', locLabel: `${where.step} ${where.field}`, decisionInfo: { kind: 'code-missing', before, after, where } };
    }
    const prop = beat.props[where.field];
    const curVal = prop && prop.isString ? prop.value : '';
    if (curVal === after) return { status: 'already', locLabel: `${step.id}.${beat.k0 + 1} ${where.field}` };
    if (curVal === before) {
      if (prop) {
        return {
          status: 'carry',
          locLabel: `${step.id}.${beat.k0 + 1} ${where.field}`,
          spliceEdit: { start: prop.start, end: prop.end, text: encodeJsString(after, prop.quote || "'") },
          touchedHint: { beatId: `${step.id}.${beat.k0 + 1}` },
          isCode: true
        };
      }
      // Insert property
      let pos = beat.end - 1;
      while (pos > beat.start && /\s/.test(newModel.raw[pos - 1])) pos--;
      const comma = newModel.raw[pos - 1] !== ',' && newModel.raw[pos - 1] !== '{' ? ', ' : ' ';
      return {
        status: 'carry',
        locLabel: `${step.id}.${beat.k0 + 1} ${where.field}`,
        spliceEdit: { start: pos, end: pos, text: `${comma}${where.field}: '${after}'` },
        touchedHint: { beatId: `${step.id}.${beat.k0 + 1}` },
        isCode: true
      };
    }
    return { status: 'decide', locLabel: `${step.id}.${beat.k0 + 1} ${where.field}`, decisionInfo: { kind: 'code-missing', before, after, where } };
  }

  if (kind === 'camera-own' && where) {
    if (newModel.index.views.has(where.name)) {
      return { status: 'already', locLabel: `view ${where.name}` };
    }
    const baseView = newModel.index.views.get(where.baseView);
    const step = [...newModel.index.chapters, ...newModel.index.deep].find((s) => s.id === where.step);
    const beat = step ? step.beats.find((b) => b.props.t && b.props.t.value === where.beatText) : null;
    if (baseView && beat) {
      const insView = baseView.kind === 'assign' ? '\n  ' + after : ',\n    ' + after.replace(/,\s*$/, '');
      const edits = [{ start: baseView.end, end: baseView.end, text: insView }];
      if (beat.props.view) {
        edits.push({ start: beat.props.view.start, end: beat.props.view.end, text: encodeJsString(where.name, beat.props.view.quote || "'") });
      } else {
        let pos = beat.end - 1;
        while (pos > beat.start && /\s/.test(newModel.raw[pos - 1])) pos--;
        const comma = newModel.raw[pos - 1] !== ',' && newModel.raw[pos - 1] !== '{' ? ', ' : ' ';
        edits.push({ start: pos, end: pos, text: `${comma}view: '${where.name}'` });
      }
      return {
        status: 'carry',
        locLabel: `view ${where.name}`,
        spliceEdits: edits,
        touchedHint: { view: where.name, beatId: `${step.id}.${beat.k0 + 1}` },
        isCode: true
      };
    }
    return { status: 'decide', locLabel: `view ${where.name}`, decisionInfo: { kind: 'code-missing', before, after, where } };
  }

  // `code` block: search same file first, then any non-engine topic piece
  const pieces = newModel.pieces.filter((p) => !p.isEngine);
  const preferred = where && where.file ? pieces.filter((p) => p.label === where.file) : [];
  const rest = pieces.filter((p) => !preferred.includes(p));
  const searchOrder = [...preferred, ...rest];

  for (const p of searchOrder) {
    const idx = p.text.indexOf(before);
    if (idx >= 0) {
      return {
        status: 'carry',
        locLabel: p.label,
        spliceEdit: { start: p.start + idx, end: p.start + idx + before.length, text: after },
        touchedHint: { piece: p.label },
        isCode: true
      };
    }
  }
  for (const p of searchOrder) {
    if (p.text.includes(after)) {
      return { status: 'already', locLabel: p.label };
    }
  }
  // Try 3-way line merge against same file if it's small enough (<= 150 lines)
  const sameFile = preferred[0];
  if (sameFile && sameFile.text.split('\n').length <= 160) {
    return {
      status: 'decide',
      locLabel: sameFile.label,
      decisionInfo: {
        kind: 'code',
        before,
        after,
        where,
        target: { start: sameFile.start, end: sameFile.end, text: sameFile.text.endsWith('\n') ? sameFile.text.slice(0, -1) : sameFile.text, hadTrailingNl: sameFile.text.endsWith('\n'), piece: sameFile.label, locLabel: sameFile.label }
      }
    };
  }
  return {
    status: 'decide',
    locLabel: where && where.file ? where.file : 'code',
    decisionInfo: { kind: 'code-missing', before, after, where }
  };
}

// Write a merge decision work file into <page>-edit/ and register it in state.pending.
function writeDecisionFile(dir, state, idx, total, fix, part, match, finalModel) {
  const safe = (s) => String(s || 'item').replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 32);
  const info = match.decisionInfo;
  const loc = match.locLabel || 'item';

  // Re-locate target in finalModel (since carried edits shifted offsets in finalModel!)
  if (info.kind === 'text' && info.target) {
    const fresh = findStringInModel(finalModel, info.target.value, part.where);
    const fileName = `merge.${fix.n}.${safe(loc)}.txt`;
    const filePath = join(dir, fileName);
    const lines = [
      `#: asked: ${fix.asked}`,
      `#: MERGE decision ${idx} of ${total}: a fix made here and the new version changed the same text (${loc}).`,
      `#: as received : ${String(part.before).replace(/\n/g, ' ')}`,
      `#: fixed here  : ${String(part.after).replace(/\n/g, ' ')}`,
      `#: new version : ${String(info.target.value).replace(/\n/g, ' ')}`,
      `#: Write the text the page should have: the new version's wording, with what was asked still done.`,
      `#: Leaving the line as it is keeps the new version and gives the fix up.`,
      `t: ${String(info.target.value).replace(/\r?\n/g, '\\n')}`
    ];
    writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
    if (fresh) {
      state.pending[fileName] = {
        type: 'kv-strings',
        part: part.part || 'text',
        target: `merge fix ${fix.n} (${loc})`,
        mergeDecision: { fixN: fix.n, asked: fix.asked, loc },
        fields: [{
          key: 't',
          start: fresh.start,
          end: fresh.end,
          quote: fresh.quote || "'",
          before: fresh.value,
          piece: fresh.piece,
          line: fresh.line,
          isBeat: fresh.isBeat,
          allowRich: fresh.allowRich,
          where: part.where
        }]
      };
    }
    return { fileName, filePath, actionable: Boolean(fresh) };
  }

  if (info.kind === 'about' && finalModel.regions.about) {
    const fileName = `merge.${fix.n}.about.txt`;
    const filePath = join(dir, fileName);
    const cur = finalModel.regions.about.text;
    const header = [
      `#: asked: ${fix.asked}`,
      `#: MERGE decision ${idx} of ${total}: both sides changed about (근거와 한계).`,
      `#: fixed here changed about; apply what was asked to the new version below, or leave unchanged to keep the new version.`
    ];
    writeFileSync(filePath, header.join('\n') + '\n' + cur + '\n', 'utf8');
    state.pending[fileName] = {
      type: 'about-html',
      part: 'about',
      target: `merge fix ${fix.n} (about)`,
      mergeDecision: { fixN: fix.n, asked: fix.asked, loc: 'about' },
      start: finalModel.regions.about.start,
      end: finalModel.regions.about.end,
      before: cur,
      where: { scope: 'about' }
    };
    return { fileName, filePath, actionable: true };
  }

  if (info.kind === 'code' && info.target) {
    // Re-locate named entry or file in finalModel
    let fresh = null;
    if (part.kind === 'named') fresh = findNamedEntry(finalModel, part.where);
    else if (info.target.piece) {
      const p = finalModel.pieces.find((x) => x.label === info.target.piece);
      if (p) fresh = { start: p.start, end: p.end, text: p.text.endsWith('\n') ? p.text.slice(0, -1) : p.text, hadTrailingNl: p.text.endsWith('\n'), piece: p.label };
    }
    const fileName = `merge.${fix.n}.${safe(loc)}.txt`;
    const filePath = join(dir, fileName);
    const shortBefore = String(part.before).split('\n').slice(0, 6).map((l) => '#:   - ' + l);
    const shortAfter = String(part.after).split('\n').slice(0, 6).map((l) => '#:   + ' + l);
    const header = [
      `#: asked: ${fix.asked}`,
      `#: MERGE decision ${idx} of ${total}: code fix overlaps with the new version (${loc}).`,
      `#: Previous fix made here:`,
      ...shortBefore,
      ...shortAfter,
      `#: Make the fix again in the new version's code below, or leave unchanged to keep the new version.`
    ];
    const body = fresh ? fresh.text : info.target.text;
    writeFileSync(filePath, header.join('\n') + '\n' + body + '\n', 'utf8');
    if (fresh) {
      state.pending[fileName] = {
        type: 'code-range',
        part: part.part || 'code',
        target: `merge fix ${fix.n} (${loc})`,
        mergeDecision: { fixN: fix.n, asked: fix.asked, loc },
        start: fresh.start,
        end: fresh.end,
        hadTrailingNl: Boolean(fresh.hadTrailingNl),
        before: fresh.text,
        piece: fresh.piece,
        where: part.where,
        touchedHint: fresh.touchedHint || (fresh.piece ? { piece: fresh.piece } : null)
      };
    }
    return { fileName, filePath, actionable: Boolean(fresh) };
  }

  // Missing target (chapter/entry removed or restructured in new version)
  const fileName = `merge.${fix.n}.${safe(loc)}.txt`;
  const filePath = join(dir, fileName);
  const lines = [
    `#: asked: ${fix.asked}`,
    `#: MERGE decision ${idx} of ${total}: place "${loc}" was removed or restructured in the new version.`,
    `#: as received : ${String(part.before).replace(/\n/g, ' ').slice(0, 120)}`,
    `#: fixed here  : ${String(part.after).replace(/\n/g, ' ').slice(0, 120)}`,
    `#: The new version is already in place without this fix. If it still applies elsewhere, use "find" and "take",`,
    `#: or report to the user that this fix could not be carried over.`
  ];
  writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
  return { fileName, filePath, actionable: false };
}

// Main `merge` command (Section 7).
export async function runMerge(pagePath, newFilePath, editCmdPrefix) {
  const absPage = resolve(pagePath);
  const dir = ensureEditDir(absPage);
  let state = loadState(absPage);

  // Determine remoteHtml (with our fixes) and incomingHtml (new version)
  let remoteHtml;
  let incomingHtml;
  let savedOver = false;

  if (!newFilePath) {
    // New version was saved over the page!
    savedOver = true;
    incomingHtml = readFileSync(absPage, 'utf8');
    remoteHtml = readGz(join(dir, 'current.html.gz'));
    if (!remoteHtml) {
      return {
        ok: false,
        code: 1,
        lines: [
          'FAILED: no previous copy (current.html.gz) found to merge from; pass the new file path explicitly',
          `NEXT: ${editCmdPrefix} merge "${absPage}" <new-file.html>`
        ]
      };
    }
  } else {
    const absNew = resolve(newFilePath);
    if (!existsSync(absNew)) {
      return {
        ok: false,
        code: 2,
        lines: [`FAILED: new file not found: ${absNew}`, `NEXT: ${editCmdPrefix} merge "${absPage}" <new-file.html>`]
      };
    }
    incomingHtml = readFileSync(absNew, 'utf8');
    // If disk page was already overwritten by newFile, fall back to current.html.gz
    const diskHtml = readFileSync(absPage, 'utf8');
    if (sha256(diskHtml) === sha256(incomingHtml) && existsSync(join(dir, 'current.html.gz'))) {
      remoteHtml = readGz(join(dir, 'current.html.gz'));
      savedOver = true;
    } else {
      remoteHtml = diskHtml;
    }
  }

  const incomingHash = sha256(incomingHtml);
  const remoteHash = sha256(remoteHtml);

  const remoteModel = await parsePage(remoteHtml);
  const incomingModel = await parsePage(incomingHtml);

  if (!incomingModel.abilities.canParse) {
    return {
      ok: false,
      code: 1,
      lines: [
        `FAILED: incoming file could not be parsed (${incomingModel.abilities.parseError})`,
        `NEXT: tell the user the incoming HTML file is invalid`
      ]
    };
  }

  // Initialize state if edit folder was missing (merging from the page's own manifest.edits alone!)
  const pageEdits = readEditsFromPage(remoteModel);
  if (!state) {
    state = {
      page: absPage,
      lastHash: remoteHash,
      referenceHash: (pageEdits && pageEdits.reference) || remoteHash,
      referenceFile: null,
      earlierHashes: (pageEdits && pageEdits.earlier) || [],
      nextPut: 1,
      nextFix: ((pageEdits && pageEdits.fixes) ? pageEdits.fixes.reduce((m, f) => Math.max(m, f.n || 0), 0) : 0) + 1,
      abilities: remoteModel.abilities,
      regionMatch: remoteModel.regionMatch,
      pending: {},
      failCounts: {},
      sent: null
    };
  }

  // Check "not newer" (Section 7 line 335)
  const earlierSet = new Set([state.referenceHash, ...(state.earlierHashes || [])]);
  if (pageEdits && pageEdits.reference) earlierSet.add(pageEdits.reference);
  if (pageEdits && Array.isArray(pageEdits.earlier)) pageEdits.earlier.forEach((h) => earlierSet.add(h));

  if (earlierSet.has(incomingHash)) {
    return {
      ok: false,
      code: 1,
      lines: [
        'FAILED: incoming file is not newer (matches the reference or an earlier file already received)',
        `NEXT: check you have the newer file from the local side`
      ]
    };
  }

  // Gather fixes from the remote page's fix list
  const fixes = (pageEdits && Array.isArray(pageEdits.fixes) ? structuredClone(pageEdits.fixes) : []);
  let nextFixN = Math.max(state.nextFix || 1, fixes.reduce((m, f) => Math.max(m, f.n || 0), 0) + 1);

  // Detect any edits made outside the tool by comparing remoteModel against reference copy (Section 7 lines 337-339)
  const refPath = state.referenceFile ? join(dir, 'received', state.referenceFile) : null;
  if (refPath && existsSync(refPath)) {
    const refHtml = readGz(refPath);
    if (refHtml && sha256(refHtml) !== remoteHash) {
      const refModel = await parsePage(refHtml);
      const rawDiffs = diffPageParts(refModel, remoteModel);
      // Filter out diffs already explained by recorded fixes
      const explained = (d) => fixes.some((f) => f.parts.some((p) => p.after === d.after && (p.before === d.before || p.part === d.part)));
      const unexplained = rawDiffs.filter((d) => d.kind !== 'info' && !explained(d));
      if (unexplained.length) {
        fixes.push({
          n: nextFixN++,
          date: new Date().toISOString().slice(0, 10),
          asked: '(changed outside the tool)',
          parts: unexplained.map((d) => ({ part: d.part, kind: d.kind, where: d.where, before: d.before, after: d.after }))
        });
      }
    }
  }

  // Save incoming file into received/
  const newEarlier = [...new Set([state.referenceHash, ...(state.earlierHashes || [])].filter(Boolean))];
  const newRefFile = incomingHash.slice(0, 12) + '.html.gz';
  writeGz(join(dir, 'received', newRefFile), incomingHtml);

  // Case: zero fixes -> replace page with incoming as it is (ignoring any sender's edits record)
  if (!fixes.length) {
    atomicWriteFile(absPage, incomingHtml);
    writeGz(join(dir, 'current.html.gz'), incomingHtml);
    state.lastHash = incomingHash;
    state.referenceHash = incomingHash;
    state.referenceFile = newRefFile;
    state.earlierHashes = newEarlier;
    state.abilities = incomingModel.abilities;
    state.regionMatch = incomingModel.regionMatch;
    saveState(absPage, state);
    return {
      ok: true,
      code: 0,
      lines: [
        'OK merge: the new version is in place (0 fixes made here to carry over)',
        'NEXT: tell the user the new version is in place. Another fix: find. Otherwise stop.'
      ]
    };
  }

  // Match every fix against incomingModel
  const carriedFixes = [];
  const alreadyFixes = [];
  const decisionItems = []; // { fix, part, match }
  const carriedSpans = []; // { fixIdx, part, match }

  for (const fix of fixes) {
    const partResults = fix.parts.map((p) => ({ part: p, match: matchPartAgainstNew(incomingModel, p) }));
    const allAlready = partResults.every((r) => r.match.status === 'already');
    if (allAlready) {
      alreadyFixes.push({ fix, labels: partResults.map((r) => r.match.locLabel) });
      continue;
    }
    for (const r of partResults) {
      if (r.match.status === 'carry') {
        carriedSpans.push({ fix, part: r.part, match: r.match });
      } else if (r.match.status === 'decide') {
        decisionItems.push({ fix, part: r.part, match: r.match });
      }
    }
  }

  // Test applying carriedSpans to incomingModel; if any fails syntax/structure/scene check, test individually and turn failing ones into decisions!
  const tryApplySpans = async (spans) => {
    const spliceEdits = [];
    const textChanges = [];
    const textChecks = [];
    const touchedHints = [];
    let needsScene = false;
    for (const sp of spans) {
      if (sp.match.spliceEdits) spliceEdits.push(...sp.match.spliceEdits);
      else if (sp.match.spliceEdit) spliceEdits.push(sp.match.spliceEdit);
      if (sp.match.textChange) textChanges.push(sp.match.textChange);
      if (sp.match.textCheck) textChecks.push(sp.match.textCheck);
      if (sp.match.touchedHint) touchedHints.push(sp.match.touchedHint);
      if (sp.match.isCode) needsScene = true;
    }
    // Check for overlapping splice edits
    const sorted = spliceEdits.slice().sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].start < sorted[i - 1].end) return { ok: false, reason: 'overlapping edits' };
    }
    let assembled;
    try {
      assembled = await assemblePage(incomingModel, spliceEdits, { editsRecord: null, textChanges });
    } catch (e) {
      return { ok: false, reason: e.message };
    }
    const mergedModel = await parsePage(assembled.html);
    if (!mergedModel.abilities.canParse) return { ok: false, reason: mergedModel.abilities.parseError };
    if (mergedModel.mainScript) {
      const syn = syntaxCheckScript(mergedModel.mainScript.body);
      if (!syn.ok) return { ok: false, reason: syn.error };
    }
    const newStructProbs = diffStructureProblems(incomingModel, mergedModel);
    if (newStructProbs.length) return { ok: false, reason: newStructProbs[0] };
    const textRes = checkTextRules(textChecks, { asAsked: true });
    if (textRes.problems.length) return { ok: false, reason: textRes.problems[0] };

    let sceneBeats = 0;
    if (needsScene && incomingModel.abilities.canSceneCheck) {
      const touched = computeTouchedBeats(mergedModel, touchedHints);
      const beforeCap = runSceneCapture(incomingModel, { beatIds: touched.allIds, timeBudgetMs: 12000 });
      const afterCap = runSceneCapture(mergedModel, { beatIds: touched.allIds, timeBudgetMs: 12000 });
      const beforeProbs = new Set(beforeCap.problems);
      const newRuntimeProbs = afterCap.problems.filter((p) => !beforeProbs.has(p));
      if (newRuntimeProbs.length) return { ok: false, reason: newRuntimeProbs[0] };
      sceneBeats = afterCap.beats.size;
    }
    return { ok: true, spliceEdits, textChanges, sceneBeats, needsScene };
  };

  let acceptedSpans = carriedSpans;
  let applyRes = await tryApplySpans(acceptedSpans);
  if (!applyRes.ok && acceptedSpans.length > 0) {
    // Isolate which carried span(s) failed so healthy ones still carry over!
    const good = [];
    for (const sp of acceptedSpans) {
      const single = await tryApplySpans([...good, sp]);
      if (single.ok) good.push(sp);
      else {
        decisionItems.push({
          fix: sp.fix,
          part: sp.part,
          match: {
            status: 'decide',
            locLabel: sp.match.locLabel,
            decisionInfo: {
              kind: sp.match.isCode ? 'code' : 'text',
              before: sp.part.before,
              after: sp.part.after,
              where: sp.part.where,
              target: sp.match.isCode ? findNamedEntry(incomingModel, sp.part.where) : findStringInModel(incomingModel, sp.part.before, sp.part.where),
              failReason: single.reason
            }
          }
        });
      }
    }
    acceptedSpans = good;
    applyRes = await tryApplySpans(acceptedSpans);
  }

  // Group carried spans back into carried fix records (rewritten against new reference!)
  const carriedByFix = new Map();
  for (const sp of acceptedSpans) {
    if (!carriedByFix.has(sp.fix.n)) {
      carriedByFix.set(sp.fix.n, {
        n: sp.fix.n,
        date: sp.fix.date,
        asked: sp.fix.asked,
        parts: [],
        labels: []
      });
    }
    const rec = carriedByFix.get(sp.fix.n);
    rec.parts.push({
      ...sp.part,
      after: sp.match.mergedAfter != null ? sp.match.mergedAfter : sp.part.after
    });
    rec.labels.push(sp.match.locLabel);
  }
  for (const rec of carriedByFix.values()) carriedFixes.push(rec);

  const newEditsRecord = {
    reference: incomingHash,
    earlier: newEarlier,
    fixes: carriedFixes.map((f) => ({ n: f.n, date: f.date, asked: f.asked, parts: f.parts }))
  };

  // Assemble final merged page with newEditsRecord
  const finalAssembled = await assemblePage(incomingModel, applyRes.spliceEdits || [], {
    editsRecord: newEditsRecord,
    textChanges: applyRes.textChanges || []
  });

  // Save history backup of remote page before writing merged page
  const putN = state.nextPut || 1;
  writeGz(join(dir, 'history', 'merge-' + String(putN).padStart(4, '0') + '-before.html.gz'), remoteHtml);
  atomicWriteFile(absPage, finalAssembled.html);
  writeGz(join(dir, 'current.html.gz'), finalAssembled.html);

  const finalModel = await parsePage(finalAssembled.html);
  state.lastHash = sha256(finalAssembled.html);
  state.referenceHash = incomingHash;
  state.referenceFile = newRefFile;
  state.earlierHashes = newEarlier;
  state.nextPut = putN + 1;
  state.nextFix = nextFixN;
  state.abilities = finalModel.abilities;
  state.regionMatch = finalModel.regionMatch;
  state.pending = {};

  // Write decision work files for overlapping / removed fixes
  const writtenDecisions = [];
  for (let i = 0; i < decisionItems.length; i++) {
    const d = decisionItems[i];
    const w = writeDecisionFile(dir, state, i + 1, decisionItems.length, d.fix, d.part, d.match, finalModel);
    writtenDecisions.push({ ...d, ...w });
  }
  saveState(absPage, state);

  // Format output (<= 40 lines)
  const nCarried = carriedFixes.length;
  const nAlready = alreadyFixes.length;
  const nDecide = writtenDecisions.length;
  const totalFixes = fixes.length;

  const lines = [];
  lines.push(`OK merge: the new version is in place.${savedOver ? ' (recovered fixes from current.html.gz)' : ''} ${totalFixes} fix${totalFixes === 1 ? '' : 'es'} made here: ${nCarried} carried over, ${nAlready} already in it, ${nDecide} need${nDecide === 1 ? 's' : ''} a decision`);
  if (nCarried) {
    lines.push('carried   ' + carriedFixes.slice(0, 6).map((f) => `fix ${f.n} ${f.labels[0]}`).join(' · ') + (nCarried > 6 ? ` (+${nCarried - 6})` : ''));
  }
  if (nAlready) {
    lines.push('already   ' + alreadyFixes.slice(0, 6).map((a) => `fix ${a.fix.n} ${a.labels[0]}`).join(' · '));
  }
  for (const wd of writtenDecisions.slice(0, 8)) {
    lines.push(`decide    fix ${wd.fix.n} ${wd.match.locLabel} -> ${wd.filePath.replace(/\\/g, '/')}`);
  }
  if (writtenDecisions.length > 8) lines.push(`decide    … (${writtenDecisions.length - 8} more decision files)`);

  const checks = ['text rules ok'];
  if (applyRes.needsScene) {
    checks.push(incomingModel.abilities.canSceneCheck ? `scene: ${applyRes.sceneBeats} beats played, no new error` : 'scene: not checked (no Node scene support)');
  }
  if (finalModel.abilities.hasStatic) checks.push('text-only copy renewed');
  lines.push('checked   ' + checks.join(' · '));

  if (nDecide > 0) {
    const actionable = writtenDecisions.some((w) => w.actionable);
    if (actionable) {
      lines.push(`NEXT: edit the decision file${nDecide > 1 ? 's' : ''}, then: ${editCmdPrefix} put "${absPage}"`);
    } else {
      lines.push('NEXT: review the decision file(s) and report any uncarried fixes to the user.');
    }
  } else {
    lines.push('NEXT: tell the user the lines above. Another fix: find. Otherwise stop.');
  }
  return { ok: true, code: 0, lines };
}

// Local-side `sent` command (Section 7 lines 349-352)
export async function runSent(pagePath, editCmdPrefix) {
  const absPage = resolve(pagePath);
  const html = readFileSync(absPage, 'utf8');
  const hash = sha256(html);
  const dir = ensureEditDir(absPage);
  const copyFile = `sent-${hash.slice(0, 12)}.html.gz`;
  writeGz(join(dir, 'received', copyFile), html);
  let state = loadState(absPage) || {
    page: absPage,
    lastHash: hash,
    referenceHash: hash,
    referenceFile: null,
    earlierHashes: [],
    nextPut: 1,
    nextFix: 1,
    pending: {},
    failCounts: {}
  };
  const date = new Date().toISOString();
  state.sent = { hash, date, copyFile };
  saveState(absPage, state);
  return {
    ok: true,
    code: 0,
    lines: [
      `OK sent: recorded ${absPage.replace(/\\/g, '/')} (${hash.slice(0, 12)}, ${date.slice(0, 10)})`,
      `NEXT: send the HTML file to the remote side. Later, run: ${editCmdPrefix} since "${absPage}"`
    ]
  };
}

// Local-side `since` command (Section 7 lines 350-352)
export async function runSince(pagePath, editCmdPrefix) {
  const absPage = resolve(pagePath);
  const dir = editDirOf(absPage);
  const state = loadState(absPage);
  if (!state || !state.sent || !state.sent.copyFile) {
    return {
      ok: false,
      code: 1,
      lines: [
        'FAILED: no previously sent copy recorded for this page',
        `NEXT: run "${editCmdPrefix} sent "${absPage}"" before sending a version to the remote side`
      ]
    };
  }
  const sentHtml = readGz(join(dir, 'received', state.sent.copyFile));
  if (!sentHtml) {
    return { ok: false, code: 1, lines: ['FAILED: recorded sent copy is missing', `NEXT: ${editCmdPrefix} sent "${absPage}"`] };
  }
  const curHtml = readFileSync(absPage, 'utf8');
  if (sha256(curHtml) === state.sent.hash) {
    return {
      ok: true,
      code: 0,
      lines: [
        `OK since (${state.sent.date.slice(0, 10)}): no changes since the last sent copy`,
        'NEXT: nothing new to send.'
      ]
    };
  }
  const sentModel = await parsePage(sentHtml);
  const curModel = await parsePage(curHtml);
  const diffs = diffPageParts(sentModel, curModel);
  const lines = [
    `OK since (${state.sent.date.slice(0, 10)}): ${diffs.length} part${diffs.length === 1 ? '' : 's'} changed (the only places the remote may need a decision):`
  ];
  for (const d of diffs.slice(0, 25)) {
    lines.push(`  ${d.label}`);
  }
  if (diffs.length > 25) lines.push(`  … and ${diffs.length - 25} more`);
  lines.push(`NEXT: tell the user this list when sending the file, then run: ${editCmdPrefix} sent "${absPage}"`);
  return { ok: true, code: 0, lines };
}
