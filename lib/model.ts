// Token Launch Radar — model `radar-2 v2` (Node 22, standard library only, erasable TypeScript).
//
// What it does, in one place, so main.ts stays thin:
//   1. Parse the sealed snapshot (/input/snapshot.json): 758 protocols, 40 on the watchlist.
//   2. Price every protocol from the snapshot's own figures only:
//        implied = TVL x category multiple, growth and maturity set to 1.0 (control only).
//      The category multiple is the median MCAP/TVL of the live-token protocols in the same
//      category inside this snapshot, computed at FAMILY level (one comparable per live token):
//        - protocols sharing a ticker are grouped; PUMP and SWAP are split by protocol
//          (PumpBTC vs PumpSwap, Team Finance vs HyperSwap v2/v3 are different protocols),
//          every other multi-row ticker is versions of one protocol, so its TVL is summed;
//        - each family's multiple is winsorized at the 90th percentile;
//        - the global median is the median of the winsorized multiples;
//        - a category multiple is claimed only with n >= 3 families, shrunk toward the global
//          median with pseudo-count k = 3 and capped at 3.0x; otherwise the global median.
//      No protocol name is special-cased in the valuation: the same function scores every row.
//   3. Choose the board: every protocol that passes the eligibility rule (pre-token, not a
//      wrapped/staked/bridged product, not a CEX, no version marker) — 198 rows — minus the 63
//      sub-product rows named in data/analysis.json. Those 63 are child products of a parent
//      protocol (found by the 2026-12-08 live DefiLlama cross-check, parentProtocol); ranking
//      one would count the parent's single future token twice. The snapshot carries no
//      parentProtocol field, so the list is documented data, not valuation. USDD and dTAO stay:
//      they are on the official watchlist, so dropping them would break the coverage gate;
//      they carry a qualification-doubtful flag instead.
//   4. Farm plans: six steps per row, generated from the protocol's own record (category,
//      chains, TVL, age) — the same template the dashboard's page uses, so board.json and the
//      page never disagree.
//   5. The dashboard's data: the compact CATS / MULTS / ROWS constants the page embeds.
//
// Determinism: no clocks, no randomness, no network, no environment reads. The same snapshot
// bytes in give the same board.json bytes out.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    base_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
  };
  flags: string[];
  farm_steps: string[];
}

/** The analysis data in data/analysis.json: documented exclusions and advisory flags. */
export interface AnalysisData {
  removed_subproducts: { slug: string; parent: string | null; reason: string }[];
  flags: Record<string, string[]>;
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** Round-half-even, as Python's round() does it: the exact tie goes to the even neighbour. */
function roundHalfEven(x: number): number {
  const f = Math.floor(x);
  const diff = x - f;
  if (diff < 0.5) return f;
  if (diff > 0.5) return f + 1;
  return f % 2 === 0 ? f : f + 1;
}

/** Round to 4 decimal places, half-even. */
const round4 = (n: number): number => roundHalfEven(n * 1e4) / 1e4;

/** A whole number, half-even. */
const roundInt = (n: number): number => roundHalfEven(n);

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The median of numbers (the mean of the middle two when even). */
function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (n === 0) throw new SnapshotError('median of nothing');
  return n % 2 === 1 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2;
}

/** The 90th percentile with linear interpolation (the same rule the reference build used). */
function p90(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (n === 1) return s[0]!;
  const i = 0.9 * (n - 1);
  const lo = Math.floor(i);
  const frac = i - lo;
  return s[lo]! * (1 - frac) + s[Math.min(lo + 1, n - 1)]! * frac;
}

// ---------------------------------------------------------------- families

/** Two tickers where different protocols share one symbol: split by protocol, never merge. */
const SPLIT: Record<string, { liveSlug: string; excludedSlugs: string[] }> = {
  PUMP: {
    liveSlug: 'pumpbtc',
    excludedSlugs: ['pumpswap'],
  },
  SWAP: {
    liveSlug: 'team-finance',
    excludedSlugs: ['hyperswap-v2', 'hyperswap-v3'],
  },
};

interface Family {
  symbol: string;
  slug: string;
  category: string | null;
  tvl: number;
  mcap: number;
}

/**
 * One comparable per live token: protocols sharing a ticker are grouped, their TVL summed
 * (non-overlapping rows of one protocol), except the SPLIT tickers, whose rows belong to
 * different protocols and are kept apart.
 */
function liveFamilies(protocols: SnapshotProtocol[]): Family[] {
  const bySymbol = new Map<string, SnapshotProtocol[]>();
  for (const p of protocols) {
    if (!p.symbol) continue;
    const rows = bySymbol.get(p.symbol);
    if (rows) rows.push(p);
    else bySymbol.set(p.symbol, [p]);
  }
  const families: Family[] = [];
  for (const [symbol, rows] of bySymbol) {
    const live = rows.filter((r) => r.mcap_usd !== null && r.mcap_usd > 0 && r.tvl_usd > 0);
    if (live.length === 0) continue;
    if (live.length !== 1) throw new SnapshotError(`ticker ${symbol} has ${live.length} live rows`);
    const lr = live[0]!;
    const split = SPLIT[symbol];
    let tvl: number;
    if (split) {
      if (lr.slug !== split.liveSlug) throw new SnapshotError(`ticker ${symbol} live row is ${lr.slug}, not ${split.liveSlug}`);
      const kept = rows.filter((r) => !split.excludedSlugs.includes(r.slug));
      tvl = kept.reduce((n, r) => n + (r.tvl_usd || 0), 0);
    } else {
      tvl = rows.reduce((n, r) => n + (r.tvl_usd || 0), 0);
    }
    families.push({ symbol, slug: lr.slug, category: lr.category, tvl, mcap: lr.mcap_usd! });
  }
  return families;
}

/** The category multiples: median MCAP/TVL per category, winsorized, shrunk, capped. */
export function categoryMultiples(protocols: SnapshotProtocol[]): { multiples: Map<string | null, number>; globalMedian: number; familyCount: number } {
  const families = liveFamilies(protocols);
  const raw = families.map((f) => f.mcap / f.tvl);
  const cap = p90(raw);
  const win = raw.map((m) => Math.min(m, cap));
  const gmed = median(win);
  const byCat = new Map<string | null, number[]>();
  families.forEach((f, i) => {
    const ms = byCat.get(f.category);
    if (ms) ms.push(win[i]!);
    else byCat.set(f.category, [win[i]!]);
  });
  const multiples = new Map<string | null, number>();
  for (const [c, ms] of byCat) {
    if (ms.length >= 3) {
      const med = median(ms);
      multiples.set(c, Math.min(3.0, (ms.length * med + 3 * gmed) / (ms.length + 3)));
    } else {
      multiples.set(c, gmed);
    }
  }
  return { multiples, globalMedian: gmed, familyCount: families.length };
}

// ---------------------------------------------------------------- eligibility

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** A whole word wrapped / staked / staking in a name. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** Exchange names a protocol name must not start with. */
const EXCHANGES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];
/** Categories the board never ranks. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token, not an exchange, not a wrapped /
 * staked / bridged product, not a versioned pool. This is the house watchlist's rule, applied
 * to the whole board. */
export function isRankable(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  if (EXCHANGES.some((e) => p.name.startsWith(e))) return false;
  if (VERSIONED.test(p.name)) return false;
  return true;
}

// ---------------------------------------------------------------- farm plans

/** A farm step: the action, what it costs, and how long it takes. */
interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('curator') || c.includes('allocator') || c.includes('liquidity manager')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('farm') || c.includes('indexes')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('payment')) return `Route $${capital} of payments through ${name} on ${chain} and keep the receipts.`;
  if (c.includes('chain')) return `Deposit $${capital} into ${name} on ${chain} and use its agent feature once a week.`;
  if (c.includes('basis')) return `Deposit $${capital} into ${name}'s basis position on ${chain} and keep it open.`;
  if (c.includes('restak') || c.includes('staking')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chains, TVL, age), never from a hand-written list.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about $${capital === 150 ? 8 : 4} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.`,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

// ---------------------------------------------------------------- the board

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, analysis: AnalysisData): BoardRow[] {
  const { multiples, globalMedian } = categoryMultiples(snapshot.protocols);
  const removed = new Set(analysis.removed_subproducts.map((r) => r.slug));
  const chosen = snapshot.protocols.filter((p) => isRankable(p) && !removed.has(p.slug));
  const scored = chosen.map((p) => {
    const age = ageDays(snapshot.as_of, p.listed_at);
    const rawGrowth = finite(p.change_7d, 0);
    const growthPct = Math.min(120, Math.max(-60, rawGrowth));
    const mult = multiples.get(p.category) ?? globalMedian;
    const implied = Math.max(1, roundInt(p.tvl_usd * mult));
    return { p, age, growthPct, mult, implied };
  });
  // Stable sort: no two rows share an implied value on this snapshot, so the order is total.
  scored.sort((a, b) => b.implied - a.implied);
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      base_multiple: round4(s.mult),
      growth_pct: s.growthPct,
      growth_multiplier: 1.0,
      maturity_multiplier: 1.0,
      age_days: s.age,
    },
    flags: analysis.flags[s.p.slug] ?? [],
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

// ---------------------------------------------------------------- the dashboard's data

/** One dashboard row, as the page embeds it: [name, category, TVL, implied, multiple, chain 1, chain 2, chain count, age, flag bits, 7d change]. */
export type DashboardTuple = [string, number, number, number, number, string, string, number, number | null, number, number | null];

/** The flag bits the page uses: 4 = on the watchlist, 1 = qualification-doubtful, 2 = token live since the snapshot. */
function flagBits(row: BoardRow, watchlist: Set<string>): number {
  let bits = watchlist.has(row.slug) ? 4 : 0;
  if (row.flags.some((f) => f.startsWith('watchlist-required'))) bits |= 1;
  if (row.flags.some((f) => f.startsWith('token_live'))) bits |= 2;
  return bits;
}

/** The dashboard's embedded data, from the board: sorted categories, sorted multiples, one tuple per row. */
export function dashboardData(board: BoardRow[], snapshot: Snapshot): { cats: (string | null)[]; mults: number[]; rows: DashboardTuple[] } {
  const cats = [...new Set(board.map((r) => r.category))].sort((a, b) => (a ?? '') < (b ?? '') ? -1 : (a ?? '') > (b ?? '') ? 1 : 0);
  const mults = [...new Set(board.map((r) => r.model.base_multiple))].sort((a, b) => a - b);
  const watchlist = new Set(snapshot.watchlist);
  const rows: DashboardTuple[] = board.map((r) => [
    r.name,
    cats.indexOf(r.category),
    r.tvl_usd,
    r.implied_value_usd,
    mults.indexOf(r.model.base_multiple),
    r.chains[0] ?? '',
    r.chains[1] ?? '',
    r.chains.length,
    r.age_days,
    flagBits(r, watchlist),
    r.change_7d,
  ]);
  return { cats, mults, rows };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}
