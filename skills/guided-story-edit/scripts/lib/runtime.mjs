// guided-story-edit runtime: runs selected beats of a page in Node with three.js (no browser or GPU),
// captures camera, anchors, and meshes per beat, and diffs before vs after in plain words.
import vm from 'node:vm';

const VW = 1440;
const VH = 900;
const ROOM = { l: 430, t: 70, r: 1410, b: 840 };
const noop = () => {};

const ctx2d = (cv) => {
  const t = {
    canvas: cv, globalAlpha: 1, lineWidth: 1, font: '10px sans-serif', fillStyle: '#000', strokeStyle: '#000',
    textAlign: 'left', textBaseline: 'alphabetic', lineCap: 'butt', lineJoin: 'miter', globalCompositeOperation: 'source-over',
    shadowBlur: 0, shadowColor: 'rgba(0,0,0,0)', shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none', imageSmoothingEnabled: true, miterLimit: 10, lineDashOffset: 0
  };
  return new Proxy(t, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'measureText') return (s) => ({ width: String(s).length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient' || k === 'createPattern') return () => ({ addColorStop: noop });
      if (k === 'getImageData' || k === 'createImageData') return (a, b, w, h) => { const W = (w == null ? a : w) | 0; const H = (h == null ? b : h) | 0; return { width: W, height: H, data: new Uint8ClampedArray(Math.max(4, W * H * 4)) }; };
      if (k === 'getLineDash') return () => [];
      if (k === 'isPointInPath' || k === 'isPointInStroke') return () => false;
      if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      return noop;
    },
    set(o, k, v) { o[k] = v; return true; }
  });
};

const element = (tag) => {
  const el = {
    tagName: String(tag || 'div').toUpperCase(), style: {}, dataset: {}, children: [], childNodes: [], width: 300, height: 150,
    clientWidth: VW, clientHeight: VH, offsetWidth: VW, offsetHeight: VH, textContent: '', innerHTML: '',
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    setAttribute: noop, getAttribute: () => null, removeAttribute: noop, hasAttribute: () => false,
    appendChild: (c) => c, removeChild: noop, append: noop, insertBefore: (c) => c, remove: noop,
    addEventListener: noop, removeEventListener: noop, setPointerCapture: noop, releasePointerCapture: noop, focus: noop, blur: noop,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: VW, bottom: VH, width: VW, height: VH, x: 0, y: 0 }),
    querySelector: () => null, querySelectorAll: () => []
  };
  let ctx = null;
  el.getContext = (kind) => (kind === '2d' ? (ctx || (ctx = ctx2d(el))) : null);
  el.toDataURL = () => 'data:,';
  return el;
};

// Determine which beats are touched by a set of touchedHints (Section 6 step 7).
// Returns { primaryIds: Set<string>, sampleIds: Set<string>, allIds: Set<string> }
export function computeTouchedBeats(model, touchedHints) {
  const primaryIds = new Set();
  const sampleIds = new Set();
  const chapters = model.index.chapters || [];
  const deep = model.index.deep || [];
  const allSteps = [...chapters, ...deep];

  const beatId = (st, b) => `${st.id}.${b.k0 + 1}`;
  const eff = (st, b, k, def) => (b.props[k] && b.props[k].isString ? b.props[k].value : (st.props[k] && st.props[k].isString ? st.props[k].value : def));

  let broadCodeEdit = false;
  const broadChapters = new Set();

  for (const h of touchedHints || []) {
    if (h.beatId) primaryIds.add(h.beatId);
    if (h.view) {
      for (const st of allSteps) {
        for (const b of st.beats) {
          if (eff(st, b, 'view', st.id) === h.view) primaryIds.add(beatId(st, b));
        }
      }
    }
    if (h.anchor) {
      for (const st of allSteps) {
        for (const b of st.beats) {
          const at = b.props.at && b.props.at.isString ? b.props.at.value : null;
          const lead = b.props.lead && b.props.lead.isString ? b.props.lead.value : null;
          const inLook = b.props.look && b.props.look.items && b.props.look.items.some((it) => it && it.elements && it.elements[1] && it.elements[1].value === h.anchor);
          if (at === h.anchor || lead === h.anchor || inLook) primaryIds.add(beatId(st, b));
        }
      }
    }
    if (h.dir && h.ph != null) {
      for (const st of allSteps) {
        for (const b of st.beats) {
          if (eff(st, b, 'dir', st.id) === h.dir && eff(st, b, 'ph', null) === h.ph) primaryIds.add(beatId(st, b));
        }
      }
    } else if (h.dir) {
      for (const st of allSteps) {
        for (const b of st.beats) {
          if (eff(st, b, 'dir', st.id) === h.dir) primaryIds.add(beatId(st, b));
        }
      }
    }
    if (h.pic) {
      for (const st of allSteps) {
        for (const b of st.beats) {
          if (b.props.pic && b.props.pic.value === h.pic) primaryIds.add(beatId(st, b));
        }
      }
    }
    if (h.data) {
      for (const st of allSteps) {
        for (const b of st.beats) {
          if (b.props.data && b.props.data.value === h.data) primaryIds.add(beatId(st, b));
        }
      }
    }
    if (h.emph) {
      for (const st of allSteps) {
        for (const b of st.beats) {
          if (eff(st, b, 'emph', st.id) === h.emph) primaryIds.add(beatId(st, b));
        }
      }
    }
    if (h.piece) {
      broadCodeEdit = true;
      if (h.stepId) broadChapters.add(h.stepId);
      else {
        // Guess chapter from scene-N.js
        const m = /^scene-?(\d+)/.exec(h.piece);
        if (m && chapters[Number(m[1]) - 1]) broadChapters.add(chapters[Number(m[1]) - 1].id);
      }
    }
  }

  if (broadCodeEdit) {
    for (const cid of broadChapters) {
      const st = allSteps.find((s) => s.id === cid);
      if (st) st.beats.forEach((b) => primaryIds.add(beatId(st, b)));
    }
    // If no specific chapter identified, take first beat of every chapter
    if (!primaryIds.size && chapters.length) {
      chapters[0].beats.slice(0, 3).forEach((b) => primaryIds.add(beatId(chapters[0], b)));
    }
  }

  // Sample first beat of OTHER chapters (up to 6) to verify untouched chapters stayed unchanged
  const touchedChapters = new Set([...primaryIds].map((id) => id.split('.')[0]));
  for (const ch of chapters) {
    if (!ch.beats.length || touchedChapters.has(ch.id)) continue;
    const firstId = beatId(ch, ch.beats[0]);
    if (!primaryIds.has(firstId) && sampleIds.size < 6) {
      sampleIds.add(firstId);
    }
  }

  const allIds = new Set([...primaryIds, ...sampleIds]);
  return { primaryIds, sampleIds, allIds };
}

function hexOfColor(c) {
  if (!c || typeof c.getHexString !== 'function') return null;
  return '#' + c.getHexString();
}

// Snapshot all meshes in the scene at the current beat.
function captureSceneSnapshot(scene, T) {
  if (!scene) return [];
  scene.updateMatrixWorld(true);
  const pos = new T.Vector3();
  const scl = new T.Vector3();
  const quat = new T.Quaternion();
  const box = new T.Box3();
  const size = new T.Vector3();
  const meshes = [];
  let idx = 0;

  scene.traverse((o) => {
    if (!o.isMesh) return;
    // Skip invisible click-target proxies and ungrouped helper boxes (pickList / hlBox)
    if (o.userData && o.userData.part) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mat && mat.visible === false) return;
    idx++;
    const grp = mat && mat.userData && mat.userData.grp ? mat.userData.grp : '(ungrouped)';
    if (grp === '(ungrouped)' && !o.visible) return;
    const op = mat ? (typeof mat.opacity === 'number' ? mat.opacity : 1) : 1;
    const vis = o.visible && (!mat || (mat.visible !== false && op > 0.004));
    o.matrixWorld.decompose(pos, quat, scl);
    let sx = 0, sy = 0, sz = 0;
    if (o.geometry) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox && !o.geometry.boundingBox.isEmpty()) {
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        box.getSize(size);
        sx = size.x; sy = size.y; sz = size.z;
      }
    }
    const color = mat ? hexOfColor(mat.color) : null;
    const emissive = mat && mat.emissive && mat.emissiveIntensity > 0.01 ? hexOfColor(mat.emissive) : null;
    meshes.push({
      idx,
      grp,
      vis,
      op: Math.round(op * 100) / 100,
      color,
      emissive,
      emissiveInt: mat && typeof mat.emissiveIntensity === 'number' ? Math.round(mat.emissiveIntensity * 100) / 100 : 0,
      px: Math.round(pos.x * 100) / 100,
      py: Math.round(pos.y * 100) / 100,
      pz: Math.round(pos.z * 100) / 100,
      sx: Math.round(sx * 100) / 100,
      sy: Math.round(sy * 100) / 100,
      sz: Math.round(sz * 100) / 100,
      instCount: o.isInstancedMesh ? o.count : 0
    });
  });
  return meshes;
}

// Run the page's scene in Node on selected beatIds, capturing camera, anchor, and mesh snapshots.
// lineMapper(scriptLine) -> { file, line } | null (maps edited ranges to work file and line!)
export function runSceneCapture(model, { beatIds = null, timeBudgetMs = 20000, lineMapper = null } = {}) {
  const problems = [];
  const warnings = [];
  const beats = new Map(); // beatId -> snapshot

  if (!model.abilities.canSceneCheck || !model.threeScript) {
    return { skipped: true, reason: 'page does not support Node scene check', problems, warnings, beats };
  }

  const runPieces = model.pieces.filter((p) => p.label !== 'engine/story.js');
  const head = '(function () {\n\'use strict\';\n';
  const pieceText = runPieces.map((p) => p.text).join('');
  const code = head + pieceText + '\nreturn __drive({ createLmScene, LV, LEVELS, DRAW: typeof DRAW !== "undefined" ? DRAW : {}, DATA: typeof DATA !== "undefined" ? DATA : {}, pen: typeof pen !== "undefined" ? pen : null });\n})()\n';
  const firstLine = head.split('\n').length;

  // Map a stack frame line inside page-check.js back to workFile:line (if edited) or piece:line
  const mainScriptStart = model.mainScript ? model.mainScript.bodyStart : 0;
  const pieceLines = runPieces.map((p) => ({
    label: p.label,
    pieceStartLineInMain: model.raw.slice(mainScriptStart, p.start).split('\n').length,
    lineCount: p.text.split('\n').length - 1
  }));

  const mapFrameLine = (vmLine) => {
    let at = firstLine;
    for (let i = 0; i < pieceLines.length; i++) {
      const pl = pieceLines[i];
      if (vmLine < at + pl.lineCount) {
        const localLine = vmLine - at + 1;
        if (lineMapper) {
          const mainLine = pl.pieceStartLineInMain + localLine - 1;
          const mapped = lineMapper(mainLine);
          if (mapped) return `${mapped.file}:${mapped.line}`;
        }
        return `${pl.label}:${localLine}`;
      }
      at += pl.lineCount;
    }
    return 'edited script';
  };

  const where = (e) => {
    const frames = [...String((e && e.stack) || '').matchAll(/page-check\.js:(\d+)(?::\d+)?/g)].map((m) => mapFrameLine(Number(m[1])));
    return frames.find((f) => !/^engine\//.test(f)) || frames[0] || 'unknown place';
  };
  const msg = (e) => String((e && e.message) || e).split('\n')[0].slice(0, 160);

  const sandbox = {
    console: { log: noop, warn: noop, error: noop, info: noop, debug: noop },
    performance: { now: () => Number(process.hrtime.bigint() / 1000n) / 1000 },
    requestAnimationFrame: noop, cancelAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    document: {
      createElement: element, createElementNS: (ns, tag) => element(tag), getElementById: () => null,
      addEventListener: noop, removeEventListener: noop, body: element('body'), documentElement: element('html'),
      querySelector: () => null, querySelectorAll: () => [], fonts: { ready: Promise.resolve() }
    },
    navigator: { userAgent: 'node', maxTouchPoints: 0 },
    location: { search: '', hash: '', pathname: '/', href: 'file:///page.html' },
    history: { replaceState: noop },
    devicePixelRatio: 1, innerWidth: VW, innerHeight: VH,
    addEventListener: noop, removeEventListener: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    getComputedStyle: () => ({ getPropertyValue: () => '' })
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  const ctx = vm.createContext(sandbox);

  try {
    vm.runInContext(model.threeScript.body, ctx, { filename: 'three.min.js', timeout: 10000 });
  } catch (e) {
    warnings.push('three.js failed to load in Node: ' + msg(e));
    return { skipped: true, reason: 'three.js failed to load', problems, warnings, beats };
  }

  const T0 = sandbox.THREE;
  const capturedScenes = [];
  const capturedCameras = [];

  // Wrap THREE.Scene and THREE.PerspectiveCamera to capture the real scene & camera on both lite and full pages!
  class WrappedScene extends T0.Scene {
    constructor(...a) { super(...a); capturedScenes.push(this); }
  }
  class WrappedPerspectiveCamera extends T0.PerspectiveCamera {
    constructor(...a) { super(...a); capturedCameras.push(this); }
  }

  const renderer = () => ({
    domElement: element('canvas'), setPixelRatio: noop, setSize: noop, setClearColor: noop, render: noop, dispose: noop, clear: noop,
    getPixelRatio: () => 1, getSize: (v) => v, setViewport: noop, setRenderTarget: noop, compile: noop,
    capabilities: { getMaxAnisotropy: () => 1, isWebGL2: true, maxTextureSize: 4096 },
    outputEncoding: 0, toneMapping: 0, toneMappingExposure: 1, info: { render: {}, memory: {} }, shadowMap: { enabled: false }
  });
  sandbox.THREE = Object.assign({}, T0, {
    Scene: WrappedScene,
    PerspectiveCamera: WrappedPerspectiveCamera,
    WebGLRenderer: function WebGLRenderer() { return renderer(); },
    PMREMGenerator: function PMREMGenerator() { return { fromScene: () => ({ texture: null }), compileEquirectangularShader: noop, dispose: noop }; }
  });

  const t0 = Date.now();
  let timedOutSoft = false;

  sandbox.__drive = (api) => {
    let g;
    try {
      g = api.createLmScene(element('canvas'), element('div'), noop);
    } catch (e) {
      problems.push('model does not build: ' + where(e) + ': ' + msg(e));
      return;
    }

    // Pick the real scene (not PMREM envScene): prefer g.lite.scene, else the scene with fog or most meshes with userData.grp
    let mainScene = (g.lite && g.lite.scene) || null;
    if (!mainScene && capturedScenes.length) {
      let bestScore = -1;
      for (const sc of capturedScenes) {
        let count = 0;
        sc.traverse((o) => { if (o.isMesh) count += (o.material && o.material.userData && o.material.userData.grp ? 5 : 1); });
        if (sc.fog) count += 100;
        if (count > bestScore) { bestScore = count; mainScene = sc; }
      }
    }
    const mainCam = capturedCameras[0] || null;

    // Check NaN geometry / positions right after build
    const fin = (v) => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
    if (mainScene) {
      let bad = 0;
      mainScene.traverse((o) => {
        if (!fin(o.position) || !fin(o.scale) || !fin(o.rotation)) bad++;
        if (o.geometry && o.geometry.attributes && o.geometry.attributes.position && o.geometry.attributes.position.count) {
          o.geometry.computeBoundingSphere();
          if (!Number.isFinite(o.geometry.boundingSphere.radius)) bad++;
        }
      });
      if (bad) problems.push(`${bad} part(s) have a NaN position, rotation, scale or geometry after build`);
    }

    const base = { replay: { n: 0 }, labelsOn: false, clip: null, autoRotate: false, calm: false, command: null, room: ROOM, dock: null };
    try {
      g.sync(Object.assign({}, base, { sel: null, spot: null, fly: { n: 1 }, focus: false }));
      g.prime();
      g.advance(1.5);
    } catch (e) {
      problems.push('intro error: ' + where(e) + ': ' + msg(e));
      return;
    }

    let fly = 1;
    const seen = new Set();
    const played = new Set();
    const once = (list, key, text) => { if (!seen.has(key)) { seen.add(key); list.push(text); } };

    // Collect unique beats across all levels (keyed by st.id + '.' + (b.k0 + 1))
    const queue = [];
    for (const L of api.LEVELS) {
      const lv = api.LV[L];
      for (const st of lv.CH.concat(lv.DP)) {
        for (const b of st.beats) {
          const id = `${st.id}.${b.k0 + 1}`;
          if (played.has(id)) continue;
          if (beatIds && !beatIds.has(id)) continue;
          played.add(id);
          queue.push({ st, b, id });
        }
      }
    }

    for (const { st, b, id } of queue) {
      if (Date.now() - t0 > timeBudgetMs) {
        timedOutSoft = true;
        break;
      }
      const view = b.view || st.view;
      const dir = b.dir || st.dir;
      const ph = b.ph != null ? b.ph : st.ph;
      const emph = b.emph || st.emph;

      try {
        g.sync(Object.assign({}, base, { sel: st.id, spot: id, place: st.place || null, pb: b.pb || 0, dir, ph, emph, view, fly: { n: ++fly }, focus: true }));
        g.prime();
      } catch (e) {
        once(problems, 'b' + id, `${id}: beat failed to start (${where(e)}): ${msg(e)}`);
        continue;
      }

      let t = 0;
      let failed = false;
      for (const at of [0.6, 2.5, 6]) {
        try {
          g.advance(at - t);
          t = at;
        } catch (e) {
          once(problems, 'b' + id, `${id}: at ${at} s (${where(e)}): ${msg(e)}`);
          failed = true;
          break;
        }
        const live = g.live();
        if (live && live.S) {
          for (const k of Object.keys(live.S)) {
            const v = live.S[k];
            if (typeof v === 'number' && !Number.isFinite(v)) {
              once(problems, 'nan' + k, `${id}: S.${k} is ${v} at ${at} s`);
            }
          }
        }
        if (b.pic && api.DRAW && api.DRAW[b.pic] && api.pen) {
          try { api.DRAW[b.pic](api.pen(ctx2d(element('canvas'))), live); }
          catch (e) { once(problems, 'p' + b.pic, `${id}: close-up DRAW.${b.pic} (${where(e)}): ${msg(e)}`); }
        }
        if (b.data && api.DATA && api.DATA[b.data]) {
          try {
            const rows = api.DATA[b.data](live);
            if (!Array.isArray(rows)) once(problems, 'd' + b.data, `${id}: DATA.${b.data} must return an array`);
          } catch (e) {
            once(problems, 'd' + b.data, `${id}: DATA.${b.data} (${where(e)}): ${msg(e)}`);
          }
        }
      }
      if (failed) continue;

      // Capture state at 6 s
      const anchorScreen = b.at ? g.screenOf(b.at, true) : null;
      const viewSize = g.viewSize ? g.viewSize(view) : null;
      const dock = b.side || (g.viewDock ? g.viewDock(view) : null);
      const box = g.spotBox ? g.spotBox() : null;
      const camPos = mainCam ? [
        Math.round(mainCam.position.x * 100) / 100,
        Math.round(mainCam.position.y * 100) / 100,
        Math.round(mainCam.position.z * 100) / 100
      ] : null;
      const meshes = captureSceneSnapshot(mainScene, T0);

      if (b.at && anchorScreen === null) {
        once(problems, 'a' + b.at, `${id}: anchor ${b.at} is never created when the scene runs`);
      }

      let anchorOffBoxPx = 0;
      if (anchorScreen && anchorScreen.vis && box) {
        const dx = anchorScreen.x < box.l ? box.l - anchorScreen.x : (anchorScreen.x > box.r ? anchorScreen.x - box.r : 0);
        const dy = anchorScreen.y < box.t ? box.t - anchorScreen.y : (anchorScreen.y > box.b ? anchorScreen.y - box.b : 0);
        anchorOffBoxPx = Math.round(Math.hypot(dx, dy));
      }

      beats.set(id, {
        id,
        view,
        viewSize,
        dock,
        at: b.at,
        anchor: anchorScreen ? { x: Math.round(anchorScreen.x), y: Math.round(anchorScreen.y), vis: !!anchorScreen.vis, offBoxPx: anchorOffBoxPx } : null,
        camPos,
        meshes
      });
    }
  };

  try {
    new vm.Script(code, { filename: 'page-check.js' }).runInContext(ctx, { timeout: Math.max(25000, timeBudgetMs + 5000) });
  } catch (e) {
    if (/timed out/i.test(msg(e))) problems.push('scene check timed out: a director or APPLY function loops without end');
    else problems.push(`script error (${where(e)}): ${msg(e)}`);
  }

  return {
    skipped: false,
    timedOutSoft,
    elapsedMs: Date.now() - t0,
    problems,
    warnings,
    beats
  };
}

// Compare two captures (before vs after) and produce plain-word picture report lines (Section 6 step 8).
export function diffSceneCaptures(beforeCap, afterCap, touched) {
  const lines = [];
  const primary = [...touched.primaryIds];
  const sampled = [...touched.sampleIds];

  const describeBeatDiff = (id) => {
    const a = beforeCap.beats.get(id);
    const b = afterCap.beats.get(id);
    if (!a && !b) return null;
    if (!a && b) return `${id}: newly played`;
    if (a && !b) return `${id}: not played after edit`;

    const parts = [];

    // 1. Camera frame change
    if (a.viewSize && b.viewSize && (Math.abs(a.viewSize[0] - b.viewSize[0]) > 0.01 || Math.abs(a.viewSize[1] - b.viewSize[1]) > 0.01)) {
      const ratio = ((a.viewSize[0] / Math.max(0.01, b.viewSize[0])) + (a.viewSize[1] / Math.max(0.01, b.viewSize[1]))) / 2;
      const scaleTxt = Math.abs(ratio - 1) > 0.03 ? ` (subject is ${ratio.toFixed(1)}x ${ratio > 1 ? 'larger' : 'smaller'})` : '';
      parts.push(`shows ${a.viewSize[0]} x ${a.viewSize[1]} -> ${b.viewSize[0]} x ${b.viewSize[1]}${scaleTxt}`);
    } else if (a.camPos && b.camPos) {
      const dist = Math.hypot(a.camPos[0] - b.camPos[0], a.camPos[1] - b.camPos[1], a.camPos[2] - b.camPos[2]);
      if (dist > 0.05) parts.push(`camera moved (${a.camPos.join(',')} -> ${b.camPos.join(',')})`);
    }

    // 2. Anchor screen position & visibility
    if (b.anchor) {
      if (!b.anchor.vis) {
        parts.push(`WARNING: note anchor ${b.at} is OFF SCREEN`);
      } else if (a.anchor && !a.anchor.vis) {
        parts.push(`note anchor ${b.at} is now on screen at (${b.anchor.x}, ${b.anchor.y})`);
      } else if (a.at !== b.at || a.dock !== b.dock) {
        parts.push(`note anchor ${b.at} at (${b.anchor.x}, ${b.anchor.y})${b.dock ? ' side ' + b.dock : ''}, on screen`);
      } else if (a.anchor && Math.hypot(a.anchor.x - b.anchor.x, a.anchor.y - b.anchor.y) > 8) {
        parts.push(`note anchor ${b.at} at (${b.anchor.x}, ${b.anchor.y}), on screen`);
      } else if (parts.length > 0) {
        parts.push(`the note's anchor is on screen${b.anchor.offBoxPx > 80 ? ` (${b.anchor.offBoxPx} px outside frame)` : ''}`);
      }
    }

    // 3. Mesh diffs by material group
    const groupOf = (list) => {
      const map = new Map();
      for (const m of list) {
        if (!map.has(m.grp)) map.set(m.grp, []);
        map.get(m.grp).push(m);
      }
      return map;
    };
    const gA = groupOf(a.meshes);
    const gB = groupOf(b.meshes);
    const allGroups = new Set([...gA.keys(), ...gB.keys()]);
    const meshNotes = [];

    for (const grp of allGroups) {
      const la = gA.get(grp) || [];
      const lb = gB.get(grp) || [];
      if (la.length !== lb.length) {
        const diff = lb.length - la.length;
        meshNotes.push(`${grp}: ${diff > 0 ? '+' + diff + ' mesh(es) added' : (-diff) + ' mesh(es) removed'}`);
        continue;
      }
      let moved = 0, resized = 0, shown = 0, hidden = 0;
      const recolored = new Set();
      for (let i = 0; i < la.length; i++) {
        const ma = la[i];
        const mb = lb[i];
        if (!ma.vis && mb.vis) shown++;
        else if (ma.vis && !mb.vis) hidden++;
        if (ma.color !== mb.color && mb.color) recolored.add(`${ma.color || '?'} -> ${mb.color}`);
        if (ma.emissive !== mb.emissive && (ma.emissive || mb.emissive)) recolored.add(`emissive ${ma.emissive || 'off'} -> ${mb.emissive || 'off'}`);
        if (Math.hypot(ma.px - mb.px, ma.py - mb.py, ma.pz - mb.pz) > 0.03) moved++;
        if (Math.hypot(ma.sx - mb.sx, ma.sy - mb.sy, ma.sz - mb.sz) > 0.03) resized++;
      }
      const gParts = [];
      if (recolored.size) gParts.push(`recoloured (${[...recolored].slice(0, 2).join(', ')})`);
      if (shown) gParts.push(`${shown} shown`);
      if (hidden) gParts.push(`${hidden} hidden`);
      if (moved) gParts.push(`${moved} moved`);
      if (resized) gParts.push(`${resized} resized`);
      if (gParts.length) meshNotes.push(`${grp}: ${gParts.join(', ')}`);
    }

    if (meshNotes.length) {
      parts.push(meshNotes.slice(0, 4).join('; ') + (meshNotes.length > 4 ? ` (+${meshNotes.length - 4} groups)` : ''));
    }

    if (!parts.length) return { id, changed: false, text: 'no visible difference at 6 s' };
    return { id, changed: true, text: parts.join('; ') };
  };

  let anyPrimaryChanged = false;
  for (const id of primary.slice(0, 8)) {
    const d = describeBeatDiff(id);
    if (!d) continue;
    if (d.changed) anyPrimaryChanged = true;
    lines.push(`  ${id.padEnd(14)} ${d.text}`);
  }
  if (primary.length > 8) {
    lines.push(`  … (${primary.length - 8} more touched beats checked)`);
  }

  // Summarize sampled beats of other chapters
  let sampledChanged = 0;
  let sampledPlayed = 0;
  for (const id of sampled) {
    if (!afterCap.beats.has(id)) continue;
    sampledPlayed++;
    const d = describeBeatDiff(id);
    if (d && d.changed) sampledChanged++;
  }
  if (sampledPlayed > 0) {
    lines.push(`  other          ${sampledPlayed} beats of other chapters sampled: ${sampledChanged === 0 ? 'unchanged' : sampledChanged + ' also changed'}`);
  }

  return { lines, anyPrimaryChanged };
}
