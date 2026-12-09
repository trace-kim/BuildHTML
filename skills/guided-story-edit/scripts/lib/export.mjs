import { existsSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename, resolve } from 'node:path';

// Check if a `<name>-src/` source folder sits beside the page (Section 9 step 5).
export function findSiblingSrcDir(pagePath) {
  const abs = resolve(pagePath);
  const name = basename(abs).replace(/\.html?$/i, '');
  const candidate = join(dirname(abs), name + '-src');
  if (existsSync(candidate)) return candidate;
  return null;
}

// Export topic source files from a skill-built page using its manifest file map (Section 9 step 5).
export function runExport(model, pagePath, outFolder, editCmdPrefix) {
  const absPage = resolve(pagePath);
  if (!model.abilities.hasFileMap) {
    return {
      ok: false,
      code: 1,
      lines: [
        'FAILED: this page has no manifest file map (cannot export separate source files from an older page)',
        'NEXT: use find/take/put directly on the HTML file instead.'
      ]
    };
  }
  const dest = resolve(outFolder || join(dirname(absPage), basename(absPage).replace(/\.html?$/i, '') + '-src'));
  if (existsSync(dest)) {
    const existing = readdirSync(dest);
    if (existing.length > 0) {
      return {
        ok: false,
        code: 1,
        lines: [
          `FAILED: destination folder is not empty: ${dest.replace(/\\/g, '/')}`,
          `NEXT: choose a new empty folder: ${editCmdPrefix} export "${absPage}" <empty-folder>`
        ]
      };
    }
  }
  mkdirSync(dest, { recursive: true });
  const written = [];

  for (const p of model.pieces) {
    if (p.isEngine) continue;
    writeFileSync(join(dest, p.label), p.text, 'utf8');
    written.push(p.label);
  }
  if (model.regions.about) {
    const aboutText = model.regions.about.text + (model.aboutSuffix || '\n');
    writeFileSync(join(dest, 'about.html'), aboutText, 'utf8');
    written.push('about.html');
  }
  if (model.regions.topicCss && model.regions.topicCss.trim()) {
    writeFileSync(join(dest, 'style.css'), model.regions.topicCss.trim() + '\n', 'utf8');
    written.push('style.css');
  }

  return {
    ok: true,
    code: 0,
    dest,
    written,
    lines: [
      `OK export: wrote ${written.length} source files to ${dest.replace(/\\/g, '/')}`,
      `files     ${written.join(', ')}`,
      `kind      ${model.abilities.isLite ? 'guided-story-lite' : 'guided-story'}`,
      'NEXT: edit files in that folder and rebuild with the matching authoring skill build.mjs.'
    ]
  };
}
