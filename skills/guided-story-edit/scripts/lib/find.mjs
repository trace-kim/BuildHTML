import { plainText } from './page.mjs';

function bigrams(s) {
  const clean = plainText(String(s || '')).toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
  const set = new Set();
  for (let i = 0; i < clean.length - 1; i++) set.add(clean.slice(i, i + 2));
  return { clean, set };
}

export function fuzzyScore(query, target) {
  const q = bigrams(query);
  const t = bigrams(target);
  if (!q.clean || !t.clean) return 0;
  if (t.clean === q.clean) return 1.0;
  if (t.clean.includes(q.clean)) return 0.92 + Math.min(0.07, q.clean.length / Math.max(1, t.clean.length) * 0.07);
  if (q.clean.includes(t.clean) && t.clean.length >= 6) return 0.85;
  if (!q.set.size || !t.set.size) return 0;
  let hits = 0;
  for (const g of q.set) if (t.set.has(g)) hits++;
  if (!hits) return 0;
  // Containment score (high when query is a short snippet from a longer sentence) + Dice
  const contain = hits / q.set.size;
  const dice = (2 * hits) / (q.set.size + t.set.size);
  return contain * 0.72 + dice * 0.28;
}

// Build a canonical list of beats & steps with their level mappings.
export function getStepCatalog(model) {
  const C = model.evalResult && model.evalResult.ok ? model.evalResult.data : null;
  const steps = [...model.index.chapters, ...model.index.deep];
  const stepById = new Map(steps.map((s) => [s.id, s]));
  const LEVELS = C && C.LEVELS ? C.LEVELS : [2];
  const LEVEL_NAMES = C && C.LEVEL_NAMES ? C.LEVEL_NAMES : { 1: '개요', 2: '핵심', 3: '상세' };
  const LV = C && C.LV ? C.LV : {};

  // Map stepId.k0 -> level appearances [{ L, name, beatNum, total }]
  const beatLevels = new Map();
  for (const L of LEVELS) {
    const lv = LV[L];
    if (!lv) continue;
    for (const st of [...lv.CH, ...lv.DP]) {
      st.beats.forEach((b, idx) => {
        const key = `${st.id}:${b.k0}`;
        if (!beatLevels.has(key)) beatLevels.set(key, []);
        beatLevels.get(key).push({ L, name: LEVEL_NAMES[L] || ('lv' + L), beatNum: idx + 1, total: st.beats.length });
      });
    }
  }

  // Helper: canonical beat ID used in commands.
  // Always `stepId.<k0+1>` (1-based index in raw beats array), and address `#lv<L>/<stepId>.<lvBeatNum>`.
  const beatRef = (step, beat) => {
    const key = `${step.id}:${beat.k0}`;
    const lvs = beatLevels.get(key) || [{ L: LEVELS[0] || 2, name: LEVEL_NAMES[LEVELS[0] || 2] || '핵심', beatNum: beat.k0 + 1, total: step.beats.length }];
    const primary = lvs.find((x) => x.L === 2) || lvs[0];
    return {
      step,
      beat,
      id: `${step.id}.${beat.k0 + 1}`,
      address: `#lv${primary.L}/${step.id}.${primary.beatNum}`,
      lvs,
      primary
    };
  };

  return { C, steps, stepById, LEVELS, LEVEL_NAMES, LV, beatLevels, beatRef };
}

// Resolve a beat or step target string (used by `take`, `shot`, `find`).
// Accepts:
//   - `#lv2/hose.3`, `lv2/hose.3` (level-specific beat number)
//   - `#hose.3`, `hose.3` (raw beat index k0+1, or level beat num if single level)
//   - `hose` (chapter or deep dive id)
//   - `page`, `sources`, `about`
export function resolveTarget(model, rawId) {
  const clean = String(rawId || '').trim().replace(/^#/, '');
  if (!clean) return null;
  const low = clean.toLowerCase();
  if (low === 'page' || low === 'sources' || low === 'about') {
    return { kind: low, id: low };
  }

  const cat = getStepCatalog(model);

  // lv<N>/<stepId>.<beatNum>
  const lvM = /^lv([123])\/([A-Za-z][A-Za-z0-9_-]*)\.(\d+)$/i.exec(clean);
  if (lvM) {
    const L = Number(lvM[1]);
    const stId = lvM[2];
    const bNum = Number(lvM[3]);
    const step = cat.stepById.get(stId);
    if (!step) return null;
    const lv = cat.LV[L];
    if (lv) {
      const lvStep = lv.CH.find((c) => c.id === stId) || lv.DP.find((d) => d.id === stId);
      if (lvStep && lvStep.beats[bNum - 1]) {
        const k0 = lvStep.beats[bNum - 1].k0;
        const beat = step.beats.find((b) => b.k0 === k0);
        if (beat) return { kind: 'beat', ...cat.beatRef(step, beat), requestedLv: L };
      }
    }
    const beat = step.beats[bNum - 1];
    if (beat) return { kind: 'beat', ...cat.beatRef(step, beat), requestedLv: L };
    return null;
  }

  // <stepId>.<n>
  const dotM = /^([A-Za-z][A-Za-z0-9_-]*)\.(\d+)$/.exec(clean);
  if (dotM) {
    const stId = dotM[1];
    const num = Number(dotM[2]);
    const step = cat.stepById.get(stId);
    if (!step) return null;
    const beat = step.beats[num - 1];
    if (beat) return { kind: 'beat', ...cat.beatRef(step, beat) };
    return null;
  }

  // <stepId> (chapter or deep dive card)
  const step = cat.stepById.get(clean);
  if (step) {
    return { kind: 'step', id: step.id, step };
  }

  return null;
}

// Compute effective view / director / phase / emph / station file for a beat.
export function beatContext(model, step, beat) {
  const p = beat.props;
  const sp = step.props;
  const view = (p.view && p.view.isString ? p.view.value : null)
    || (sp.view && sp.view.isString ? sp.view.value : null)
    || step.id;
  const dir = (p.dir && p.dir.isString ? p.dir.value : null)
    || (sp.dir && sp.dir.isString ? sp.dir.value : null)
    || step.id;
  const ph = (p.ph && p.ph.isString ? p.ph.value : null)
    || (sp.ph && sp.ph.isString ? sp.ph.value : null)
    || null;
  const at = p.at && p.at.isString ? p.at.value : null;
  const side = p.side && p.side.isString ? p.side.value : null;
  const pic = p.pic && p.pic.isString ? p.pic.value : null;
  const data = p.data && p.data.isString ? p.data.value : null;
  const emph = (p.emph && p.emph.isString ? p.emph.value : null)
    || (sp.emph && sp.emph.isString ? sp.emph.value : null)
    || step.id;

  // Beats sharing the same view
  const viewPeers = [];
  for (const st of [...model.index.chapters, ...model.index.deep]) {
    const sv = (st.props.view && st.props.view.isString ? st.props.view.value : null) || st.id;
    for (const b of st.beats) {
      const bv = (b.props.view && b.props.view.isString ? b.props.view.value : null) || sv;
      if (bv === view && !(st.id === step.id && b.k0 === beat.k0)) {
        viewPeers.push(`${st.id}.${b.k0 + 1}`);
      }
    }
  }

  // Loop duration
  const loopKey = ph != null ? `${dir}.${ph}` : null;
  const loopEntry = loopKey ? model.index.loops.get(loopKey) : null;
  const loopSec = loopEntry && typeof loopEntry.value === 'number' ? loopEntry.value : null;

  // Station file (scene-*.js)
  let modelPiece = null;
  const anchorObj = at ? model.index.anchors.get(at) : null;
  const viewObj = model.index.views.get(view);
  const directObj = model.index.direct.get(dir);
  const hintPiece = (anchorObj && anchorObj.piece) || (viewObj && viewObj.piece) || (directObj && directObj.piece);
  if (hintPiece && /^scene/.test(hintPiece)) {
    modelPiece = model.pieces.find((x) => x.label === hintPiece) || null;
  }
  if (!modelPiece && model.index.scenePieces.length) {
    // Match by chapter order (1-based) or group name in scene file
    const chIdx = model.index.chapters.findIndex((c) => c.id === step.id);
    if (chIdx >= 0 && model.index.scenePieces[chIdx]) {
      modelPiece = model.index.scenePieces[chIdx];
    } else {
      modelPiece = model.index.scenePieces.find((sp2) => sp2.text.includes(`'${step.id}'`) || sp2.text.includes(`"${step.id}"`))
        || model.index.scenePieces[0];
    }
  }

  return { view, viewPeers, dir, ph, loopKey, loopSec, at, side, pic, data, emph, modelPiece };
}

function truncate(s, max = 72) {
  const clean = String(s || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? clean.slice(0, max - 1) + '…' : clean;
}

export function formatBeatSheet(model, ref, editCmdPrefix, pagePath) {
  const { step, beat, id, address, lvs, primary } = ref;
  const ctx = beatContext(model, step, beat);
  const chNum = step.isDive ? 'deep dive' : `chapter ${step.orderIndex + 1}`;
  const shortName = step.props.short && step.props.short.isString ? step.props.short.value : step.id;
  const lvDesc = lvs.map((x) => `${x.name} ${x.beatNum}/${x.total}`).join(', ');
  const lines = [];
  lines.push(`FOUND ${id}`);
  lines.push(`${id} · ${chNum} ${shortName} · beat ${primary.beatNum} of ${primary.total} · ${lvDesc} · address ${address}`);
  lines.push(`  text     ${truncate(beat.props.t ? beat.props.t.value : '(none)', 88)}`);
  if (beat.props.look && beat.props.look.items && beat.props.look.items.length) {
    const names = beat.props.look.items
      .filter(Boolean)
      .map((it) => it.elements && it.elements[0] && it.elements[0].type === 'string' ? it.elements[0].value : '')
      .filter(Boolean);
    if (names.length) lines.push(`  look     ${truncate(names.join(', '), 80)}`);
  }
  lines.push(`  note     ${ctx.at ? 'points at ' + ctx.at + (ctx.side ? ' (side ' + ctx.side + ')' : '') : 'none'}`);
  if (model.index.views.has(ctx.view)) {
    const peerTxt = ctx.viewPeers.length
      ? ` (also used by ${ctx.viewPeers.slice(0, 4).join(', ')}${ctx.viewPeers.length > 4 ? ` +${ctx.viewPeers.length - 4}` : ''})`
      : ' (only this beat)';
    lines.push(`  camera   view ${ctx.view}${peerTxt}`);
  } else {
    lines.push(`  camera   ${ctx.view || 'none'}`);
  }
  if (ctx.ph != null) {
    lines.push(`  motion   ${ctx.dir} / ${ctx.ph}${ctx.loopSec ? `, repeats every ${ctx.loopSec} s` : ''}`);
  } else {
    lines.push(`  motion   ${ctx.dir} (no phase)`);
  }
  if (ctx.modelPiece) {
    const nLines = ctx.modelPiece.text.split('\n').length - 1;
    lines.push(`  model    station file ${ctx.modelPiece.label}, ${nLines} lines`);
  } else {
    lines.push(`  model    none`);
  }
  lines.push(`  closeup  ${ctx.pic ? 'DRAW.' + ctx.pic : 'none'}`);
  if (ctx.data) lines.push(`  labels   DATA.${ctx.data}`);

  // Similar sentences at other reading depths (same chapter or deep dive, different lv)
  const myT = beat.props.t && beat.props.t.isString ? beat.props.t.value : '';
  const myLvs = new Set(lvs.map((x) => x.L));
  if (myT && model.evalResult && model.evalResult.ok && model.evalResult.data.LEVELS.length > 1) {
    const cat = getStepCatalog(model);
    const similar = [];
    for (const b2 of step.beats) {
      if (b2.k0 === beat.k0 || !b2.props.t || !b2.props.t.isString) continue;
      const r2 = cat.beatRef(step, b2);
      const otherLv = r2.lvs.some((x) => !myLvs.has(x.L));
      if (!otherLv) continue;
      const sc = fuzzyScore(myT, b2.props.t.value);
      if (sc >= 0.28) similar.push({ ref: r2, sc });
    }
    similar.sort((a, b) => b.sc - a.sc);
    if (similar.length) {
      lines.push(`  similar at other depths:`);
      for (const s of similar.slice(0, 3)) {
        const tag = s.ref.lvs.map((x) => x.name).join('/');
        lines.push(`    ${s.ref.id} (${tag})  ${truncate(s.ref.beat.props.t.value, 68)}`);
      }
    }
  }

  const partsAvail = ['text'];
  if (ctx.at) partsAvail.push('note');
  if (model.index.views.has(ctx.view)) partsAvail.push('camera');
  if (model.index.direct.has(ctx.dir) || ctx.loopSec) partsAvail.push('motion');
  if (ctx.data || model.index.emph.has(ctx.emph)) partsAvail.push('labels');
  if (ctx.pic && model.index.draw.has(ctx.pic)) partsAvail.push('closeup');
  if (ctx.modelPiece) partsAvail.push('model');

  const others = partsAvail.slice(1).join(', ');
  lines.push(`NEXT: ${editCmdPrefix} take "${pagePath}" ${id} text${others ? `    (or: ${others})` : ''}`);
  return lines;
}

export function formatStepSheet(model, step, editCmdPrefix, pagePath) {
  const kind = step.isDive ? 'deep dive' : `chapter ${step.orderIndex + 1}`;
  const shortName = step.props.short && step.props.short.isString ? step.props.short.value : step.id;
  const name = step.props.name && step.props.name.isString ? step.props.name.value : '';
  const brief = step.props.brief
    ? (step.props.brief.isString ? step.props.brief.value : Object.values(step.props.brief.entries || {}).map((e) => e.value).join(' / '))
    : '';
  const lines = [];
  lines.push(`FOUND ${step.id}`);
  lines.push(`${step.id} · ${kind} ${shortName} · ${step.beats.length} beats`);
  if (name) lines.push(`  name     ${truncate(name, 84)}`);
  if (brief) lines.push(`  brief    ${truncate(brief, 84)}`);
  for (let i = 0; i < Math.min(6, step.beats.length); i++) {
    const b = step.beats[i];
    lines.push(`  ${step.id}.${i + 1}  ${truncate(b.props.t ? b.props.t.value : '', 76)}`);
  }
  if (step.beats.length > 6) lines.push(`  … and ${step.beats.length - 6} more beats`);
  lines.push(`NEXT: ${editCmdPrefix} take "${pagePath}" ${step.id} card    (or take ${step.id}.1 text)`);
  return lines;
}

// Main `find` implementation.
export function runFind(model, query, editCmdPrefix, pagePath) {
  const q = String(query || '').trim();
  const cat = getStepCatalog(model);

  if (!q) {
    return {
      status: 'ASK',
      code: 0,
      lines: [
        'ASK: give words from the sentence, an address (#lv2/id.beat), or a chapter-beat number (e.g. 2-3)',
        `NEXT: ${editCmdPrefix} find "${pagePath}" <words, address or number>`
      ]
    };
  }

  // Special keywords: page, sources, about
  if (/^(page|intro|제목|표지|소개)$/i.test(q)) {
    const title = model.index.pageProps.title ? model.index.pageProps.title.value : (model.regions.title ? model.regions.title.text : '');
    const h1 = model.index.pageProps.h1 ? model.index.pageProps.h1.value : '';
    const intro = model.index.pageProps.intro ? model.index.pageProps.intro.value : '';
    return {
      status: 'FOUND',
      code: 0,
      lines: [
        'FOUND page',
        `  title    ${truncate(title, 80)}`,
        `  h1       ${truncate(h1, 80)}`,
        `  intro    ${truncate(intro, 80)}`,
        `NEXT: ${editCmdPrefix} take "${pagePath}" page text`
      ]
    };
  }
  if (/^(sources|출처|참고자료)$/i.test(q)) {
    const keys = [...model.index.sources.keys()];
    return {
      status: 'FOUND',
      code: 0,
      lines: [
        'FOUND sources',
        `  ${keys.length} source entries: ${keys.slice(0, 8).join(', ')}${keys.length > 8 ? ' …' : ''}`,
        `NEXT: ${editCmdPrefix} take "${pagePath}" sources text`
      ]
    };
  }
  if (/^(about|근거|한계|근거와 한계)$/i.test(q)) {
    const txt = model.regions.about ? model.regions.about.text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
    return {
      status: 'FOUND',
      code: 0,
      lines: [
        'FOUND about',
        `  body     ${truncate(txt, 84)}`,
        `NEXT: ${editCmdPrefix} take "${pagePath}" about html`
      ]
    };
  }

  // 1. Direct address match (#lv2/hose.3, hose.3, hose)
  const direct = resolveTarget(model, q);
  if (direct && direct.kind === 'beat') {
    return { status: 'FOUND', code: 0, lines: formatBeatSheet(model, direct, editCmdPrefix, pagePath) };
  }
  if (direct && direct.kind === 'step') {
    return { status: 'FOUND', code: 0, lines: formatStepSheet(model, direct.step, editCmdPrefix, pagePath) };
  }

  // 2. Chapter-beat number: "2-3", "2.3", "2장 3", "2단계 3", "2장 3번", "2-3번"
  const numM = /^(\d+)\s*(?:[-./]|장\s*|단계\s*)\s*(\d+)\s*(?:번|비트)?$/.exec(q);
  if (numM) {
    const chN = Number(numM[1]);
    const bN = Number(numM[2]);
    const ch = model.index.chapters[chN - 1];
    if (ch) {
      // Check each level to see if levels number this beat differently
      const distinct = new Map();
      for (const L of cat.LEVELS) {
        const lv = cat.LV[L];
        if (!lv) continue;
        const lvCh = lv.CH[chN - 1];
        if (lvCh && lvCh.beats[bN - 1]) {
          const k0 = lvCh.beats[bN - 1].k0;
          const beat = ch.beats.find((b) => b.k0 === k0);
          if (beat) {
            if (!distinct.has(k0)) distinct.set(k0, { ref: cat.beatRef(ch, beat), levels: [] });
            distinct.get(k0).levels.push(cat.LEVEL_NAMES[L] || ('lv' + L));
          }
        }
      }
      if (distinct.size === 1) {
        const only = [...distinct.values()][0].ref;
        return { status: 'FOUND', code: 0, lines: formatBeatSheet(model, only, editCmdPrefix, pagePath) };
      }
      if (distinct.size > 1) {
        const lines = [`FOUND ${distinct.size} matches for "${q}" (chapter ${chN} ${ch.id}, beat ${bN} differs by reading depth)`];
        const first = [...distinct.values()][0].ref;
        for (const item of distinct.values()) {
          lines.push(`  ${item.ref.id}  [${item.levels.join('/')}]  ${truncate(item.ref.beat.props.t ? item.ref.beat.props.t.value : '', 66)}`);
        }
        lines.push(`NEXT: ${editCmdPrefix} find "${pagePath}" ${first.id}`);
        return { status: 'FOUND', code: 0, lines };
      }
      // Fallback: raw beat index
      if (ch.beats[bN - 1]) {
        const ref = cat.beatRef(ch, ch.beats[bN - 1]);
        return { status: 'FOUND', code: 0, lines: formatBeatSheet(model, ref, editCmdPrefix, pagePath) };
      }
    }
  }

  // Chapter number only: "2장" or "2단계"
  const chOnlyM = /^(\d+)\s*(?:장|단계)$/.exec(q);
  if (chOnlyM) {
    const ch = model.index.chapters[Number(chOnlyM[1]) - 1];
    if (ch) {
      return { status: 'FOUND', code: 0, lines: formatStepSheet(model, ch, editCmdPrefix, pagePath) };
    }
  }

  // 3. Fuzzy / text search across beats, look labels, cards, closeups, page, about, raw strings
  const candidates = [];

  for (const step of cat.steps) {
    // Card fields
    const cardTexts = [];
    if (step.props.name && step.props.name.isString) cardTexts.push(['name', step.props.name.value]);
    if (step.props.short && step.props.short.isString) cardTexts.push(['short', step.props.short.value]);
    if (step.props.note && step.props.note.isString) cardTexts.push(['note', step.props.note.value]);
    if (step.props.brief) {
      if (step.props.brief.isString) cardTexts.push(['brief', step.props.brief.value]);
      else if (step.props.brief.entries) {
        for (const [k, v] of Object.entries(step.props.brief.entries)) {
          if (v.isString) cardTexts.push([`brief.${k}`, v.value]);
        }
      }
    }
    if (step.props.terms && step.props.terms.items) {
      for (const it of step.props.terms.items) {
        if (it && it.elements) {
          const s = it.elements.filter((e) => e && e.type === 'string').map((e) => e.value).join(': ');
          if (s) cardTexts.push(['term', s]);
        }
      }
    }
    let bestCardScore = 0;
    let bestCardSnippet = '';
    for (const [fld, val] of cardTexts) {
      const sc = fuzzyScore(q, val);
      if (sc > bestCardScore) { bestCardScore = sc; bestCardSnippet = `[${fld}] ${val}`; }
    }
    if (bestCardScore >= 0.35) {
      candidates.push({ kind: 'step', id: step.id, step, score: bestCardScore, snippet: bestCardSnippet, part: 'card' });
    }

    // Beats + look labels
    for (const beat of step.beats) {
      const ref = cat.beatRef(step, beat);
      let sc = beat.props.t && beat.props.t.isString ? fuzzyScore(q, beat.props.t.value) : 0;
      let snippet = beat.props.t && beat.props.t.isString ? beat.props.t.value : '';
      let via = 'text';
      if (beat.props.look && beat.props.look.items) {
        for (const it of beat.props.look.items) {
          const nm = it && it.elements && it.elements[0] && it.elements[0].type === 'string' ? it.elements[0].value : '';
          if (nm) {
            const lsc = fuzzyScore(q, nm);
            if (lsc > sc) { sc = lsc; snippet = `[look] ${nm} — ${beat.props.t ? beat.props.t.value : ''}`; via = 'text'; }
          }
        }
      }
      // Close-up strings inside DRAW[pic]
      if (beat.props.pic && beat.props.pic.isString) {
        const dr = model.index.draw.get(beat.props.pic.value);
        if (dr) {
          const drawTxt = model.raw.slice(dr.start, dr.end);
          const dsc = fuzzyScore(q, drawTxt);
          if (dsc > sc && dsc >= 0.5) { sc = dsc; snippet = `[closeup ${beat.props.pic.value}] ${beat.props.t ? beat.props.t.value : ''}`; via = 'closeup'; }
        }
      }
      if (sc >= 0.35) {
        candidates.push({ kind: 'beat', id: ref.id, ref, score: sc, snippet, part: via });
      }
    }
  }

  // Page props
  for (const [k, prop] of Object.entries(model.index.pageProps)) {
    if (prop.isString) {
      const sc = fuzzyScore(q, prop.value);
      if (sc >= 0.45) {
        candidates.push({ kind: 'page', id: 'page', score: sc, snippet: `[PAGE.${k}] ${prop.value}`, part: 'text' });
      }
    }
  }

  // About dialog
  if (model.regions.about) {
    const aboutPlain = model.regions.about.text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const sc = fuzzyScore(q, aboutPlain);
    if (sc >= 0.55) {
      candidates.push({ kind: 'about', id: 'about', score: sc, snippet: `[about] ${aboutPlain}`, part: 'html' });
    }
  }

  // Fallback for older pages with no CHAPTERS structure: raw strings
  if (!candidates.length && !cat.steps.length && model.index.strings.length) {
    for (const s of model.index.strings) {
      if (s.value.length < 3) continue;
      const sc = fuzzyScore(q, s.value);
      if (sc >= 0.45) {
        candidates.push({ kind: 'string', id: `${s.piece}:${s.line}`, score: sc, snippet: s.value, part: 'every' });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  if (!candidates.length) {
    return {
      status: 'ASK',
      code: 0,
      lines: [
        `ASK: could not match "${truncate(q, 50)}" in this page`,
        'Ask the user for the beat address (#lv2/id.beat), chapter-beat number (e.g. 2-3), or a few exact words from the sentence.',
        `NEXT: ${editCmdPrefix} find "${pagePath}" <words, address or number>`
      ]
    };
  }

  const top = candidates[0];
  const second = candidates[1];
  const clearWinner = !second || (top.score >= 0.85 && top.score - second.score >= 0.12) || (top.score >= 0.65 && top.score - second.score >= 0.25);

  if (clearWinner) {
    if (top.kind === 'beat') {
      return { status: 'FOUND', code: 0, lines: formatBeatSheet(model, top.ref, editCmdPrefix, pagePath) };
    }
    if (top.kind === 'step') {
      return { status: 'FOUND', code: 0, lines: formatStepSheet(model, top.step, editCmdPrefix, pagePath) };
    }
    if (top.kind === 'page') {
      return {
        status: 'FOUND',
        code: 0,
        lines: [
          'FOUND page',
          `  match    ${truncate(top.snippet, 80)}`,
          `NEXT: ${editCmdPrefix} take "${pagePath}" page text`
        ]
      };
    }
    if (top.kind === 'about') {
      return {
        status: 'FOUND',
        code: 0,
        lines: [
          'FOUND about',
          `  match    ${truncate(top.snippet, 80)}`,
          `NEXT: ${editCmdPrefix} take "${pagePath}" about html`
        ]
      };
    }
  }

  const shown = candidates.slice(0, 5);
  const lines = [`FOUND ${shown.length} candidates for "${truncate(q, 45)}"`];
  for (const c of shown) {
    const tag = c.kind === 'beat' ? c.ref.lvs.map((x) => x.name).join('/') : c.kind;
    lines.push(`  ${c.id.padEnd(16)} (${tag})  ${truncate(c.snippet, 62)}`);
  }
  const firstCmd = shown[0].kind === 'string'
    ? `${editCmdPrefix} take "${pagePath}" every "${q}"`
    : `${editCmdPrefix} find "${pagePath}" ${shown[0].id}`;
  lines.push(`NEXT: ${firstCmd}`);
  return { status: 'FOUND', code: 0, lines };
}
