import { existsSync, mkdirSync, mkdtempSync, rmSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir, homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { resolveTarget } from './find.mjs';
import { editDirOf, getLatestHistory } from './store.mjs';

export function findBrowser(explicitPath) {
  const given = explicitPath || process.env.GS_BROWSER;
  if (given && existsSync(given)) return given;
  const c = [];
  const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  pf.forEach((d) => {
    c.push(join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    c.push(join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    c.push(join(d, 'Chromium', 'Application', 'chrome.exe'));
  });
  c.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  );
  ['/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome'].forEach((d) => {
    ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome']
      .forEach((n) => c.push(join(d, n)));
  });
  [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ms-playwright'),
    join(homedir(), '.cache', 'ms-playwright'),
    join(homedir(), 'Library', 'Caches', 'ms-playwright')
  ].filter(Boolean).forEach((root) => {
    if (!existsSync(root)) return;
    try {
      readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse().forEach((d) => {
        ['chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']
          .forEach((p) => c.push(join(root, d, p)));
      });
    } catch { /* ignore */ }
  });
  return c.find((p) => existsSync(p)) || null;
}

function captureOne(browser, htmlPath, query, outPng, width = 1440, height = 900) {
  return new Promise((done) => {
    const prof = mkdtempSync(join(tmpdir(), 'gs-edit-shot-'));
    const url = pathToFileURL(htmlPath).href + '?shot=' + encodeURIComponent(query).replace(/%2F/g, '/').replace(/%40/g, '@');
    const args = [
      '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--hide-scrollbars', '--mute-audio', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      '--force-device-scale-factor=1', '--user-data-dir=' + prof,
      `--window-size=${width},${height}`, '--virtual-time-budget=4500',
      '--screenshot=' + outPng, url
    ];
    const ch = spawn(browser, args, { stdio: 'ignore' });
    const timer = setTimeout(() => { try { ch.kill(); } catch { /* ignore */ } }, 45000);
    ch.on('close', () => {
      clearTimeout(timer);
      try { rmSync(prof, { recursive: true, force: true }); } catch { /* ignore */ }
      done(existsSync(outPng) && statSync(outPng).size > 2000);
    });
    ch.on('error', () => {
      clearTimeout(timer);
      try { rmSync(prof, { recursive: true, force: true }); } catch { /* ignore */ }
      done(false);
    });
  });
}

export async function runShot(model, pagePath, targetId, { browserPath, atSec = 6, noBrowser = false } = {}, editCmdPrefix) {
  const absPage = resolve(pagePath);
  if (!model.abilities.hasShotMode) {
    return {
      ok: true,
      code: 0,
      lines: [
        'OK shot: skipped (this page does not support ?shot= mode)',
        'not done  no picture was taken, so how it looks is unchecked',
        'NEXT: tell the user that pictures are not supported on this older page.'
      ]
    };
  }
  const browser = noBrowser ? null : findBrowser(browserPath);
  if (!browser) {
    return {
      ok: true,
      code: 0,
      lines: [
        'OK shot: skipped (no Chromium-based browser found)',
        'not done  no picture was taken (no browser found), so how it looks is unchecked',
        'NEXT: tell the user that no browser was available to photograph the beat.'
      ]
    };
  }

  const target = resolveTarget(model, targetId);
  if (!target || target.kind !== 'beat') {
    return {
      ok: false,
      code: 2,
      lines: [
        `FAILED: "${targetId}" is not a beat id (e.g. hose.3 or #lv2/hose.3)`,
        `NEXT: ${editCmdPrefix} shot "${absPage}" <id>`
      ]
    };
  }

  const shotsDir = join(editDirOf(absPage), 'shots');
  mkdirSync(shotsDir, { recursive: true });
  const q = `lv${target.primary.L}/${target.step.id}.${target.primary.beatNum}@${atSec}`;
  const slug = target.id.replace(/[^A-Za-z0-9._-]+/g, '_');

  const afterPng = join(shotsDir, `${slug}-after.png`);
  const okAfter = await captureOne(browser, absPage, q, afterPng);

  let beforePng = null;
  let okBefore = false;
  const latest = getLatestHistory(absPage);
  if (latest && latest.beforeHtml) {
    const tmpDir = mkdtempSync(join(tmpdir(), 'gs-edit-before-'));
    const tmpHtml = join(tmpDir, 'before.html');
    writeFileSync(tmpHtml, latest.beforeHtml, 'utf8');
    beforePng = join(shotsDir, `${slug}-before.png`);
    okBefore = await captureOne(browser, tmpHtml, q, beforePng);
    try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  if (!okAfter) {
    return {
      ok: false,
      code: 1,
      lines: [
        `FAILED: headless browser did not produce a screenshot for ${target.id}`,
        'not done  no picture was taken, so how it looks is unchecked',
        'NEXT: tell the user that photographing the beat failed.'
      ]
    };
  }

  const lines = [`OK shot ${target.id} (${q}):`];
  if (okBefore && beforePng) lines.push(`  before  ${beforePng.replace(/\\/g, '/')}`);
  lines.push(`  after   ${afterPng.replace(/\\/g, '/')}`);
  lines.push('NEXT: open the picture(s) to check how the beat looks, or stop if done.');
  return { ok: true, code: 0, lines, beforePng: okBefore ? beforePng : null, afterPng };
}
