import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ACORN_PATH = join(here, '..', 'vendor', 'acorn.mjs');
export const EXPECTED_ACORN_SHA256 = '76254fc76529713b4dfd2532972d17a991ffd9aafeebb1f977445b5506b9fb0b';

let cached = null;

export async function loadAcorn() {
  if (cached) return cached;
  const bytes = readFileSync(ACORN_PATH);
  const sha = createHash('sha256').update(bytes).digest('hex');
  if (sha !== EXPECTED_ACORN_SHA256) {
    throw new Error('vendored acorn.mjs hash mismatch: ' + sha + ' (expected ' + EXPECTED_ACORN_SHA256 + ')');
  }
  cached = await import(pathToFileURL(ACORN_PATH).href);
  return cached;
}
