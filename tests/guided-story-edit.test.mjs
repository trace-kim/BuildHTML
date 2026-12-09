import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, cpSync, readdirSync, statSync
} from 'node:fs';
import { join, resolve } from 'node:path';
import { parsePage, assemblePage, encodeJsString } from '../skills/guided-story-edit/scripts/lib/page.mjs';
import { diff3Lines } from '../skills/guided-story-edit/scripts/lib/merge.mjs';
import { findBrowser } from '../skills/guided-story-edit/scripts/lib/shot.mjs';

const ROOT = resolve('.');
const EDIT = resolve('skills/guided-story-edit/scripts/edit.mjs');
const LITE_BUILD = resolve('skills/guided-story-lite/scripts/build.mjs');
const FULL_BUILD = resolve('skills/guided-story/scripts/build.mjs');
const TMP = resolve('.validation/guided-story-edit/test-tmp');

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

// Build fixtures once at test time from tracked sources
const FIX_LITE = join(TMP, 'fixture-disc-brake.html');
const FIX_FULL = join(TMP, 'fixture-pellicle.html');
execFileSync('node', [LITE_BUILD, resolve('skills/guided-story-lite/example'), FIX_LITE], { stdio: 'pipe' });
execFileSync('node', [FULL_BUILD, resolve('skills/guided-story/examples/pellicle'), FIX_FULL, '--quiet'], { stdio: 'pipe' });

function runEdit(args) {
  const r = spawnSync('node', [EDIT, ...args], { encoding: 'utf8' });
  return {
    code: r.status,
    stdout: r.stdout || '',
    stderr: r.stderr || '',
    out: (r.stdout || '') + (r.stderr || '')
  };
}

function freshCopy(src, name) {
  const dir = join(TMP, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const pg = join(dir, 'page.html');
  writeFileSync(pg, readFileSync(src));
  return { dir, pg, editDir: join(dir, 'page-edit') };
}

function editWorkFile(txt, asked, bodyTransform) {
  const lines = txt.split('\n');
  const out = lines.map((l) => {
    if (/^#:\s*asked:/i.test(l)) return `#: asked: ${asked}`;
    if (l.startsWith('#:')) return l;
    return bodyTransform ? bodyTransform(l) : l;
  });
  return out.join('\n');
}

function buildModifiedLiteSource(name, mutateFn) {
  const srcDir = join(TMP, name + '-src');
  rmSync(srcDir, { recursive: true, force: true });
  cpSync(resolve('skills/guided-story-lite/example'), srcDir, { recursive: true });
  mutateFn(srcDir);
  const outHtml = join(TMP, name + '.html');
  execFileSync('node', [LITE_BUILD, srcDir, outHtml], { stdio: 'pipe' });
  return outHtml;
}

// =========================================================================
// STEP 0: Page model
// =========================================================================
test('Step 0: page model assemble(unedited) & region renewal exactness on both fixtures', async () => {
  for (const fx of [FIX_LITE, FIX_FULL]) {
    const raw = readFileSync(fx, 'utf8');
    const model = await parsePage(raw);
    assert.equal(model.abilities.hasFileMap, true);
    assert.equal(model.abilities.canParse, true);
    assert.equal(model.abilities.canSceneCheck, true);
    for (const [k, v] of Object.entries(model.regionMatch)) {
      assert.equal(v, true, `${fx} region ${k} should match byte-for-byte`);
    }
    const { html: unedited } = await assemblePage(model, []);
    assert.equal(unedited, raw, `${fx}: assemble(unedited) must equal raw bytes`);
  }
});

test('Step 0: changing every beat of lite fixture and sampled beats of all 3 pellicle levels round-trips cleanly', async () => {
  const stripFpPage = (h) => h.replace(/"page":"[0-9a-f]{12}"/, '"page":"XXXXXXXXXXXX"');

  // All 16 beats of lite fixture
  const rawLite = readFileSync(FIX_LITE, 'utf8');
  const modelLite = await parsePage(rawLite);
  for (const ch of modelLite.index.chapters) {
    for (const b of ch.beats) {
      const origT = b.props.t.value;
      const newT = origT + ' 검증용.';
      const { html: edited } = await assemblePage(
        modelLite,
        [{ start: b.props.t.start, end: b.props.t.end, text: encodeJsString(newT, b.props.t.quote) }],
        { textChanges: [{ oldText: origT, newText: newT }] }
      );
      assert.ok(edited.includes(newT));
      const m2 = await parsePage(edited);
      const b2 = m2.index.chapters.find((c) => c.id === ch.id).beats[b.k0];
      const { html: back } = await assemblePage(
        m2,
        [{ start: b2.props.t.start, end: b2.props.t.end, text: encodeJsString(origT, b2.props.t.quote) }],
        { textChanges: [{ oldText: newT, newText: origT }] }
      );
      // Matches original bytes everywhere except fp.page (outer whitespace of about.html is not kept in built HTML)
      assert.equal(stripFpPage(back), stripFpPage(rawLite), `round-trip failed for lite ${ch.id}.${b.k0 + 1}`);
    }
  }

  // Pellicle fixture: sample beats from level 1, level 2, level 3, and a deep dive
  const rawFull = readFileSync(FIX_FULL, 'utf8');
  const modelFull = await parsePage(rawFull);
  const samples = [
    modelFull.index.chapters[0].beats[0],
    modelFull.index.chapters[1].beats[2],
    modelFull.index.chapters[2].beats[modelFull.index.chapters[2].beats.length - 1],
    modelFull.index.deep[0].beats[0]
  ];
  for (const b of samples) {
    const origT = b.props.t.value;
    const newT = origT + ' 확인.';
    const { html: edited } = await assemblePage(
      modelFull,
      [{ start: b.props.t.start, end: b.props.t.end, text: encodeJsString(newT, b.props.t.quote) }],
      { textChanges: [{ oldText: origT, newText: newT }] }
    );
    const m2 = await parsePage(edited);
    const allBeats = [...m2.index.chapters, ...m2.index.deep].flatMap((s) => s.beats);
    const b2 = allBeats.find((x) => x.props.t && x.props.t.value === newT);
    assert.ok(b2, 'edited beat must be found');
    const { html: back } = await assemblePage(
      m2,
      [{ start: b2.props.t.start, end: b2.props.t.end, text: encodeJsString(origT, b2.props.t.quote) }],
      { textChanges: [{ oldText: newT, newText: origT }] }
    );
    assert.equal(stripFpPage(back), stripFpPage(rawFull), 'round-trip failed on 3-level pellicle fixture');
  }
});

// =========================================================================
// STEP 1: Text editing, checks, undo/drop, and text merge
// =========================================================================
test('Step 1: find accepts address, chapter-beat number, level ambiguity, fuzzy words, and ASK on miss', () => {
  const { pg } = freshCopy(FIX_LITE, 's1-find-lite');
  assert.match(runEdit(['find', pg, '#lv2/hose.3']).stdout, /^FOUND hose\.3/m);
  assert.match(runEdit(['find', pg, 'hose.3']).stdout, /^FOUND hose\.3/m);
  assert.match(runEdit(['find', pg, '2-3']).stdout, /^FOUND hose\.3/m);
  assert.match(runEdit(['find', pg, '2장 3']).stdout, /^FOUND hose\.3/m);
  // Fuzzy match with typo (as read from screenshot)
  assert.match(runEdit(['find', pg, '공기 방울이 들어간다면 레버가 물렁']).stdout, /^FOUND hose\.3/m);
  // Unmatched query -> ASK
  const miss = runEdit(['find', pg, '존재하지않는문구xyz123']);
  assert.equal(miss.code, 0);
  assert.match(miss.stdout, /^ASK:/m);

  // Level ambiguity on 3-level pellicle fixture (chapter 2 beat 2 differs between 개요 and 핵심/상세)
  const { pg: pgFull } = freshCopy(FIX_FULL, 's1-find-full');
  const amb = runEdit(['find', pgFull, '2-2']);
  assert.equal(amb.code, 0);
  assert.match(amb.stdout, /differs by reading depth/);
  assert.match(amb.stdout, /개요/);
  assert.match(amb.stdout, /핵심/);
});

test('Step 1: text, card, page, sources, about, every edits + out.txt + undo/drop', async () => {
  const { pg, editDir } = freshCopy(FIX_LITE, 's1-text-parts');

  // 1. text
  let r = runEdit(['take', pg, 'hose.3', 'text']);
  assert.equal(r.code, 0);
  const fText = join(editDir, 'hose.3.text.txt');
  writeFileSync(fText, editWorkFile(readFileSync(fText, 'utf8'), '물렁하게를 물컹하게로 변경', (l) => l.replace('물렁하게', '물컹하게')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /^OK put 1:/m);
  assert.ok(existsSync(join(editDir, 'out.txt')));
  assert.ok(readFileSync(pg, 'utf8').includes('물컹하게'));

  // 2. undo restores previous page and brings back work file
  r = runEdit(['undo', pg]);
  assert.equal(r.code, 0);
  assert.ok(!readFileSync(pg, 'utf8').includes('물컹하게'));
  assert.ok(existsSync(fText));
  // Re-apply
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0);
  assert.ok(readFileSync(pg, 'utf8').includes('물컹하게'));

  // 3. card
  r = runEdit(['take', pg, 'caliper', 'card']);
  assert.equal(r.code, 0);
  const fCard = join(editDir, 'caliper.card.txt');
  writeFileSync(fCard, editWorkFile(readFileSync(fCard, 'utf8'), '캘리퍼 짧은 이름 수정', (l) => l.replace(/^short: .*$/, 'short: 캘리퍼부')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0);
  assert.ok(readFileSync(pg, 'utf8').includes('캘리퍼부'));

  // 4. page
  r = runEdit(['take', pg, 'page', 'text']);
  assert.equal(r.code, 0);
  const fPage = join(editDir, 'page.txt');
  writeFileSync(fPage, editWorkFile(readFileSync(fPage, 'utf8'), '제목 수정', (l) => l.replace(/^title: (.*)$/, 'title: $1 (수정)')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0);
  assert.ok(readFileSync(pg, 'utf8').includes('<title>'));
  assert.ok(readFileSync(pg, 'utf8').includes('(수정)</title>'));

  // 5. sources
  r = runEdit(['take', pg, 'sources', 'text']);
  assert.equal(r.code, 0);
  const fSrc = join(editDir, 'sources.txt');
  writeFileSync(fSrc, editWorkFile(readFileSync(fSrc, 'utf8'), '출처 표기 보완', (l) => l.replace(/\.label: (.*)$/, '.label: $1 (개정)')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0);
  assert.ok(readFileSync(pg, 'utf8').includes('(개정)'));

  // 6. about
  r = runEdit(['take', pg, 'about', 'html']);
  assert.equal(r.code, 0);
  const fAbout = join(editDir, 'about.txt');
  writeFileSync(fAbout, editWorkFile(readFileSync(fAbout, 'utf8'), '근거 문구 추가') + '<p>추가 설명입니다.</p>\n', 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0);
  assert.ok(readFileSync(pg, 'utf8').includes('추가 설명입니다.'));

  // 7. every "<phrase>"
  r = runEdit(['take', pg, 'every', '브레이크액']);
  assert.equal(r.code, 0);
  const everyFile = readdirSync(editDir).find((f) => f.startsWith('every.'));
  assert.ok(everyFile);
  const fEvery = join(editDir, everyFile);
  writeFileSync(fEvery, editWorkFile(readFileSync(fEvery, 'utf8'), '브레이크액을 유압 오일로 변경', (l) => l.replaceAll('브레이크액', '유압 오일')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0);
  const finalHtml = readFileSync(pg, 'utf8');
  assert.ok(finalHtml.includes('유압 오일'));
  // Verify list shows 6 recorded fixes
  r = runEdit(['list', pg]);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /6 fixes/);
});

test('Step 1: encoding, lost characters, empty asked, hard lint stop, --as-asked, and 3-fail drop rule', () => {
  const { pg, editDir } = freshCopy(FIX_LITE, 's1-checks');
  const origBytes = readFileSync(pg, 'utf8');

  runEdit(['take', pg, 'hose.3', 'text']);
  const fText = join(editDir, 'hose.3.text.txt');
  const origWork = readFileSync(fText, 'utf8');

  // Empty asked: line -> FAILED, page untouched
  writeFileSync(fText, origWork.replace('물렁하게', '물컹하게'), 'utf8');
  let r = runEdit(['put', pg]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /asked:/);
  assert.equal(readFileSync(pg, 'utf8'), origBytes);

  // Invalid UTF-8 bytes -> FAILED
  writeFileSync(fText, Buffer.from([0x23, 0x3a, 0x20, 0x61, 0x73, 0x6b, 0x65, 0x64, 0x3a, 0x20, 0xff, 0xfe, 0x0a]));
  r = runEdit(['put', pg]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /UTF-8/);

  // 3rd failure triggers drop instruction!
  writeFileSync(fText, editWorkFile(origWork, '깨진 글자 테스트', (l) => l.replace('물렁하게', '??깨짐')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /lost|"\?"/);
  assert.match(r.stderr, /3 failed puts|drop/);
  assert.equal(readFileSync(pg, 'utf8'), origBytes);

  // Drop clears fail count and pending files
  r = runEdit(['drop', pg]);
  assert.equal(r.code, 0);

  // Hard Korean lint stops put, --as-asked overrides it
  runEdit(['take', pg, 'hose.3', 'text']);
  writeFileSync(fText, editWorkFile(readFileSync(fText, 'utf8'), '사용자 지정 문구', (l) => l.replace('패드는 약하게 닿습니다.', '패드는 약하게 닿습니다!')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /exclamation mark/);
  assert.equal(readFileSync(pg, 'utf8'), origBytes);

  r = runEdit(['put', pg, '--as-asked']);
  assert.equal(r.code, 0);
  assert.ok(readFileSync(pg, 'utf8').includes('패드는 약하게 닿습니다!'));
});

test('Step 1: text merge (shifted beat, conflict decision, already-there, saved-over, not-newer, out-of-tool edit)', async () => {
  const { pg, editDir } = freshCopy(FIX_LITE, 's1-merge');

  // Fix 1 on hose.3 (will shift to hose.4 in new version!)
  runEdit(['take', pg, 'hose.3', 'text']);
  let f = join(editDir, 'hose.3.text.txt');
  writeFileSync(f, editWorkFile(readFileSync(f, 'utf8'), '물렁하게를 물컹하게로', (l) => l.replace('물렁하게', '물컹하게')), 'utf8');
  assert.equal(runEdit(['put', pg]).code, 0);

  // Fix 2 on lever.1 (will ALSO be reworded by new version -> decision!)
  runEdit(['take', pg, 'lever.1', 'text']);
  f = join(editDir, 'lever.1.text.txt');
  writeFileSync(f, editWorkFile(readFileSync(f, 'utf8'), '손가락을 두 손가락으로', (l) => l.replace('손가락으로', '두 손가락으로')), 'utf8');
  assert.equal(runEdit(['put', pg]).code, 0);

  // Fix 3 on rotor.1 (local side will make the EXACT same fix -> already there!)
  runEdit(['take', pg, 'rotor.1', 'text']);
  f = join(editDir, 'rotor.1.text.txt');
  const origRotor1 = readFileSync(f, 'utf8');
  const rotor1Match = /^t: (.*)$/m.exec(origRotor1)[1];
  const sameFixedRotor1 = rotor1Match.replace('로터', '디스크 로터');
  writeFileSync(f, editWorkFile(origRotor1, '로터를 디스크 로터로', (l) => l.replace(/^t: .*$/, 't: ' + sameFixedRotor1)), 'utf8');
  assert.equal(runEdit(['put', pg]).code, 0);

  // Out-of-tool edit on caliper.1 (direct edit to HTML without using tool!)
  const curRaw = readFileSync(pg, 'utf8');
  const curModel = await parsePage(curRaw);
  const cal1 = curModel.index.chapters.find((c) => c.id === 'caliper').beats[0].props.t;
  const cal1Old = cal1.value;
  const cal1New = cal1Old.replace('피스톤', '유압 피스톤');
  writeFileSync(pg, curRaw.slice(0, cal1.start) + encodeJsString(cal1New, cal1.quote) + curRaw.slice(cal1.end), 'utf8');

  // Refusal of older / reference file as "not newer"
  const notNewer = runEdit(['merge', pg, FIX_LITE]);
  assert.equal(notNewer.code, 1);
  assert.match(notNewer.stderr, /not newer/);

  // Build new version from local source:
  // - inserts a new beat right above hose.3 (shifting hose.3 -> hose.4!)
  // - rewords lever.1 differently (conflict!)
  // - applies the same fix to rotor.1 (already there!)
  const newVer = buildModifiedLiteSource('v2-text-merge', (srcDir) => {
    const ch2 = join(srcDir, 'ch-2.js');
    let s2Orig = readFileSync(ch2, 'utf8');
    const idx = s2Orig.indexOf("{ t: '호스에 **공기 방울**");
    assert.ok(idx > 0);
    s2Orig = s2Orig.slice(0, idx) +
      "{ t: '호스 길이가 길어도 ==압력 전달==은 순식간에 일어납니다.', at: 'hoseCore', ph: 'pascal' },\n    " +
      s2Orig.slice(idx);
    writeFileSync(ch2, s2Orig, 'utf8');

    const ch1 = join(srcDir, 'ch-1.js');
    let s1 = readFileSync(ch1, 'utf8');
    s1 = s1.replace('손가락으로', '라이더의 손으로');
    writeFileSync(ch1, s1, 'utf8');

    const ch4 = join(srcDir, 'ch-4.js');
    let s4 = readFileSync(ch4, 'utf8');
    s4 = s4.replace(rotor1Match, sameFixedRotor1);
    writeFileSync(ch4, s4, 'utf8');
  });

  // Merge!
  const mr = runEdit(['merge', pg, newVer]);
  assert.equal(mr.code, 0, mr.out);
  assert.match(mr.stdout, /OK merge:/);
  assert.match(mr.stdout, /carried/);
  assert.match(mr.stdout, /already/);
  assert.match(mr.stdout, /decide/);

  const mergedHtml = readFileSync(pg, 'utf8');
  // Fix 1 carried over to shifted hose.4!
  assert.ok(mergedHtml.includes('물컹하게'), 'fix 1 should be carried over to shifted beat');
  // Out-of-tool edit on caliper.1 carried over too!
  assert.ok(mergedHtml.includes('유압 피스톤'), 'out-of-tool edit should be carried over');
  // New beat from local version is in place!
  assert.ok(mergedHtml.includes('압력 전달'), 'new local beat should be present');

  // Decision file written for lever.1
  const decFile = readdirSync(editDir).find((n) => n.startsWith('merge.2.'));
  assert.ok(decFile, 'decision file for fix 2 must exist');
  const decTxt = readFileSync(join(editDir, decFile), 'utf8');
  assert.match(decTxt, /as received/);
  assert.match(decTxt, /fixed here/);
  assert.match(decTxt, /new version/);
  // Resolve decision combining new wording + remote request
  writeFileSync(join(editDir, decFile), editWorkFile(decTxt, '손가락을 두 손가락으로', (l) => l.replace('라이더의 손으로', '라이더의 두 손가락으로')), 'utf8');
  const pr = runEdit(['put', pg]);
  assert.equal(pr.code, 0, pr.out);
  assert.ok(readFileSync(pg, 'utf8').includes('라이더의 두 손가락으로'));

  // Test "saved over the page" (T16): build v3 and overwrite pg directly!
  const v3 = buildModifiedLiteSource('v3-saved-over', (srcDir) => {
    const ch4 = join(srcDir, 'ch-4.js');
    writeFileSync(ch4, readFileSync(ch4, 'utf8').replace(rotor1Match, sameFixedRotor1 + ' 확인.'), 'utf8');
  });
  writeFileSync(pg, readFileSync(v3));

  // Next find/take/put tells agent to merge first
  const askMerge = runEdit(['find', pg, '호스']);
  assert.equal(askMerge.code, 0);
  assert.match(askMerge.stdout, /^ASK:/m);
  assert.match(askMerge.stdout, /merge/);

  // Running `merge <pg>` with no second arg recovers all earlier fixes from current.html.gz!
  const mr2 = runEdit(['merge', pg]);
  assert.equal(mr2.code, 0, mr2.out);
  assert.ok(readFileSync(pg, 'utf8').includes('물컹하게'), 'earlier fix recovered after overwrite');
});

// =========================================================================
// STEP 2: Picture by numbers, scene check, and named merge
// =========================================================================
test('Step 2: shared view names peers, --own isolates beat, off-screen anchor reported, named view merges cleanly', () => {
  const { pg, editDir } = freshCopy(FIX_LITE, 's2-picture');

  // 1. Shared view edit names both hose.3 and hose.2
  runEdit(['take', pg, 'hose.3', 'camera']);
  const fCam = join(editDir, 'hose.3.camera.txt');
  writeFileSync(fCam, editWorkFile(readFileSync(fCam, 'utf8'), '호스 확대', (l) => l.replace('7.4, 3.0', '5.6, 2.3')), 'utf8');
  let r = runEdit(['put', pg, '--no-browser']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /hose\.3.*5\.6 x 2\.3/);
  assert.match(r.stdout, /hose\.2.*5\.6 x 2\.3/);
  assert.match(r.stdout, /other.*unchanged/);

  // 2. --own gives hose.3 its own view without changing hose.2
  runEdit(['undo', pg]);
  runEdit(['drop', pg]);
  r = runEdit(['take', pg, 'hose.3', 'camera', '--own']);
  assert.equal(r.code, 0, r.out);
  const fOwn = join(editDir, 'hose.3.camera.txt');
  writeFileSync(fOwn, editWorkFile(readFileSync(fOwn, 'utf8'), '호스 3번만 확대', (l) => l.replace('7.4, 3.0', '4.8, 2.0')), 'utf8');
  r = runEdit(['put', pg, '--no-browser']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /hose\.3.*4\.8 x 2/);
  assert.ok(!r.stdout.includes('hose.2         shows'), 'hose.2 should not change when using --own');

  // 3. Off-screen anchor reported in Node (hose.2's hoseCore moved far away)
  runEdit(['take', pg, 'hose.2', 'note', '--anchor']);
  const fAnc = readdirSync(editDir).find((n) => n.startsWith('hose.2.anchor.'));
  assert.ok(fAnc);
  const fAncPath = join(editDir, fAnc);
  writeFileSync(fAncPath, editWorkFile(readFileSync(fAncPath, 'utf8'), '앵커 이동 테스트', (l) => l.replace(/V\([^)]+\)/, 'V(80, 80, 80)')), 'utf8');
  r = runEdit(['put', pg, '--no-browser']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /OFF SCREEN/);
  runEdit(['undo', pg]);
  runEdit(['drop', pg]);

  // 4. Loop duration edit
  r = runEdit(['take', pg, 'hose.3', 'loop']);
  assert.equal(r.code, 0);
  const fLoop = join(editDir, 'hose.3.loop.txt');
  writeFileSync(fLoop, editWorkFile(readFileSync(fLoop, 'utf8'), '반복 시간 늘림', (l) => l.replace('2.6', '4.2')), 'utf8');
  r = runEdit(['put', pg, '--no-browser']);
  assert.equal(r.code, 0);
  assert.ok(readFileSync(pg, 'utf8').includes('4.2'));

  // 5. Named view merge: remote changed VIEWS.lever, new version changed VIEWS.caliper
  const { pg: pgM, editDir: edM } = freshCopy(FIX_LITE, 's2-view-merge');
  runEdit(['take', pgM, 'lever.1', 'camera']);
  const fLv = join(edM, 'lever.1.camera.txt');
  const origLv = readFileSync(fLv, 'utf8');
  writeFileSync(fLv, editWorkFile(origLv, '레버 카메라 확대', (l) => l.replace(/(\d+\.\d+),\s*(\d+\.\d+),\s*'e'/, "4.5, 2.2, 'e'")), 'utf8');
  assert.equal(runEdit(['put', pgM, '--no-browser']).code, 0);

  const v2Cam = buildModifiedLiteSource('v2-other-view', (srcDir) => {
    const sc3 = join(srcDir, 'scene-3.js');
    writeFileSync(sc3, readFileSync(sc3, 'utf8').replace('VIEWS.caliper = [', '/* v2 */\n  VIEWS.caliper = ['), 'utf8');
  });
  const mr = runEdit(['merge', pgM, v2Cam]);
  assert.equal(mr.code, 0, mr.out);
  assert.match(mr.stdout, /1 carried over/);
  assert.ok(readFileSync(pgM, 'utf8').includes("4.5, 2.2, 'e'"));
  assert.ok(readFileSync(pgM, 'utf8').includes('/* v2 */'));
});

test('Step 2: performance on mbmw-guided-story-ko.html (under 30 s)', { skip: !existsSync(resolve('mbmw-guided-story-ko.html')) }, async () => {
  const { pg, editDir } = freshCopy(resolve('mbmw-guided-story-ko.html'), 's2-mbmw-perf');
  const m = await parsePage(readFileSync(pg, 'utf8'));
  const targetId = `${m.index.chapters[0].id}.1`;
  const t0 = Date.now();
  let r = runEdit(['take', pg, targetId, 'camera']);
  assert.equal(r.code, 0, r.out);
  const fCam = join(editDir, `${targetId}.camera.txt`);
  const orig = readFileSync(fCam, 'utf8');
  const edited = editWorkFile(orig, '시점 살짝 확대', (l) => l.replace(/(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*'([nsew])'/, (_, w, h, d) => `${(Number(w) * 0.85).toFixed(1)}, ${(Number(h) * 0.85).toFixed(1)}, '${d}'`));
  writeFileSync(fCam, edited, 'utf8');
  r = runEdit(['put', pg, '--no-browser']);
  const elapsed = (Date.now() - t0) / 1000;
  assert.equal(r.code, 0, r.out);
  assert.ok(elapsed < 30, `mbmw edit+put took ${elapsed.toFixed(1)} s (limit 30 s)`);
});

// =========================================================================
// STEP 3: Code editing, scene diff, work-file error mapping, and code merge
// =========================================================================
test('Step 3: recoloured material reported by group & colour, no-op says so, thrown error names work-file line', () => {
  const { pg, editDir } = freshCopy(FIX_LITE, 's3-code');

  // 1. Recolour a material in scene-2.js -> reported by group and hex colour
  let r = runEdit(['take', pg, 'hose.3', 'model']);
  assert.equal(r.code, 0);
  const fMod = join(editDir, 'hose.3.model.scene-2.js.txt');
  const origMod = readFileSync(fMod, 'utf8');
  const recolored = editWorkFile(origMod, '유체 색상을 파란색으로', (l) => l.replace(/0xd99a2b/i, '0x2288ff'));
  assert.notEqual(recolored, editWorkFile(origMod, '유체 색상을 파란색으로'), 'should match fluid hex color in scene-2.js');
  writeFileSync(fMod, recolored, 'utf8');
  r = runEdit(['put', pg, '--no-browser']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /hose:.*recoloured.*#2288f[ef]/i);

  // 2. Edit that changes nothing visible at 6 s (comment change in motion) -> says "no visible difference"
  r = runEdit(['take', pg, 'hose.3', 'motion']);
  assert.equal(r.code, 0);
  const fMot = join(editDir, 'hose.3.motion.txt');
  writeFileSync(fMot, editWorkFile(readFileSync(fMot, 'utf8'), '주석 추가') + '// harmless comment\n', 'utf8');
  r = runEdit(['put', pg, '--no-browser']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /no visible difference at 6 s/);

  // 3. Thrown runtime error in edited motion names the work file and its line!
  r = runEdit(['take', pg, 'hose.3', 'motion']);
  writeFileSync(fMot, editWorkFile(readFileSync(fMot, 'utf8'), '에러 테스트', (l) => l.replace('{', '{\n      nonExistentVarXYZ();')), 'utf8');
  r = runEdit(['put', pg, '--no-browser']);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /hose\.3\.motion\.txt:\d+/);
  assert.ok(!r.stderr.includes('page.html:'), 'must never name an HTML line');
  runEdit(['drop', pg]);

  // 4. Outline for > 120 line file on pellicle fixture
  const { pg: pgFull } = freshCopy(FIX_FULL, 's3-outline');
  r = runEdit(['take', pgFull, 'duv.1', 'model']);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /^OK outline /m);
  assert.match(r.stdout, /take .* lines /);
});

test('Step 3: code merge (block carry-over, diff3 inside entry, conflicting code -> decision)', () => {
  // Unit test diff3Lines directly
  const merged3 = diff3Lines('a\nb\nc\nd\ne', 'a\nB_OURS\nc\nd\ne', 'a\nb\nc\nD_THEIRS\ne');
  assert.equal(merged3.ok, true);
  assert.equal(merged3.text, 'a\nB_OURS\nc\nD_THEIRS\ne');
  const conflict3 = diff3Lines('a\nb\nc', 'a\nOURS\nc', 'a\nTHEIRS\nc');
  assert.equal(conflict3.ok, false);

  // End-to-end code merge on closeup (DRAW.pascal is on hose.2)
  const { pg, editDir } = freshCopy(FIX_LITE, 's3-code-merge');
  let r = runEdit(['take', pg, 'hose.2', 'closeup']);
  assert.equal(r.code, 0, r.out);
  const fCl = readdirSync(editDir).find((n) => n.startsWith('hose.2.closeup.'));
  const origCl = readFileSync(join(editDir, fCl), 'utf8');
  writeFileSync(join(editDir, fCl), editWorkFile(origCl, '클로즈업 텍스트 수정', (l) => l.replace('모든 벽에 같은 압력', '벽면마다 같은 압력')), 'utf8');
  assert.equal(runEdit(['put', pg, '--no-browser']).code, 0);

  // New version where draw.js is unchanged -> carried over cleanly
  const v2Clean = buildModifiedLiteSource('v2-code-clean', (srcDir) => {
    const ch1 = join(srcDir, 'ch-1.js');
    writeFileSync(ch1, readFileSync(ch1, 'utf8').replace('**레버**를 당기면', '**레버**를 힘껏 당기면'), 'utf8');
  });
  r = runEdit(['merge', pg, v2Clean]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /1 carried over/);
  assert.ok(readFileSync(pg, 'utf8').includes('벽면마다 같은 압력'));

  // New version where DRAW.pascal also edited the exact same line -> becomes a decision!
  const v3Conflict = buildModifiedLiteSource('v3-code-conflict', (srcDir) => {
    const dr = join(srcDir, 'draw.js');
    writeFileSync(dr, readFileSync(dr, 'utf8').replace('모든 벽에 같은 압력', '모든 내벽에 동일한 압력'), 'utf8');
  });
  r = runEdit(['merge', pg, v3Conflict]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /1 needs a decision/);
  assert.ok(readdirSync(editDir).some((n) => n.startsWith('merge.')));
});

// =========================================================================
// STEP 4: Pictures (shot)
// =========================================================================
test('Step 4: shot reports honestly without browser, and captures PNGs when browser exists', () => {
  const { pg, editDir } = freshCopy(FIX_LITE, 's4-shot');
  // Without browser flag -> skipped honestly
  let r = runEdit(['shot', pg, 'hose.3', '--no-browser']);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /not done.*no picture was taken/i);

  // If a Chromium browser is present on this PC, test real capture
  const br = findBrowser();
  if (br) {
    // Make one quick edit so history has a before.html.gz
    runEdit(['take', pg, 'hose.3', 'text']);
    const f = join(editDir, 'hose.3.text.txt');
    writeFileSync(f, editWorkFile(readFileSync(f, 'utf8'), '사진 테스트', (l) => l.replace('물렁하게', '물컹하게')), 'utf8');
    assert.equal(runEdit(['put', pg]).code, 0);

    r = runEdit(['shot', pg, 'hose.3']);
    assert.equal(r.code, 0, r.out);
    assert.match(r.stdout, /OK shot hose\.3/);
    const beforePng = join(editDir, 'shots', 'hose.3-before.png');
    const afterPng = join(editDir, 'shots', 'hose.3-after.png');
    assert.ok(existsSync(beforePng) && statSync(beforePng).size > 5000);
    assert.ok(existsSync(afterPng) && statSync(afterPng).size > 5000);
  }
});

// =========================================================================
// STEP 5: Older pages, sent/since, export, sibling -src warning, doc limits
// =========================================================================
test('Step 5: sent, since, export rebuild equivalence, and sibling -src warning', () => {
  const { dir, pg, editDir } = freshCopy(FIX_LITE, 's5-around');

  // 1. sent
  let r = runEdit(['sent', pg]);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /^OK sent:/m);

  // Make an edit
  runEdit(['take', pg, 'hose.3', 'text']);
  const f = join(editDir, 'hose.3.text.txt');
  writeFileSync(f, editWorkFile(readFileSync(f, 'utf8'), '물컹하게로 변경', (l) => l.replace('물렁하게', '물컹하게')), 'utf8');
  assert.equal(runEdit(['put', pg]).code, 0);

  // 2. since reports the changed beat
  r = runEdit(['since', pg]);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /hose\.3 text/);

  // 3. export -> rebuild with lite build.mjs -> matches edited page (sans manifest fp.page & edits)
  const expDir = join(dir, 'exported-src');
  r = runEdit(['export', pg, expDir]);
  assert.equal(r.code, 0, r.out);
  const rebuilt = join(dir, 'rebuilt.html');
  execFileSync('node', [LITE_BUILD, expDir, rebuilt], { stdio: 'pipe' });
  const stripManifestMeta = (h) => h.replace(/<script type="application\/json" id="st-manifest">[\s\S]*?<\/script>/, '<MANIFEST>');
  assert.equal(stripManifestMeta(readFileSync(rebuilt, 'utf8')), stripManifestMeta(readFileSync(pg, 'utf8')));

  // 4. Sibling <name>-src/ warning on put
  mkdirSync(join(dir, 'page-src'), { recursive: true });
  runEdit(['take', pg, 'hose.3', 'text']);
  writeFileSync(f, editWorkFile(readFileSync(f, 'utf8'), '다시 변경', (l) => l.replace('물컹하게', '푹신하게')), 'utf8');
  r = runEdit(['put', pg]);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /warning\s+page-src\/ lies beside this page/);
});

test('Step 5: each of the 5 older pages (when present) takes a text fix and keeps it through a merge', async () => {
  const olderPages = [
    'pellicle-guided-story-ko.html',
    'transformer-guided-story-ko.html',
    'euv-guided-story-ko.html',
    'euv-guided-story.html',
    'nk-guided-story-ko.html'
  ];

  for (const name of olderPages) {
    const src = resolve(name);
    if (!existsSync(src)) continue;
    const { dir, pg, editDir } = freshCopy(src, 'older-' + name.replace(/\.html$/, ''));
    const m0 = await parsePage(readFileSync(pg, 'utf8'));
    assert.equal(m0.abilities.canParse, true, `${name} should parse`);
    assert.ok(m0.index.chapters.length > 0, `${name} should have CHAPTERS`);

    const ch0 = m0.index.chapters[0];
    const hasBeats = ch0.beats.length > 0 && ch0.beats[0].props.t && ch0.beats[0].props.t.isString;

    // List prints abilities
    let r = runEdit(['list', pg]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.stdout, /older page/);

    const marker = name === 'euv-guided-story.html' ? ' (edited)' : ' (수정됨)';
    if (hasBeats) {
      const beatId = `${ch0.id}.1`;
      r = runEdit(['take', pg, beatId, 'text']);
      assert.equal(r.code, 0, r.out);
      const fText = join(editDir, `${beatId}.text.txt`);
      writeFileSync(fText, editWorkFile(readFileSync(fText, 'utf8'), '문장 확인 수정', (l) => l.replace(/^t: (.*)$/, 't: $1' + marker)), 'utf8');
    } else {
      // Older page without beats (e.g. euv-guided-story.html): edit chapter card lead/name
      r = runEdit(['take', pg, ch0.id, 'card']);
      assert.equal(r.code, 0, r.out);
      const fCard = join(editDir, `${ch0.id}.card.txt`);
      writeFileSync(fCard, editWorkFile(readFileSync(fCard, 'utf8'), '제목 확인 수정', (l) => l.replace(/^name: (.*)$/, 'name: $1' + marker)), 'utf8');
    }
    r = runEdit(['put', pg, '--as-asked']);
    assert.equal(r.code, 0, `${name} put failed: ${r.out}`);
    assert.ok(readFileSync(pg, 'utf8').includes(marker));

    // Create a simulated newer version of the older page (changing a different chapter's beat or name)
    const v2 = join(dir, 'v2.html');
    const chLast = m0.index.chapters[m0.index.chapters.length - 1];
    const targetLast = (chLast.beats[0] && chLast.beats[0].props.t && chLast.beats[0].props.t.isString)
      ? chLast.beats[0].props.t
      : chLast.props.name;
    const v2Marker = name === 'euv-guided-story.html' ? ' [v2]' : ' [새버전]';
    const v2Raw = m0.raw.slice(0, targetLast.start) + encodeJsString(targetLast.value + v2Marker, targetLast.quote) + m0.raw.slice(targetLast.end);
    writeFileSync(v2, v2Raw, 'utf8');

    // Merge keeps our fix AND adopts the newer version's change!
    r = runEdit(['merge', pg, v2]);
    assert.equal(r.code, 0, `${name} merge failed: ${r.out}`);
    assert.match(r.stdout, /1 carried over/);
    const merged = readFileSync(pg, 'utf8');
    assert.ok(merged.includes(marker), `${name}: remote fix lost during merge`);
    assert.ok(merged.includes(v2Marker), `${name}: incoming change missing after merge`);
  }
});

test('Section 8: SKILL.md and references stay within strict line limits', () => {
  const limits = [
    ['skills/guided-story-edit/SKILL.md', 80],
    ['skills/guided-story-edit/references/korean.md', 60],
    ['skills/guided-story-edit/references/picture.md', 60],
    ['skills/guided-story-edit/references/model.md', 80],
    ['skills/guided-story-edit/references/closeup.md', 40]
  ];
  for (const [rel, max] of limits) {
    const lines = readFileSync(resolve(rel), 'utf8').trimEnd().split('\n').length;
    assert.ok(lines <= max, `${rel} is ${lines} lines (limit ${max})`);
  }
});
