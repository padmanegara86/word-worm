// Word Worm — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ beside it into the
// output folder (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// /output/dossier.json with buildDossier from the vendored make.fun
// library, under the competition's own caps. Run it locally with:
//   mkdir -p /tmp/word-worm-out && MAKEFUN_OUTPUT_DIR=/tmp/word-worm-out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, as this competition states them: the dossier text is
// capped at 160 KiB, at most 4 screenshots of 256 KiB each, and game/ holds
// at most 993 files and directories totalling 48 MiB, no path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- what went wrong, in plain words --------------------------------------
// buildDossier stops at the first thing it refuses. This walk re-checks the
// same output folder and lists every refusal it can find, so a local run
// shows all of them at once instead of one at a time.

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');

  // game/: count every entry, add up the bytes, flag over-long paths.
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const overlong: string[] = [];
  const walk = (folder: string, rel: string) => {
    let listing;
    try {
      listing = readdirSync(folder, { withFileTypes: true });
    } catch {
      problems.push(`game/${rel} cannot be read`);
      return;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        overlong.push(path);
      }
      const full = join(folder, entry.name);
      const stat = lstatSync(full);
      if (stat.isDirectory()) walk(full, path);
      else if (stat.isFile()) bytes += stat.size;
      else problems.push(`game/${path} is a link or special file, not a plain file`);
    }
  };
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing (the folder of static files, index.html at its root)');
  } else {
    walk(gameDir, '');
    if (entries > (caps.game_max_files ?? 993)) {
      problems.push(`game/ holds ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files ?? 993)})`);
    }
    if (bytes > (caps.game_max_bytes ?? 50331648)) {
      problems.push(`game/ totals ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes ?? 50331648)})`);
    }
    for (const path of overlong.slice(0, 5)) {
      problems.push(`game/${path} is a path over ${fmt(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)} bytes`);
    }
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) problems.push('game/index.html is missing');
    else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${fmt(lstatSync(index).size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain image files, in name order, within their caps.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (it holds the screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > maxShots) {
      problems.push(`screenshots/ holds ${shots.length} files (max ${maxShots}): ${shots.join(', ')}`);
    }
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: the name must be letters, digits and . _ -, 1 to 128 characters`);
      }
      if (lstatSync(full).size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${fmt(lstatSync(full).size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = readFileSync(full).subarray(0, 8);
      const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }

  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} ${problems.length === 1 ? 'reason' : 'reasons'}):`,
    ...problems.map((line) => `  - ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
