import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { encodeJsString, plainText } from './page.mjs';
import { validateUtf8Buffer } from './check.mjs';
import { resolveTarget, beatContext } from './find.mjs';
import { editDirOf, ensureEditDir } from './store.mjs';

const HEADER_PREFIX = '#:';

// Sanitize a filename component
function safeName(s) {
  return String(s || 'work').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'work';
}

// Write a key-value work file.
function formatKvWorkFile(headerLines, items) {
  const out = ['#: asked: '];
  for (const h of headerLines) out.push('#: ' + h);
  out.push('#: Lines starting with #: are notes and are not part of the page. Complete the first line with what the');
  out.push('#: user asked, in a few words. Keep each "key: " prefix as it is.');
  for (const it of items) {
    // Escape literal newlines inside single-line plain text as \n
    const val = String(it.value == null ? '' : it.value).replace(/\r?\n/g, '\\n');
    out.push(`${it.key}: ${val}`);
  }
  return out.join('\n') + '\n';
}

// Write a code or HTML work file.
function formatRawWorkFile(headerLines, body, refHint) {
  const out = ['#: asked: '];
  for (const h of headerLines) out.push('#: ' + h);
  if (refHint) out.push('#: Reference: ' + refHint);
  out.push('#: Lines starting with #: are notes and are not part of the page. Complete the first line with what the');
  out.push('#: user asked, in a few words.');
  const cleanBody = body.endsWith('\n') ? body : body + '\n';
  return out.join('\n') + '\n' + cleanBody;
}

// Parse a work file buffer: validates UTF-8, strips BOM & #: header, extracts `asked:` line.
export function parseWorkFileBuffer(buf, fileName) {
  const dec = validateUtf8Buffer(buf);
  if (!dec.ok) return { ok: false, error: `${fileName}: ${dec.error}` };
  const text = dec.text.replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  let asked = null;
  let headerLines = 0;
  const bodyLines = [];
  let inHeader = true;

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (inHeader && ln.startsWith(HEADER_PREFIX)) {
      headerLines++;
      const m = /^#:\s*asked\s*:\s*(.*)$/i.exec(ln);
      if (m && asked === null) asked = m[1].trim();
      continue;
    }
    inHeader = false;
    // Also skip any stray #: lines inside body only for kv? No, keep code comments untouched; strip #: lines anywhere as specified in section 6 step 2 ("Strip #: lines and a BOM").
    if (ln.startsWith(HEADER_PREFIX)) {
      continue;
    }
    bodyLines.push(ln);
  }
  // Remove single trailing empty element from final newline
  if (bodyLines.length && bodyLines[bodyLines.length - 1] === '') bodyLines.pop();

  if (!asked) {
    return {
      ok: false,
      error: `${fileName}:1: the "#: asked:" line is empty. Write what the user asked in a few words on line 1, then run put again.`
    };
  }
  return { ok: true, asked, headerLines, bodyLines, body: bodyLines.join('\n') };
}

// Parse key: value lines from bodyLines
function parseKvBody(bodyLines, expectedKeys, fileName, headerLines) {
  const map = new Map();
  const keySet = new Set(expectedKeys);
  for (let i = 0; i < bodyLines.length; i++) {
    const ln = bodyLines[i];
    if (!ln.trim()) continue;
    const colon = ln.indexOf(':');
    if (colon < 0) {
      return { ok: false, error: `${fileName}:${headerLines + i + 1}: expected "key: value" line` };
    }
    const k = ln.slice(0, colon).trim();
    if (!keySet.has(k)) {
      return { ok: false, error: `${fileName}:${headerLines + i + 1}: unknown key "${k}" (expected one of: ${expectedKeys.join(', ')})` };
    }
    let val = ln.slice(colon + 1);
    if (val.startsWith(' ')) val = val.slice(1);
    // Unescape literal \n back to newline if original used it
    val = val.replace(/\\n/g, '\n');
    map.set(k, val);
  }
  return { ok: true, map };
}

// Build outline for a large station/code file (> 120 lines)
function buildFileOutline(piece, editCmdPrefix, pagePath) {
  const lines = piece.text.replace(/\r\n/g, '\n').split('\n');
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  const total = lines.length;
  const sections = [];
  for (let i = 0; i < total; i++) {
    const l = lines[i].trim();
    if (/^\/\/\s*[-=]{3,}/.test(l) || /^\/\/\s*\d+\./.test(l) || /^(?:Object\.assign\s*\(\s*DEF|DIRECT\.|APPLY\.push|VIEWS\.|const\s+\w+\s*=\s*group|function\s+)/.test(l)) {
      const label = l.replace(/^\/\/\s*[-=]*\s*/, '').replace(/\s*[-=]*$/, '').slice(0, 60);
      if (label && (!sections.length || i + 1 - sections[sections.length - 1].line >= 8)) {
        sections.push({ line: i + 1, label });
      }
    }
  }
  if (!sections.length) {
    for (let i = 1; i <= total; i += 80) {
      sections.push({ line: i, label: `lines ${i}-${Math.min(total, i + 79)}` });
    }
  }
  const ranges = sections.map((s, idx) => {
    const from = s.line;
    const nextStart = idx + 1 < sections.length ? sections[idx + 1].line - 1 : total;
    const to = Math.min(total, Math.max(from, Math.min(nextStart, from + 119)));
    return { from, to, label: s.label };
  });

  const out = [`OK outline ${piece.label} (${total} lines; over 120 lines, so take one section at a time)`];
  for (const r of ranges.slice(0, 20)) {
    out.push(`  ${String(r.from).padStart(4)}-${String(r.to).padEnd(4)}  ${r.label}`);
  }
  if (ranges.length > 20) out.push(`  … (${ranges.length - 20} more sections)`);
  const first = ranges[0];
  out.push(`NEXT: ${editCmdPrefix} take "${pagePath}" lines ${piece.label}:${first.from}-${first.to}`);
  return out;
}

// Find state keys `S.<key>` written in a snippet, and where `E.<key>` or `S.<key>` is used in APPLY/apply.
function findStateUsage(model, codeSnippet) {
  const keys = new Set();
  for (const m of codeSnippet.matchAll(/\bS\.([A-Za-z_$][\w$]*)\s*=/g)) {
    keys.add(m[1]);
  }
  if (!keys.size) return [];
  const usages = [];
  for (const k of keys) {
    const hits = [];
    for (const ap of model.index.applyNodes) {
      const txt = model.raw.slice(ap.start, ap.end);
      const re = new RegExp(`\\b[ES]\\.${k}\\b`);
      if (re.test(txt)) {
        const lines = txt.split('\n');
        const ln = lines.findIndex((l) => re.test(l));
        hits.push(`${ap.piece}:${ap.line + (ln >= 0 ? ln : 0)}`);
      }
    }
    usages.push(`S.${k}${hits.length ? ' -> drawn at ' + hits.slice(0, 2).join(', ') : ''}`);
  }
  return usages;
}

// Insert a new property/statement in the page for `--own` camera or missing `side`/`view` property on a beat.
function findBeatInsertPos(raw, beat) {
  // Insert right before closing `}` of the beat object literal
  let pos = beat.end - 1;
  while (pos > beat.start && /\s/.test(raw[pos - 1])) pos--;
  const needsComma = raw[pos - 1] !== ',' && raw[pos - 1] !== '{';
  return { pos, needsComma };
}

// `take` command handler.
// Supports:
//   take <page> <id> <part> [--own] [--anchor]
//   take <page> every "<phrase>"
//   take <page> lines <file>:<from>-<to>
export function runTake(model, state, pagePath, args, editCmdPrefix) {
  const dir = ensureEditDir(pagePath);
  const flags = new Set(args.filter((a) => a.startsWith('--')));
  const pos = args.filter((a) => !a.startsWith('--'));
  if (!pos.length) {
    return {
      ok: false,
      code: 2,
      lines: [
        'FAILED: missing target and part',
        `NEXT: ${editCmdPrefix} take "${pagePath}" <id> <part>`
      ]
    };
  }

  const first = pos[0];
  const second = pos[1];

  // 1. `take <page> every "<phrase>"`
  if (first === 'every') {
    const phrase = pos.slice(1).join(' ').trim();
    if (!phrase) {
      return {
        ok: false,
        code: 2,
        lines: ['FAILED: give a phrase to find everywhere', `NEXT: ${editCmdPrefix} take "${pagePath}" every "<phrase>"`]
      };
    }
    const items = [];
    const fields = [];
    // Reader-visible string literals in non-engine pieces (skip pure code identifiers like anchors/views/dirs/css classes)
    const seenOffsets = new Set();
    const addStr = (entry, desc, isBeat = false) => {
      if (seenOffsets.has(entry.start)) return;
      seenOffsets.add(entry.start);
      const key = 's' + (items.length + 1);
      items.push({ key, value: entry.value });
      fields.push({
        key,
        start: entry.start,
        end: entry.end,
        quote: entry.quote || "'",
        before: entry.value,
        piece: entry.piece,
        line: entry.line,
        isBeat,
        allowRich: isBeat || desc.includes('brief') || desc.includes('intro'),
        where: { scope: 'string', piece: entry.piece || 'script.js', desc }
      });
    };

    // Match structured content first so isBeat / allowRich are accurate
    for (const [k, p] of Object.entries(model.index.pageProps)) {
      if (p.isString && p.value.includes(phrase)) addStr(p, `PAGE.${k}`);
      else if (p.elements) {
        p.elements.forEach((el, i) => {
          if (el && el.value.includes(phrase)) addStr({ ...el, piece: p.piece, line: p.line }, `PAGE.${k}[${i}]`);
        });
      }
    }
    for (const st of [...model.index.chapters, ...model.index.deep]) {
      for (const k of ['name', 'short', 'note', 'label']) {
        const p = st.props[k];
        if (p && p.isString && p.value.includes(phrase)) addStr(p, `${st.id}.${k}`);
      }
      if (st.props.brief) {
        if (st.props.brief.isString && st.props.brief.value.includes(phrase)) addStr(st.props.brief, `${st.id}.brief`);
        else if (st.props.brief.entries) {
          for (const [lv, v] of Object.entries(st.props.brief.entries)) {
            if (v.isString && v.value.includes(phrase)) addStr(v, `${st.id}.brief.${lv}`);
          }
        }
      }
      if (st.props.terms && st.props.terms.items) {
        st.props.terms.items.forEach((it, idx) => {
          if (!it || !it.elements) return;
          it.elements.slice(0, 2).forEach((el, j) => {
            if (el && el.type === 'string' && el.value.includes(phrase)) {
              addStr({ ...el, piece: st.piece, line: st.line }, `${st.id}.terms[${idx}][${j}]`);
            }
          });
        });
      }
      if (st.props.more && st.props.more.items) {
        st.props.more.items.forEach((it, idx) => {
          if (it && it.type === 'string' && it.value.includes(phrase)) addStr({ ...it, piece: st.piece, line: st.line }, `${st.id}.more[${idx}]`);
          else if (it && it.type === 'object' && it.props.t && it.props.t.isString && it.props.t.value.includes(phrase)) addStr(it.props.t, `${st.id}.more[${idx}].t`);
        });
      }
      for (const b of st.beats) {
        if (b.props.t && b.props.t.isString && b.props.t.value.includes(phrase)) {
          addStr(b.props.t, `${st.id}.${b.k0 + 1}.t`, true);
        }
        if (b.props.look && b.props.look.items) {
          b.props.look.items.forEach((it, idx) => {
            const el = it && it.elements && it.elements[0];
            if (el && el.type === 'string' && el.value.includes(phrase)) {
              addStr({ ...el, piece: b.piece, line: b.line }, `${st.id}.${b.k0 + 1}.look[${idx}]`);
            }
          });
        }
      }
    }
    // Also any remaining non-engine string literals (draw.js, labels.js, older pages)
    for (const s of model.index.strings) {
      if (seenOffsets.has(s.start)) continue;
      if (!s.value.includes(phrase)) continue;
      // Skip URLs or pure ASCII identifiers when phrase is not inside a URL
      if (/^https?:\/\//.test(s.value) && !/^https?:\/\//.test(phrase)) continue;
      addStr(s, `${s.piece}:${s.line}`);
    }

    // Check about dialog too (as a separate note if matched, or editable line)
    const aboutHas = model.regions.about && model.regions.about.text.includes(phrase);
    if (!items.length && !aboutHas) {
      return {
        ok: false,
        code: 1,
        lines: [
          `ASK: "${phrase}" was not found in any reader-visible text`,
          `NEXT: ${editCmdPrefix} find "${pagePath}" "${phrase}"`
        ]
      };
    }

    const fileName = `every.${safeName(phrase)}.txt`;
    const filePath = join(dir, fileName);
    const header = [
      `every "${phrase}": ${items.length} string${items.length === 1 ? '' : 's'} in the script.${aboutHas ? ' (Note: also appears in about dialog — take about html separately if needed.)' : ''}`,
      'Edit each line as needed, adjusting Korean particles (은/는, 이/가, 을/를) by hand.'
    ];
    writeFileSync(filePath, formatKvWorkFile(header, items), 'utf8');
    state.pending[fileName] = {
      type: 'kv-strings',
      part: 'every',
      target: `every "${phrase}"`,
      fields
    };
    return {
      ok: true,
      code: 0,
      fileName,
      filePath,
      lines: [
        `TAKEN every "${phrase}" (${items.length} strings) -> ${filePath.replace(/\\/g, '/')}`,
        ...(aboutHas ? ['note: phrase also appears in about (근거와 한계); take "about html" too if needed'] : []),
        `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`
      ]
    };
  }

  // 2. `take <page> lines <file>:<from>-<to>`
  if (first === 'lines') {
    const spec = second || '';
    const m = /^([^:]+):(\d+)-(\d+)$/.exec(spec);
    if (!m) {
      return {
        ok: false,
        code: 2,
        lines: ['FAILED: use lines <file>:<from>-<to>, e.g. lines scene-2.js:1-80', `NEXT: ${editCmdPrefix} take "${pagePath}" lines <file>:<from>-<to>`]
      };
    }
    const pieceLabel = m[1];
    const from = Number(m[2]);
    const to = Number(m[3]);
    const piece = model.pieces.find((p) => p.label === pieceLabel);
    if (!piece) {
      const avail = model.pieces.filter((p) => !p.isEngine).map((p) => p.label).join(', ');
      return {
        ok: false,
        code: 1,
        lines: [`FAILED: no topic file "${pieceLabel}" (available: ${avail})`, `NEXT: ${editCmdPrefix} take "${pagePath}" lines <file>:<from>-<to>`]
      };
    }
    if (piece.isEngine) {
      return {
        ok: false,
        code: 1,
        lines: [`FAILED: "${pieceLabel}" is an engine piece and cannot be edited by this skill`, `NEXT: tell the user engine edits are outside this skill`]
      };
    }
    const pLines = piece.text.split('\n');
    const total = pLines[pLines.length - 1] === '' ? pLines.length - 1 : pLines.length;
    if (from < 1 || to < from || from > total) {
      return {
        ok: false,
        code: 1,
        lines: [`FAILED: invalid line range ${from}-${to} for ${pieceLabel} (1-${total})`, `NEXT: ${editCmdPrefix} take "${pagePath}" lines ${pieceLabel}:1-${Math.min(120, total)}`]
      };
    }
    const clampedTo = Math.min(to, total);
    if (clampedTo - from + 1 > 150) {
      return {
        ok: false,
        code: 1,
        lines: [`FAILED: range ${from}-${clampedTo} is ${clampedTo - from + 1} lines (maximum 150 lines per work file)`, `NEXT: ${editCmdPrefix} take "${pagePath}" lines ${pieceLabel}:${from}-${from + 149}`]
      };
    }
    // Compute exact global offsets for [from..clampedTo]
    let startOff = piece.start;
    for (let i = 0; i < from - 1; i++) startOff += pLines[i].length + 1;
    let endOff = startOff;
    for (let i = from - 1; i < clampedTo; i++) endOff += pLines[i].length + (i < pLines.length - 1 ? 1 : 0);
    const slice = model.raw.slice(startOff, endOff);
    const body = slice.endsWith('\n') ? slice.slice(0, -1) : slice;
    const hadTrailingNl = slice.endsWith('\n');

    const fileName = `lines.${safeName(pieceLabel)}.${from}-${clampedTo}.txt`;
    const filePath = join(dir, fileName);
    const refHint = /draw/.test(pieceLabel) ? 'references/closeup.md' : (/views|labels/.test(pieceLabel) ? 'references/picture.md' : 'references/model.md');
    writeFileSync(filePath, formatRawWorkFile([
      `${pieceLabel} lines ${from}-${clampedTo} of ${total}.`,
      'Edit only what is needed; keep surrounding structure intact.'
    ], body, refHint), 'utf8');
    state.pending[fileName] = {
      type: 'code-range',
      part: 'code',
      target: `${pieceLabel}:${from}-${clampedTo}`,
      start: startOff,
      end: endOff,
      hadTrailingNl,
      before: body,
      piece: pieceLabel,
      where: { file: pieceLabel },
      touchedHint: { piece: pieceLabel }
    };
    return {
      ok: true,
      code: 0,
      fileName,
      filePath,
      lines: [
        `TAKEN ${pieceLabel}:${from}-${clampedTo} -> ${filePath.replace(/\\/g, '/')}`,
        `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`
      ]
    };
  }

  // 3. Target-based takes: `take <page> <id> <part>`
  const target = resolveTarget(model, first);
  const part = (second || (target && (target.kind === 'page' || target.kind === 'sources') ? 'text' : target && target.kind === 'about' ? 'html' : '')).toLowerCase();

  if (!target) {
    return {
      ok: false,
      code: 1,
      lines: [
        `FAILED: unknown target "${first}"`,
        `NEXT: ${editCmdPrefix} find "${pagePath}" "${first}"`
      ]
    };
  }

  // `page`
  if (target.kind === 'page' || part === 'page') {
    const order = ['title', 'h1', 'brand', 'kicker', 'description', 'intro', 'staticIntro', 'flowLabel', 'unit', 'canvasLabel'];
    const items = [];
    const fields = [];
    for (const k of order) {
      const p = model.index.pageProps[k];
      if (p && p.isString) {
        items.push({ key: k, value: p.value });
        fields.push({
          key: k, start: p.start, end: p.end, quote: p.quote, before: p.value,
          piece: p.piece, line: p.line, allowRich: k === 'intro' || k === 'staticIntro',
          where: { scope: 'PAGE', field: k }
        });
      }
    }
    if (model.index.pageProps.flow && model.index.pageProps.flow.elements) {
      model.index.pageProps.flow.elements.forEach((el, i) => {
        if (!el) return;
        const k = `flow.${i + 1}`;
        items.push({ key: k, value: el.value });
        fields.push({
          key: k, start: el.start, end: el.end, quote: el.quote, before: el.value,
          piece: model.index.pageProps.flow.piece, line: model.index.pageProps.flow.line,
          where: { scope: 'PAGE', field: k }
        });
      });
    }
    if (!items.length) {
      return { ok: false, code: 1, lines: ['FAILED: this page has no PAGE object to edit', `NEXT: ${editCmdPrefix} find "${pagePath}" <words>`] };
    }
    const fileName = 'page.txt';
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatKvWorkFile(['page: title, heading, intro and flow chips. Dependent copies (<title>, top bar, hero, text-only) update automatically.'], items), 'utf8');
    state.pending[fileName] = { type: 'kv-strings', part: 'page', target: 'page', fields };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN page -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `sources`
  if (target.kind === 'sources' || part === 'sources') {
    const items = [];
    const fields = [];
    for (const [k, s] of model.index.sources) {
      if (s.labelNode) {
        items.push({ key: `${k}.label`, value: s.label });
        fields.push({
          key: `${k}.label`, start: s.labelNode.start, end: s.labelNode.end, quote: s.labelNode.quote,
          before: s.label, piece: s.piece, line: s.line,
          where: { scope: 'SOURCES', name: k, field: 'label' }
        });
      }
      if (s.urlNode) {
        items.push({ key: `${k}.url`, value: s.url });
        fields.push({
          key: `${k}.url`, start: s.urlNode.start, end: s.urlNode.end, quote: s.urlNode.quote,
          before: s.url, piece: s.piece, line: s.line,
          where: { scope: 'SOURCES', name: k, field: 'url' }
        });
      }
    }
    if (!items.length) {
      return { ok: false, code: 1, lines: ['FAILED: this page has no SOURCES table', `NEXT: ${editCmdPrefix} find "${pagePath}" <words>`] };
    }
    const fileName = 'sources.txt';
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatKvWorkFile(['sources: source labels and URLs cited by chapters.'], items), 'utf8');
    state.pending[fileName] = { type: 'kv-strings', part: 'sources', target: 'sources', fields };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN sources -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `about`
  if (target.kind === 'about' || part === 'about') {
    if (!model.regions.about) {
      return { ok: false, code: 1, lines: ['FAILED: this page has no 근거와 한계 (st-about) dialog', `NEXT: ${editCmdPrefix} find "${pagePath}" <words>`] };
    }
    const fileName = 'about.txt';
    const filePath = join(dir, fileName);
    const body = model.regions.about.text;
    writeFileSync(filePath, formatRawWorkFile([
      'about: the body of the 근거와 한계 dialog (HTML, as it is in the page).'
    ], body, null), 'utf8');
    state.pending[fileName] = {
      type: 'about-html',
      part: 'about',
      target: 'about',
      start: model.regions.about.start,
      end: model.regions.about.end,
      before: body,
      where: { scope: 'about' }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN about -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `card` (for a chapter or deep dive, or beat's parent step)
  if (part === 'card' || (target.kind === 'step' && (!part || part === 'text'))) {
    const step = target.step;
    const items = [];
    const fields = [];
    for (const k of ['name', 'short', 'label', 'note', 'lead', 'fact']) {
      const p = step.props[k];
      if (p && p.isString) {
        items.push({ key: k, value: p.value });
        fields.push({
          key: k, start: p.start, end: p.end, quote: p.quote, before: p.value,
          piece: p.piece, line: p.line, where: { step: step.id, field: k }
        });
      }
    }
    if (step.props.brief) {
      if (step.props.brief.isString) {
        items.push({ key: 'brief', value: step.props.brief.value });
        fields.push({
          key: 'brief', start: step.props.brief.start, end: step.props.brief.end, quote: step.props.brief.quote,
          before: step.props.brief.value, piece: step.props.brief.piece, line: step.props.brief.line,
          allowRich: true, where: { step: step.id, field: 'brief' }
        });
      } else if (step.props.brief.entries) {
        for (const [lv, v] of Object.entries(step.props.brief.entries)) {
          if (!v.isString) continue;
          const k = `brief.${lv}`;
          items.push({ key: k, value: v.value });
          fields.push({
            key: k, start: v.start, end: v.end, quote: v.quote, before: v.value,
            piece: v.piece, line: v.line, allowRich: true, where: { step: step.id, field: k }
          });
        }
      }
    }
    if (step.props.io && step.props.io.items && step.props.io.items.length === 2) {
      const [inN, outN] = step.props.io.items;
      if (inN && inN.type === 'string') {
        items.push({ key: 'io.in', value: inN.value });
        fields.push({ key: 'io.in', start: inN.start, end: inN.end, quote: inN.quote, before: inN.value, piece: step.piece, line: step.line, where: { step: step.id, field: 'io.in' } });
      }
      if (outN && outN.type === 'string') {
        items.push({ key: 'io.out', value: outN.value });
        fields.push({ key: 'io.out', start: outN.start, end: outN.end, quote: outN.quote, before: outN.value, piece: step.piece, line: step.line, where: { step: step.id, field: 'io.out' } });
      }
    }
    if (step.props.terms && step.props.terms.items) {
      step.props.terms.items.forEach((it, idx) => {
        if (!it || !it.elements) return;
        const [tn, mn] = it.elements;
        if (tn && tn.type === 'string') {
          const k = `term.${idx + 1}.name`;
          items.push({ key: k, value: tn.value });
          fields.push({ key: k, start: tn.start, end: tn.end, quote: tn.quote, before: tn.value, piece: step.piece, line: step.line, where: { step: step.id, field: 'term.name' } });
        }
        if (mn && mn.type === 'string') {
          const k = `term.${idx + 1}.meaning`;
          items.push({ key: k, value: mn.value });
          fields.push({ key: k, start: mn.start, end: mn.end, quote: mn.quote, before: mn.value, piece: step.piece, line: step.line, where: { step: step.id, field: 'term.meaning' } });
        }
      });
    }
    if (step.props.more && step.props.more.items) {
      step.props.more.items.forEach((it, idx) => {
        const k = `more.${idx + 1}`;
        if (it && it.type === 'string') {
          items.push({ key: k, value: it.value });
          fields.push({ key: k, start: it.start, end: it.end, quote: it.quote, before: it.value, piece: step.piece, line: step.line, isMore: true, allowRich: true, where: { step: step.id, field: 'more' } });
        } else if (it && it.type === 'object' && it.props.t && it.props.t.isString) {
          items.push({ key: k, value: it.props.t.value });
          fields.push({ key: k, start: it.props.t.start, end: it.props.t.end, quote: it.props.t.quote, before: it.props.t.value, piece: step.piece, line: step.line, isMore: true, allowRich: true, where: { step: step.id, field: 'more' } });
        }
      });
    }
    const fileName = `${safeName(step.id)}.card.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatKvWorkFile([
      `${step.id} card: title (name), short name, brief, note, terms, details.`
    ], items), 'utf8');
    state.pending[fileName] = { type: 'kv-strings', part: 'card', target: `${step.id} card`, fields };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${step.id} card -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // Remaining parts require a beat target
  if (target.kind !== 'beat') {
    return {
      ok: false, code: 2,
      lines: [
        `FAILED: "${part}" needs a beat id (e.g. ${target.id}.1), not a chapter id`,
        `NEXT: ${editCmdPrefix} take "${pagePath}" ${target.id}.1 ${part}`
      ]
    };
  }

  const { step, beat, id } = target;
  const ctx = beatContext(model, step, beat);

  // `text`
  if (part === 'text' || !part) {
    const items = [];
    const fields = [];
    if (beat.props.t && beat.props.t.isString) {
      items.push({ key: 't', value: beat.props.t.value });
      fields.push({
        key: 't', start: beat.props.t.start, end: beat.props.t.end, quote: beat.props.t.quote,
        before: beat.props.t.value, piece: beat.props.t.piece, line: beat.props.t.line,
        isBeat: true, allowRich: true,
        where: { step: step.id, field: 't' }
      });
    }
    if (beat.props.look && beat.props.look.items) {
      beat.props.look.items.forEach((it, idx) => {
        const el = it && it.elements && it.elements[0];
        if (el && el.type === 'string') {
          const k = `look.${idx + 1}`;
          items.push({ key: k, value: el.value });
          fields.push({
            key: k, start: el.start, end: el.end, quote: el.quote, before: el.value,
            piece: beat.piece, line: beat.line,
            where: { step: step.id, field: 'look' }
          });
        }
      });
    }
    if (!items.length) {
      return { ok: false, code: 1, lines: [`FAILED: ${id} has no editable text literal`, `NEXT: ${editCmdPrefix} find "${pagePath}" <words>`] };
    }
    const fileName = `${safeName(id)}.text.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatKvWorkFile([
      `${id} text: sentence (t) and pinned model names (look). Use **term** and at most one ==key phrase==.`
    ], items), 'utf8');
    state.pending[fileName] = { type: 'kv-strings', part: 'text', target: `${id} text`, fields };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} text -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `note` (and `note --anchor`)
  if (part === 'note') {
    if (flags.has('--anchor')) {
      const anchorName = ctx.at;
      const ancObj = anchorName ? model.index.anchors.get(anchorName) : null;
      if (!ancObj) {
        return { ok: false, code: 1, lines: [`FAILED: anchor "${anchorName || '(none)'}" definition not found as a literal anc/ancFn call`, `NEXT: ${editCmdPrefix} take "${pagePath}" ${id} model`] };
      }
      const code = model.raw.slice(ancObj.start, ancObj.end);
      const fileName = `${safeName(id)}.anchor.${safeName(anchorName)}.txt`;
      const filePath = join(dir, fileName);
      writeFileSync(filePath, formatRawWorkFile([
        `${id} anchor "${anchorName}" (in ${ancObj.piece}:${ancObj.line}).`,
        'anc(name, V(x, y, z)) sets a fixed 3D point; ancFn(name, () => V(...)) follows a moving part.'
      ], code, 'references/picture.md'), 'utf8');
      state.pending[fileName] = {
        type: 'code-range',
        part: 'anchor',
        target: `${id} anchor (${anchorName})`,
        start: ancObj.start,
        end: ancObj.end,
        hadTrailingNl: false,
        before: code,
        piece: ancObj.piece,
        where: { scope: 'ANCHOR', name: anchorName },
        touchedHint: { anchor: anchorName, beatId: id }
      };
      return {
        ok: true, code: 0, fileName, filePath,
        lines: [`TAKEN ${id} anchor (${anchorName}) -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
      };
    }

    // Default `note`: which anchor (`at`) and optional `side` (n, s, e, w or empty for auto)
    const knownAnchors = [...model.index.anchors.keys()];
    const sameStation = knownAnchors.filter((a) => a.toLowerCase().startsWith(step.id.toLowerCase()));
    const listHint = (sameStation.length ? sameStation : knownAnchors).slice(0, 10).join(', ');
    const items = [
      { key: 'at', value: ctx.at || '' },
      { key: 'side', value: ctx.side || '' }
    ];
    const fileName = `${safeName(id)}.note.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatKvWorkFile([
      `${id} note: anchor (at) and side (n, s, e, w — leave empty for automatic side).`,
      `Anchors nearby: ${listHint || '(see model file)'}`,
      'To move the anchor point itself instead, run: take <page> ' + id + ' note --anchor',
      'Reference: references/picture.md'
    ], items), 'utf8');
    state.pending[fileName] = {
      type: 'beat-note',
      part: 'note',
      target: `${id} note`,
      stepId: step.id,
      beatId: id,
      beatK0: beat.k0,
      beatText: beat.props.t ? beat.props.t.value : '',
      atProp: beat.props.at ? { start: beat.props.at.start, end: beat.props.at.end, quote: beat.props.at.quote, value: beat.props.at.value } : null,
      sideProp: beat.props.side ? { start: beat.props.side.start, end: beat.props.side.end, propStart: beat.props.side.propStart, propEnd: beat.props.side.propEnd, quote: beat.props.side.quote, value: beat.props.side.value } : null,
      insertPos: findBeatInsertPos(model.raw, beat),
      before: { at: ctx.at || '', side: ctx.side || '' }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} note -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `camera` (with optional `--own`)
  if (part === 'camera') {
    const viewName = ctx.view;
    const viewObj = model.index.views.get(viewName);
    if (!viewObj) {
      return { ok: false, code: 1, lines: [`FAILED: view "${viewName}" not found in VIEWS`, `NEXT: ${editCmdPrefix} find "${pagePath}" ${id}`] };
    }
    const wantOwn = flags.has('--own') && ctx.viewPeers.length > 0;
    const origCode = model.raw.slice(viewObj.start, viewObj.end);
    const valCode = model.raw.slice(viewObj.valueStart, viewObj.valueEnd);

    if (wantOwn) {
      // Create a unique view name for this beat
      let ownName = `${step.id}B${beat.k0 + 1}`;
      let suffix = 2;
      while (model.index.views.has(ownName)) ownName = `${step.id}B${beat.k0 + 1}_${suffix++}`;
      const ownLine = viewObj.kind === 'assign'
        ? `VIEWS.${ownName} = ${valCode};`
        : `${ownName}: ${valCode}`;
      const fileName = `${safeName(id)}.camera.txt`;
      const filePath = join(dir, fileName);
      writeFileSync(filePath, formatRawWorkFile([
        `${id} camera (--own): a new view "${ownName}" copied from "${viewName}". Other beats keep "${viewName}".`,
        '[ point the camera looks at, angle around (0 front, 1.57 right), height angle (0.2-0.5 usual),',
        '  width shown, height shown, side the note stands on ]. Smaller width and height = closer.'
      ], ownLine, 'references/picture.md'), 'utf8');
      state.pending[fileName] = {
        type: 'camera-own',
        part: 'camera',
        target: `${id} camera (new view ${ownName})`,
        stepId: step.id,
        beatId: id,
        beatK0: beat.k0,
        beatText: beat.props.t ? beat.props.t.value : '',
        baseView: viewName,
        ownName,
        viewKind: viewObj.kind,
        insertAfterPos: viewObj.end,
        viewPiece: viewObj.piece,
        beatViewProp: beat.props.view ? { start: beat.props.view.start, end: beat.props.view.end, quote: beat.props.view.quote, value: beat.props.view.value } : null,
        beatInsertPos: findBeatInsertPos(model.raw, beat),
        before: ownLine,
        touchedHint: { view: ownName, beatId: id }
      };
      return {
        ok: true, code: 0, fileName, filePath,
        lines: [`TAKEN ${id} camera (own view ${ownName}) -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
      };
    }

    const peerNote = ctx.viewPeers.length
      ? `${id} camera: the view "${viewName}". ${ctx.viewPeers.slice(0, 5).join(', ')} use${ctx.viewPeers.length === 1 ? 's' : ''} it too and will change with it. (Use --own to give ${id} its own copy.)`
      : `${id} camera: the view "${viewName}" (used only by ${id}).`;
    const fileName = `${safeName(id)}.camera.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatRawWorkFile([
      peerNote,
      '[ point the camera looks at, angle around (0 front, 1.57 from the right), height angle (0.2-0.5 usual),',
      '  width shown, height shown, side the note stands on ]. Smaller width and height = closer.'
    ], origCode, 'references/picture.md'), 'utf8');
    state.pending[fileName] = {
      type: 'code-range',
      part: 'camera',
      target: `${id} camera (view ${viewName})`,
      start: viewObj.start,
      end: viewObj.end,
      hadTrailingNl: false,
      before: origCode,
      piece: viewObj.piece,
      where: { scope: 'VIEWS', name: viewName },
      touchedHint: { view: viewName, beatId: id }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} camera -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `labels` (`DATA` entry or `EMPH` entry)
  if (part === 'labels') {
    const dataObj = ctx.data ? model.index.data.get(ctx.data) : null;
    const emphObj = ctx.emph && ctx.emph !== 'all' ? model.index.emph.get(ctx.emph) : null;
    const chosen = dataObj ? { scope: 'DATA', name: ctx.data, obj: dataObj }
      : (emphObj ? { scope: 'EMPH', name: ctx.emph, obj: emphObj } : null);
    if (!chosen) {
      return { ok: false, code: 1, lines: [`FAILED: ${id} has no DATA value set or explicit EMPH entry (pinned look labels are in "${id} text")`, `NEXT: ${editCmdPrefix} take "${pagePath}" ${id} text`] };
    }
    const code = model.raw.slice(chosen.obj.start, chosen.obj.end);
    const fileName = `${safeName(id)}.labels.${safeName(chosen.name)}.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatRawWorkFile([
      `${id} labels: ${chosen.scope}.${chosen.name} (in ${chosen.obj.piece}:${chosen.obj.line}).`
    ], code, 'references/picture.md'), 'utf8');
    state.pending[fileName] = {
      type: 'code-range',
      part: 'labels',
      target: `${id} labels (${chosen.scope}.${chosen.name})`,
      start: chosen.obj.start,
      end: chosen.obj.end,
      hadTrailingNl: false,
      before: code,
      piece: chosen.obj.piece,
      where: { scope: chosen.scope, name: chosen.name },
      touchedHint: chosen.scope === 'DATA' ? { data: chosen.name, beatId: id } : { emph: chosen.name, beatId: id }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} labels (${chosen.scope}.${chosen.name}) -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `loop` (loop duration only, by number)
  if (part === 'loop') {
    const loopEntry = ctx.loopKey ? model.index.loops.get(ctx.loopKey) : null;
    if (!loopEntry) {
      return { ok: false, code: 1, lines: [`FAILED: ${id} (${ctx.loopKey || ctx.dir}) has no LOOPS entry (use "motion" to edit its director timing)`, `NEXT: ${editCmdPrefix} take "${pagePath}" ${id} motion`] };
    }
    const fileName = `${safeName(id)}.loop.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatKvWorkFile([
      `${id} loop: LOOPS['${ctx.loopKey}'] duration in seconds (larger = slower repeat cycle).`,
      'Reference: references/picture.md'
    ], [{ key: 'seconds', value: String(loopEntry.value) }]), 'utf8');
    state.pending[fileName] = {
      type: 'loop-number',
      part: 'loop',
      target: `${id} loop (${ctx.loopKey})`,
      loopKey: ctx.loopKey,
      start: loopEntry.valueStart,
      end: loopEntry.valueEnd,
      before: String(loopEntry.value),
      piece: loopEntry.piece,
      where: { scope: 'LOOPS', name: ctx.loopKey },
      touchedHint: { dir: ctx.dir, ph: ctx.ph, beatId: id }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} loop -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `motion` (director branch for phase, plus loop length if present)
  if (part === 'motion') {
    const dirObj = model.index.direct.get(ctx.dir);
    const loopEntry = ctx.loopKey ? model.index.loops.get(ctx.loopKey) : null;
    if (!dirObj && !loopEntry) {
      return { ok: false, code: 1, lines: [`FAILED: no director DIRECT.${ctx.dir} found for ${id}`, `NEXT: ${editCmdPrefix} take "${pagePath}" ${id} model`] };
    }
    const phBranch = dirObj && ctx.ph != null ? dirObj.phases.get(ctx.ph) : null;
    const codeTarget = phBranch || dirObj;
    const code = codeTarget ? model.raw.slice(codeTarget.start, codeTarget.end) : '';
    const usages = findStateUsage(model, code);
    const header = [
      `${id} motion: DIRECT.${ctx.dir}${phBranch ? ` phase '${ctx.ph}'` : ''} (in ${codeTarget.piece}:${codeTarget.line}).`,
      ...(loopEntry ? [`Loop length LOOPS['${ctx.loopKey}'] = ${loopEntry.value} s (change via "take ... ${id} loop", or edit timing in sstep/st below).`] : []),
      ...(usages.length ? ['State values set: ' + usages.join('; ')] : [])
    ];
    const fileName = `${safeName(id)}.motion.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatRawWorkFile(header, code, 'references/model.md'), 'utf8');
    state.pending[fileName] = {
      type: 'code-range',
      part: 'motion',
      target: `${id} motion (${ctx.dir}${phBranch ? '.' + ctx.ph : ''})`,
      start: codeTarget.start,
      end: codeTarget.end,
      hadTrailingNl: false,
      before: code,
      piece: codeTarget.piece,
      where: { scope: 'DIRECT', dir: ctx.dir, phase: phBranch ? ctx.ph : null },
      touchedHint: { dir: ctx.dir, ph: ctx.ph, beatId: id }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} motion -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `closeup` (`DRAW` function)
  if (part === 'closeup') {
    const pic = ctx.pic;
    const drawObj = pic ? model.index.draw.get(pic) : null;
    if (!drawObj) {
      return { ok: false, code: 1, lines: [`FAILED: ${id} has no close-up (DRAW.${pic || 'none'})`, `NEXT: ${editCmdPrefix} find "${pagePath}" ${id}`] };
    }
    const code = model.raw.slice(drawObj.start, drawObj.end);
    const fileName = `${safeName(id)}.closeup.${safeName(pic)}.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatRawWorkFile([
      `${id} closeup: DRAW.${pic} (300 x 170 canvas, in ${drawObj.piece}:${drawObj.line}).`
    ], code, 'references/closeup.md'), 'utf8');
    state.pending[fileName] = {
      type: 'code-range',
      part: 'closeup',
      target: `${id} closeup (DRAW.${pic})`,
      start: drawObj.start,
      end: drawObj.end,
      hadTrailingNl: false,
      before: code,
      piece: drawObj.piece,
      where: { scope: 'DRAW', name: pic },
      touchedHint: { pic, beatId: id }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} closeup (DRAW.${pic}) -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  // `model` (station file, or outline if > 120 lines)
  if (part === 'model') {
    const piece = ctx.modelPiece;
    if (!piece) {
      return { ok: false, code: 1, lines: [`FAILED: no station file found for ${id}`, `NEXT: ${editCmdPrefix} find "${pagePath}" ${id}`] };
    }
    const lines = piece.text.split('\n');
    const total = lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
    if (total > 120) {
      return {
        ok: true,
        code: 0,
        outlineOnly: true,
        lines: buildFileOutline(piece, editCmdPrefix, pagePath)
      };
    }
    const body = piece.text.endsWith('\n') ? piece.text.slice(0, -1) : piece.text;
    const fileName = `${safeName(id)}.model.${safeName(piece.label)}.txt`;
    const filePath = join(dir, fileName);
    writeFileSync(filePath, formatRawWorkFile([
      `${id} model: ${piece.label} (${total} lines).`
    ], body, 'references/model.md'), 'utf8');
    state.pending[fileName] = {
      type: 'code-range',
      part: 'code',
      target: `${id} model (${piece.label})`,
      start: piece.start,
      end: piece.end,
      hadTrailingNl: piece.text.endsWith('\n'),
      before: body,
      piece: piece.label,
      where: { file: piece.label },
      touchedHint: { piece: piece.label, stepId: step.id, beatId: id }
    };
    return {
      ok: true, code: 0, fileName, filePath,
      lines: [`TAKEN ${id} model (${piece.label}) -> ${filePath.replace(/\\/g, '/')}`, `NEXT: edit that file, then: ${editCmdPrefix} put "${pagePath}"`]
    };
  }

  return {
    ok: false,
    code: 2,
    lines: [
      `FAILED: unknown part "${part}" (use: text, card, page, sources, about, every, note, camera, loop, motion, labels, closeup, model, lines)`,
      `NEXT: ${editCmdPrefix} find "${pagePath}" ${id}`
    ]
  };
}

// Re-locate a pending range if the page was edited outside or shifted; returns exact { start, end } or null.
function verifyRange(raw, start, end, expectedText) {
  if (raw.slice(start, end) === expectedText) return { start, end };
  const idx = raw.indexOf(expectedText);
  if (idx >= 0 && raw.indexOf(expectedText, idx + 1) < 0) return { start: idx, end: idx + expectedText.length };
  return null;
}

// Read and prepare all pending work files for `put`.
// Returns: { ok, errors, spliceEdits, spliceRanges, textRuleChecks, textChanges, fixParts, appliedFiles, skippedFiles, needsSceneCheck, touchedHints, askedList, mergeResolved }
export function preparePendingWorkFiles(model, state, pagePath) {
  const dir = editDirOf(pagePath);
  const pendingNames = Object.keys(state.pending || {});
  const errors = [];
  const spliceEdits = [];
  const spliceRanges = []; // for syntax error mapping
  const textRuleChecks = [];
  const textChanges = [];
  const fixParts = [];
  const appliedFiles = [];
  const skippedFiles = [];
  const touchedHints = [];
  const askedList = [];
  const mergeResolved = [];
  let needsSceneCheck = false;

  const mainScriptStart = model.mainScript ? model.mainScript.bodyStart : 0;

  for (const name of pendingNames) {
    const meta = state.pending[name];
    const filePath = join(dir, name);
    if (!existsSync(filePath)) {
      skippedFiles.push({ name, meta, reason: 'missing' });
      continue;
    }

    const buf = readFileSync(filePath);
    const parsed = parseWorkFileBuffer(buf, name);
    if (!parsed.ok) {
      errors.push({ file: name, message: parsed.error });
      continue;
    }

    if (meta.type === 'kv-strings') {
      const kv = parseKvBody(parsed.bodyLines, meta.fields.map((f) => f.key), name, parsed.headerLines);
      if (!kv.ok) {
        errors.push({ file: name, message: kv.error });
        continue;
      }
      let anyChanged = false;
      for (const f of meta.fields) {
        if (!kv.map.has(f.key)) continue;
        const newVal = kv.map.get(f.key);
        if (newVal === f.before) continue;
        anyChanged = true;
        const origRaw = encodeJsString(f.before, f.quote);
        let loc = { start: f.start, end: f.end };
        if (model.raw.slice(loc.start, loc.end) !== origRaw) {
          // Try verifying raw slice directly
          const found = verifyRange(model.raw, f.start, f.end, origRaw);
          if (!found) {
            errors.push({ file: name, message: `${name}: original string for "${f.key}" no longer matches page` });
            continue;
          }
          loc = found;
        }
        const encoded = encodeJsString(newVal, f.quote);
        spliceEdits.push({ start: loc.start, end: loc.end, text: encoded, workFile: name });
        spliceRanges.push({
          origStart: loc.start - mainScriptStart,
          origEnd: loc.end - mainScriptStart,
          textLen: encoded.length,
          workFile: name,
          headerLines: parsed.headerLines
        });
        textRuleChecks.push({
          where: `${name} (${f.key})`,
          text: newVal,
          oldText: f.before,
          isBeat: !!f.isBeat,
          allowRich: !!f.allowRich,
          isMore: !!f.isMore
        });
        textChanges.push({ oldText: f.before, newText: newVal });
        fixParts.push({
          part: meta.part,
          kind: f.where && f.where.scope === 'SOURCES' ? 'named' : 'text',
          where: f.where,
          before: f.before,
          after: newVal
        });
      }
      if (!anyChanged) {
        skippedFiles.push({ name, meta, reason: 'unchanged' });
        if (meta.mergeDecision) mergeResolved.push({ name, meta, keptNew: true });
      } else {
        appliedFiles.push({ name, meta, asked: parsed.asked });
        askedList.push(parsed.asked);
        if (meta.mergeDecision) mergeResolved.push({ name, meta, keptNew: false });
      }
      continue;
    }

    if (meta.type === 'about-html') {
      const newBody = parsed.body;
      if (newBody === meta.before) {
        skippedFiles.push({ name, meta, reason: 'unchanged' });
        if (meta.mergeDecision) mergeResolved.push({ name, meta, keptNew: true });
        continue;
      }
      const loc = verifyRange(model.raw, meta.start, meta.end, meta.before);
      if (!loc) {
        errors.push({ file: name, message: `${name}: about dialog body no longer matches page` });
        continue;
      }
      spliceEdits.push({ start: loc.start, end: loc.end, text: newBody, workFile: name });
      textRuleChecks.push({ where: name, text: newBody, oldText: meta.before, isHtml: true });
      fixParts.push({ part: 'about', kind: 'about', where: meta.where, before: meta.before, after: newBody });
      appliedFiles.push({ name, meta, asked: parsed.asked });
      askedList.push(parsed.asked);
      if (meta.mergeDecision) mergeResolved.push({ name, meta, keptNew: false });
      continue;
    }

    if (meta.type === 'beat-note') {
      const kv = parseKvBody(parsed.bodyLines, ['at', 'side'], name, parsed.headerLines);
      if (!kv.ok) { errors.push({ file: name, message: kv.error }); continue; }
      const newAt = (kv.map.get('at') ?? meta.before.at).trim();
      const newSide = (kv.map.get('side') ?? meta.before.side).trim();
      if (newAt === meta.before.at && newSide === meta.before.side) {
        skippedFiles.push({ name, meta, reason: 'unchanged' });
        continue;
      }
      if (!newAt) {
        errors.push({ file: name, message: `${name}: "at" anchor cannot be empty` });
        continue;
      }
      if (newSide && !/^[nsew]$/.test(newSide)) {
        errors.push({ file: name, message: `${name}: "side" must be n, s, e, w, or empty` });
        continue;
      }
      needsSceneCheck = true;
      touchedHints.push({ beatId: meta.beatId, anchor: newAt });
      if (newAt !== meta.before.at) {
        if (meta.atProp) {
          const enc = encodeJsString(newAt, meta.atProp.quote);
          spliceEdits.push({ start: meta.atProp.start, end: meta.atProp.end, text: enc, workFile: name });
          spliceRanges.push({ origStart: meta.atProp.start - mainScriptStart, origEnd: meta.atProp.end - mainScriptStart, textLen: enc.length, workFile: name, headerLines: parsed.headerLines });
        } else {
          const ins = (meta.insertPos.needsComma ? ', ' : ' ') + `at: '${newAt}'`;
          spliceEdits.push({ start: meta.insertPos.pos, end: meta.insertPos.pos, text: ins, workFile: name });
        }
        fixParts.push({ part: 'note', kind: 'beat-prop', where: { step: meta.stepId, beatText: meta.beatText, field: 'at' }, before: meta.before.at, after: newAt });
      }
      if (newSide !== meta.before.side) {
        if (meta.sideProp) {
          if (newSide) {
            const enc = encodeJsString(newSide, meta.sideProp.quote);
            spliceEdits.push({ start: meta.sideProp.start, end: meta.sideProp.end, text: enc, workFile: name });
          } else {
            // Remove side property (including preceding or trailing comma)
            let s = meta.sideProp.propStart;
            let e = meta.sideProp.propEnd;
            if (model.raw[e] === ',') { e++; if (model.raw[e] === ' ') e++; }
            else {
              let p = s - 1;
              while (p > 0 && /\s/.test(model.raw[p])) p--;
              if (model.raw[p] === ',') s = p;
            }
            spliceEdits.push({ start: s, end: e, text: '', workFile: name });
          }
        } else if (newSide) {
          const ins = (meta.insertPos.needsComma ? ', ' : ' ') + `side: '${newSide}'`;
          spliceEdits.push({ start: meta.insertPos.pos, end: meta.insertPos.pos, text: ins, workFile: name });
        }
        fixParts.push({ part: 'note', kind: 'beat-prop', where: { step: meta.stepId, beatText: meta.beatText, field: 'side' }, before: meta.before.side, after: newSide });
      }
      appliedFiles.push({ name, meta, asked: parsed.asked });
      askedList.push(parsed.asked);
      continue;
    }

    if (meta.type === 'loop-number') {
      const kv = parseKvBody(parsed.bodyLines, ['seconds'], name, parsed.headerLines);
      if (!kv.ok) { errors.push({ file: name, message: kv.error }); continue; }
      const rawNum = (kv.map.get('seconds') ?? meta.before).trim();
      if (rawNum === meta.before) {
        skippedFiles.push({ name, meta, reason: 'unchanged' });
        continue;
      }
      const num = Number(rawNum);
      if (!Number.isFinite(num) || num <= 0) {
        errors.push({ file: name, message: `${name}: seconds must be a positive number (got "${rawNum}")` });
        continue;
      }
      const loc = verifyRange(model.raw, meta.start, meta.end, meta.before);
      if (!loc) {
        errors.push({ file: name, message: `${name}: LOOPS['${meta.loopKey}'] no longer matches page` });
        continue;
      }
      spliceEdits.push({ start: loc.start, end: loc.end, text: String(num), workFile: name });
      spliceRanges.push({ origStart: loc.start - mainScriptStart, origEnd: loc.end - mainScriptStart, textLen: String(num).length, workFile: name, headerLines: parsed.headerLines });
      needsSceneCheck = true;
      if (meta.touchedHint) touchedHints.push(meta.touchedHint);
      fixParts.push({ part: 'loop', kind: 'named', where: meta.where, before: meta.before, after: String(num) });
      appliedFiles.push({ name, meta, asked: parsed.asked });
      askedList.push(parsed.asked);
      continue;
    }

    if (meta.type === 'camera-own') {
      const newCode = parsed.body.trim();
      if (newCode === meta.before.trim()) {
        skippedFiles.push({ name, meta, reason: 'unchanged' });
        continue;
      }
      needsSceneCheck = true;
      touchedHints.push({ view: meta.ownName, beatId: meta.beatId });
      // Insert new view right after base view
      const insView = meta.viewKind === 'assign'
        ? '\n  ' + newCode
        : ',\n    ' + newCode.replace(/,\s*$/, '');
      spliceEdits.push({ start: meta.insertAfterPos, end: meta.insertAfterPos, text: insView, workFile: name });
      spliceRanges.push({ origStart: meta.insertAfterPos - mainScriptStart, origEnd: meta.insertAfterPos - mainScriptStart, textLen: insView.length, workFile: name, headerLines: parsed.headerLines });

      // Update beat's view property
      if (meta.beatViewProp) {
        const enc = encodeJsString(meta.ownName, meta.beatViewProp.quote);
        spliceEdits.push({ start: meta.beatViewProp.start, end: meta.beatViewProp.end, text: enc, workFile: name });
      } else {
        const insProp = (meta.beatInsertPos.needsComma ? ', ' : ' ') + `view: '${meta.ownName}'`;
        spliceEdits.push({ start: meta.beatInsertPos.pos, end: meta.beatInsertPos.pos, text: insProp, workFile: name });
      }
      fixParts.push({
        part: 'camera',
        kind: 'camera-own',
        where: { scope: 'VIEWS-OWN', name: meta.ownName, baseView: meta.baseView, step: meta.stepId, beatText: meta.beatText },
        before: meta.before,
        after: newCode
      });
      appliedFiles.push({ name, meta, asked: parsed.asked });
      askedList.push(parsed.asked);
      continue;
    }

    if (meta.type === 'code-range') {
      const newBody = parsed.body;
      if (newBody === meta.before) {
        skippedFiles.push({ name, meta, reason: 'unchanged' });
        if (meta.mergeDecision) mergeResolved.push({ name, meta, keptNew: true });
        continue;
      }
      const expectedSlice = meta.before + (meta.hadTrailingNl ? '\n' : '');
      const loc = verifyRange(model.raw, meta.start, meta.end, expectedSlice);
      if (!loc) {
        errors.push({ file: name, message: `${name}: original code block no longer matches page` });
        continue;
      }
      const replacement = newBody + (meta.hadTrailingNl ? '\n' : '');
      spliceEdits.push({ start: loc.start, end: loc.end, text: replacement, workFile: name });
      spliceRanges.push({
        origStart: loc.start - mainScriptStart,
        origEnd: loc.end - mainScriptStart,
        textLen: replacement.length,
        workFile: name,
        headerLines: parsed.headerLines
      });
      // Check for lost characters in code strings too (Korean text inside draw/labels/model)
      textRuleChecks.push({ where: name, text: newBody, oldText: meta.before, isBeat: false, isCode: true });
      needsSceneCheck = true;
      if (meta.touchedHint) touchedHints.push(meta.touchedHint);
      fixParts.push({
        part: meta.part,
        kind: meta.where && meta.where.scope ? 'named' : 'code',
        where: meta.where,
        before: meta.before,
        after: newBody
      });
      appliedFiles.push({ name, meta, asked: parsed.asked });
      askedList.push(parsed.asked);
      if (meta.mergeDecision) mergeResolved.push({ name, meta, keptNew: false });
      continue;
    }
  }

  // Adjust spliceRanges to new offsets after splicing
  const sortedRanges = spliceRanges.slice().sort((a, b) => a.origStart - b.origStart);
  let delta = 0;
  for (const r of sortedRanges) {
    r.newStart = r.origStart + delta;
    r.newEnd = r.newStart + r.textLen;
    delta += r.textLen - (r.origEnd - r.origStart);
  }

  return {
    ok: errors.length === 0,
    errors,
    spliceEdits,
    spliceRanges: sortedRanges,
    textRuleChecks,
    textChanges,
    fixParts,
    appliedFiles,
    skippedFiles,
    needsSceneCheck,
    touchedHints,
    askedList,
    mergeResolved
  };
}
