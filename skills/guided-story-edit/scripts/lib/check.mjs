import vm from 'node:vm';
import { plainText, computeLineStarts, offsetToLine } from './page.mjs';

// Ported from guided-story-lite/scripts/build.mjs (self-contained copy)
const LINT = [
  [/(알아보|살펴보|따라가 보|짚어 보|정리해 보)(겠습니다|겠습니다\.|ㅂ시다|봅시다|볼까요)/, 'P', 'narrator phrase (설명을 예고하지 말고 바로 설명합니다)'],
  [/(볼까요|할까요|일까요|될까요|있을까요)\?/, 'P', 'a question to the reader (질문 대신 답을 씁니다)'],
  [/(해 봅시다|봅시다|합시다)/, 'P', 'narrator phrase (~봅시다)'],
  [/(놀랍게도|흥미롭게도|재미있게도|쉽게 말해|간단히 말해|한마디로 말하면|다시 말해|요컨대)/, 'P', 'filler or hype (내용 없는 안내·강조)'],
  [/(혁신적|획기적|마법|비밀은|핵심은 바로|바로 이것|게임 체인저|극대화)/, 'P', 'hype word'],
  [/여러분/, 'P', 'second person (여러분)'],
  [/!/, 'P', 'exclamation mark'],
  [/—/, 'W', 'em dash (쉼표나 괄호, 또는 문장을 나눕니다)'],
  [/…|\.\.\./, 'W', 'ellipsis'],
  [/(이라고|라고) 할 수 있습니다/, 'W', '~라고 할 수 있습니다 (단정할 수 있으면 단정합니다)'],
  [/(것이 중요합니다|매우 중요한|아주 중요한|중요한 역할을)/, 'W', '"중요" without saying why'],
  [/에 대한 [^\s,.]+의 |의 [^\s,.]+에 대한 /, 'W', 'noun chain (~에 대한 ~의)'],
  [/를 통해|을 통해/, 'W', '~을 통해 (주어와 동사로 씁니다)'],
  [/^(이번에는|여기서는|이 단계에서는|이 장에서는|먼저 살펴|다음으로는)/, 'W', 'narrator opening (주어로 시작합니다)'],
  [/(되어집니다|되어진|되어지는)/, 'W', 'double passive (되어지다 → 되다)'],
  [/(진정한|진짜 의미|본질적으로|궁극적으로)/, 'W', 'grand word without content']
];

const LOST = /\uFFFD|\?\?|\s\?\s|\?(?=[^\s)\]}"'」』.,:;!?|])/;
const HANGUL = /[가-힣]/;

// Validate raw buffer is valid UTF-8 (no invalid byte sequences).
export function validateUtf8Buffer(buf) {
  try {
    const dec = new TextDecoder('utf-8', { fatal: true });
    let text = dec.decode(buf);
    // Strip UTF-8 BOM if present
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    return { ok: true, text };
  } catch {
    return { ok: false, error: 'file is not valid UTF-8 (write it as UTF-8 with your file tool, never through a shell)' };
  }
}

// Check for lost characters (? or U+FFFD) in text.
export function checkLostChars(where, text, { requireHangul = false } = {}) {
  const problems = [];
  if (text == null || text === '') return problems;
  const cleaned = plainText(String(text)).replace(/https?:\/\/\S+/g, '');
  const at = cleaned.search(LOST);
  if (at >= 0) {
    const snip = cleaned.slice(Math.max(0, at - 20), at + 20).trim();
    problems.push(`${where}: "?" or U+FFFD where a character was lost ("${snip}"). Write the file as UTF-8 with your file tool, never through a shell.`);
  }
  if (requireHangul && !HANGUL.test(cleaned)) {
    problems.push(`${where}: no Korean letters in the text (characters may have been lost when writing)`);
  }
  return problems;
}

// Check changed text strings (Section 6 step 6).
export function checkTextRules(changes, { asAsked = false } = {}) {
  const problems = [];
  const notes = [];
  const sentences = (t) => plainText(t).split(/(?<=[.?!])\s+/).filter((x) => x.trim());

  for (const ch of changes) {
    const { where, text, isBeat, isHtml, isCode, oldText } = ch;
    if (isCode) {
      // Extract real JS string literals while skipping comments, then check them for lost characters
      const src = String(text || '');
      let i = 0;
      while (i < src.length) {
        const c = src[i];
        if (c === '/' && src[i + 1] === '/') {
          const nl = src.indexOf('\n', i + 2);
          i = nl < 0 ? src.length : nl + 1;
          continue;
        }
        if (c === '/' && src[i + 1] === '*') {
          const end = src.indexOf('*/', i + 2);
          i = end < 0 ? src.length : end + 2;
          continue;
        }
        if (c === "'" || c === '"') {
          const q = c;
          let j = i + 1;
          let val = '';
          while (j < src.length && src[j] !== q) {
            if (src[j] === '\\' && j + 1 < src.length) { val += src[j + 1]; j += 2; continue; }
            val += src[j++];
          }
          for (const p of checkLostChars(where, val, { requireHangul: false })) problems.push(p);
          i = j + 1;
          continue;
        }
        i++;
      }
      if (src.includes('\uFFFD')) {
        problems.push(`${where}: U+FFFD replacement character found in code`);
      }
      continue;
    }
    const raw = isHtml ? String(text || '').replace(/<[^>]+>/g, '\n') : String(text || '');
    const hadHangul = oldText ? HANGUL.test(plainText(String(oldText))) : false;

    // Lost chars check always runs (cannot be bypassed with --as-asked)
    for (const p of checkLostChars(where, raw, { requireHangul: isBeat && hadHangul })) {
      problems.push(p);
    }

    // Balanced == and ** on beats and rich-text fields
    if (isBeat || ch.allowRich) {
      const marks = String(text || '').split('==').length - 1;
      if (marks % 2) problems.push(`${where}: unclosed ==`);
      else if (isBeat && marks > 2) problems.push(`${where}: more than one ==key phrase==`);
      if ((String(text || '').split('**').length - 1) % 2) problems.push(`${where}: unclosed **`);
    }

    // Korean lint on sentences
    const chunks = isHtml ? raw.split('\n').map((x) => x.trim()).filter(Boolean) : [raw];
    for (const chunk of chunks) {
      const t = plainText(chunk);
      for (const s of sentences(t)) {
        const st = s.trim();
        for (const [re, kind, why] of LINT) {
          if (re.test(st)) {
            const msg = `${where}: ${why} — "${st.slice(0, 50)}"`;
            if (kind === 'P') {
              if (asAsked) notes.push('(as-asked) ' + msg);
              else problems.push(msg);
            } else {
              notes.push(msg);
            }
          }
        }
        if (s.length > 120 && !ch.isMore) notes.push(`${where}: sentence is ${s.length} chars (consider splitting)`);
      }
      if (isBeat) {
        const n = sentences(t).length;
        if (n > 2) notes.push(`${where}: ${n} sentences (a beat usually holds 1-2)`);
        if (t.length > 150) notes.push(`${where}: ${t.length} characters (a beat is usually under 150)`);
      }
    }
  }
  return { problems, notes };
}

// Syntax check the whole script using new vm.Script, mapping error line to work file if possible.
export function syntaxCheckScript(scriptBody, lineMapper) {
  try {
    new vm.Script(scriptBody, { filename: 'page-script.js' });
    return { ok: true };
  } catch (err) {
    const m = /page-script\.js:(\d+)/.exec(err.stack || '');
    const scriptLine = m ? Number(m[1]) : null;
    const mapped = scriptLine && lineMapper ? lineMapper(scriptLine) : null;
    const loc = mapped ? `${mapped.file}:${mapped.line}` : 'edited script';
    return {
      ok: false,
      error: `syntax error in ${loc}: ${err.message}`,
      workFile: mapped ? mapped.file : null,
      workLine: mapped ? mapped.line : null
    };
  }
}

// Build a line mapper from 1-based line in spliced scriptBody to { file, line } in work files.
// spliceRanges: array of { origStart, origEnd, newStart, newEnd, workFile, headerLines } in scriptBody offsets.
export function buildScriptLineMapper(scriptBody, spliceRanges) {
  const starts = computeLineStarts(scriptBody);
  return (scriptLine) => {
    const off = starts[Math.max(0, Math.min(scriptLine - 1, starts.length - 1))];
    for (const r of spliceRanges) {
      if (off >= r.newStart && off <= r.newEnd) {
        const localLines = scriptBody.slice(r.newStart, off).split('\n').length;
        return { file: r.workFile, line: (r.headerLines || 0) + localLines };
      }
    }
    // Nearest splice range if error manifests right after
    let best = null;
    let bestDist = Infinity;
    for (const r of spliceRanges) {
      const dist = off < r.newStart ? r.newStart - off : (off > r.newEnd ? off - r.newEnd : 0);
      if (dist < bestDist) { bestDist = dist; best = r; }
    }
    if (best && bestDist < 400) {
      const endLines = scriptBody.slice(best.newStart, best.newEnd).split('\n').length;
      return { file: best.workFile, line: (best.headerLines || 0) + endLines };
    }
    return null;
  };
}

// Structure checks ported from build.mjs. Run on before-model and after-model; return only NEW problems!
export function runStructureChecks(model) {
  const problems = [];
  if (!model.evalResult || !model.evalResult.ok) {
    if (model.abilities.hasPrep) {
      problems.push('content evaluation failed: ' + (model.evalResult ? model.evalResult.error : 'unknown error'));
    }
    return problems;
  }
  const C = model.evalResult.data;
  if (!C || !C.CHAPTERS) return problems;
  const { PAGE, CHAPTERS, DEEP, PARTS, SOURCES, LV, LEVELS, LEVEL_NAMES } = C;
  const STEPS = CHAPTERS.concat(DEEP || []);

  // Collect scene/draw identifiers from AST index + regex fallback (for dynamic anchors)
  const { index } = model;
  const VIEWS = new Set(['all', ...index.views.keys()]);
  const DIRS = new Set(index.direct.keys());
  const EMPH = new Set(index.emph.keys());
  CHAPTERS.forEach((c) => EMPH.add(c.id));
  const DRAW = new Set(index.draw.keys());
  const DATA = new Set(index.data.keys());

  // Anchors: literal + stems from scene pieces
  const ANCHORS = new Set(index.anchors.keys());
  const STEMS = [];
  const sceneSrc = model.pieces.filter((p) => !p.isEngine).map((p) => p.text).join('\n');
  for (const m of sceneSrc.matchAll(/\banc(?:Fn)?\(\s*/g)) {
    let i = m.index + m[0].length;
    let depth = 0;
    let quote = null;
    let arg = '';
    for (; i < sceneSrc.length; i++) {
      const ch = sceneSrc[i];
      if (quote) { arg += ch; if (ch === '\\') { arg += sceneSrc[++i] || ''; } else if (ch === quote) quote = null; continue; }
      if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; arg += ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      if (ch === ')' || ch === ']' || ch === '}') { if (depth === 0) break; depth--; }
      if (ch === ',' && depth === 0) break;
      arg += ch;
    }
    const parts = [];
    let cur = '';
    depth = 0;
    quote = null;
    for (const ch of arg) {
      if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
      if (ch === '\'' || ch === '"') { quote = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth--;
      if (ch === '+' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    parts.push(cur.trim());
    const lit = (x) => /^'[^']*'$/.test(x) || /^"[^"]*"$/.test(x);
    if (!parts.length || !parts.some(lit)) continue;
    if (parts.every(lit)) { ANCHORS.add(parts.map((x) => x.slice(1, -1)).join('')); continue; }
    STEMS.push(new RegExp('^' + parts.map((x) => (lit(x) ? x.slice(1, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '[A-Za-z0-9_]+')).join('') + '$'));
  }
  for (const m of sceneSrc.matchAll(/\bancEach\(\s*['"]([\w-]+)['"]\s*,\s*([\w$.]+)/g)) {
    STEMS.push(new RegExp('^' + m[1] + '\\d+$'));
  }
  const listed = /const ANCHOR_NAMES\s*=\s*\[([^\]]*)\]/.exec(sceneSrc);
  if (listed) listed[1].split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean).forEach((k) => ANCHORS.add(k));
  const anchorOk = (k) => ANCHORS.has(k) || STEMS.some((re) => re.test(k));

  const P = (s) => problems.push(s);

  if (model.abilities.hasPrep) {
    ['title', 'h1', 'intro'].forEach((k) => { if (!PAGE[k]) P('PAGE.' + k + ' is missing'); });
  }

  const ids = new Set();
  const offered = new Map();
  const lvOk = (lv) => lv == null || (typeof lv === 'string' && /^[123]+$/.test(lv) && [...lv].every((c) => LEVELS.indexOf(Number(c)) >= 0));

  STEPS.forEach((s) => {
    const dive = (DEEP || []).includes(s);
    const what = (dive ? 'deep dive ' : 'chapter ') + s.id;
    if (!s.id || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(s.id)) P(what + ': invalid id');
    if (ids.has(s.id)) P('duplicate step id ' + s.id);
    ids.add(s.id);
    if (!s.name) P(what + ': missing name');
    if (model.abilities.hasPrep && !s.brief) P(what + ': missing brief');
    if (model.abilities.hasPrep && !s.short) P(what + ': missing short name');
    (s.src || []).forEach((k) => { if (!SOURCES[k]) P(what + ': unknown source ' + k); });
    if (!s.beats || !s.beats.length) { P(what + ': no beats'); return; }
    s.beats.forEach((b, i) => {
      const where = s.id + '.' + (i + 1);
      if (model.abilities.hasPrep && !lvOk(b.lv)) P(where + ': invalid lv "' + b.lv + '"');
      if (b.deep) {
        if (dive) P(where + ': deep dive cannot offer another one');
        else if (!(DEEP || []).some((d) => d.id === b.deep)) P(where + ': unknown deep dive ' + b.deep);
        else if (offered.has(b.deep)) P(where + ': deep dive ' + b.deep + ' already offered by ' + offered.get(b.deep));
        else offered.set(b.deep, where);
      }
      if (!b.t) P(where + ': no text');
      const dir = b.dir || s.dir;
      const view = b.view || s.view;
      const emph = b.emph || s.emph;
      if (model.abilities.structures.ANCHORS) {
        if (!b.at) P(where + ': no anchor (at)');
        else if (!anchorOk(b.at)) P(where + ': unknown anchor ' + b.at);
        if (b.lead && !anchorOk(b.lead)) P(where + ': unknown lead anchor ' + b.lead);
        (b.look || []).forEach((l) => {
          if (!Array.isArray(l) || l.length < 3) P(where + ': look entry must be [text, anchor, sides, ...]');
          else if (!anchorOk(l[1])) P(where + ': look pins to unknown anchor ' + l[1]);
        });
      }
      if (model.abilities.structures.DIRECT && dir && !DIRS.has(dir) && dir !== s.id) P(where + ': unknown director ' + dir);
      if (model.abilities.structures.VIEWS && view && !VIEWS.has(view)) P(where + ': unknown view ' + view);
      if (model.abilities.structures.EMPH && emph && emph !== 'all' && !EMPH.has(emph)) P(where + ': unknown emphasis set ' + emph);
      if (b.side && !/^[nsew]$/.test(b.side)) P(where + ': side must be n, s, e or w');
      if (b.pic && model.abilities.structures.DRAW && !DRAW.has(b.pic)) P(where + ': unknown close-up ' + b.pic);
      if (b.data && model.abilities.structures.DATA && !DATA.has(b.data)) P(where + ': unknown value set ' + b.data);
    });
  });

  if (model.abilities.hasPrep && LEVELS) {
    LEVELS.forEach((L) => {
      const lv = LV[L];
      if (!lv) return;
      lv.CH.forEach((c) => {
        if (!c.beats.length) P('level ' + L + ' ' + LEVEL_NAMES[L] + ': chapter ' + c.id + ' has no beat at this level');
      });
    });
  }

  return problems;
}

export function diffStructureProblems(beforeModel, afterModel) {
  const before = new Set(runStructureChecks(beforeModel));
  const after = runStructureChecks(afterModel);
  return after.filter((p) => !before.has(p));
}
