// Token Radar entry point (Node 22, standard library only).
//
// Reads the sealed snapshot, scores it with lib/model.ts, and writes the
// submission into the output directory:
//
//   board.json            the ranked board, {"rows": [...]}
//   dashboard/            the static page, with app.js data lines (CATS,
//                         MULTS, ROWS) regenerated from the same board
//   screenshots/          the three views of the page
//   dossier.json          the judge's summary, via vendor/makefun-board.ts
//
// The program is deterministic: no clock, no randomness, no network. Run
// it twice and the outputs are byte-identical. If the board would fail the
// gate — a missing watchlist slug, a broken rank order, a bad farm plan —
// it exits without writing anything, instead of handing in a board the
// scorer refuses.
//
//   node main.ts --input /input/snapshot.json --output /output
//   MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
//
// Outside the grading container the input defaults to /input/snapshot.json
// and the output to /output, or MAKEFUN_OUTPUT_DIR when that is set.

import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildBoard, dashboardData, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

/** Where this file lives: the repository root, beside dashboard/ and screenshots/. */
const repoRoot = fileURLToPath(new URL('.', import.meta.url));

/** The dossier's text cap, and the caps the scorer refuses past. */
const DOSSIER_TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_LIMIT = { max: 4, max_bytes: 524_288 };
const DASHBOARD_LIMIT = { max_files: 400, max_bytes: 4_194_304 };
const DOSSIER_LIMIT_BYTES = 1_572_864;

/** A screenshot name the dossier accepts. */
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** Fail loudly with a message on stderr and a non-zero exit. */
function fail(message: string, code = 1): never {
  process.stderr.write(`token radar: ${message}\n`);
  process.exit(code);
}

/** The value after `--name value` or `--name=value`, or the fallback. */
function option(name: string, fallback: string): string {
  const args = process.argv.slice(2);
  const at = args.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < args.length) return args[at + 1]!;
  const joined = args.find((a) => a.startsWith(`--${name}=`));
  return joined === undefined ? fallback : joined.slice(name.length + 3);
}

// ------------------------------------------------------------------ inputs

const inputArg = option('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  fail(`no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input`, 2);
}
const outDir = option('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

let snapshotText: string;
try {
  snapshotText = readFileSync(inputFile, 'utf8');
} catch {
  fail(`cannot read ${inputFile}`, 2);
}
const snapshot = parseSnapshot(snapshotText);
const board = buildBoard(snapshot);
const issue = boardIssue(board, snapshot);
if (issue !== null) fail(`the model wrote a board the gate refuses: ${issue}`);

// ------------------------------------------------------------------ dashboard data lines

/**
 * JSON the way the dashboard's data lines spell it: a comma followed by a
 * space between items, a colon followed by a space between a key and its
 * value — except the ROWS line, which packs its rows tight with bare
 * commas. The dashboard source was written with those two spellings, and
 * the regenerated lines must match them byte for byte.
 */
function pythonJson(value: unknown, compact = false): string {
  const comma = compact ? ',' : ', ';
  const colon = compact ? ':' : ': ';
  if (value === null) return 'null';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`dashboard data holds a non-finite number: ${value}`);
    return JSON.stringify(value);
  }
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) return `[${value.map((v) => pythonJson(v, compact)).join(comma)}]`;
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}${colon}${pythonJson(v, compact)}`).join(comma)}}`;
  }
  throw new Error(`dashboard data holds a ${typeof value}, which has no JSON form`);
}

/**
 * Rewrite one data line of the dashboard script: the statement that
 * declares `name` is replaced whole, however many lines it spans, with a
 * fresh single-line declaration carrying `value`. Anything else in the
 * script is left exactly as the repository holds it, so the page's code is
 * the repository's code and only its data is regenerated.
 */
function rewriteDataLine(script: string, name: string, value: unknown, compact = false): string {
  const lines = script.split('\n');
  const startPattern = new RegExp(`^(\\s*)(?:const|let|var)\\s+${name}\\s*=`);
  let start = -1;
  let indent = '';
  for (let i = 0; i < lines.length; i++) {
    const found = startPattern.exec(lines[i]!);
    if (found !== null) {
      start = i;
      indent = found[1]!;
      break;
    }
  }
  if (start === -1) fail(`dashboard/app.js has no ${name} data line to regenerate`);
  let end = start;
  while (end < lines.length && !/;\s*$/.test(lines[end]!)) end++;
  if (end >= lines.length) fail(`dashboard/app.js ${name} data line never ends`);
  lines.splice(start, end - start + 1, `${indent}const ${name}=${pythonJson(value, compact)};`);
  return lines.join('\n');
}

/** The dashboard script with its three data lines regenerated from this run's board. */
function regenerateDashboardScript(script: string): string {
  const data = dashboardData(board, snapshot.watchlist);
  let next = rewriteDataLine(script, 'CATS', data.cats);
  next = rewriteDataLine(next, 'MULTS', data.mults);
  next = rewriteDataLine(next, 'ROWS', data.rows, true);
  return next;
}

// ------------------------------------------------------------------ outputs

/** Copy one directory's regular files into `to`, skipping dot-names. Returns the names copied. */
function copyDirectory(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    // copyFileSync keeps the source file's mode: a read-only repository
    // (the grader mounts /bot 0444) would leave a read-only copy behind,
    // and the dashboard rewrite below could not overwrite app.js. Make
    // every copy 0644, readable by any user as the grader requires.
    const dest = join(to, name);
    copyFileSync(path, dest);
    chmodSync(dest, 0o644);
    copied.push(name);
  }
  return copied;
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);

const dashboardSource = join(repoRoot, 'dashboard');
const dashboardTarget = join(outDir, 'dashboard');
const copiedDashboard = copyDirectory(dashboardSource, dashboardTarget);
if (!copiedDashboard.includes('app.js') || !copiedDashboard.includes('index.html')) {
  fail('dashboard/ must hold index.html and app.js');
}
const appJsPath = join(dashboardTarget, 'app.js');
const regenerated = regenerateDashboardScript(readFileSync(appJsPath, 'utf8'));
for (const name of ['CATS', 'MULTS', 'ROWS']) {
  if (!regenerated.includes(`const ${name}=`)) fail(`regenerated dashboard/app.js lost its ${name} data line`);
}
writeFileSync(appJsPath, regenerated);

const shots = copyDirectory(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
if (shots.length < 3) {
  fail(`screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view`);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) fail(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters`);
  if (statSync(join(outDir, 'screenshots', name)).size > SCREENSHOT_LIMIT.max_bytes) {
    fail(`screenshots/${name} is over the 512 KiB cap`);
  }
}

// The dossier is written last: the scorer rebuilds it from this output and compares bytes.
const dossier = buildDossier(outDir, {
  text_max_bytes: DOSSIER_TEXT_MAX_BYTES,
  screenshots: SCREENSHOT_LIMIT,
  dashboard: DASHBOARD_LIMIT,
});
if (dossier.length > DOSSIER_LIMIT_BYTES) fail(`dossier.json is ${dossier.length} bytes, over the 1.5 MiB cap`);
writeFileSync(join(outDir, 'dossier.json'), dossier);

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored\n` +
    `token radar: wrote ${join(outDir, 'board.json')}, ${join(outDir, 'dashboard')} (${copiedDashboard.length} files), ` +
    `${join(outDir, 'screenshots')} (${shots.length} images) and ${join(outDir, 'dossier.json')} (${dossier.length} bytes)\n`,
);
