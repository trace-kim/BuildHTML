// guided-story-lite: the page's scene, run in Node with three.js and no browser or GPU (build.mjs calls it).
//
// The WebGL renderer, the environment-map generator and 2D canvases are stand-ins that draw nothing; the
// rest is the page's own code: the kit builds the model, every beat is played as the page plays it (its
// director, APPLY, the eased state, the camera's flight), and every close-up and value set is drawn. What
// throws is reported at its file and line; a note whose anchor is missing, or off the screen in its view,
// is named.
import vm from 'node:vm';

const VW = 1440;
const VH = 900;
// the room the story leaves for the subject at 1440 × 900 (the card on the left, the bars above and below)
const ROOM = { l: 430, t: 70, r: 1410, b: 840 };
const noop = () => {};

// a 2D context that draws nothing but answers what drawing code asks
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

export function runtimeCheck({ pieces, three, probe }) {
  const probed = [];
  const problems = [];
  const warnings = [];
  const info = { meshes: 0, finishes: 0, beats: 0 };

  // the script: the page's pieces in their order (without story.js), then a hand-over to the driver
  const head = '(function () {\n\'use strict\';\n';
  const code = head + pieces.map((p) => p[1]).join('') +
    'return __drive({ createLmScene, LV, LEVELS, DRAW, DATA, pen });\n})()\n';
  const firstLine = head.split('\n').length;
  const where = (e) => {
    // the first frame in a topic file, else the first frame at all
    const frames = [...String((e && e.stack) || '').matchAll(/page-check\.js:(\d+)(?::\d+)?/g)].map((m) => {
      let at = firstLine;
      const line = Number(m[1]);
      for (const [label, text] of pieces) {
        const n = text.split('\n').length - 1;
        if (line < at + n) return label + ':' + (line - at + 1);
        at += n;
      }
      return 'end of script';
    });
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
    vm.runInContext(three, ctx, { filename: 'three.min.js' });
  } catch (e) {
    warnings.push('three.js did not load in Node (' + msg(e) + '): the scene was not checked here; open the page in a browser');
    return { problems, warnings, info, probed };
  }
  // what needs WebGL: stand-ins that draw nothing
  const T0 = sandbox.THREE;
  const renderer = () => ({
    domElement: element('canvas'), setPixelRatio: noop, setSize: noop, setClearColor: noop, render: noop, dispose: noop, clear: noop,
    getPixelRatio: () => 1, getSize: (v) => v, setViewport: noop, setRenderTarget: noop, compile: noop,
    capabilities: { getMaxAnisotropy: () => 1, isWebGL2: true, maxTextureSize: 4096 },
    outputEncoding: 0, toneMapping: 0, toneMappingExposure: 1, info: { render: {}, memory: {} }, shadowMap: { enabled: false }
  });
  sandbox.THREE = Object.assign({}, T0, {
    WebGLRenderer: function WebGLRenderer() { return renderer(); },
    PMREMGenerator: function PMREMGenerator() { return { fromScene: () => ({ texture: null }), compileEquirectangularShader: noop, dispose: noop }; }
  });

  // the driver: runs inside the page's script, so a beat that never ends is stopped by the timeout
  sandbox.__drive = (api) => {
    let g;
    try {
      g = api.createLmScene(element('canvas'), element('div'), noop);
    } catch (e) {
      problems.push('the model does not build: ' + where(e) + ': ' + msg(e));
      return;
    }
    const lite = g.lite || {};
    if (lite.scene) lite.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible) info.meshes++; });
    // parts whose size or place is not a number: a value read before it exists (S or E outside DIRECT and
    // APPLY, a misspelt constant) makes a part that is silently missing from the picture
    const fin = (v) => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
    const nanParts = () => {
      let n = 0;
      if (lite.scene) lite.scene.traverse((o) => { if (!fin(o.position) || !fin(o.scale) || !fin(o.rotation)) n++; });
      return n;
    };
    if (lite.scene) {
      let bad = 0;
      lite.scene.traverse((o) => {
        if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position || !o.geometry.attributes.position.count) return;
        o.geometry.computeBoundingSphere();
        if (!Number.isFinite(o.geometry.boundingSphere.radius)) bad++;
      });
      bad += nanParts();
      if (bad) problems.push(bad + ' part' + (bad > 1 ? 's have' : ' has') + ' a size or position that is not a number, so ' + (bad > 1 ? 'they are' : 'it is') + ' missing from the picture: a value is read before it exists (S or E used outside DIRECT and APPLY functions, or a misspelt constant)');
    }
    // a material made with opacity 0 never shows: setK(mat, k) scales its own opacity, so 0 stays 0. Agents
    // pass 0 thinking it is the starting value of a glow that a beat fades in.
    const unseen = new Map();
    (lite.mats || []).forEach((m) => {
      if (!m.transparent || m.opacity > 0.001) return;
      const kind = m.isLineBasicMaterial ? 'lineMat' : (m.isMeshBasicMaterial ? 'glow' : 'solid');
      const key = kind + "('" + (m.userData.grp || '?') + "', …, 0)";
      unseen.set(key, (unseen.get(key) || 0) + 1);
    });
    const nUnseen = [...unseen.values()].reduce((x, y) => x + y, 0);
    if (nUnseen) problems.push(nUnseen + ' material' + (nUnseen > 1 ? 's are' : ' is') + ' made with opacity 0, so ' + (nUnseen > 1 ? 'they' : 'it') + ' can never show: ' + [...unseen].map(([k, n]) => k + (n > 1 ? ' ×' + n : '')).join(', ') + '. Give the full opacity (glow(grp, color, 0.9)) and fade it in the beat with setK(mat, E.x): k 0 hides it, 1 shows it');
    info.finishes = new Set((lite.finishes || []).map((k) => k.split('|')[1])).size;
    const base = { replay: { n: 0 }, labelsOn: false, clip: null, autoRotate: false, calm: false, command: null, room: ROOM, dock: null };
    try {
      g.sync(Object.assign({}, base, { sel: null, spot: null, fly: { n: 1 }, focus: false }));
      g.prime();
      g.advance(2);
    } catch (e) {
      problems.push('the intro (DIRECT.idle or an APPLY function): ' + where(e) + ': ' + msg(e));
      return;
    }
    let fly = 1;
    const seen = new Set();
    const once = (list, key, text) => { if (!seen.has(key)) { seen.add(key); list.push(text); } };
    api.LEVELS.forEach((L) => {
      const lv = api.LV[L];
      lv.CH.concat(lv.DP).forEach((st) => st.beats.forEach((b) => {
        const id = st.id + '.' + (b.k0 + 1);
        const view = b.view || st.view;
        const dir = b.dir || st.dir;
        const ph = b.ph != null ? b.ph : st.ph;
        const emph = b.emph || st.emph;
        info.beats++;
        try {
          g.sync(Object.assign({}, base, { sel: st.id, spot: id, place: st.place || null, pb: b.pb || 0, dir, ph, emph, view, fly: { n: ++fly }, focus: true }));
          g.prime();
        } catch (e) {
          once(problems, 'b' + id, id + ': the beat does not start (DIRECT.' + dir + ' phase \'' + ph + '\', or an APPLY function): ' + where(e) + ': ' + msg(e));
          return;
        }
        let t = 0;
        const row = [];
        for (const at of [0.6, 2.5, 6]) {
          try {
            g.advance(at - t);
            t = at;
          } catch (e) {
            once(problems, 'b' + id, id + ': at ' + at + ' s (DIRECT.' + dir + ' phase \'' + ph + '\', or an APPLY function): ' + where(e) + ': ' + msg(e));
            return;
          }
          const live = g.live();
          if (probe && probe.length) row.push(probe.map((k) => { const v = (lite.E || {})[k]; return k + '=' + (typeof v === 'number' ? v.toFixed(2) : v); }).join(' '));
          Object.keys(live.S).forEach((k) => {
            const v = live.S[k];
            if (typeof v === 'number' && !Number.isFinite(v)) once(problems, 'nan' + k, id + ': S.' + k + ' is ' + v + ' at ' + at + ' s (a director divides by zero or reads a value that does not exist)');
          });
          if (b.pic && api.DRAW[b.pic]) {
            try { api.DRAW[b.pic](api.pen(ctx2d(element('canvas'))), live); } catch (e) { once(problems, 'p' + b.pic, id + ': close-up DRAW.' + b.pic + ': ' + where(e) + ': ' + msg(e)); }
          }
          if (b.data && api.DATA[b.data]) {
            try {
              const rows = api.DATA[b.data](live);
              if (!Array.isArray(rows)) once(problems, 'd' + b.data, id + ': DATA.' + b.data + ' must return a list of [text, anchor, sides, class?]');
              else rows.forEach((r) => { if (Array.isArray(r) && g.screenOf(r[1], true) === null) once(problems, 'da' + r[1], id + ': DATA.' + b.data + ' pins "' + r[0] + '" to anchor ' + r[1] + ', which the scene never makes'); });
            } catch (e) { once(problems, 'd' + b.data, id + ': value set DATA.' + b.data + ': ' + where(e) + ': ' + msg(e)); }
          }
        }
        if (row.length) probed.push('  ' + id + ': ' + row.join('  |  '));
        const nb = nanParts();
        if (nb) once(problems, 'nanpos', id + ': after this beat ' + nb + ' part' + (nb > 1 ? 's have' : ' has') + ' a position, rotation or scale that is not a number (an APPLY function computes it from a value that does not exist)');
        // where the note will point, once the camera has arrived
        const s = g.screenOf(b.at, true);
        if (s === null) once(problems, 'a' + b.at, id + ': anchor ' + b.at + ' is never made when the scene runs (no anc(\'' + b.at + '\', …) is reached)');
        else if (!s.vis) once(warnings, 'v' + id, id + ': its note points at ' + b.at + ', which is off the screen in view ' + view + ' (or hidden at that moment): aim VIEWS.' + view + ' at the part, or move the anchor onto it');
        else {
          const box = g.spotBox && g.spotBox();
          if (box) {
            const dx = s.x < box.l ? box.l - s.x : (s.x > box.r ? s.x - box.r : 0);
            const dy = s.y < box.t ? box.t - s.y : (s.y > box.b ? s.y - box.b : 0);
            const d = Math.hypot(dx, dy);
            if (d > 60 + 0.25 * Math.max(box.r - box.l, box.b - box.t)) once(warnings, 'v' + id, id + ': anchor ' + b.at + ' lies ' + Math.round(d) + ' px outside what view ' + view + ' frames, so the note\'s leader is long: aim the view at the part (its target and size), or use the station\'s own view');
          }
        }
        (b.look || []).forEach((l) => { if (Array.isArray(l) && g.screenOf(l[1], true) === null) once(problems, 'a' + l[1], id + ': the name "' + l[0] + '" is pinned to anchor ' + l[1] + ', which the scene never makes'); });
      }));
    });
  };

  try {
    new vm.Script(code, { filename: 'page-check.js' }).runInContext(ctx, { timeout: 60000 });
  } catch (e) {
    if (/timed out/i.test(msg(e))) problems.push('the scene check ran for over a minute: a director, an APPLY function or the model\'s construction loops without end');
    else problems.push('the page\'s script stops before the scene is built: ' + where(e) + ': ' + msg(e));
  }
  return { problems, warnings, info, probed };
}
