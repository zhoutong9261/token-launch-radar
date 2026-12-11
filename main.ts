// Token Launch Radar — entry program (Node 22, standard library only).
//
// The program reads the sealed snapshot from /input/snapshot.json (or --input <file|dir>),
// scores every pre-token protocol with the model in lib/model.ts, writes the ranked board to
// /output/board.json, and copies this repository's dashboard/ and screenshots/ to /output.
// The dashboard's page embeds its data as three constants (CATS / MULTS / ROWS in app.js);
// this program regenerates those constants from the same board, so the page and the board
// never disagree. Last, it writes /output/dossier.json, the summary the judge reads, with
// the vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildBoard, dashboardData, parseSnapshot } from './lib/model.ts';
import type { AnalysisData } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

/** The scorer's own caps (reference/gate.json): the text cap shapes the bytes, the rest refuse. */
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** --name <value> out of the arguments, or the fallback. */
function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((a) => a.startsWith(`--${name}=`));
  return withEquals === undefined ? fallback : withEquals.slice(name.length + 3);
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const analysisPath = join(here, 'data', 'analysis.json');
if (!existsSync(analysisPath)) {
  process.stderr.write(`token radar: no analysis data at ${analysisPath}\n`);
  process.exit(2);
}
const analysis = JSON.parse(readFileSync(analysisPath, 'utf8')) as AnalysisData;

const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const board = buildBoard(snapshot, analysis);
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);

/** Copy one directory's regular files into `to`, skipping names that start with a dot. */
function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    copied.push(name);
  }
  return copied;
}

const dashOut = join(out, 'dashboard');
mkdirSync(dashOut, { recursive: true });
copyFileSync(join(here, 'dashboard', 'index.html'), join(dashOut, 'index.html'));
copyFileSync(join(here, 'dashboard', 'styles.css'), join(dashOut, 'styles.css'));

/**
 * Regenerate the page's embedded data from the board just scored: the three constants the
 * page opens with. Everything else in app.js is the page's code and is copied as written.
 * The constants are written in the page's own spellings (categories and multiples joined
 * with ', ', rows compact), so a rebuild of the same board writes the same bytes.
 */
const appJs = readFileSync(join(here, 'dashboard', 'app.js'), 'utf8');
const { cats, mults, rows } = dashboardData(board, snapshot);
const catsLine = `const CATS=[${cats.map((c) => JSON.stringify(c)).join(', ')}];`;
const multsLine = `const MULTS=[${mults.map((m) => String(m)).join(', ')}];`;
const rowsLine = `const ROWS=[${rows.map((r) => JSON.stringify(r)).join(',')}];`;
const lines = appJs.split('\n');
let replaced = 0;
for (let i = 0; i < lines.length; i++) {
  if (lines[i]!.startsWith('const CATS=')) {
    lines[i] = catsLine;
    replaced++;
  } else if (lines[i]!.startsWith('const MULTS=')) {
    lines[i] = multsLine;
    replaced++;
  } else if (lines[i]!.startsWith('const ROWS=')) {
    lines[i] = rowsLine;
    replaced++;
  }
}
if (replaced !== 3) {
  process.stderr.write(`token radar: dashboard/app.js holds ${replaced} of the 3 data constants (CATS, MULTS, ROWS)\n`);
  process.exit(1);
}
writeFileSync(join(dashOut, 'app.js'), lines.join('\n'));

const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

// The dossier is written last: the scorer rebuilds it from this /output and compares bytes.
writeFileSync(join(out, 'dossier.json'), buildDossier(out, { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, dashboard: { max_files: 400, max_bytes: 4_194_304 } }));

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored\n` +
    `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'dashboard')} (3 files), ${join(out, 'screenshots')} (${shots.length} images) and ${join(out, 'dossier.json')}\n`,
);
