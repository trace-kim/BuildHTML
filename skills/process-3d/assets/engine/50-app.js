/* P3D engine · 50-app · the page: stage list, explanation card, playback, camera control. Browser only. */
(function (root) {
  "use strict";
  if (typeof document === "undefined") return;
  var P3D = root.P3D, M = P3D.math, V = M.V, clamp = M.clamp;

  P3D._scriptErrors = [];
  root.addEventListener("error", function (e) {
    if (P3D._started) return;
    P3D._scriptErrors.push((e.filename ? String(e.filename).split("/").pop() + (e.lineno ? ":" + e.lineno : "") + " — " : "") + (e.message || "script error"));
  });

  var STR = {
    ko: {
      stages: "공정 목록", stage: "공정", notes: "공정 노트", help: "도움말", card: "해설", cardTitle: "공정 해설",
      replay: "다시 보기", pause: "일시정지", resume: "이어서 재생", nextCue: "다음 장면", nextStage: "다음 공정", restartAll: "처음 공정으로",
      playing: "재생 중", paused: "일시정지", cueDone: "장면 완료", stageDone: "공정 완료", allDone: "전체 공정 완료",
      guided: "공정 기본 시점", top: "위에서 보기", front: "정면 보기", right: "옆에서 보기", iso: "비스듬히 보기", custom: "사용자 시점",
      zoomIn: "확대", zoomOut: "축소", home: "시점 초기화 (R)", full: "전체 화면", labels: "이름표", close: "닫기",
      tipMouse: "드래그로 회전 · Shift + 드래그로 이동 · 휠로 확대·축소 · 더블클릭으로 부품 확대", tipTouch: "드래그로 회전 · 두 손가락으로 확대·이동",
      restart: "현재 공정 처음부터 재생", position: "재생 위치", speed: "재생 속도", structure: "적층 구조", structNote: "값은 실제 치수이고 막대 높이는 모식도입니다.",
      conditions: "공정 조건", transcript: "전체 해설 텍스트", sources: "출처", caveats: "단순화와 가정", about: "이 모형에 대하여", controls: "조작 방법",
      skipped: "현재 조건에서는 건너뛰는 공정입니다.", software: "WebGL을 사용할 수 없어 간이 렌더러로 표시합니다.", canvas: "3D 공정 모형. 드래그로 회전하고 휠로 확대합니다.",
      kRotate: "회전", kPan: "이동", kZoom: "확대·축소", kFocus: "부품 확대", kReset: "기본 시점", kPlay: "재생 · 일시정지 · 다음 장면",
      vRotate: "드래그 / 방향키", vPan: "Shift + 드래그 / 오른쪽 버튼 드래그", vZoom: "휠 / + −", vFocus: "부품 더블클릭", vReset: "R", vPlay: "스페이스바",
      errTitle: "장면을 불러오지 못했습니다", noNotes: "이 공정에는 기록된 노트가 없습니다.", scale: "축척"
    },
    en: {
      stages: "Stages", stage: "Stage", notes: "Stage notes", help: "Help", card: "Explain", cardTitle: "Explanation",
      replay: "Replay", pause: "Pause", resume: "Resume", nextCue: "Next scene", nextStage: "Next stage", restartAll: "Back to first stage",
      playing: "Playing", paused: "Paused", cueDone: "Scene complete", stageDone: "Stage complete", allDone: "All stages complete",
      guided: "Guided view", top: "Top view", front: "Front view", right: "Side view", iso: "Angled view", custom: "Custom view",
      zoomIn: "Zoom in", zoomOut: "Zoom out", home: "Reset view (R)", full: "Fullscreen", labels: "Labels", close: "Close",
      tipMouse: "Drag to rotate · Shift + drag to pan · Wheel to zoom · Double-click a part to zoom to it", tipTouch: "Drag to rotate · Two fingers to zoom and pan",
      restart: "Restart this stage", position: "Playback position", speed: "Playback speed", structure: "Layer structure", structNote: "Values are real dimensions; bar heights are schematic.",
      conditions: "Process conditions", transcript: "Full narration text", sources: "Sources", caveats: "Simplifications and assumptions", about: "About this model", controls: "Controls",
      skipped: "This stage is skipped under the current conditions.", software: "WebGL is unavailable; showing a simplified renderer.", canvas: "3D process model. Drag to rotate, wheel to zoom.",
      kRotate: "Rotate", kPan: "Pan", kZoom: "Zoom", kFocus: "Zoom to a part", kReset: "Guided view", kPlay: "Play · pause · next scene",
      vRotate: "Drag / arrow keys", vPan: "Shift + drag / right-button drag", vZoom: "Wheel / + −", vFocus: "Double-click the part", vReset: "R", vPlay: "Space",
      errTitle: "The scene could not be loaded", noNotes: "No notes were recorded for this stage.", scale: "Scale"
    }
  };
  var ICON = {
    play: '<path d="M7 4.5v15l12.5-7.5z"/>', pause: '<path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/>', next: '<path d="M5 12h13M12 6l6 6-6 6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.7.4-1.1 1-1.1 1.8M12 17h.01"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    target: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>', chev: '<path d="M6 9l6 6 6-6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>'
  };
  function ico(name, cls) { return '<svg class="p3-ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + ICON[name] + "</svg>"; }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  // text may carry a few inline tags (sub, sup, b, i, em, strong, br, code); everything else is shown literally
  function rich(s) { return esc(s).replace(/&lt;(\/?)(sub|sup|b|i|em|strong|code|small)&gt;/g, "<$1$2>").replace(/&lt;br\s*\/?&gt;/g, "<br>").replace(/\n/g, "<br>"); }
  // A cue figure is author-supplied SVG. Keep the drawing, drop anything that could run code.
  function cleanFigure(html) {
    var t = document.createElement("template");
    t.innerHTML = String(html);
    var bad = t.content.querySelectorAll("script,iframe,object,embed,foreignObject,link,meta,base,form,input,button");
    Array.prototype.forEach.call(bad, function (n) { n.remove(); });
    Array.prototype.forEach.call(t.content.querySelectorAll("*"), function (n) {
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        var v = String(a.value).replace(/\s+/g, "").toLowerCase();
        if (/^on/i.test(a.name) || ((a.name === "href" || a.name === "xlink:href" || a.name === "src") && v.indexOf("javascript:") === 0)) n.removeAttribute(a.name);
      });
    });
    return t.content;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function clock(s) { s = Math.max(0, s); return pad(Math.floor(s / 60)) + ":" + pad(Math.floor(s % 60)); }
  function $(id) { return document.getElementById(id); }

  function fatal(rootEl, title, lines) {
    document.title = "P3D ERROR · " + document.title;
    rootEl.innerHTML = '<div class="p3-fatal"><h1>' + esc(title) + "</h1><ol>" + lines.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ol></div>";
  }

  P3D.start = function () {
    P3D._started = true;
    var rootEl = $("p3d-root"), spec = P3D._spec;
    var world0 = spec.world || {}, L = STR[world0.lang === "ko" ? "ko" : "en"];
    if (world0.strings && typeof world0.strings === "object") { var Lx = {}; for (var k0 in L) Lx[k0] = world0.strings[k0] != null ? String(world0.strings[k0]) : L[k0]; L = Lx; }
    var scene = P3D.compile(spec);
    var errs = scene.issues.filter(function (x) { return x.level === "error"; });
    root.P3D_STATUS = { ok: scene.ok && !P3D._scriptErrors.length, errors: P3D._scriptErrors.concat(errs.map(function (e) { return e.where + ": " + e.msg + (e.hint ? " " + e.hint : ""); })) };
    if (!root.P3D_STATUS.ok) {
      fatal(rootEl, L.errTitle, P3D._scriptErrors.map(function (e) { return "<code>" + esc(e) + "</code>"; }).concat(errs.map(function (e) {
        return "<code>" + esc(e.where) + "</code> — " + esc(e.msg) + (e.hint ? "<small>" + esc(e.hint) + "</small>" : "");
      })));
      if (root.console) root.P3D_STATUS.errors.forEach(function (e) { console.error("[P3D] " + e); });
      return;
    }
    var world = scene.world;
    if (world.theme === "light") document.documentElement.setAttribute("data-theme", "light");
    var light = world.theme === "light";
    var theme = light
      ? { bg: [0.905, 0.925, 0.935], bgGlow: [0.985, 0.99, 0.992], edge: [0.1, 0.12, 0.14], edgeDark: [0.1, 0.12, 0.14], edgeMix: 0.55, edgeAlpha: 0.5, grid: [0.25, 0.3, 0.34], gridAlpha: 0.1, section: [0.8, 0.42, 0.18] }
      : { bg: [0.066, 0.08, 0.09], bgGlow: [0.135, 0.165, 0.185], edge: [1, 1, 1], edgeDark: [0.05, 0.07, 0.09], edgeMix: 0.34, edgeAlpha: 0.5, grid: [0.62, 0.74, 0.8], gridAlpha: 0.075, section: [1, 0.7, 0.48] };

    // ------------------------------------------------------------ DOM
    rootEl.innerHTML = [
      '<header class="p3-top"><div class="p3-brand"><svg class="p3-mark" viewBox="0 0 34 36" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"><path d="M17 3 31 10.3 17 17.6 3 10.3Z" fill="currentColor" fill-opacity=".16"/><path d="m3 16.5 14 7.3 14-7.3M3 22.7 17 30l14-7.3"/></g></svg>',
      '<span class="p3-title"></span><span class="p3-sep"></span><span class="p3-sub"></span></div>',
      '<button class="p3-btn" id="p3-help">' + ico("help") + '<span class="wide">' + esc(L.help) + "</span></button></header>",
      '<div class="p3-layout"><button class="p3-shade" tabindex="-1" aria-label="' + esc(L.close) + '"></button>',
      '<aside class="p3-side" id="p3-side" aria-label="' + esc(L.stages) + '"><div class="p3-side-head"><h2>' + esc(L.stages) + '</h2><span class="p3-count"></span><button class="p3-side-close" aria-label="' + esc(L.close) + '">' + ico("x") + "</button></div>",
      '<nav id="p3-stages"></nav></aside>',
      '<main class="p3-main"><button class="p3-open-nav" aria-expanded="false" aria-controls="p3-side">' + ico("menu") + esc(L.stages) + "</button>",
      '<div class="p3-intro"><div><div class="p3-eyebrow"><span id="p3-idx"></span><span class="slash">/</span><span id="p3-group"></span></div><h1 id="p3-h1"></h1><p id="p3-sum"></p></div>',
      '<button class="p3-btn outline" id="p3-notes">' + ico("book") + '<span class="wide">' + esc(L.notes) + "</span></button></div>",
      '<section class="p3-viewer" id="p3-viewer"><div class="p3-stagebox" id="p3-box">',
      '<canvas id="p3-canvas" tabindex="0" aria-label="' + esc(L.canvas) + '"></canvas>',
      '<svg id="p3-svg" aria-hidden="true"><g id="p3-label-lines"></g><path id="p3-leader" d=""/><circle id="p3-dot" r="3.5" cx="-20" cy="-20"/></svg><div id="p3-labels"></div>',
      '<div class="p3-bar"><div class="p3-bar-left"><span class="p3-chip" id="p3-scale"></span></div><div class="p3-bar-right">',
      '<button class="p3-vf" id="p3-card-toggle" aria-pressed="true" aria-controls="p3-card">' + ico("book") + esc(L.card) + "</button>",
      '<label class="p3-vf">' + ico("eye") + '<select id="p3-view" aria-label="' + esc(L.guided) + '"><option value="guided">' + esc(L.guided) + '</option><option value="iso">' + esc(L.iso) + '</option><option value="top">' + esc(L.top) + '</option><option value="front">' + esc(L.front) + '</option><option value="right">' + esc(L.right) + '</option><option value="custom" hidden>' + esc(L.custom) + "</option></select></label>",
      '<button class="p3-vf icon" id="p3-full" aria-label="' + esc(L.full) + '" title="' + esc(L.full) + '">' + ico("full") + "</button></div></div>",
      '<aside class="p3-struct" id="p3-struct" hidden><button class="p3-struct-head" aria-expanded="true">' + '<span style="display:inline-flex;gap:6px;align-items:center">' + ico("layers") + '<span id="p3-struct-title"></span></span>' + ico("chev", "chev") + '</button><div class="p3-struct-body"><div id="p3-layers"></div><p class="p3-struct-note">' + esc(L.structNote) + "</p></div></aside>",
      '<div class="p3-tools"><button id="p3-zin" aria-label="' + esc(L.zoomIn) + '" title="' + esc(L.zoomIn) + ' (+)">' + ico("plus") + '</button><button id="p3-zout" aria-label="' + esc(L.zoomOut) + '" title="' + esc(L.zoomOut) + ' (−)">' + ico("minus") + '</button><button id="p3-home" aria-label="' + esc(L.home) + '" title="' + esc(L.home) + '">' + ico("target") + "</button></div>",
      '<div class="p3-foot"><span class="p3-tipbar"><span class="mouse">' + esc(L.tipMouse) + '</span><span class="touch">' + esc(L.tipTouch) + '</span></span><span class="p3-foot-right"><span class="p3-status" id="p3-status"><i></i><span></span></span>',
      '<button class="p3-vf" id="p3-labels-toggle" aria-pressed="false">' + ico("tag") + esc(L.labels) + "</button></span></div>",
      '<aside class="p3-card" id="p3-card" aria-label="' + esc(L.cardTitle) + '"><div class="p3-card-top"><span class="kick">' + esc(L.cardTitle) + '</span><span id="p3-cue-count"></span><span id="p3-cue-state" role="status"></span><button id="p3-card-close" aria-label="' + esc(L.close) + '">' + ico("x") + "</button></div>",
      '<div class="p3-card-body" aria-live="polite" aria-atomic="true"><h3 id="p3-cue-title"></h3><div id="p3-figure"></div><p id="p3-cue-text"></p><div id="p3-readouts"></div></div>',
      '<div class="p3-cue-nav" id="p3-cue-nav" role="group"></div><div class="p3-card-actions"><button id="p3-replay">' + ico("replay") + esc(L.replay) + '</button><button id="p3-next"></button></div></aside>',
      '<div class="p3-hover" id="p3-hover" hidden></div><div class="p3-banner" id="p3-banner" hidden></div></div>',
      '<div class="p3-transport"><button class="p3-play" id="p3-play"></button><button class="p3-icon" id="p3-restart" aria-label="' + esc(L.restart) + '" title="' + esc(L.restart) + '">' + ico("replay") + "</button>",
      '<div class="p3-range"><div class="p3-ticks" id="p3-ticks"></div><input type="range" id="p3-time" min="0" max="1000" step="1" value="0" aria-label="' + esc(L.position) + '"></div>',
      '<span class="p3-clock"><span id="p3-elapsed">00:00</span> / <span id="p3-total">00:00</span></span>',
      '<label class="p3-rate"><select id="p3-speed" aria-label="' + esc(L.speed) + '"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label></div></section>',
      '<section class="p3-options" id="p3-options" hidden aria-label="' + esc(L.conditions) + '"></section>',
      '<details class="p3-transcript"><summary>' + esc(L.transcript) + '</summary><div id="p3-transcript"></div></details></main></div>',
      '<dialog class="p3-dialog" id="p3-dialog"><div class="p3-dialog-head"><h2></h2><button aria-label="' + esc(L.close) + '">' + ico("x") + '</button></div><div class="p3-dialog-body"></div></dialog>'
    ].join("");
    rootEl.querySelector(".p3-title").textContent = world.title || "";
    rootEl.querySelector(".p3-sub").textContent = world.subtitle || "";
    $("p3-scale").textContent = world.scaleNote || "";
    if (world.scaleNote) $("p3-scale").title = world.scaleNote;

    var box = $("p3-box"), viewer = $("p3-viewer"), card = $("p3-card"), transport = rootEl.querySelector(".p3-transport");
    var renderer = new P3D.Renderer($("p3-canvas"), theme), canvas = renderer.canvas;
    if (renderer.mode === "none") { fatal(rootEl, L.errTitle, ["This browser provides neither WebGL nor a 2D canvas."]); return; }
    if (renderer.mode === "software") { var bn = $("p3-banner"); bn.textContent = L.software; bn.hidden = false; setTimeout(function () { bn.hidden = true; }, 7000); }
    root.P3D_STATUS.renderer = renderer.mode;

    var reduce = root.matchMedia ? root.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    var S = { si: scene.activeStages[0], ci: 0, t: 0, playing: !reduce.matches, speed: 1, status: "playing", manual: null, blend: null, fade: null, pose: null, last: null, dirty: true, showCard: true, allLabels: false, narrow: false, opts: Object.assign({}, scene.options), visited: {} };
    if (!S.playing) S.status = "paused";

    // ------------------------------------------------------------ helpers
    function stage() { return scene.stages[S.si]; }
    function cue() { return stage().cues[S.ci]; }
    function nextStageIdx() { var a = scene.activeStages, k = a.indexOf(S.si); return k >= 0 && k + 1 < a.length ? a[k + 1] : -1; }
    function now() { return performance.now(); }
    function viewInfo() {
      var W = box.clientWidth || 1, H = box.clientHeight || 1;
      var free = [14 / W, 48 / H, 1 - 54 / W, 1 - 44 / H];
      if (S.showCard && !S.narrow && !card.hidden) {
        var cw = card.offsetWidth + 26;
        if (card.classList.contains("right")) free[2] = Math.min(free[2], 1 - (cw + 44) / W); else free[0] = Math.max(free[0], cw / W);
      }
      if (free[2] - free[0] < 0.25) { free[0] = 0.05; free[2] = 0.95; }
      if (free[3] - free[1] < 0.25) { free[1] = 0.05; free[3] = 0.95; }
      return { aspect: W / H, free: free, W: W, H: H };
    }
    function niceStep(x) { var p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
    var gridStep = niceStep(scene.radius / 7), gridOpts = { showGrid: world.floor !== false, gridStep: gridStep, gridExtent: gridStep * 14, floorY: scene.bounds.min[1] - scene.radius * 0.0015 };

    // ------------------------------------------------------------ static UI
    function buildStages() {
      var html = "", groups = [], by = {};
      scene.stages.forEach(function (st) { var g = st.group || ""; if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(st); });
      var no = 0;
      groups.forEach(function (g) {
        html += '<section class="p3-group">' + (g ? "<h3>" + esc(g) + "</h3>" : "");
        by[g].forEach(function (st) {
          no++;
          var off = !st.active || !st.cues.length;
          html += '<button class="p3-stage" data-si="' + st.idx + '"' + (off ? ' disabled title="' + esc(st.skipNote || L.skipped) + '"' : "") + '><span class="p3-dot"></span><span>' + esc(st.title) + '</span><span class="p3-no">' + pad(no) + "</span></button>";
          st.no = no;
        });
        html += "</section>";
      });
      $("p3-stages").innerHTML = html;
      rootEl.querySelector(".p3-count").textContent = String(scene.stages.length);
    }
    function markStages() {
      Array.prototype.forEach.call($("p3-stages").querySelectorAll(".p3-stage"), function (b) {
        var si = +b.getAttribute("data-si");
        b.classList.toggle("current", si === S.si);
        b.classList.toggle("done", !!S.visited[scene.stages[si].id] && si !== S.si);
        if (si === S.si) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
    }
    function buildStageInfo() {
      var st = stage();
      $("p3-idx").textContent = L.stage + " " + pad(st.no);
      $("p3-group").textContent = st.group || world.title || "";
      $("p3-h1").textContent = st.title;
      $("p3-sum").innerHTML = rich(st.summary);
      $("p3-total").textContent = clock(st.dur);
      $("p3-time").max = String(Math.round(st.dur * 1000));
      $("p3-ticks").innerHTML = st.cues.slice(1).map(function (c) { return '<i style="left:' + ((c.start / st.dur) * 100).toFixed(2) + '%"></i>'; }).join("");
      $("p3-cue-nav").innerHTML = st.cues.map(function (c, i) { return '<button data-ci="' + i + '" aria-label="' + esc(c.title) + '" title="' + esc(c.title) + '"><i></i></button>'; }).join("");
      $("p3-cue-nav").style.display = st.cues.length > 1 ? "" : "none";
      markStages();
      buildCue();
    }
    var labelPool = [], lineG = $("p3-label-lines");
    function buildCue() {
      var c = cue(), st = stage();
      $("p3-cue-count").textContent = S.ci + 1 + " / " + st.cues.length;
      $("p3-cue-title").innerHTML = rich(c.title);
      $("p3-cue-text").innerHTML = rich(c.text);
      $("p3-figure").textContent = "";
      if (c.figure) $("p3-figure").appendChild(cleanFigure(c.figure));
      $("p3-readouts").innerHTML = c.readouts.map(function (r, i) { return '<div class="p3-readout' + (r.textValue != null ? " txt" : "") + '"><small>' + esc(r.label) + '</small><b><span data-ro="' + i + '" style="font-size:inherit;color:inherit;margin:0">' + esc(r.textValue != null ? r.textValue : "") + "</span>" + (r.unit ? "<span>" + esc(r.unit) + "</span>" : "") + "</b></div>"; }).join("");
      card.classList.toggle("right", c.popup === "right");
      $("p3-status").lastChild.textContent = c.title;
      sticky = {};
      S.dirty = true;
    }
    function syncControls() {
      var st = stage(), lastCue = S.ci === st.cues.length - 1, nx = nextStageIdx(), b = $("p3-next"), stateEl = $("p3-cue-state");
      var label, cls = "", icon;
      if (S.status === "playing") { label = L.pause; icon = "pause"; }
      else if (S.status === "paused") { label = L.resume; icon = "play"; }
      else if (S.status === "scene-end") { label = L.nextCue; icon = "next"; cls = "go"; }
      else if (nx >= 0) { label = L.nextStage; icon = "next"; cls = "stage"; }
      else { label = L.restartAll; icon = "replay"; }
      b.className = cls;
      b.innerHTML = ico(icon) + esc(label);
      var done = S.status === "scene-end" || S.status === "stage-end";
      stateEl.className = done ? "done" : "";
      stateEl.innerHTML = (done ? ico("check") : "") + esc(S.status === "playing" ? L.playing : S.status === "paused" ? L.paused : S.status === "scene-end" ? L.cueDone : nx >= 0 ? L.stageDone : L.allDone);
      $("p3-status").classList.toggle("done", done && lastCue);
      var pb = $("p3-play");
      pb.innerHTML = ico(S.playing ? "pause" : "play");
      pb.setAttribute("aria-label", label); pb.title = label;
    }
    function buildOptions() {
      var el = $("p3-options");
      if (!scene.optionDefs.length) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = scene.optionDefs.map(function (o) {
        return '<div class="p3-opt"><h3>' + esc(o.label) + "</h3>" + (o.help ? "<p>" + esc(o.help) + "</p>" : "") + '<div class="p3-seg" role="group" aria-label="' + esc(o.label) + '">' +
          o.choices.map(function (c) { return '<button data-opt="' + esc(o.id) + '" data-val="' + esc(c.id) + '" aria-pressed="' + (S.opts[o.id] === c.id) + '">' + esc(c.label || c.id) + "</button>"; }).join("") + "</div></div>";
      }).join("");
    }
    function buildStructure() {
      var el = $("p3-struct");
      if (!scene.structure || !scene.structure.layers.length) { el.hidden = true; return; }
      el.hidden = false;
      $("p3-struct-title").textContent = scene.structure.title || L.structure;
    }
    function sourceList(list) {
      return "<ul>" + list.map(function (s) {
        if (typeof s === "string") return "<li>" + rich(s) + "</li>";
        var label = esc(s.label || s.title || s.url || s.path || ""), href = s.url || "";
        return "<li>" + (href && /^https?:/i.test(href) ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>" : label) + (s.path ? " <code>" + esc(s.path) + "</code>" : "") + (s.note ? " — " + rich(s.note) : "") + "</li>";
      }).join("") + "</ul>";
    }
    function notesHtml(st) {
      var h = "", n = st.notes;
      if (typeof n === "string" && n) h += "<p>" + rich(n) + "</p>";
      else if (Array.isArray(n)) n.forEach(function (x) { h += typeof x === "string" ? "<p>" + rich(x) + "</p>" : (x.heading ? "<h3>" + esc(x.heading) + "</h3>" : "") + "<p>" + rich(x.text || "") + "</p>"; });
      if (st.caveats && st.caveats.length) h += "<h3>" + esc(L.caveats) + "</h3>" + sourceList(st.caveats);
      if (st.sources && st.sources.length) h += "<h3>" + esc(L.sources) + "</h3>" + sourceList(st.sources);
      return h;
    }
    function buildTranscript() {
      var h = "";
      scene.stages.forEach(function (st) {
        if (!st.cues.length) return;
        h += "<h3>" + pad(st.no) + " · " + esc(st.title) + "</h3>" + (st.summary ? "<p>" + rich(st.summary) + "</p>" : "");
        st.cues.forEach(function (c) { h += "<h4>" + rich(c.title) + "</h4><p>" + rich(c.text) + "</p>"; });
        h += notesHtml(st);
      });
      $("p3-transcript").innerHTML = h;
    }
    var dlg = $("p3-dialog");
    function openDialog(title, html) {
      dlg.querySelector("h2").textContent = title;
      dlg.querySelector(".p3-dialog-body").innerHTML = html;
      S.resume = S.playing; if (S.playing) pause();
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    }
    dlg.addEventListener("close", function () { if (S.resume) play(); });
    dlg.querySelector("button").addEventListener("click", function () { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg && dlg.close) dlg.close(); });

    // ------------------------------------------------------------ playback
    function setStatus(s) { S.status = s; S.playing = s === "playing"; syncControls(); S.dirty = true; }
    function smooth(ms) { if (S.pose && !reduce.matches) S.blend = { from: S.pose, t0: now(), dur: ms }; }
    function guided() { S.manual = null; $("p3-view").value = "guided"; }
    function play() {
      if (S.status === "scene-end") return startCue(S.ci + 1, false);
      if (S.status === "stage-end") { var nx = nextStageIdx(); return gotoStage(nx >= 0 ? nx : scene.activeStages[0], true); }
      setStatus("playing");
    }
    function pause() { if (S.status === "playing") setStatus("paused"); }
    function primary() { if (S.status === "playing") pause(); else play(); }
    function startCue(i, jump) {
      var st = stage();
      i = clamp(i, 0, st.cues.length - 1);
      if (S.manual || jump) smooth(600);
      guided();
      S.ci = i; S.t = st.cues[i].start;
      buildCue();
      setStatus("playing");
    }
    function seek(t) {
      var st = stage();
      S.t = clamp(t, 0, st.dur);
      var ci = P3D.cueAt(st, S.t);
      if (ci !== S.ci) { S.ci = ci; buildCue(); }
      if (S.t >= st.cues[S.ci].end - 1e-6) setStatus(S.ci === st.cues.length - 1 ? "stage-end" : "scene-end");
      else setStatus(S.playing ? "playing" : "paused");
    }
    function gotoStage(si, autoplay) {
      if (si < 0 || !scene.stages[si] || !scene.stages[si].active) return;
      var prev = stage();
      S.visited[prev.id] = true;
      if (si !== S.si && !reduce.matches) S.fade = { from: prev.id, t0: now(), dur: 900 };
      smooth(1100);
      guided();
      S.si = si; S.ci = 0; S.t = 0;
      buildStageInfo();
      setStatus(autoplay && !reduce.matches ? "playing" : "paused");
      closeNav();
    }
    function advance(dt) {
      var c = cue();
      S.t += dt;
      if (S.t >= c.end) {
        S.t = c.end;
        if (S.ci === stage().cues.length - 1) S.visited[stage().id] = true;
        setStatus(S.ci === stage().cues.length - 1 ? "stage-end" : "scene-end");
        markStages();
      }
    }

    // ------------------------------------------------------------ camera control
    function enterManual() {
      if (!S.manual && S.pose) { S.manual = { t: S.pose.t.slice(), yaw: S.pose.yaw, pitch: S.pose.pitch, dist: S.pose.dist }; S.blend = null; $("p3-view").value = "custom"; }
      return S.manual;
    }
    function unitsPerPixel(pose) { return (2 * pose.dist * Math.tan((P3D.FOV * M.DEG) / 2)) / (box.clientHeight || 1); }
    function orbit(dx, dy) {
      var p = enterManual(); if (!p) return;
      p.yaw -= dx * 0.38; p.pitch = clamp(p.pitch + dy * 0.38, -88, 88);
      S.dirty = true;
    }
    function pan(dx, dy) {
      var p = enterManual(); if (!p) return;
      var bs = P3D.camBasis(p.yaw, p.pitch), u = unitsPerPixel(p);
      p.t = V.add(p.t, V.add(V.mul(bs.right, -dx * u), V.mul(bs.up, dy * u)));
      S.dirty = true;
    }
    function zoomBy(f, sx, sy) {
      var p = enterManual(); if (!p) return;
      var v = S.last ? S.last.view : viewInfo(), u0 = unitsPerPixel(p);
      var nd = clamp(p.dist * f, scene.radius * 0.0015, scene.radius * 14);
      if (sx != null) {
        // keep the point under the pointer where it is
        var cx = ((v.free[0] + v.free[2]) / 2) * v.W, cy = ((v.free[1] + v.free[3]) / 2) * v.H;
        var bs = P3D.camBasis(p.yaw, p.pitch), k = u0 * (1 - nd / p.dist);
        p.t = V.add(p.t, V.add(V.mul(bs.right, (sx - cx) * k), V.mul(bs.up, -(sy - cy) * k)));
      }
      p.dist = nd;
      S.dirty = true;
    }
    function resetCamera() { if (S.manual) { smooth(550); guided(); S.dirty = true; } }
    function focusBox(b, yaw, pitch) {
      var v = viewInfo(), pose = P3D.fitPose(b, yaw, pitch, 1, v, scene.radius * 0.004);
      smooth(650);
      S.manual = pose; $("p3-view").value = "custom"; S.dirty = true;
    }
    function presetView(name) {
      if (name === "guided") return resetCamera();
      if (name === "custom" || !S.last) return;
      var sh = cue().shots[cue().shots.length - 1], b = P3D.emptyBox(), vw = P3D.VIEWS[name];
      sh.focus.forEach(function (i) { P3D.worldBox(scene, S.last.D, i, true, b); });
      if (b.min[0] === Infinity) b = scene.bounds;
      focusBox(b, vw[0], vw[1]);
      $("p3-view").value = name;
    }
    function labelledAncestor(i) {
      var nd = scene.nodes[i];
      while (nd && !nd.label && nd.parent >= 0) nd = scene.nodes[nd.parent];
      return nd && nd.label ? nd : null;
    }
    function localXY(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

    var pointers = new Map(), pinch = null, moved = 0;
    canvas.addEventListener("pointerdown", function (e) {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.classList.add("dragging");
      moved = 0; pinch = null; hideHover();
    });
    canvas.addEventListener("pointermove", function (e) {
      var p = pointers.get(e.pointerId);
      if (!p) { hoverAt(e); return; }
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pointers.size >= 2) {
        var pts = Array.from(pointers.values()), d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
        if (pinch) {
          var r = canvas.getBoundingClientRect();
          if (d > 0 && pinch.d > 0) zoomBy(pinch.d / d, cx - r.left, cy - r.top);
          pan(cx - pinch.cx, cy - pinch.cy);
        }
        pinch = { d: d, cx: cx, cy: cy };
        return;
      }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 3) return;
      if (e.shiftKey || e.buttons & 2 || e.buttons & 4) pan(dx, dy); else orbit(dx, dy);
    });
    function release(e) { pointers.delete(e.pointerId); pinch = null; if (!pointers.size) canvas.classList.remove("dragging"); }
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", hideHover);
    canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      var p = localXY(e), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomBy(Math.exp(clamp(dy, -240, 240) * 0.0014), p.x, p.y);
    }, { passive: false });
    canvas.addEventListener("dblclick", function (e) {
      if (!S.last) return;
      var p = localXY(e), hit = P3D.pick(scene, S.last.list, S.last.cam, p.x, p.y, S.last.view.W, S.last.view.H);
      if (!hit) return resetCamera();
      var nd = labelledAncestor(hit.node) || scene.nodes[hit.node];
      focusBox(P3D.worldBox(scene, S.last.D, nd.idx, true), S.pose.yaw, S.pose.pitch);
    });
    canvas.addEventListener("keydown", function (e) {
      var k = e.key, used = true;
      if (k === "ArrowLeft") e.shiftKey ? pan(40, 0) : orbit(22, 0);
      else if (k === "ArrowRight") e.shiftKey ? pan(-40, 0) : orbit(-22, 0);
      else if (k === "ArrowUp") e.shiftKey ? pan(0, 40) : orbit(0, 16);
      else if (k === "ArrowDown") e.shiftKey ? pan(0, -40) : orbit(0, -16);
      else if (k === "+" || k === "=") zoomBy(0.8);
      else if (k === "-" || k === "_") zoomBy(1.25);
      else used = false;
      if (used) e.preventDefault();
    });
    var hoverEl = $("p3-hover"), hoverPending = null;
    function hideHover() { hoverEl.hidden = true; hoverPending = null; }
    function hoverAt(e) {
      if (e.pointerType === "touch") return;
      hoverPending = localXY(e);
    }
    function doHover() {
      var p = hoverPending;
      hoverPending = null;
      if (!p || !S.last) return;
      var hit = P3D.pick(scene, S.last.list, S.last.cam, p.x, p.y, S.last.view.W, S.last.view.H), nd = hit && labelledAncestor(hit.node);
      if (!nd) { hoverEl.hidden = true; return; }
      hoverEl.innerHTML = "<b>" + rich(nd.label) + "</b>" + (nd.info ? "<span>" + rich(nd.info) + "</span>" : "");
      hoverEl.hidden = false;
      var w = hoverEl.offsetWidth, h = hoverEl.offsetHeight;
      hoverEl.style.transform = "translate(" + Math.round(clamp(p.x + 14, 4, box.clientWidth - w - 4)) + "px," + Math.round(clamp(p.y + 16, 4, box.clientHeight - h - 4)) + "px)";
    }

    // ------------------------------------------------------------ overlay (leader, labels, readouts, structure)
    function labelEl(i) {
      while (labelPool.length <= i) {
        var d = document.createElement("div"); d.className = "p3-label";
        var ln = document.createElementNS("http://www.w3.org/2000/svg", "line"); ln.setAttribute("class", "p3-label-line");
        var dt = document.createElementNS("http://www.w3.org/2000/svg", "circle"); dt.setAttribute("class", "p3-label-dot"); dt.setAttribute("r", "2.6");
        $("p3-labels").appendChild(d); lineG.appendChild(ln); lineG.appendChild(dt);
        labelPool.push({ el: d, line: ln, dot: dt, text: null, w: 0 });
      }
      return labelPool[i];
    }
    // A label or leader should touch a spot the viewer can actually see. Pick a point on the part's
    // surface that is on screen and not hidden, then stay on it (it moves with the part) until it is lost.
    var sticky = {};
    // panels that float over the model: labels and anchor points keep out of them
    function uiRects() {
      var out = [], st = $("p3-struct"), tl = rootEl.querySelector(".p3-tools");
      function add(el, padX, padY) { if (el && !el.hidden && el.offsetWidth) out.push({ x: el.offsetLeft - padX, y: el.offsetTop - padY, w: el.offsetWidth + 2 * padX, h: el.offsetHeight + 2 * padY }); }
      add(st, 6, 6);
      if (tl) out.push({ x: box.clientWidth - 52, y: box.clientHeight / 2 - 56, w: 52, h: 112 });
      if (S.showCard && !S.narrow) add(card, 6, 6);
      return out;
    }
    function inRects(rs, x, y) { for (var i = 0; i < rs.length; i++) if (x > rs[i].x && x < rs[i].x + rs[i].w && y > rs[i].y && y < rs[i].y + rs[i].h) return true; return false; }
    function surfacePoint(key, node, D, cam, list, view, tNow, rects) {
      var s = sticky[key] || (sticky[key] = { leaf: -1, k: 0, t: -1e9 });
      var nd = scene.nodes[node];
      if (nd.kind !== "solid" && nd.kind !== "group") return P3D.anchorPoint(scene, D, node, null);
      function world(leaf, k) { var f = scene.nodes[leaf].mesh.fit; return M.mPoint(D.M[leaf], [f[k], f[k + 1], f[k + 2]]); }
      function clear(leaf, p) {
        var sp = P3D.projectPoint(cam, p, view.W, view.H);
        if (!sp || sp.x < 6 || sp.x > view.W - 6 || sp.y < 44 || sp.y > view.H - 40 || inRects(rects, sp.x, sp.y)) return null;
        var cut = P3D.cutPlanes(scene, D, leaf, null);
        if (cut && cut.every(function (pl) { return pl[0] * p[0] + pl[1] * p[1] + pl[2] * p[2] + pl[3] > 0; })) return null;
        var dir = V.sub(p, cam.eye), dist = V.len(dir), hit = P3D.castRay(scene, list, { o: cam.eye, d: V.norm(dir) }, 0.5, false);
        if (hit && hit.t < dist * 0.985) return null;
        return sp;
      }
      if (s.leaf >= 0 && !D.vis[s.leaf]) s.leaf = -1;
      if (s.leaf < 0 || tNow - s.t > 280) {
        s.t = tNow;
        if (!(s.leaf >= 0 && clear(s.leaf, world(s.leaf, s.k)))) {
          var leaves = nd.kind === "solid" ? [node] : scene.descendants(node).filter(function (j) { return scene.nodes[j].kind === "solid" && D.vis[j]; });
          var cands = [];
          leaves.forEach(function (j) { if (D.vis[j]) for (var k = 0; k < scene.nodes[j].mesh.fit.length; k += 3) cands.push([j, k]); });
          var step = Math.max(1, Math.ceil(cands.length / 40)), cp = P3D.projectPoint(cam, P3D.anchorPoint(scene, D, node, null), view.W, view.H), best = null, bd = Infinity;
          for (var i = 0; i < cands.length; i += step) {
            var p = world(cands[i][0], cands[i][1]), sp = clear(cands[i][0], p);
            if (!sp) continue;
            var d = cp ? Math.hypot(sp.x - cp.x, sp.y - cp.y) : 0;
            if (d < bd) { bd = d; best = cands[i]; }
          }
          if (best) { s.leaf = best[0]; s.k = best[1]; } else s.leaf = -1;
        }
      }
      return s.leaf >= 0 ? world(s.leaf, s.k) : null;
    }
    function updateOverlay(D, cam, view, list, tNow) {
      var c = cue(), W = view.W, H = view.H, used = 0, rects = uiRects(), placed = rects.slice();
      var items = c.labels.slice(), seen = {};
      items.forEach(function (x) { seen[x.node] = 1; });
      if (S.allLabels) scene.nodes.forEach(function (nd) { if (nd.label && !seen[nd.idx] && nd.id.indexOf(".") < 0) items.push({ node: nd.idx, face: null, text: nd.label }); });
      var pts = [];
      items.forEach(function (it) {
        var nd = scene.nodes[it.node], shown = nd.kind === "group" ? scene.descendants(it.node).some(function (j) { return D.vis[j]; }) : D.vis[it.node];
        if (!shown) return;
        var wp = it.face ? P3D.anchorPoint(scene, D, it.node, it.face) : surfacePoint("L" + it.node, it.node, D, cam, list, view, tNow, rects);
        var pt = wp && P3D.projectPoint(cam, wp, W, H);
        if (!pt || pt.x < 4 || pt.x > W - 4 || pt.y < 40 || pt.y > H - 36) return;
        pts.push({ it: it, x: pt.x, y: pt.y });
      });
      // Push each label away from the middle of the labelled group so leaders fan out instead of stacking.
      var mx = 0, my = 0, n = pts.length;
      pts.forEach(function (p) { mx += p.x / n; my += p.y / n; });
      pts.sort(function (a, b) { return a.x - b.x; });
      pts.forEach(function (p, i) {
        var dx = p.x - mx, dy = p.y - my;
        p.ang = Math.hypot(dx, dy) < 26 ? (-150 + (120 * (i + 0.5)) / n) * M.DEG : Math.atan2(dy * 0.8, dx);
      });
      var minX = 8, maxX = W - 8;
      if (S.showCard && !S.narrow) { if (card.classList.contains("right")) maxX = card.offsetLeft - 8; else minX = card.offsetLeft + card.offsetWidth + 8; }
      pts.sort(function (a, b) { return a.y - b.y; });
      pts.forEach(function (p) {
        var lb = labelEl(used++);
        if (lb.text !== p.it.text) { lb.el.innerHTML = rich(p.it.text); lb.text = p.it.text; lb.el.style.display = ""; lb.w = lb.el.offsetWidth; lb.h = lb.el.offsetHeight; }
        var cs = Math.cos(p.ang), sn = Math.sin(p.ang), toRight = cs >= 0;
        var lx = toRight ? p.x + cs * 46 + 10 : p.x + cs * 46 - 10 - lb.w, ly = p.y + sn * 40 - lb.h / 2;
        lx = clamp(lx, minX, Math.max(minX, maxX - lb.w)); ly = clamp(ly, 46, H - 42 - lb.h);
        for (var g = 0; g < 14; g++) {
          var hit = false;
          for (var q = 0; q < placed.length; q++) { var r = placed[q]; if (lx < r.x + r.w + 5 && lx + lb.w + 5 > r.x && ly < r.y + r.h + 4 && ly + lb.h + 4 > r.y) { hit = true; ly = r.y + r.h + 5; } }
          if (!hit) break;
        }
        if (ly > H - 42 - lb.h) {
          // no room below: look upward from the anchor instead
          ly = clamp(p.y - 40 - lb.h, 46, H - 42 - lb.h);
          for (var g2 = 0; g2 < 14; g2++) {
            var hit2 = false;
            for (var q2 = 0; q2 < placed.length; q2++) { var r2 = placed[q2]; if (lx < r2.x + r2.w + 5 && lx + lb.w + 5 > r2.x && ly < r2.y + r2.h + 4 && ly + lb.h + 4 > r2.y) { hit2 = true; ly = r2.y - lb.h - 5; } }
            if (!hit2) break;
          }
          ly = Math.max(46, ly);
        }
        placed.push({ x: lx, y: ly, w: lb.w, h: lb.h });
        lb.el.style.display = "";
        lb.el.style.transform = "translate(" + Math.round(lx) + "px," + Math.round(ly) + "px)";
        // leader ends on the nearest side of the label box
        var ex = p.x < lx ? lx : p.x > lx + lb.w ? lx + lb.w : p.x, ey = p.y < ly ? ly : p.y > ly + lb.h ? ly + lb.h : p.y;
        lb.line.setAttribute("x1", p.x.toFixed(1)); lb.line.setAttribute("y1", p.y.toFixed(1));
        lb.line.setAttribute("x2", ex.toFixed(1)); lb.line.setAttribute("y2", ey.toFixed(1));
        lb.dot.setAttribute("cx", p.x.toFixed(1)); lb.dot.setAttribute("cy", p.y.toFixed(1));
        lb.line.style.display = lb.dot.style.display = "";
      });
      for (var i = used; i < labelPool.length; i++) { labelPool[i].el.style.display = "none"; labelPool[i].line.style.display = "none"; labelPool[i].dot.style.display = "none"; }
      // leader from the card to the anchor
      var leader = $("p3-leader"), dot = $("p3-dot"), ok = false;
      if (S.showCard && !S.narrow && c.anchor >= 0) {
        var aw = c.anchorFace ? P3D.anchorPoint(scene, D, c.anchor, c.anchorFace) : surfacePoint("A" + c.anchor, c.anchor, D, cam, list, view, tNow, rects);
        var ap = aw && P3D.projectPoint(cam, aw, W, H);
        var right = card.classList.contains("right"), cl = card.offsetLeft, ct = card.offsetTop, cwid = card.offsetWidth, chh = card.offsetHeight;
        if (ap && ap.x > 6 && ap.x < W - 6 && ap.y > 6 && ap.y < H - 6 && !(ap.x > cl - 4 && ap.x < cl + cwid + 4 && ap.y > ct - 4 && ap.y < ct + chh + 4)) {
          var sx = right ? cl : cl + cwid, sy = clamp(ap.y, ct + 22, ct + chh - 22);
          leader.setAttribute("d", "M" + sx + " " + sy.toFixed(1) + " L" + ap.x.toFixed(1) + " " + ap.y.toFixed(1));
          dot.setAttribute("cx", ap.x.toFixed(1)); dot.setAttribute("cy", ap.y.toFixed(1));
          ok = true;
        }
      }
      leader.style.display = dot.style.display = ok ? "" : "none";
    }
    var layerSig = "";
    function updateStructure(D, state) {
      if (!scene.structure || !scene.structure.layers.length) return;
      var ls = scene.structure.layers, max = 0, rows = [];
      ls.forEach(function (l) {
        var nd = scene.nodes[l.node], f = nd.kind === "solid" ? D.gr[l.node] : 1, vis = D.op[l.node] > 0.02 && f > 0.01;
        if (nd.kind === "group") vis = scene.descendants(l.node).some(function (j) { return D.vis[j]; });
        var th = typeof l.thickness === "number" ? l.thickness * f : null;
        if (vis && th != null && th > max) max = th;
        rows.push({ l: l, vis: vis, th: th, col: P3D.color.hex(state[nd.kind === "solid" ? l.node : (scene.descendants(l.node)[0] || l.node)].c) });
      });
      var html = "";
      for (var i = rows.length - 1; i >= 0; i--) {
        var r = rows[i];
        if (!r.vis) continue;
        var hgt = r.th != null && max > 0 ? Math.round(8 + 30 * Math.sqrt(r.th / max)) : 14;
        var val = r.l.text || (r.th != null ? (r.th >= 100 ? r.th.toFixed(0) : r.th >= 10 ? r.th.toFixed(1) : r.th.toFixed(2)).replace(/\.?0+$/, "") + (scene.structure.unit ? " " + scene.structure.unit : "") : "");
        html += '<div class="p3-layer" style="min-height:' + hgt + 'px"><i style="background:' + r.col + '"></i><span>' + esc(r.l.name) + "</span><em>" + esc(val) + "</em></div>";
      }
      // nothing built yet: an empty panel would only cover the model
      if (html !== layerSig) { layerSig = html; $("p3-layers").innerHTML = html; $("p3-struct").hidden = !html; S.dirty = true; }
    }
    function updateClock() {
      var st = stage(), c = cue(), tl = $("p3-time");
      if (document.activeElement !== tl || S.playing) tl.value = String(Math.round(S.t * 1000));
      $("p3-elapsed").textContent = clock(S.t);
      var nav = $("p3-cue-nav").children;
      for (var i = 0; i < nav.length; i++) nav[i].firstChild.style.width = (i < S.ci ? 100 : i > S.ci ? 0 : clamp(((S.t - c.start) / c.dur) * 100, 0, 100)).toFixed(1) + "%";
      var tau = S.t - c.start - c.lead;
      c.readouts.forEach(function (r, k) {
        if (r.textValue != null) return;
        var el = card.querySelector('[data-ro="' + k + '"]');
        if (el) el.textContent = (r.from + (r.to - r.from) * clamp((tau - r.start) / r.duration, 0, 1)).toFixed(r.decimals);
      });
    }

    // ------------------------------------------------------------ frame
    var lastT = now();
    function draw(tNow) {
      var st = stage(), state = P3D.evaluate(scene, S.si, S.t), fade = null, e = M.EASE.inOut;
      if (S.fade) { var fk = (tNow - S.fade.t0) / S.fade.dur; if (fk >= 1) S.fade = null; else fade = { from: S.fade.from, k: e(clamp(fk, 0, 1)) }; }
      var D = P3D.derive(scene, state, S.si, fade), view = viewInfo();
      var pose = S.manual || P3D.guidedPose(scene, S.si, S.t, view, S.ci, D);
      if (S.blend) { var bk = (tNow - S.blend.t0) / S.blend.dur; if (bk >= 1) S.blend = null; else pose = P3D.blendPose(S.blend.from, pose, e(clamp(bk, 0, 1))); }
      S.pose = pose;
      var cam = P3D.cameraMatrices(pose, view, scene.radius), list = P3D.drawList(scene, D, S.t);
      gridOpts.center = [(view.free[0] + view.free[2]) - 1, 1 - (view.free[1] + view.free[3])];
      renderer.render(list, cam, pose, gridOpts);
      S.last = { D: D, cam: cam, list: list, view: view, state: state };
      updateOverlay(D, cam, view, list, tNow);
      updateStructure(D, state);
      updateClock();
      void st;
    }
    function frame(tNow) {
      root.requestAnimationFrame(frame);
      // follow the wall clock (slow machines drop frames, they do not slow the lesson); cap long stalls
      var dt = Math.min(0.5, Math.max(0, (tNow - lastT) / 1000));
      lastT = tNow;
      if (S.playing) { advance(dt * S.speed); S.dirty = true; }
      if (S.blend || S.fade) S.dirty = true;
      if (S.dirty) { S.dirty = false; try { draw(tNow); } catch (err) { if (!S.crashed) { S.crashed = true; if (root.console) console.error("[P3D] draw failed:", err); root.P3D_STATUS.ok = false; root.P3D_STATUS.errors.push("draw failed: " + err.message); } } }
      if (hoverPending && !pointers.size) doHover();
    }
    renderer.onRestore = function () { S.dirty = true; };

    // ------------------------------------------------------------ events
    $("p3-stages").addEventListener("click", function (e) { var b = e.target.closest("button[data-si]"); if (b && !b.disabled) gotoStage(+b.getAttribute("data-si"), true); });
    $("p3-cue-nav").addEventListener("click", function (e) { var b = e.target.closest("button[data-ci]"); if (b) startCue(+b.getAttribute("data-ci"), true); });
    $("p3-next").addEventListener("click", primary);
    $("p3-play").addEventListener("click", primary);
    $("p3-replay").addEventListener("click", function () { startCue(S.ci, true); });
    $("p3-restart").addEventListener("click", function () { smooth(600); guided(); S.ci = 0; S.t = 0; buildCue(); setStatus("playing"); });
    $("p3-time").addEventListener("input", function (e) { seek(+e.target.value / 1000); });
    $("p3-speed").addEventListener("change", function (e) { S.speed = +e.target.value || 1; });
    $("p3-zin").addEventListener("click", function () { zoomBy(0.78); });
    $("p3-zout").addEventListener("click", function () { zoomBy(1.28); });
    $("p3-home").addEventListener("click", resetCamera);
    $("p3-view").addEventListener("change", function (e) { presetView(e.target.value); });
    function setCard(on) {
      S.showCard = on; card.hidden = !on;
      $("p3-card-toggle").setAttribute("aria-pressed", String(on));
      if (!S.manual) smooth(450);
      S.dirty = true;
    }
    $("p3-card-toggle").addEventListener("click", function () { setCard(!S.showCard); });
    $("p3-card-close").addEventListener("click", function () { setCard(false); $("p3-card-toggle").focus(); });
    $("p3-labels-toggle").addEventListener("click", function (e) { S.allLabels = !S.allLabels; e.currentTarget.setAttribute("aria-pressed", String(S.allLabels)); S.dirty = true; });
    rootEl.querySelector(".p3-struct-head").addEventListener("click", function (e) {
      var b = e.currentTarget, open = b.getAttribute("aria-expanded") !== "true";
      S.structTouched = true; S.dirty = true;
      b.setAttribute("aria-expanded", String(open)); rootEl.querySelector(".p3-struct-body").hidden = !open;
    });
    $("p3-notes").addEventListener("click", function () { var st = stage(); openDialog(st.title + " · " + L.notes, notesHtml(st) || "<p>" + esc(L.noNotes) + "</p>"); });
    $("p3-help").addEventListener("click", function () {
      var h = "<h3>" + esc(L.controls) + "</h3><table>" + [["kRotate", "vRotate"], ["kPan", "vPan"], ["kZoom", "vZoom"], ["kFocus", "vFocus"], ["kReset", "vReset"], ["kPlay", "vPlay"]].map(function (r) { return "<tr><td>" + esc(L[r[0]]) + "</td><td>" + esc(L[r[1]]) + "</td></tr>"; }).join("") + "</table>";
      if (world.scaleNote) h += "<h3>" + esc(L.scale) + "</h3><p>" + rich(world.scaleNote) + "</p>";
      if (world.about) h += "<h3>" + esc(L.about) + "</h3><p>" + rich(world.about) + "</p>";
      if (Array.isArray(world.sources) && world.sources.length) h += "<h3>" + esc(L.sources) + "</h3>" + sourceList(world.sources);
      openDialog(L.help, h);
    });
    $("p3-options").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-opt]");
      if (!b) return;
      S.opts[b.getAttribute("data-opt")] = b.getAttribute("data-val");
      var id = stage().id, next = P3D.compile(spec, S.opts);
      if (!next.ok) { if (root.console) console.error("[P3D] option change failed", next.issues); return; }
      scene = next;
      var same = scene.stages.filter(function (s) { return s.id === id && s.active && s.cues.length; })[0];
      S.si = same ? same.idx : scene.activeStages[0];
      S.t = clamp(S.t, 0, stage().dur); S.ci = P3D.cueAt(stage(), S.t);
      layerSig = "";
      buildStages(); buildStageInfo(); buildOptions(); buildStructure(); buildTranscript();
      setStatus(S.t >= cue().end - 1e-6 ? (S.ci === stage().cues.length - 1 ? "stage-end" : "scene-end") : S.playing ? "playing" : "paused");
    });
    function closeNav() { rootEl.classList.remove("p3-nav-open"); rootEl.querySelector(".p3-open-nav").setAttribute("aria-expanded", "false"); }
    rootEl.querySelector(".p3-open-nav").addEventListener("click", function (e) { rootEl.classList.add("p3-nav-open"); e.currentTarget.setAttribute("aria-expanded", "true"); });
    rootEl.querySelector(".p3-side-close").addEventListener("click", closeNav);
    rootEl.querySelector(".p3-shade").addEventListener("click", closeNav);
    function fullOn() { return document.fullscreenElement === viewer || viewer.classList.contains("full"); }
    $("p3-full").addEventListener("click", function () {
      if (fullOn()) { if (document.fullscreenElement) document.exitFullscreen(); viewer.classList.remove("full"); }
      else if (viewer.requestFullscreen) viewer.requestFullscreen().catch(function () { viewer.classList.add("full"); });
      else viewer.classList.add("full");
      S.dirty = true;
    });
    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || dlg.open) return;
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === " " && tag !== "BUTTON") { e.preventDefault(); primary(); }
      else if (e.key === "r" || e.key === "R" || e.key === "0") resetCamera();
      else if (e.key === "Escape" && viewer.classList.contains("full")) { viewer.classList.remove("full"); S.dirty = true; }
    });
    function layout() {
      var narrow = viewer.clientWidth < 700;
      if (narrow !== S.narrow) {
        S.narrow = narrow;
        viewer.classList.toggle("p3-narrow", narrow);
        if (narrow) viewer.insertBefore(card, transport); else box.appendChild(card);
        // a small view cannot spare room for the layer panel: start it folded
        var sh = rootEl.querySelector(".p3-struct-head");
        if (!S.structTouched) { sh.setAttribute("aria-expanded", String(!narrow)); rootEl.querySelector(".p3-struct-body").hidden = narrow; }
      }
      renderer.resize(box.clientWidth, box.clientHeight);
      S.dirty = true;
    }
    if (root.ResizeObserver) new ResizeObserver(layout).observe(box); else root.addEventListener("resize", layout);
    document.addEventListener("fullscreenchange", layout);

    // ------------------------------------------------------------ automation hooks (browser-driving agents, deep links)
    function jump(stageId, cueNo, when) {
      var st = scene.stages.filter(function (s) { return s.id === stageId; })[0];
      if (!st || !st.active || !st.cues.length) return false;
      S.fade = null; S.blend = null; S.manual = null;
      var ci = clamp((cueNo || 1) - 1, 0, st.cues.length - 1), c = st.cues[ci];
      S.si = st.idx; S.ci = ci;
      S.t = when === "start" ? c.start + c.lead : when === "mid" ? (c.start + c.lead + c.end) / 2 : c.end;
      buildStageInfo();
      $("p3-view").value = "guided";
      setStatus(when === "end" || when == null ? (ci === st.cues.length - 1 ? "stage-end" : "scene-end") : "paused");
      S.blend = null;
      draw(now());
      return true;
    }
    P3D.app = {
      goto: jump,
      // run playback forward by a number of seconds without waiting (stops at the next checkpoint)
      advance: function (seconds) { for (var left = seconds; left > 0 && S.playing; left -= 0.05) advance(Math.min(0.05, left)); S.blend = null; S.fade = null; draw(now()); return P3D.app.state(); },
      press: function (name) { if (name === "next") primary(); else if (name === "replay") startCue(S.ci, true); else if (name === "reset") resetCamera(); return P3D.app.state(); },
      state: function () { return { stage: stage().id, cue: S.ci + 1, t: S.t, status: S.status, renderer: renderer.mode, manualCamera: !!S.manual }; },
      stages: function () { return scene.stages.map(function (s) { return { id: s.id, title: s.title, cues: s.cues.length, active: s.active }; }); },
      scene: function () { return scene; }
    };

    buildStages(); buildStageInfo(); buildOptions(); buildStructure(); buildTranscript(); syncControls(); layout();
    // deep link: file.html#stageId/cueNumber/start|mid|end
    function fromHash() {
      var hm = /^#([\w-]+)(?:\/(\d+))?(?:\/(start|mid|end))?$/.exec(location.hash || "");
      if (hm) jump(hm[1], hm[2] ? +hm[2] : 1, hm[3] || "start");
    }
    root.addEventListener("hashchange", fromHash);
    fromHash();
    root.requestAnimationFrame(frame);
  };
})(typeof window !== "undefined" ? window : globalThis);
