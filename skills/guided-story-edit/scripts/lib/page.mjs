import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { loadAcorn } from './acorn-loader.mjs';

export const escHtml = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export const plainText = (t) => String(t || '').replace(/\*\*|==/g, '');

export const richHtml = (s) => escHtml(s)
  .replace(/==(.+?)==/g, '<mark>$1</mark>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
export const sha1Short = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);

// Escape a JS string literal preserving the preferred quote char (' or ").
export function encodeJsString(value, quote = "'") {
  let out = quote;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\') out += '\\\\';
    else if (ch === quote) out += '\\' + quote;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\u2028') out += '\\u2028';
    else if (ch === '\u2029') out += '\\u2029';
    else out += ch;
  }
  return out + quote;
}

// Compute 1-based line start character offsets for a string.
export function computeLineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

export function offsetToLine(lineStarts, offset) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (lineStarts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1; // 1-based
}

// Find all <script ...>...</script> tags in html.
function findScriptTags(html) {
  const out = [];
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '';
    const openEnd = m.index + '<script'.length + attrs.length + 1;
    const bodyStart = openEnd;
    const bodyEnd = bodyStart + m[2].length;
    const isJson = /type\s*=\s*["']application\/json["']/i.test(attrs);
    const isManifest = /id\s*=\s*["']st-manifest["']/i.test(attrs);
    out.push({
      start: m.index,
      end: m.index + m[0].length,
      attrs,
      bodyStart,
      bodyEnd,
      body: m[2],
      isJson,
      isManifest
    });
  }
  return out;
}

function getPropName(keyNode) {
  if (!keyNode) return null;
  if (keyNode.type === 'Identifier') return keyNode.name;
  if (keyNode.type === 'Literal') return String(keyNode.value);
  return null;
}

function isStringLit(node) {
  return node && node.type === 'Literal' && typeof node.value === 'string';
}

function getMemberKey(memberNode) {
  if (!memberNode || memberNode.type !== 'MemberExpression') return null;
  if (!memberNode.computed && memberNode.property.type === 'Identifier') return memberNode.property.name;
  if (memberNode.computed && memberNode.property.type === 'Literal') return String(memberNode.property.value);
  return null;
}

// Extract statement/element boundary extending to include trailing semicolon if present.
function stmtRange(node, text) {
  let start = node.start;
  let end = node.end;
  // expand start to beginning of line if only whitespace precedes on that line
  let ls = start;
  while (ls > 0 && (text[ls - 1] === ' ' || text[ls - 1] === '\t')) ls--;
  if (ls === 0 || text[ls - 1] === '\n') start = ls;
  // include trailing semicolon if expression statement didn't
  if (text[end] === ';') end++;
  return { start, end };
}

// Parse a page into a full PageModel.
export async function parsePage(rawHtml, { skipProbe = false } = {}) {
  const acorn = await loadAcorn();
  const eol = rawHtml.includes('\r\n') ? '\r\n' : '\n';
  const lineStarts = computeLineStarts(rawHtml);
  const scripts = findScriptTags(rawHtml);

  // Manifest
  const manifestTag = scripts.find((s) => s.isManifest);
  let manifest = null;
  let manifestRange = null;
  if (manifestTag) {
    try {
      manifest = JSON.parse(manifestTag.body);
      manifestRange = { start: manifestTag.start, end: manifestTag.end, bodyStart: manifestTag.bodyStart, bodyEnd: manifestTag.bodyEnd };
    } catch {
      manifest = null;
    }
  }

  // Locate main story script and three.js script
  const jsScripts = scripts.filter((s) => !s.isJson);
  let mainScript = null;
  let threeScript = null;
  for (const sc of jsScripts) {
    if (sc.body.length > 450000 && (/three\.js|THREE\./i.test(sc.body.slice(0, 2000)) || /THREE/.test(sc.body.slice(0, 20000)))) {
      threeScript = sc;
    } else if (!mainScript || sc.body.includes('CHAPTERS')) {
      if (!mainScript || (!mainScript.body.includes('CHAPTERS') && sc.body.includes('CHAPTERS'))) {
        mainScript = sc;
      }
    }
  }
  // Fallback if three.js was not matched by header (e.g. nk-guided-story-ko has bundled scene + three)
  if (!threeScript) {
    threeScript = jsScripts.find((sc) => sc !== mainScript && sc.body.length > 400000) || null;
  }

  // Cut pieces using manifest.files if valid
  let pieces = [];
  let hasFileMap = false;
  let fileMapIssues = [];
  if (manifest && Array.isArray(manifest.files) && manifest.files.length > 0 && mainScript) {
    let ok = true;
    const tmp = [];
    for (const entry of manifest.files) {
      if (!Array.isArray(entry) || entry.length < 3) { ok = false; break; }
      const [label, firstLine, lastLine] = entry;
      if (firstLine < 1 || lastLine < firstLine || lastLine > lineStarts.length) {
        ok = false;
        fileMapIssues.push(`piece ${label} line range ${firstLine}-${lastLine} out of bounds`);
        break;
      }
      const start = lineStarts[firstLine - 1];
      const end = lastLine < lineStarts.length ? lineStarts[lastLine] : rawHtml.length;
      if (start < mainScript.bodyStart || end > mainScript.bodyEnd + 1) {
        ok = false;
        fileMapIssues.push(`piece ${label} falls outside main script`);
        break;
      }
      const text = rawHtml.slice(start, end);
      const isEngine = label.startsWith('engine/') || label === '(defaults)';
      if (label.startsWith('engine/')) {
        // Verify engine piece starts with expected header comment
        const head = text.slice(0, 260);
        if (!/ENGINE|={5,}/.test(head)) {
          ok = false;
          fileMapIssues.push(`engine piece ${label} does not start with engine header at line ${firstLine}`);
          break;
        }
      }
      tmp.push({ label, start, end, startLine: firstLine, endLine: lastLine, text, isEngine });
    }
    if (ok && tmp.length > 0) {
      pieces = tmp;
      hasFileMap = true;
    }
  }

  if (!hasFileMap && mainScript) {
    const startLine = offsetToLine(lineStarts, mainScript.bodyStart);
    const endLine = offsetToLine(lineStarts, Math.max(mainScript.bodyStart, mainScript.bodyEnd - 1));
    pieces = [{
      label: 'script.js',
      start: mainScript.bodyStart,
      end: mainScript.bodyEnd,
      startLine,
      endLine,
      text: mainScript.body,
      isEngine: false
    }];
  }

  const pieceAtGlobal = (globalOffset) => {
    for (const p of pieces) {
      if (globalOffset >= p.start && globalOffset < p.end) return p;
    }
    return null;
  };

  const locOf = (globalOffset) => {
    const p = pieceAtGlobal(globalOffset);
    const htmlLine = offsetToLine(lineStarts, globalOffset);
    if (!p) return { piece: null, line: htmlLine, htmlLine };
    return { piece: p.label, line: htmlLine - p.startLine + 1, htmlLine, isEngine: p.isEngine };
  };

  // Parse main script with acorn
  let ast = null;
  let parseError = null;
  if (mainScript) {
    try {
      ast = acorn.parse(mainScript.body, { ecmaVersion: 2022, locations: true, ranges: true, allowHashBang: true });
    } catch (err) {
      parseError = err;
    }
  }

  // Extract AST index
  const index = buildAstIndex(ast, mainScript, pieces, pieceAtGlobal, locOf);

  // Locate HTML regions
  const regions = findRegions(rawHtml, manifestRange);

  // Determine engine/skill capabilities
  const pieceLabels = new Set(pieces.map((p) => p.label));
  const hasPrep = pieceLabels.has('engine/prep.js');
  const isLite = pieceLabels.has('engine/lite-content-pre.js');
  const hasShotMode = Boolean(mainScript && /st-shot-report|SHOT\.on/.test(mainScript.body));
  const hasCreateLmScene = Boolean(mainScript && /function\s+createLmScene\s*\(/.test(mainScript.body));

  const abilities = {
    hasManifest: Boolean(manifest),
    hasFileMap,
    fileMapIssues,
    hasPrep,
    isLite,
    hasStatic: Boolean(regions.staticArticle),
    hasAbout: Boolean(regions.about),
    hasThree: Boolean(threeScript),
    hasShotMode,
    canParse: Boolean(ast),
    parseError: parseError ? parseError.message : null,
    canSceneCheck: Boolean(hasFileMap && threeScript && hasCreateLmScene && pieceLabels.has('engine/kit.js')),
    structures: {
      PAGE: Object.keys(index.pageProps).length > 0,
      CHAPTERS: index.chapters.length > 0,
      DEEP: index.deep.length > 0,
      SOURCES: index.sources.size > 0,
      LOOPS: index.loops.size > 0,
      VIEWS: index.views.size > 0,
      DIRECT: index.direct.size > 0,
      DRAW: index.draw.size > 0,
      DATA: index.data.size > 0,
      EMPH: index.emph.size > 0,
      ANCHORS: index.anchors.size > 0
    }
  };

  const model = {
    raw: rawHtml,
    eol,
    lineStarts,
    manifest,
    manifestRange,
    mainScript,
    threeScript,
    pieces,
    pieceAtGlobal,
    locOf,
    ast,
    index,
    regions,
    abilities
  };

  // Probe region match on unedited page (Step 0 & Section 6 rule)
  if (!skipProbe) {
    model.evalResult = evaluateContent(model);
    model.regionMatch = probeRegions(model);
  } else {
    model.evalResult = { ok: false, skipped: true };
    model.regionMatch = {};
  }

  return model;
}

function buildAstIndex(ast, mainScript, pieces, pieceAtGlobal, locOf) {
  const index = {
    pageObj: null,
    pageProps: {},
    sources: new Map(),
    loops: new Map(),
    chapters: [],
    deep: [],
    views: new Map(),
    direct: new Map(),
    draw: new Map(),
    data: new Map(),
    emph: new Map(),
    defKeys: new Map(),
    rateKeys: new Map(),
    anchors: new Map(),
    applyNodes: [],
    strings: [],
    scenePieces: pieces.filter((p) => !p.isEngine && /^scene.*\.js$/.test(p.label)),
    topicPieces: pieces.filter((p) => !p.isEngine)
  };
  if (!ast || !mainScript) return index;

  const base = mainScript.bodyStart;
  const body = mainScript.body;
  const toGlobal = (off) => base + off;
  const inEngine = (off) => {
    const p = pieceAtGlobal(toGlobal(off));
    return p ? p.isEngine : false;
  };

  function walk(node, parent, path) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item, parent, path);
      return;
    }
    if (!node.type) return;

    // Collect non-engine string literals (skipping object property keys and engine pieces)
    if (isStringLit(node) && !inEngine(node.start)) {
      const isPropKey = parent && parent.type === 'Property' && parent.key === node && !parent.computed;
      if (!isPropKey) {
        const gStart = toGlobal(node.start);
        const gEnd = toGlobal(node.end);
        const loc = locOf(gStart);
        index.strings.push({
          value: node.value,
          raw: body.slice(node.start, node.end),
          quote: body[node.start],
          start: gStart,
          end: gEnd,
          piece: loc.piece,
          line: loc.line
        });
      }
    }

    // VariableDeclarator: PAGE, SOURCES, LOOPS, CHAPTERS, DEEP, VIEWS, DIRECT, DRAW, DATA, EMPH, DEF, RATE
    if (node.type === 'VariableDeclarator' && node.id && node.id.type === 'Identifier' && node.init && !inEngine(node.start)) {
      const name = node.id.name;
      if (name === 'PAGE' && node.init.type === 'ObjectExpression') {
        index.pageObj = { node: node.init, start: toGlobal(node.init.start), end: toGlobal(node.init.end) };
        extractPageProps(node.init, base, body, locOf, index.pageProps);
      } else if (name === 'SOURCES' && node.init.type === 'ObjectExpression') {
        extractSourcesFromObj(node.init, base, body, locOf, index.sources);
      } else if (name === 'LOOPS' && node.init.type === 'ObjectExpression') {
        extractLoopsFromObj(node.init, base, body, locOf, index.loops);
      } else if (name === 'CHAPTERS' && node.init.type === 'ArrayExpression') {
        for (const el of node.init.elements) {
          if (el && el.type === 'ObjectExpression') {
            index.chapters.push(extractStep(el, index.chapters.length, false, base, body, locOf));
          }
        }
      } else if (name === 'DEEP' && node.init.type === 'ArrayExpression') {
        for (const el of node.init.elements) {
          if (el && el.type === 'ObjectExpression') {
            index.deep.push(extractStep(el, index.deep.length, true, base, body, locOf));
          }
        }
      } else if (name === 'VIEWS' && node.init.type === 'ObjectExpression') {
        extractNamedObjEntries(node.init, base, body, locOf, index.views, 'prop');
      } else if (name === 'DIRECT' && node.init.type === 'ObjectExpression') {
        extractDirectFromObj(node.init, base, body, locOf, index.direct);
      } else if (name === 'DRAW' && node.init.type === 'ObjectExpression') {
        extractNamedObjEntries(node.init, base, body, locOf, index.draw, 'prop');
      } else if (name === 'DATA' && node.init.type === 'ObjectExpression') {
        extractNamedObjEntries(node.init, base, body, locOf, index.data, 'prop');
      } else if (name === 'EMPH' && node.init.type === 'ObjectExpression') {
        extractNamedObjEntries(node.init, base, body, locOf, index.emph, 'prop');
      } else if (name === 'DEF' && node.init.type === 'ObjectExpression') {
        extractNamedObjEntries(node.init, base, body, locOf, index.defKeys, 'prop');
      } else if (name === 'RATE' && node.init.type === 'ObjectExpression') {
        extractNamedObjEntries(node.init, base, body, locOf, index.rateKeys, 'prop');
      }
    }

    // FunctionDeclaration: apply(dt, all)
    if (node.type === 'FunctionDeclaration' && node.id && node.id.name === 'apply' && !inEngine(node.start)) {
      const gStart = toGlobal(node.start);
      const gEnd = toGlobal(node.end);
      const loc = locOf(gStart);
      index.applyNodes.push({ start: gStart, end: gEnd, piece: loc.piece, line: loc.line, kind: 'fn' });
    }

    // ExpressionStatement: assignments and calls
    if (node.type === 'ExpressionStatement' && !inEngine(node.start)) {
      const expr = node.expression;
      // REG.key = value
      if (expr.type === 'AssignmentExpression' && expr.operator === '=' && expr.left.type === 'MemberExpression' && expr.left.object.type === 'Identifier') {
        const objName = expr.left.object.name;
        const key = getMemberKey(expr.left);
        if (key != null) {
          const sr = stmtRange(node, body);
          const gStart = toGlobal(sr.start);
          const gEnd = toGlobal(sr.end);
          const vStart = toGlobal(expr.right.start);
          const vEnd = toGlobal(expr.right.end);
          const loc = locOf(gStart);
          if (objName === 'SOURCES') {
            index.sources.set(key, buildSourceEntry(key, expr.right, gStart, gEnd, loc, base, body));
          } else if (objName === 'LOOPS') {
            index.loops.set(key, {
              key,
              start: gStart,
              end: gEnd,
              valueStart: vStart,
              valueEnd: vEnd,
              value: expr.right.type === 'Literal' ? expr.right.value : null,
              piece: loc.piece,
              line: loc.line,
              kind: 'assign'
            });
          } else if (objName === 'VIEWS') {
            index.views.set(key, {
              key,
              start: gStart,
              end: gEnd,
              valueStart: vStart,
              valueEnd: vEnd,
              valueNode: expr.right,
              piece: loc.piece,
              line: loc.line,
              kind: 'assign'
            });
          } else if (objName === 'DIRECT') {
            index.direct.set(key, buildDirectEntry(key, expr.right, gStart, gEnd, loc, base, body, locOf));
          } else if (objName === 'DRAW') {
            index.draw.set(key, { key, start: gStart, end: gEnd, valueStart: vStart, valueEnd: vEnd, piece: loc.piece, line: loc.line, kind: 'assign' });
          } else if (objName === 'DATA') {
            index.data.set(key, { key, start: gStart, end: gEnd, valueStart: vStart, valueEnd: vEnd, piece: loc.piece, line: loc.line, kind: 'assign' });
          } else if (objName === 'EMPH') {
            index.emph.set(key, { key, start: gStart, end: gEnd, valueStart: vStart, valueEnd: vEnd, piece: loc.piece, line: loc.line, kind: 'assign' });
          } else if (objName === 'DEF') {
            index.defKeys.set(key, { key, start: gStart, end: gEnd, valueStart: vStart, valueEnd: vEnd, piece: loc.piece, line: loc.line, kind: 'assign' });
          } else if (objName === 'RATE') {
            index.rateKeys.set(key, { key, start: gStart, end: gEnd, valueStart: vStart, valueEnd: vEnd, piece: loc.piece, line: loc.line, kind: 'assign' });
          }
        }
      }

      // CallExpression: CHAPTERS.push(...), DEEP.push(...), APPLY.push(...), Object.assign(REG, {...}), anc(...), ancFn(...)
      if (expr.type === 'CallExpression') {
        const callee = expr.callee;
        if (callee.type === 'MemberExpression' && callee.object.type === 'Identifier' && callee.property.type === 'Identifier') {
          const obj = callee.object.name;
          const prop = callee.property.name;
          if (obj === 'CHAPTERS' && prop === 'push') {
            for (const arg of expr.arguments) {
              if (arg.type === 'ObjectExpression') {
                index.chapters.push(extractStep(arg, index.chapters.length, false, base, body, locOf));
              }
            }
          } else if (obj === 'DEEP' && prop === 'push') {
            for (const arg of expr.arguments) {
              if (arg.type === 'ObjectExpression') {
                index.deep.push(extractStep(arg, index.deep.length, true, base, body, locOf));
              }
            }
          } else if (obj === 'APPLY' && prop === 'push') {
            const sr = stmtRange(node, body);
            const gStart = toGlobal(sr.start);
            const gEnd = toGlobal(sr.end);
            const loc = locOf(gStart);
            index.applyNodes.push({ start: gStart, end: gEnd, piece: loc.piece, line: loc.line, kind: 'push' });
          } else if (obj === 'Object' && prop === 'assign' && expr.arguments.length >= 2 && expr.arguments[0].type === 'Identifier' && expr.arguments[1].type === 'ObjectExpression') {
            const target = expr.arguments[0].name;
            const srcObj = expr.arguments[1];
            if (target === 'SOURCES') extractSourcesFromObj(srcObj, base, body, locOf, index.sources);
            else if (target === 'LOOPS') extractLoopsFromObj(srcObj, base, body, locOf, index.loops);
            else if (target === 'VIEWS') extractNamedObjEntries(srcObj, base, body, locOf, index.views, 'prop');
            else if (target === 'DIRECT') extractDirectFromObj(srcObj, base, body, locOf, index.direct);
            else if (target === 'DRAW') extractNamedObjEntries(srcObj, base, body, locOf, index.draw, 'prop');
            else if (target === 'DATA') extractNamedObjEntries(srcObj, base, body, locOf, index.data, 'prop');
            else if (target === 'EMPH') extractNamedObjEntries(srcObj, base, body, locOf, index.emph, 'prop');
            else if (target === 'DEF') extractNamedObjEntries(srcObj, base, body, locOf, index.defKeys, 'prop');
            else if (target === 'RATE') extractNamedObjEntries(srcObj, base, body, locOf, index.rateKeys, 'prop');
          }
        } else if (callee.type === 'Identifier' && (callee.name === 'anc' || callee.name === 'ancFn')) {
          const arg0 = expr.arguments[0];
          if (isStringLit(arg0)) {
            const sr = stmtRange(node, body);
            const gStart = toGlobal(sr.start);
            const gEnd = toGlobal(sr.end);
            const loc = locOf(gStart);
            index.anchors.set(arg0.value, {
              key: arg0.value,
              fn: callee.name,
              start: gStart,
              end: gEnd,
              piece: loc.piece,
              line: loc.line
            });
          }
        }
      }
    }

    // Also capture anc/ancFn calls that aren't direct ExpressionStatements (e.g. inside sequence or block)
    if (node.type === 'CallExpression' && parent && parent.type !== 'ExpressionStatement' && !inEngine(node.start)) {
      if (node.callee.type === 'Identifier' && (node.callee.name === 'anc' || node.callee.name === 'ancFn')) {
        const arg0 = node.arguments[0];
        if (isStringLit(arg0) && !index.anchors.has(arg0.value)) {
          const gStart = toGlobal(node.start);
          const gEnd = toGlobal(node.end);
          const loc = locOf(gStart);
          index.anchors.set(arg0.value, {
            key: arg0.value,
            fn: node.callee.name,
            start: gStart,
            end: gEnd,
            piece: loc.piece,
            line: loc.line
          });
        }
      }
    }

    for (const k of Object.keys(node)) {
      if (k === 'start' || k === 'end' || k === 'loc' || k === 'range') continue;
      walk(node[k], node, path);
    }
  }

  walk(ast, null, []);
  return index;
}

function extractPageProps(objNode, base, body, locOf, out) {
  for (const prop of objNode.properties) {
    if (prop.type !== 'Property') continue;
    const key = getPropName(prop.key);
    if (!key) continue;
    const v = prop.value;
    const gStart = base + v.start;
    const gEnd = base + v.end;
    const loc = locOf(gStart);
    const entry = {
      key,
      propStart: base + prop.start,
      propEnd: base + prop.end,
      start: gStart,
      end: gEnd,
      piece: loc.piece,
      line: loc.line,
      isString: isStringLit(v),
      value: isStringLit(v) ? v.value : null,
      quote: isStringLit(v) ? body[v.start] : "'",
      elements: null
    };
    if (v.type === 'ArrayExpression') {
      entry.elements = v.elements.map((el) => (isStringLit(el) ? {
        value: el.value,
        start: base + el.start,
        end: base + el.end,
        quote: body[el.start]
      } : null));
    }
    out[key] = entry;
  }
}

function buildSourceEntry(key, arrNode, gStart, gEnd, loc, base, body) {
  let labelNode = null;
  let urlNode = null;
  if (arrNode && arrNode.type === 'ArrayExpression') {
    const [a, b] = arrNode.elements;
    if (isStringLit(a)) labelNode = { value: a.value, start: base + a.start, end: base + a.end, quote: body[a.start] };
    if (isStringLit(b)) urlNode = { value: b.value, start: base + b.start, end: base + b.end, quote: body[b.start] };
  }
  return {
    key,
    start: gStart,
    end: gEnd,
    piece: loc.piece,
    line: loc.line,
    label: labelNode ? labelNode.value : null,
    url: urlNode ? urlNode.value : null,
    labelNode,
    urlNode
  };
}

function extractSourcesFromObj(objNode, base, body, locOf, map) {
  for (const prop of objNode.properties) {
    if (prop.type !== 'Property') continue;
    const key = getPropName(prop.key);
    if (!key) continue;
    const gStart = base + prop.start;
    const gEnd = base + prop.end;
    const loc = locOf(gStart);
    map.set(key, buildSourceEntry(key, prop.value, gStart, gEnd, loc, base, body));
  }
}

function extractLoopsFromObj(objNode, base, body, locOf, map) {
  for (const prop of objNode.properties) {
    if (prop.type !== 'Property') continue;
    const key = getPropName(prop.key);
    if (!key) continue;
    const gStart = base + prop.start;
    const gEnd = base + prop.end;
    const loc = locOf(gStart);
    map.set(key, {
      key,
      start: gStart,
      end: gEnd,
      valueStart: base + prop.value.start,
      valueEnd: base + prop.value.end,
      value: prop.value.type === 'Literal' ? prop.value.value : null,
      piece: loc.piece,
      line: loc.line,
      kind: 'prop'
    });
  }
}

function extractNamedObjEntries(objNode, base, body, locOf, map, kind) {
  for (const prop of objNode.properties) {
    if (prop.type !== 'Property') continue;
    const key = getPropName(prop.key);
    if (!key) continue;
    const gStart = base + prop.start;
    const gEnd = base + prop.end;
    const loc = locOf(gStart);
    map.set(key, {
      key,
      start: gStart,
      end: gEnd,
      valueStart: base + prop.value.start,
      valueEnd: base + prop.value.end,
      valueNode: prop.value,
      piece: loc.piece,
      line: loc.line,
      kind
    });
  }
}

function buildDirectEntry(key, fnNode, gStart, gEnd, loc, base, body, locOf) {
  const phases = new Map();
  if (fnNode && (fnNode.type === 'FunctionExpression' || fnNode.type === 'ArrowFunctionExpression')) {
    const fnBody = fnNode.body;
    // Find ph parameter name (default 'ph')
    const phParam = fnNode.params[0] && fnNode.params[0].type === 'Identifier' ? fnNode.params[0].name : 'ph';
    if (fnBody && fnBody.type === 'BlockStatement') {
      extractPhaseBranches(fnBody.body, phParam, base, body, locOf, phases);
    }
  }
  return {
    key,
    start: gStart,
    end: gEnd,
    fnStart: fnNode ? base + fnNode.start : gStart,
    fnEnd: fnNode ? base + fnNode.end : gEnd,
    piece: loc.piece,
    line: loc.line,
    phases
  };
}

function matchPhaseTest(test, phParam) {
  if (!test) return [];
  if (test.type === 'BinaryExpression' && (test.operator === '===' || test.operator === '==')) {
    if (test.left.type === 'Identifier' && test.left.name === phParam && isStringLit(test.right)) return [test.right.value];
    if (test.right.type === 'Identifier' && test.right.name === phParam && isStringLit(test.left)) return [test.left.value];
  }
  if (test.type === 'LogicalExpression' && test.operator === '||') {
    return [...matchPhaseTest(test.left, phParam), ...matchPhaseTest(test.right, phParam)];
  }
  return [];
}

function extractPhaseBranches(stmts, phParam, base, body, locOf, phases) {
  for (const st of stmts) {
    if (st.type === 'IfStatement') {
      let cur = st;
      while (cur && cur.type === 'IfStatement') {
        const matched = matchPhaseTest(cur.test, phParam);
        if (matched.length) {
          const cons = cur.consequent;
          const gStart = base + cons.start;
          const gEnd = base + cons.end;
          const loc = locOf(gStart);
          for (const ph of matched) {
            if (!phases.has(ph)) {
              phases.set(ph, {
                phase: ph,
                start: gStart,
                end: gEnd,
                ifStart: base + cur.start,
                piece: loc.piece,
                line: loc.line,
                kind: 'if'
              });
            }
          }
        }
        cur = cur.alternate;
      }
    } else if (st.type === 'SwitchStatement' && st.discriminant.type === 'Identifier' && st.discriminant.name === phParam) {
      for (const c of st.cases) {
        if (isStringLit(c.test)) {
          const gStart = base + c.start;
          const gEnd = base + c.end;
          const loc = locOf(gStart);
          phases.set(c.test.value, {
            phase: c.test.value,
            start: gStart,
            end: gEnd,
            piece: loc.piece,
            line: loc.line,
            kind: 'switch'
          });
        }
      }
    }
  }
}

function extractDirectFromObj(objNode, base, body, locOf, map) {
  for (const prop of objNode.properties) {
    if (prop.type !== 'Property') continue;
    const key = getPropName(prop.key);
    if (!key) continue;
    const gStart = base + prop.start;
    const gEnd = base + prop.end;
    const loc = locOf(gStart);
    map.set(key, buildDirectEntry(key, prop.value, gStart, gEnd, loc, base, body, locOf));
  }
}

function extractStep(objNode, orderIndex, isDive, base, body, locOf) {
  const gStart = base + objNode.start;
  const gEnd = base + objNode.end;
  const loc = locOf(gStart);
  const props = {};
  let beats = [];
  for (const prop of objNode.properties) {
    if (prop.type !== 'Property') continue;
    const key = getPropName(prop.key);
    if (!key) continue;
    const v = prop.value;
    if ((key === 'beats' || (key === 'spots' && !beats.length)) && v.type === 'ArrayExpression') {
      beats = v.elements.map((el, k0) => extractBeat(el, k0, base, body, locOf)).filter(Boolean);
    } else {
      props[key] = extractPropNode(prop, base, body, locOf);
    }
  }
  const id = props.id && props.id.isString ? props.id.value : `step${orderIndex + 1}`;
  return {
    id,
    orderIndex,
    isDive,
    start: gStart,
    end: gEnd,
    piece: loc.piece,
    line: loc.line,
    props,
    beats
  };
}

function extractPropNode(prop, base, body, locOf) {
  const v = prop.value;
  const gStart = base + v.start;
  const gEnd = base + v.end;
  const loc = locOf(gStart);
  const res = {
    key: getPropName(prop.key),
    propStart: base + prop.start,
    propEnd: base + prop.end,
    start: gStart,
    end: gEnd,
    piece: loc.piece,
    line: loc.line,
    isString: isStringLit(v),
    value: isStringLit(v) ? v.value : (v.type === 'Literal' ? v.value : null),
    quote: isStringLit(v) ? body[v.start] : "'",
    type: v.type
  };
  if (v.type === 'ObjectExpression') {
    res.entries = {};
    for (const p2 of v.properties) {
      if (p2.type !== 'Property') continue;
      const k2 = getPropName(p2.key);
      if (k2 != null) res.entries[k2] = extractPropNode(p2, base, body, locOf);
    }
  } else if (v.type === 'ArrayExpression') {
    res.items = v.elements.map((el) => {
      if (!el) return null;
      if (isStringLit(el)) {
        return { type: 'string', value: el.value, start: base + el.start, end: base + el.end, quote: body[el.start] };
      }
      if (el.type === 'ArrayExpression') {
        return {
          type: 'array',
          start: base + el.start,
          end: base + el.end,
          elements: el.elements.map((e2) => (isStringLit(e2)
            ? { type: 'string', value: e2.value, start: base + e2.start, end: base + e2.end, quote: body[e2.start] }
            : (e2 ? { type: e2.type, start: base + e2.start, end: base + e2.end, raw: body.slice(e2.start, e2.end) } : null)))
        };
      }
      if (el.type === 'ObjectExpression') {
        const sub = {};
        for (const p2 of el.properties) {
          if (p2.type === 'Property') {
            const k2 = getPropName(p2.key);
            if (k2) sub[k2] = extractPropNode(p2, base, body, locOf);
          }
        }
        return { type: 'object', start: base + el.start, end: base + el.end, props: sub };
      }
      return { type: el.type, start: base + el.start, end: base + el.end };
    });
  }
  return res;
}

function extractBeat(el, k0, base, body, locOf) {
  if (!el || el.type !== 'ObjectExpression') return null;
  const gStart = base + el.start;
  const gEnd = base + el.end;
  const loc = locOf(gStart);
  const props = {};
  for (const prop of el.properties) {
    if (prop.type !== 'Property') continue;
    const key = getPropName(prop.key);
    if (!key) continue;
    props[key] = extractPropNode(prop, base, body, locOf);
  }
  return {
    k0,
    start: gStart,
    end: gEnd,
    piece: loc.piece,
    line: loc.line,
    props
  };
}

// Locate HTML regions outside <script>
function findRegions(html, manifestRange) {
  const headEnd = html.indexOf('</head>');
  const scriptIdx = html.indexOf('<script>');
  const searchEnd = scriptIdx > 0 ? scriptIdx : html.length;
  const pre = html.slice(0, searchEnd);
  const regions = {};

  const matchTagInner = (re, name) => {
    const m = re.exec(pre);
    if (m) {
      const fullStart = m.index;
      const innerStart = m.index + m[0].indexOf(m[1]);
      const innerEnd = innerStart + m[1].length;
      regions[name] = { start: innerStart, end: innerEnd, fullStart, fullEnd: m.index + m[0].length, text: m[1] };
    }
  };

  matchTagInner(/<title>([\s\S]*?)<\/title>/, 'title');
  matchTagInner(/<meta name="description" content="([^"]*)">/, 'description');
  matchTagInner(/<span class="st-brand-title">([\s\S]*?)<\/span>/, 'brand');
  matchTagInner(/<canvas id="lms-canvas" role="img" aria-label="([^"]*)">/, 'canvasLabel');
  matchTagInner(/<span class="st-kicker">([\s\S]*?)<\/span>/, 'kicker');
  matchTagInner(/<h1 class="st-h1" id="st-h1">([\s\S]*?)<\/h1>/, 'h1Hero');
  matchTagInner(/<p class="st-intro">([\s\S]*?)<\/p>/, 'intro');

  // Flow list
  const flowM = /<ol class="st-flow" aria-label="([^"]*)">([\s\S]*?)<\/ol>/.exec(pre);
  if (flowM) {
    regions.flow = {
      start: flowM.index,
      end: flowM.index + flowM[0].length,
      text: flowM[0]
    };
  }

  // How list
  const howM = /<ul class="st-how">([\s\S]*?)<\/ul>/.exec(pre);
  if (howM) {
    regions.how = {
      start: howM.index,
      end: howM.index + howM[0].length,
      text: howM[0]
    };
  }

  // About dialog body
  const aboutDialogM = /<dialog[^>]*id="st-about"[^>]*>([\s\S]*?)<\/dialog>/.exec(pre);
  if (aboutDialogM) {
    const dialogStart = aboutDialogM.index;
    const dialogStr = aboutDialogM[0];
    const headClose = dialogStr.indexOf('</div>');
    // Find the close of st-dialog-head
    const headDivStart = dialogStr.indexOf('<div class="st-dialog-head">');
    let bodyStartRel = -1;
    if (headDivStart >= 0) {
      const closeAfter = dialogStr.indexOf('</div>', headDivStart);
      if (closeAfter >= 0) {
        bodyStartRel = closeAfter + '</div>'.length;
        if (dialogStr[bodyStartRel] === '\r' && dialogStr[bodyStartRel + 1] === '\n') bodyStartRel += 2;
        else if (dialogStr[bodyStartRel] === '\n') bodyStartRel += 1;
      }
    }
    const srcHeadingM = /\r?\n\r?\n\s*<h3>출처<\/h3>/.exec(dialogStr);
    if (bodyStartRel >= 0 && srcHeadingM && srcHeadingM.index >= bodyStartRel) {
      regions.about = {
        start: dialogStart + bodyStartRel,
        end: dialogStart + srcHeadingM.index,
        text: dialogStr.slice(bodyStartRel, srcHeadingM.index)
      };
    } else if (headClose >= 0) {
      // Older page about dialog without standard marker
      const innerStart = dialogStart + bodyStartRel;
      const endRel = dialogStr.lastIndexOf('</div>');
      if (bodyStartRel >= 0 && endRel > bodyStartRel) {
        regions.about = {
          start: innerStart,
          end: dialogStart + endRel,
          text: dialogStr.slice(bodyStartRel, endRel),
          nonStandard: true
        };
      }
    }
  }

  // Static article (contains nested <article class="sx-step"> elements, so match by depth)
  const staticStartM = /<article class="st-static" id="st-static">/.exec(pre);
  if (staticStartM) {
    const startIdx = staticStartM.index;
    const tagRe = /<\/?article\b[^>]*>/gi;
    tagRe.lastIndex = startIdx;
    let depth = 0;
    let tm;
    let endIdx = -1;
    while ((tm = tagRe.exec(pre))) {
      if (tm[0].startsWith('</')) {
        depth--;
        if (depth === 0) { endIdx = tm.index + tm[0].length; break; }
      } else {
        depth++;
      }
    }
    if (endIdx > startIdx) {
      regions.staticArticle = {
        start: startIdx,
        end: endIdx,
        text: pre.slice(startIdx, endIdx)
      };
    }
  }

  // Topic CSS (between last engine rule .st-shot-tag.is-bad{...} and its closing </style>, if needed for fp.page and export)
  if (headEnd > 0) {
    const shotTagMarker = '.st-shot-tag.is-bad{';
    const stIdx = html.indexOf(shotTagMarker);
    if (stIdx >= 0 && stIdx < headEnd) {
      const styleEnd = html.indexOf('</style>', stIdx);
      const lineEnd = html.indexOf('\n', stIdx);
      if (lineEnd >= 0 && styleEnd > lineEnd && styleEnd < headEnd) {
        regions.topicCss = html.slice(lineEnd + 1, styleEnd).trim();
      }
    }
    if (regions.topicCss == null) regions.topicCss = '';
  }

  if (manifestRange) {
    regions.manifest = {
      start: manifestRange.start,
      end: manifestRange.end,
      text: html.slice(manifestRange.start, manifestRange.end)
    };
  }

  return regions;
}

// Evaluate content from an explicit list of [label, text] pieces (immune to shifted manifest.files line numbers).
export function evaluatePiecesContent(piecePairs) {
  const prepIdx = piecePairs.findIndex(([label]) => label === 'engine/prep.js');
  const baseIdx = piecePairs.findIndex(([label]) => label === 'engine/base.js');
  if (prepIdx <= 0) return { ok: false, error: 'missing engine/prep.js piece' };
  const contentPieces = piecePairs.slice(baseIdx >= 0 ? baseIdx + 1 : 0, prepIdx + 1);
  const src = contentPieces.map(([, text]) => text).join('\n');
  try {
    const res = vm.runInNewContext(
      '(function () {\n' + src + '\nreturn { PAGE, CHAPTERS, DEEP, PARTS, SOURCES, LOOPS, LV, LEVELS, LEVEL_NAMES, LEVEL_HINTS, atLv, pickLv };\n})()',
      {},
      { filename: 'content-eval.js', timeout: 5000 }
    );
    return { ok: true, data: res };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// Evaluate content pieces with the page's own prep.js (matching build.mjs).
export function evaluateContent(model) {
  if (model.abilities.hasFileMap && model.abilities.hasPrep) {
    return evaluatePiecesContent(model.pieces.map((p) => [p.label, p.text]));
  }
  // Fallback for older pages: construct lightweight data from AST index
  return evaluateFromAst(model);
}

function evaluateFromAst(model) {
  const { index } = model;
  if (!index.chapters.length && !Object.keys(index.pageProps).length) {
    return { ok: false, error: 'no structured content found' };
  }
  const PAGE = {};
  for (const [k, p] of Object.entries(index.pageProps)) {
    if (p.isString) PAGE[k] = p.value;
    else if (p.elements) PAGE[k] = p.elements.filter(Boolean).map((e) => e.value);
  }
  const SOURCES = {};
  for (const [k, s] of index.sources) {
    SOURCES[k] = [s.label || '', s.url || ''];
  }
  const LOOPS = {};
  for (const [k, l] of index.loops) {
    if (typeof l.value === 'number') LOOPS[k] = l.value;
  }
  const toStep = (st, idx) => {
    const p = st.props;
    const brief = p.brief
      ? (p.brief.isString ? p.brief.value : (p.brief.entries ? Object.fromEntries(Object.entries(p.brief.entries).map(([k, v]) => [k, v.value])) : ''))
      : '';
    return {
      id: st.id,
      n: idx + 1,
      short: p.short && p.short.isString ? p.short.value : st.id,
      name: p.name && p.name.isString ? p.name.value : st.id,
      brief,
      note: p.note && p.note.isString ? p.note.value : '',
      label: p.label && p.label.isString ? p.label.value : '',
      group: p.group && p.group.isString ? p.group.value : '',
      dir: p.dir && p.dir.isString ? p.dir.value : st.id,
      view: p.view && p.view.isString ? p.view.value : st.id,
      emph: p.emph && p.emph.isString ? p.emph.value : st.id,
      ph: p.ph && p.ph.isString ? p.ph.value : undefined,
      lv: p.lv && p.lv.isString ? p.lv.value : undefined,
      beats: st.beats.map((b) => ({
        k0: b.k0,
        t: b.props.t && b.props.t.isString ? b.props.t.value : '',
        at: b.props.at && b.props.at.isString ? b.props.at.value : '',
        lv: b.props.lv && b.props.lv.isString ? b.props.lv.value : undefined,
        dir: b.props.dir && b.props.dir.isString ? b.props.dir.value : undefined,
        ph: b.props.ph && b.props.ph.isString ? b.props.ph.value : undefined,
        view: b.props.view && b.props.view.isString ? b.props.view.value : undefined,
        emph: b.props.emph && b.props.emph.isString ? b.props.emph.value : undefined,
        pic: b.props.pic && b.props.pic.isString ? b.props.pic.value : undefined,
        data: b.props.data && b.props.data.isString ? b.props.data.value : undefined,
        side: b.props.side && b.props.side.isString ? b.props.side.value : undefined,
        deep: b.props.deep && b.props.deep.isString ? b.props.deep.value : undefined,
        look: b.props.look && b.props.look.items ? b.props.look.items.filter(Boolean).map((it) => it.elements ? it.elements.map((e) => e && e.type === 'string' ? e.value : '') : []) : undefined
      }))
    };
  };
  const CHAPTERS = index.chapters.map((c, i) => toStep(c, i));
  const DEEP = index.deep.map((d, i) => toStep(d, i));
  const LEVELS = [2];
  const LEVEL_NAMES = { 1: '개요', 2: '핵심', 3: '상세' };
  const atLv = (x, L) => !x || !x.lv || String(x.lv).indexOf(String(L)) >= 0;
  const pickLv = (v, L) => (typeof v === 'object' && v ? (v[L] || Object.values(v)[0] || '') : (v || ''));
  const LV = { 2: { L: 2, CH: CHAPTERS, DP: DEEP, inline: false, path: CHAPTERS.flatMap((c) => c.beats.map((_, k) => [c.id, k])) } };
  return { ok: true, fallback: true, data: { PAGE, CHAPTERS, DEEP, PARTS: [], SOURCES, LOOPS, LV, LEVELS, LEVEL_NAMES, atLv, pickLv } };
}

// Compute expected HTML for each dependent region (ported from build.mjs).
export function computeDependentRegions(C, aboutBody, scriptText, topicCss, aboutSuffix = '') {
  const { PAGE, CHAPTERS, DEEP, SOURCES, LOOPS, LV, LEVELS, LEVEL_NAMES, atLv, pickLv } = C;
  const U = PAGE.unit || '단계';
  const groups = [];
  CHAPTERS.forEach((c) => { if (groups.indexOf(c.group) < 0) groups.push(c.group); });
  const flow = PAGE.flow || groups;
  const how = [
    '설명은 3D 모델 안에서, 가리키는 부분 바로 옆에 한두 문장씩 나타납니다. <kbd>→</kbd> 키로 넘기고 <kbd>←</kbd> 키로 돌아갑니다. 모델의 움직임은 잠시 쉬었다가 되풀이됩니다.',
    ...(PAGE.how || []),
    ...(LEVELS.length > 1 ? ['@lv읽는 깊이는 아래에서 고르고, 읽는 중에도 화면 위쪽에서 바꿀 수 있습니다. 바꿔도 보던 자리에서 이어집니다.'] : []),
    '모델은 드래그로 돌리고 휠로 확대합니다. <kbd>R</kbd> 키는 안내 시점으로 돌아가고, 모델의 부분을 누르면 그 부분의 설명으로 이동합니다.'
  ];

  const title = escHtml(PAGE.title);
  const description = escHtml(PAGE.description || plainText(PAGE.intro));
  const brand = escHtml(PAGE.brand || PAGE.h1);
  const kicker = escHtml(PAGE.kicker || '3D 투어');
  const h1Hero = escHtml(PAGE.h1);
  const intro = richHtml(PAGE.intro);
  const flowLabel = escHtml(PAGE.flowLabel || '전체 흐름');
  const flowHtml = `<ol class="st-flow" aria-label="${flowLabel}">\n` +
    flow.map((x) => '      <li>' + escHtml(x) + '</li>').join('\n') + '\n    </ol>';
  const howHtml = '<ul class="st-how">\n' +
    how.map((x) => (x.startsWith('@lv') ? '      <li class="st-how-lv">' + x.slice(3) : '      <li>' + x) + '</li>').join('\n') + '\n    </ul>';
  const canvasLabel = escHtml(PAGE.canvasLabel || (PAGE.h1 + '의 3D 모델. 드래그하면 회전하고, 스크롤하면 확대·축소되며, 부분을 누르면 그 부분의 설명으로 이동합니다.'));
  const staticIntro = richHtml(PAGE.staticIntro || (plainText(PAGE.intro) + ' 자바스크립트를 켠 브라우저에서 열면 3D 모델과 함께 볼 수 있으며, 아래는 같은 내용을 글로 옮긴 것입니다.'));

  // Text-only version
  const notAt = (x) => LEVELS.filter((L) => !atLv(x, L)).map((L) => 'sx-x' + L).join(' ');
  const cls = (base, x) => { const n = notAt(x); return ' class="' + (base ? base + (n ? ' ' : '') : '') + n + '"'; };
  const tagOf = (x) => (LEVELS.length > 1 && x.lv ? '<span class="sx-lvtag">' + [...x.lv].map((c) => LEVEL_NAMES[c]).join('·') + '</span>' : '');
  const briefHtml = (s) => {
    if (typeof s.brief !== 'object') return '<p>' + richHtml(s.brief) + '</p>\n';
    const out = new Map();
    LEVELS.forEach((L) => { const t = pickLv(s.brief, L); out.set(t, (out.get(t) || []).concat(L)); });
    let h = '';
    out.forEach((ls, t) => { h += '<p' + cls('', { lv: ls.join('') }) + '>' + richHtml(t) + '</p>\n'; });
    return h;
  };
  const diveHtml = (d) => '<section' + cls('sx-deep', d) + '>\n<p class="sx-deep-tag">' + (d.method ? '방법 자세히 보기' : '더 깊이 보기') + ' · ' + escHtml(d.label) + tagOf(d) + '</p>\n<h4>' + escHtml(d.name) + '</h4>\n' + briefHtml(d) + stepBody(d) + '</section>\n';
  const stepBody = (s) => {
    let h = '<ol>\n';
    s.beats.forEach((b) => {
      const d = b.deep ? DEEP.find((x) => x.id === b.deep) : null;
      h += '<li' + cls('', b) + '>' + richHtml(b.t) + tagOf(b) + (d ? '\n' + diveHtml(d) : '') + '</li>\n';
    });
    h += '</ol>\n';
    if (s.terms && s.terms.length) h += '<dl>\n' + s.terms.map((t) => '<dt' + cls('', { lv: t[2] }) + '>' + escHtml(t[0]) + '</dt><dd' + cls('', { lv: t[2] }) + '>' + escHtml(t[1]) + '</dd>').join('\n') + '\n</dl>\n';
    (Array.isArray(s.more) ? s.more : [s.more]).filter(Boolean).forEach((m) => { h += '<p' + cls('sx-more', typeof m === 'object' ? m : {}) + '>' + richHtml(typeof m === 'object' ? m.t : m) + '</p>\n'; });
    if (s.links) h += '<ul class="sx-more">\n' + s.links.map((l) => '<li><a href="' + escHtml(l[1]) + '">' + escHtml(l[0]) + '</a></li>').join('\n') + '\n</ul>\n';
    if (s.src && s.src.length) h += '<p class="sx-src">출처: ' + s.src.map((k) => '<a href="' + escHtml(SOURCES[k][1]) + '">' + escHtml(SOURCES[k][0]) + '</a>').join(' · ') + '</p>\n';
    return h;
  };
  let staticBody = '';
  const start = LEVELS.indexOf(PAGE.startLevel) >= 0 ? PAGE.startLevel : LEVELS[0];
  if (LEVELS.length > 1) {
    staticBody += LEVELS.map((L) => '<input type="radio" class="sx-lvin" name="sx-lv" id="sx-lv' + L + '"' + (L === start ? ' checked' : '') + '>').join('\n') + '\n';
    staticBody += '<p class="sx-lvpick">읽을 깊이: ' + LEVELS.map((L) => '<label for="sx-lv' + L + '">' + escHtml(LEVEL_NAMES[L]) + '</label>').join(' ') + '</p>\n';
  }
  staticBody += '<div class="sx-body">\n';
  groups.forEach((g) => {
    staticBody += '<section class="sx-part">\n<h2>' + escHtml(g) + '</h2>\n';
    CHAPTERS.filter((c) => c.group === g).forEach((s) => {
      staticBody += '<article class="sx-step">\n<h3>' + s.n + '. ' + escHtml(s.name) + '</h3>\n' + briefHtml(s);
      if (s.io) staticBody += '<p class="sx-io"><strong>입력</strong> ' + escHtml(s.io[0]) + ' → <strong>결과</strong> ' + escHtml(s.io[1]) + '</p>\n';
      if (s.methods) staticBody += '<p class="sx-io"><strong>이 ' + escHtml(U) + '에서 고를 수 있는 방법</strong> ' + s.methods.map((m) => escHtml(m[0]) + ': ' + escHtml(m[1])).join(' / ') + '</p>\n';
      staticBody += stepBody(s);
      staticBody += '</article>\n';
    });
    staticBody += '</section>\n';
  });
  staticBody += '</div>\n';

  const staticArticle = `<article class="st-static" id="st-static">\n  <h1>${h1Hero}</h1>\n  <p>${staticIntro}</p>\n${staticBody}\n</article>`;

  // Manifest (without files yet; files computed after line offsets stabilize)
  const manifestObj = { title: PAGE.title, levels: {} };
  LEVELS.forEach((L) => {
    const v = LV[L];
    manifestObj.levels[L] = {
      name: LEVEL_NAMES[L],
      path: v.path.map((x) => x[0] + '.' + (x[1] + 1)),
      dives: v.inline ? [] : v.DP.map((d) => d.beats.map((b, k) => d.id + '.' + (k + 1))).flat(),
      loops: Object.fromEntries(v.path.concat(v.inline ? [] : v.DP.map((d) => d.beats.map((b, k) => [d.id, k])).flat()).map((x) => {
        const st = v.CH.find((c) => c.id === x[0]) || v.DP.find((d) => d.id === x[0]);
        const b = st.beats[x[1]];
        return [x[0] + '.' + (x[1] + 1), LOOPS[(b.dir || st.dir) + '.' + (b.ph != null ? b.ph : st.ph)] || 0];
      }).filter((x) => x[1] > 0))
    };
  });
  const normScript = scriptText ? scriptText.replace(/\r\n/g, '\n') : '';
  const normAbout = (aboutBody || '').replace(/\r\n/g, '\n') + aboutSuffix;
  const normCss = (topicCss || '').replace(/\r\n/g, '\n').trim();
  manifestObj.fp = { page: sha1Short(normScript + '\n' + normAbout + '\n' + normCss), steps: {} };
  LEVELS.forEach((L) => {
    manifestObj.fp.steps[L] = {};
    LV[L].CH.concat(LV[L].DP).forEach((st) => {
      manifestObj.fp.steps[L][st.id] = sha1Short(JSON.stringify(st));
    });
  });

  return {
    title,
    description,
    brand,
    canvasLabel,
    kicker,
    h1Hero,
    intro,
    flow: flowHtml,
    how: howHtml,
    staticArticle,
    manifestObj
  };
}

// Compare regenerated regions against the unedited page (first-contact probe).
function probeRegions(model) {
  const match = {};
  if (!model.evalResult.ok || model.evalResult.fallback || !model.abilities.hasFileMap) {
    for (const k of ['title', 'description', 'brand', 'canvasLabel', 'kicker', 'h1Hero', 'intro', 'flow', 'how', 'staticArticle', 'manifest']) {
      match[k] = false;
    }
    return match;
  }
  const { LEVELS, LV } = model.evalResult.data;
  if (!LEVELS || !LV || LEVELS.some((L) => !LV[L])) {
    for (const k of ['title', 'description', 'brand', 'canvasLabel', 'kicker', 'h1Hero', 'intro', 'flow', 'how', 'staticArticle', 'manifest']) {
      match[k] = false;
    }
    return match;
  }
  const scriptBody = model.mainScript ? model.mainScript.body.replace(/^\r?\n/, '') : '';
  const aboutBody = model.regions.about ? model.regions.about.text : '';
  // Detect whether build.mjs hashed about.html with a trailing newline (for byte-exact fp.page round-trips)
  let aboutSuffix = '';
  if (model.manifest && model.manifest.fp && model.manifest.fp.page) {
    const normScript = scriptBody.replace(/\r\n/g, '\n').replace(/\}\)\(\);\n?$/, '');
    const normAbout = aboutBody.replace(/\r\n/g, '\n');
    const normCss = (model.regions.topicCss || '').replace(/\r\n/g, '\n').trim();
    if (sha1Short(normScript + '\n' + normAbout + '\n' + '\n' + normCss) === model.manifest.fp.page) {
      aboutSuffix = '\n';
    }
  }
  model.aboutSuffix = aboutSuffix;
  const expected = computeDependentRegions(model.evalResult.data, aboutBody, scriptBody, model.regions.topicCss, aboutSuffix);
  const norm = (s) => String(s || '').replace(/\r\n/g, '\n');

  for (const k of ['title', 'description', 'brand', 'canvasLabel', 'kicker', 'h1Hero', 'intro', 'flow', 'how', 'staticArticle']) {
    match[k] = Boolean(model.regions[k] && norm(model.regions[k].text) === norm(expected[k]));
  }
  if (model.manifest && model.regions.manifest) {
    const cur = structuredClone(model.manifest);
    const exp = structuredClone(expected.manifestObj);
    exp.files = cur.files;
    // Compare manifest ignoring fp.page and edits
    const curCmp = { title: cur.title, levels: cur.levels, steps: cur.fp ? cur.fp.steps : null, files: cur.files };
    const expCmp = { title: exp.title, levels: exp.levels, steps: exp.fp ? exp.fp.steps : null, files: exp.files };
    match.manifest = JSON.stringify(curCmp) === JSON.stringify(expCmp);
  } else {
    match.manifest = false;
  }
  return match;
}

// Apply a list of non-overlapping { start, end, text } replacements to a string.
export function applyEdits(raw, edits) {
  if (!edits || !edits.length) return raw;
  const sorted = edits.slice().sort((a, b) => b.start - a.start);
  // Check for overlaps
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].end > sorted[i - 1].start) {
      throw new Error(`overlapping splice ranges: [${sorted[i].start}, ${sorted[i].end}] and [${sorted[i - 1].start}, ${sorted[i - 1].end}]`);
    }
  }
  let out = raw;
  for (const e of sorted) {
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
  }
  return out;
}

// Assemble a page after applying edits (and optional edits metadata for manifest).
// Preserves original bytes everywhere outside spliced ranges and renewed regions.
// textChanges: array of { oldText, newText } for fallback in-place replacement in non-matching regions.
export async function assemblePage(origModel, spliceEdits, { editsRecord = undefined, textChanges = [] } = {}) {
  if ((!spliceEdits || !spliceEdits.length) && editsRecord === undefined) {
    return { html: origModel.raw, notes: [] };
  }

  // Track piece line delta if hasFileMap
  const pieceLineCounts = origModel.pieces.map((p) => ({
    label: p.label,
    origStart: p.start,
    origEnd: p.end,
    text: p.text
  }));

  // 1. Apply spliceEdits to raw HTML
  let html = applyEdits(origModel.raw, spliceEdits);
  const notes = [];

  // Re-parse the spliced HTML (skipping probe because manifest.files line numbers may have shifted before step 3)
  const updatedModel = await parsePage(html, { skipProbe: true });
  if (!updatedModel.abilities.canParse) {
    throw new Error('spliced script failed to parse: ' + updatedModel.abilities.parseError);
  }

  // Compute updated piece lengths from spliceEdits mapped onto origModel.pieces
  // (Notice: spliceEdits are in origModel coordinates; any edit inside piece i changes piece i's text.)
  const newPieceTexts = pieceLineCounts.map((pc) => {
    const inside = spliceEdits
      .filter((e) => e.start >= pc.origStart && e.end <= pc.origEnd)
      .map((e) => ({ start: e.start - pc.origStart, end: e.end - pc.origStart, text: e.text }));
    return [pc.label, applyEdits(pc.text, inside)];
  });

  // 2. Renew dependent regions (evaluate directly from newPieceTexts so line shifts in <head>/<body> never break manifest.files lookup)
  const freshEval = origModel.abilities.hasFileMap && origModel.abilities.hasPrep
    ? evaluatePiecesContent(newPieceTexts)
    : updatedModel.evalResult;
  if (origModel.abilities.hasFileMap && origModel.abilities.hasPrep && freshEval.ok) {
    const aboutBody = updatedModel.regions.about ? updatedModel.regions.about.text : '';
    const scriptBody = updatedModel.mainScript ? updatedModel.mainScript.body.replace(/^\r?\n/, '') : '';
    const expected = computeDependentRegions(freshEval.data, aboutBody, scriptBody, updatedModel.regions.topicCss, origModel.aboutSuffix || '');
    const useCrLf = origModel.eol === '\r\n';
    const matchEol = (s) => (useCrLf ? s.replace(/\r?\n/g, '\r\n') : s);

    const regionEdits = [];
    for (const k of ['title', 'description', 'brand', 'canvasLabel', 'kicker', 'h1Hero', 'intro', 'flow', 'how', 'staticArticle']) {
      if (!updatedModel.regions[k]) continue;
      if (origModel.regionMatch[k]) {
        const want = matchEol(expected[k]);
        if (updatedModel.regions[k].text !== want) {
          regionEdits.push({ start: updatedModel.regions[k].start, end: updatedModel.regions[k].end, text: want });
        }
      } else if (textChanges.length) {
        // Fallback: in-place replacement of changed strings inside non-standard region
        let txt = updatedModel.regions[k].text;
        let changed = false;
        for (const ch of textChanges) {
          if (!ch.oldText || ch.oldText === ch.newText) continue;
          const rOld = richHtml(ch.oldText);
          const rNew = richHtml(ch.newText);
          if (txt.includes(rOld)) { txt = txt.split(rOld).join(rNew); changed = true; }
          else {
            const eOld = escHtml(ch.oldText);
            const eNew = escHtml(ch.newText);
            if (txt.includes(eOld)) { txt = txt.split(eOld).join(eNew); changed = true; }
          }
        }
        if (changed) regionEdits.push({ start: updatedModel.regions[k].start, end: updatedModel.regions[k].end, text: txt });
        else if (k === 'staticArticle') notes.push('text-only copy (#st-static) did not match template; changed text was not found inside it');
      }
    }

    if (regionEdits.length) {
      html = applyEdits(html, regionEdits);
    }

    // 3. Renew manifest (including shifted file lines and edits record)
    const manTagRe = /<script type="application\/json" id="st-manifest">[\s\S]*?<\/script>/;
    const manM = manTagRe.exec(html);
    if (manM && origModel.regionMatch.manifest) {
      // Find where the main script's first piece starts in the current html
      const scriptTagPos = html.indexOf('<script>', manM.index + manM[0].length);
      const preScriptLines = html.slice(0, scriptTagPos).split('\n').length; // 1-based line of <script>
      // openLines: lines between <script> and first piece (usually `<script>\n(function () {\n  'use strict';\n` -> +3)
      const firstPieceLabel = newPieceTexts[0][0];
      const firstPieceText = newPieceTexts[0][1];
      const firstPieceOffset = html.indexOf(firstPieceText.slice(0, Math.min(120, firstPieceText.length)), scriptTagPos);
      const firstLine = firstPieceOffset >= 0
        ? html.slice(0, firstPieceOffset).split('\n').length
        : preScriptLines + 3;

      let at = firstLine;
      const newFiles = newPieceTexts.map(([label, text]) => {
        const n = text.split('\n').length - 1;
        const r = [label, at, at + n - 1];
        at += n;
        return r;
      });

      const newManifest = {
        title: expected.manifestObj.title,
        levels: expected.manifestObj.levels,
        fp: expected.manifestObj.fp,
        files: newFiles
      };
      if (editsRecord !== undefined) {
        if (editsRecord !== null) newManifest.edits = editsRecord;
      } else if (origModel.manifest && origModel.manifest.edits) {
        newManifest.edits = origModel.manifest.edits;
      }

      // Check if anything besides fp.page actually changed; if nothing changed and no editsRecord change, keep original fp.page too
      const origManCopy = structuredClone(origModel.manifest);
      const fpPageOrig = origManCopy && origManCopy.fp ? origManCopy.fp.page : null;
      if (editsRecord === undefined && origModel.mainScript && updatedModel.mainScript && origModel.mainScript.body === updatedModel.mainScript.body &&
          (origModel.regions.about ? origModel.regions.about.text : '') === (updatedModel.regions.about ? updatedModel.regions.about.text : '')) {
        if (fpPageOrig) newManifest.fp.page = fpPageOrig;
      }

      const newTag = '<script type="application/json" id="st-manifest">' + JSON.stringify(newManifest).replace(/</g, '\\u003c') + '</script>';
      html = html.slice(0, manM.index) + newTag + html.slice(manM.index + manM[0].length);
    }
  } else {
    // Older page (no file map or no prep): replace changed strings in-place in HTML regions before <script>
    const scriptStart = updatedModel.mainScript ? updatedModel.mainScript.start : html.length;
    if (textChanges.length && scriptStart > 0) {
      let headAndBody = html.slice(0, scriptStart);
      let updatedAny = false;
      let missed = [];
      for (const ch of textChanges) {
        if (!ch.oldText || ch.oldText === ch.newText) continue;
        let hit = false;
        const rOld = richHtml(ch.oldText);
        const rNew = richHtml(ch.newText);
        if (headAndBody.includes(rOld)) { headAndBody = headAndBody.split(rOld).join(rNew); hit = true; }
        const eOld = escHtml(ch.oldText);
        const eNew = escHtml(ch.newText);
        if (eOld !== rOld && headAndBody.includes(eOld)) { headAndBody = headAndBody.split(eOld).join(eNew); hit = true; }
        const pOld = escHtml(plainText(ch.oldText));
        const pNew = escHtml(plainText(ch.newText));
        if (pOld !== eOld && pOld !== rOld && headAndBody.includes(pOld)) { headAndBody = headAndBody.split(pOld).join(pNew); hit = true; }
        if (hit) updatedAny = true;
        else if (origModel.abilities.hasStatic) missed.push(ch.oldText.slice(0, 30));
      }
      if (updatedAny) html = headAndBody + html.slice(scriptStart);
      if (missed.length) notes.push('some HTML copies could not be matched in place: ' + missed.join(', '));
    }

    // Store editsRecord on older pages in a dedicated JSON script tag right before the main script
    if (editsRecord !== undefined) {
      const editsRe = /<script type="application\/json" id="st-edits">[\s\S]*?<\/script>\r?\n?/;
      const m = editsRe.exec(html);
      if (editsRecord === null) {
        if (m) html = html.slice(0, m.index) + html.slice(m.index + m[0].length);
      } else {
        const tag = '<script type="application/json" id="st-edits">' + JSON.stringify(editsRecord).replace(/</g, '\\u003c') + '</script>' + origModel.eol;
        if (m) {
          html = html.slice(0, m.index) + tag + html.slice(m.index + m[0].length);
        } else if (updatedModel.mainScript) {
          const pos = html.indexOf('<script>', Math.max(0, updatedModel.mainScript.start - 200));
          const at = pos >= 0 ? pos : updatedModel.mainScript.start;
          html = html.slice(0, at) + tag + html.slice(at);
        }
      }
    }
  }

  return { html, notes };
}

// Read the edits record stored in a page (either in st-manifest.edits or st-edits for older pages).
export function readEditsFromPage(model) {
  if (model.manifest && model.manifest.edits) return model.manifest.edits;
  const m = /<script type="application\/json" id="st-edits">([\s\S]*?)<\/script>/.exec(model.raw);
  if (m) {
    try { return JSON.parse(m[1]); } catch { return null; }
  }
  return null;
}
