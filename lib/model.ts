// Token Radar model, version radar-2 v2.
//
// One sealed snapshot in, one ranked board out. The score of a protocol is
// its snapshot TVL times a category multiple, nothing else: growth and
// maturity are carried as 1.0 in this version, kept only as a control.
//
// The category multiple is the median MCAP/TVL of the live-token protocols
// in the same category, computed inside the snapshot itself. A live token
// counts once per protocol, not once per row: rows that share a ticker are
// grouped by protocol, and when two different protocols happen to share a
// ticker their rows are split apart instead of merged. Each live multiple
// is winsorized at the 90th percentile before any median is taken, a
// category multiple is only claimed with at least three live comparables,
// and with three or more it is shrunk toward the global median with a
// pseudo-count of three and capped at 3.0x. Otherwise the global median
// stands in. All rounding that lands in the board is round-half-even, the
// way Python's round works, so the numbers match an independent recompute.
//
// The board ranks the pre-token protocols that pass the watchlist's own
// eligibility rule, minus the child-product rows named below. Those rows
// are sub-products of a parent protocol; keeping them would price the
// parent's single future token once per child row. The official watchlist
// itself is the floor: every one of its slugs must appear in the board.

/** One protocol entry of the sealed snapshot: exactly its ten fields. */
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

/** The sealed snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** One row of board.json. */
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

/** The category multiples the dashboard shows, and the two global figures. */
export interface CategoryMultiples {
  /** Category multiple actually used, by category, full precision. */
  used: Map<string, number>;
  /** The winsorized global median, used wherever a category has too few comparables. */
  globalMedian: number;
  /** The 90th-percentile winsor cap. */
  p90: number;
}

/** Why a snapshot cannot be scored. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

/** This model's version label, shown by the dashboard. */
export const MODEL_VERSION = 'radar-2-v2';

const DAY_MS = 86_400_000;
const SHRINK_K = 3;
const MIN_COMPARABLES = 3;
const MULTIPLE_CAP = 3.0;

// ------------------------------------------------------------------ rounding

/**
 * Round to a whole number, halves to even, the way Python's round does.
 * A scaled value within a hair of a half is treated as a tie; anything
 * further away rounds to the nearer neighbour.
 */
export function roundHalfEven(value: number): number {
  const floor = Math.floor(value);
  const frac = value - floor;
  const eps = 1e-6;
  if (frac > 0.5 + eps) return floor + 1;
  if (frac < 0.5 - eps) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

/** Round to four decimals, halves to even. */
export function round4(value: number): number {
  return roundHalfEven(value * 10_000) / 10_000;
}

// ------------------------------------------------------------------ statistics

/** The median of a non-empty list. */
function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * The 90th percentile with linear interpolation between the two nearest
 * order statistics, matching the usual percentile definition used when the
 * method was first validated.
 */
function percentile90(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  if (n === 1) return sorted[0]!;
  const pos = 0.9 * (n - 1);
  const lo = Math.floor(pos);
  const frac = pos - lo;
  return sorted[lo]! * (1 - frac) + sorted[Math.min(lo + 1, n - 1)]! * frac;
}

// ------------------------------------------------------------------ eligibility

/** Categories the watchlist rule never ranks, whatever their TVL. */
const EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

/** An exchange name at the start of a protocol name marks an exchange product. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** A wrapped, staked or staking product is a pool of another protocol's token. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** A name ending in a release marker is a versioned pool, not a protocol. */
const VERSION_TAIL = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether the snapshot records no token at all for this protocol. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * Whether the board may rank this protocol: pre-token, outside the excluded
 * categories, not a wrapped/staked product, not an exchange product and not
 * a versioned pool. This is the house watchlist's own rule, applied to the
 * whole board.
 */
export function isRankable(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  if (EXCHANGE_PREFIXES.some((prefix) => p.name.startsWith(prefix))) return false;
  if (VERSION_TAIL.test(p.name)) return false;
  return true;
}

// ------------------------------------------------------------------ child rows

/**
 * Child-product rows removed from the board in both the submitted and the
 * strict variant. Each is a sub-product of a parent protocol (live
 * cross-check, 2026-12-08); keeping one would count the parent's single
 * future token once per child row. None of them is on the watchlist, so
 * removing them cannot break coverage. Listed in the order the appendix
 * split records them.
 */
export const REMOVED_CHILD_SLUGS: readonly string[] = [
  'sentora-curator', 'bitfi-basis', 'polymarket-international', 'cian-yield-layer',
  'defi-saver-asset-management', 'mellow-core', 'circle-gateway', 'figure-markets-prime',
  'theo-network-thusd', 'figure-markets-exchange', 'extended-perps', 'aegis-yusd',
  'avant-avusd', 'ipor-fusion', 'liminal-basis', 'nado-spot', 'stellar-defi-hub',
  'solv-strategies', 'arrakis-modular', 'arcus-perps', 'usdcx', 'loopscale-lending',
  'exponent-yield-exchange', 'azverse-perps', 'ultrayield-curator', 'felix-vaults',
  'apex-omni', 'vfat.io', 'hylo-protocol', 'marginfi-lending', 'tempo-stablecoin-dex',
  'mystic-finance-lending', 'avant-aveth', 'theo-network-thbill', 'gmx-solana',
  'adrastea-validator', 'phoenix-perp', 'templar-lending', 'felix-cdp',
  'ultrayield-vaults', 'perena-vaults', 'native-credit-pool', '3jane-lending',
  'hyperbeat-earn', 'metalx-swap', 'bucket-cdp', 'katana-dex',
  'exponent-strategy-vaults', 'syncswap', 'strata-markets', 'reya-perps',
  'exponent-risk-tranching', 'icarus-cl', 'strato-cdp', 'bima-cdp', 'vault-street',
  'boros', 'valantis-sthype-restaking', 'btcfi-cdp', 'turboflow-perps',
  'aftermath-aflp', 'loopscale-curation', 'flying-tulip-ftusd',
];

// ------------------------------------------------------------------ flags

/** The one flag that doubts a row's qualification while the watchlist still requires it. */
const DOUBTFUL_FLAG =
  'watchlist-required-but-qualification-doubtful: official watchlist requires inclusion; independent qualification doubts it is a pre-token subject';

/**
 * The status code a row carries in the dashboard's ROWS line, derived once
 * from the flags above instead of re-reading their wording per row: 5 for
 * a watchlist row doubted as a pre-token subject, 6 for one whose token
 * went live after the snapshot, 0 for every other flagged or unflagged row
 * (the watchlist code, 4, is decided by membership, not by flags).
 */
function flagStatusCode(slug: string): number {
  const flags = FLAGS_BY_SLUG[slug] ?? [];
  if (flags.some((f) => f.startsWith('watchlist-required-but-qualification-doubtful'))) return 5;
  if (flags.some((f) => f.startsWith('token_live_since_snapshot:'))) return 6;
  return 0;
}
/**
 * Advisory flags, by slug. Only four rows carry one: USDD and Bittensor
 * dTAO are on the official watchlist but doubted as pre-token subjects, and
 * Doppler Finance and infiniFi launched a token after the snapshot was
 * sealed. The snapshot is the gate's authority, so all four stay ranked.
 */
export const FLAGS_BY_SLUG: Readonly<Record<string, readonly string[]>> = {
  'usdd': [DOUBTFUL_FLAG],
  'bittensor-dtao': [DOUBTFUL_FLAG],
  'doppler-finance': ['token_live_since_snapshot:doppler-finance/XDP'],
  'infinifi': ['token_live_since_snapshot:infinifi-token/INFI'],
};

// ------------------------------------------------------------------ families

/**
 * Tickers shared by two different protocols. The family's live row is the
 * named slug; the excluded slugs belong to the other protocol and must not
 * enter this family's TVL. Every other multi-row ticker groups versions or
 * product lines of one protocol, whose TVLs add up.
 */
const SPLIT_TICKERS: Readonly<Record<string, { liveSlug: string; excludedSlugs: readonly string[] }>> = {
  'PUMP': { liveSlug: 'pumpbtc', excludedSlugs: ['pumpswap'] },
  'SWAP': { liveSlug: 'team-finance', excludedSlugs: ['hyperswap-v2', 'hyperswap-v3'] },
};

interface LiveFamily {
  symbol: string;
  category: string | null;
  familyTvl: number;
  mcap: number;
}

/**
 * One live comparable per protocol: group the snapshot's rows by ticker,
 * keep the tickers with exactly one live row (a positive market cap on a
 * positive TVL), and sum the family's TVL over that ticker's rows, leaving
 * out the rows a split ticker assigns to another protocol. A ticker whose
 * rows never traded is not a comparable at all.
 */
function liveFamilies(protocols: SnapshotProtocol[]): LiveFamily[] {
  const bySymbol = new Map<string, SnapshotProtocol[]>();
  for (const p of protocols) {
    if (p.symbol === null) continue;
    const rows = bySymbol.get(p.symbol);
    if (rows === undefined) bySymbol.set(p.symbol, [p]);
    else rows.push(p);
  }
  const families: LiveFamily[] = [];
  for (const [symbol, rows] of bySymbol) {
    const live = rows.filter((r) => r.mcap_usd !== null && r.mcap_usd > 0 && r.tvl_usd > 0);
    if (live.length === 0) continue;
    if (live.length > 1) throw new SnapshotError(`ticker ${symbol} has ${live.length} live rows; one protocol, one comparable`);
    const head = live[0]!;
    const split = SPLIT_TICKERS[symbol];
    if (split !== undefined && head.slug !== split.liveSlug) {
      throw new SnapshotError(`ticker ${symbol} splits on ${split.liveSlug}, not ${head.slug}`);
    }
    const kept = split === undefined ? rows : rows.filter((r) => !split.excludedSlugs.includes(r.slug));
    const familyTvl = kept.reduce((sum, r) => sum + r.tvl_usd, 0);
    families.push({ symbol, category: head.category, familyTvl, mcap: head.mcap_usd! });
  }
  return families;
}

/**
 * The category multiples, rebuilt from the snapshot on every run. Each
 * family's raw multiple is its market cap over its family TVL, winsorized
 * at the 90th percentile; the global median is the median of the winsorized
 * multiples. A category with at least three comparables gets its own median
 * shrunk toward the global median, capped at 3.0x; any other category falls
 * back to the global median. Categories with no live comparable at all also
 * fall back, through the map lookup in the scorer.
 */
export function categoryMultiples(protocols: SnapshotProtocol[]): CategoryMultiples {
  const families = liveFamilies(protocols);
  const raw = families.map((f) => f.mcap / f.familyTvl);
  const cap = percentile90(raw);
  const winsorized = raw.map((m) => Math.min(m, cap));
  const globalMedian = medianOf(winsorized);
  const byCategory = new Map<string, number[]>();
  families.forEach((f, i) => {
    const list = byCategory.get(f.category ?? '');
    if (list === undefined) byCategory.set(f.category ?? '', [winsorized[i]!]);
    else list.push(winsorized[i]!);
  });
  const used = new Map<string, number>();
  for (const [category, multiples] of byCategory) {
    if (multiples.length >= MIN_COMPARABLES) {
      const own = medianOf(multiples);
      used.set(category, Math.min(MULTIPLE_CAP, (multiples.length * own + SHRINK_K * globalMedian) / (multiples.length + SHRINK_K)));
    } else {
      used.set(category, globalMedian);
    }
  }
  return { used, globalMedian, p90: cap };
}

// ------------------------------------------------------------------ scoring

/** Whole days from `listedAt` to `asOf`, or null when the listing date is unknown. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const start = Date.parse(`${listedAt}T00:00:00Z`);
  const end = Date.parse(`${asOf}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  return Math.max(0, Math.floor((end - start) / DAY_MS));
}

/** Seven-day growth clamped to the range the model trusts; an unreported week counts as flat. */
export function growthPct(change7d: number | null): number {
  const raw = change7d === null || !Number.isFinite(change7d) ? 0 : change7d;
  return Math.min(120, Math.max(-60, raw));
}

/** A protocol's implied value: TVL times its category multiple, at least one dollar. */
export function impliedValue(tvlUsd: number, multiple: number): number {
  return Math.max(1, roundHalfEven(tvlUsd * multiple));
}

// ------------------------------------------------------------------ farm plans

/** The first chain a protocol names, or a neutral phrase when it names none. */
function firstChain(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** The capital one farm position carries, tiered by the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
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

/** The kind of second step a category asks for. */
type StepKind =
  | 'vault'
  | 'liquidity'
  | 'supply'
  | 'yieldAsset'
  | 'basis'
  | 'margin'
  | 'agent'
  | 'stake'
  | 'stable'
  | 'payments'
  | 'cover'
  | 'predict'
  | 'deposit';

/** The second step's shape, by exact category; anything unlisted deposits USDC. */
const STEP_KIND_BY_CATEGORY: Readonly<Record<string, StepKind>> = {
  'Risk Curators': 'vault',
  'Onchain Capital Allocator': 'vault',
  'Liquidity Manager': 'vault',
  'Dexs': 'liquidity',
  'Yield': 'liquidity',
  'Yield Aggregator': 'liquidity',
  'Farm': 'liquidity',
  'Indexes': 'liquidity',
  'Leveraged Farming': 'liquidity',
  'Lending': 'supply',
  'CDP': 'supply',
  'Collateral Markets': 'supply',
  'RWA': 'yieldAsset',
  'Basis Trading': 'basis',
  'Derivatives': 'margin',
  'Chain': 'agent',
  'Staking Pool': 'stake',
  'Restaking': 'stake',
  'Dual-Token Stablecoin': 'stable',
  'Stablecoin Wrapper': 'stable',
  'Payments': 'payments',
  'Insurance': 'cover',
  'Prediction Market': 'predict',
};

/** The category's one action, in words a farmer can follow. */
function actionFor(kind: StepKind, p: SnapshotProtocol, capital: number, chain: string): string {
  const name = p.name;
  switch (kind) {
    case 'vault':
      return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
    case 'liquidity':
      return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
    case 'supply':
      return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
    case 'yieldAsset':
      return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it.`;
    case 'basis':
      return `Deposit $${capital} into ${name}'s basis position on ${chain} and keep it open.`;
    case 'margin':
      return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
    case 'agent':
      return `Deposit $${capital} into ${name} on ${chain} and use its agent feature once a week.`;
    case 'stake':
      return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token.`;
    case 'stable':
      return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
    case 'payments':
      return `Route $${capital} of payments through ${name} on ${chain} and keep the receipts.`;
    case 'cover':
      return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
    case 'predict':
      return `Fund $${capital} and place one market position on ${name}.`;
    case 'deposit':
      return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
  }
}

/** One step as a single string: its action, then its cost and time. */
function stepText(text: string, cost: string, time: string): string {
  let joined = `${text} Cost: ${cost}. Time: ${time}.`;
  if (joined.length > 600) joined = `${joined.slice(0, 596)}...`;
  if (joined.length < 20) joined = `${joined} Hold the position and check the protocol's own page.`;
  return joined;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time.
 * The plan is derived from the protocol's own record — category, first
 * chain, TVL and age — never from a hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): string[] {
  const chain = firstChain(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const kind = p.category === null ? 'deposit' : (STEP_KIND_BY_CATEGORY[p.category] ?? 'deposit');
  const gas = capital >= 150 ? 8 : 4;
  return [
    stepText(
      'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.',
      'under $3 of gas for the first transaction',
      '5 minutes',
    ),
    stepText(actionFor(kind, p, capital, chain), `$${capital} of capital and about $${gas} of gas`, '15 minutes to set up'),
    stepText(
      'Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.',
      'about $2 of gas a week',
      '10 minutes a week',
    ),
    stepText(
      `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      `the $${capital} stays in the position`,
      `${hold} days`,
    ),
    stepText(
      "Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.",
      'no fee to check, and never pay to claim',
      '10 minutes',
    ),
    stepText(
      'Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.',
      'nothing but the log',
      '5 minutes',
    ),
  ];
}

// ------------------------------------------------------------------ the board

/**
 * The ranked board: every rankable protocol except the child-product rows,
 * scored by TVL times its category multiple, strongest first, ranks 1..n.
 * A tie on implied value falls back to the slug so the order is stable.
 */
export function buildBoard(snapshot: Snapshot): BoardRow[] {
  const multiples = categoryMultiples(snapshot.protocols);
  const removed = new Set(REMOVED_CHILD_SLUGS);
  const scored = snapshot.protocols
    .filter((p) => isRankable(p) && !removed.has(p.slug))
    .map((p) => {
      const multiple = multiples.used.get(p.category ?? '') ?? multiples.globalMedian;
      const age = ageDays(snapshot.as_of, p.listed_at);
      return { p, multiple, age, implied: impliedValue(p.tvl_usd, multiple) };
    });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => {
    const p = s.p;
    return {
      rank: i + 1,
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      change_7d: p.change_7d,
      mcap_usd: p.mcap_usd,
      listed_at: p.listed_at,
      gecko_id: p.gecko_id,
      symbol: p.symbol,
      token_status: 'pre-token',
      age_days: s.age,
      implied_value_usd: s.implied,
      model: {
        base_multiple: round4(s.multiple),
        growth_pct: growthPct(p.change_7d),
        growth_multiplier: 1.0,
        maturity_multiplier: 1.0,
        age_days: s.age,
      },
      flags: [...(FLAGS_BY_SLUG[p.slug] ?? [])],
      farm_steps: farmSteps(p, s.age),
    };
  });
}

/**
 * Why a board is not one the gate will take, or null when it passes:
 * coverage of the watchlist, ranks exactly 1..n, implied values
 * non-increasing with rank and not all equal, and every row's farm plan
 * within 3..12 steps of 20..600 characters.
 */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  for (let i = 0; i < board.length; i++) {
    if (board[i]!.rank !== i + 1) return `rank ${i + 1} is ${board[i]!.rank}`;
  }
  for (let i = 1; i < board.length; i++) {
    if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) {
      return `row ${i + 1} outranks row ${i} on implied value`;
    }
  }
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) {
      return `${r.slug} has implied value ${r.implied_value_usd}`;
    }
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) return `${r.slug} has ${r.farm_steps.length} farm steps`;
    for (const s of r.farm_steps) {
      if (s.trim().length < 20 || s.trim().length > 600) return `${r.slug} has a farm step of ${s.trim().length} characters`;
    }
  }
  return null;
}

// ------------------------------------------------------------------ snapshot input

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
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) {
    throw new SnapshotError('snapshot.json has no floor_usd');
  }
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) {
    throw new SnapshotError('snapshot.json has no watchlist of slugs');
  }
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
  return { as_of: o.as_of, source: o.source, floor_usd: o.floor_usd, protocols, watchlist: o.watchlist as string[] };
}

// ------------------------------------------------------------------ dashboard data

/**
 * The three data lines the dashboard's app.js carries, regenerated on every
 * run from the same board the program writes to board.json, so the page and
 * the board can never drift apart:
 * - CATS: the board's categories, sorted, which the rows index into.
 * - MULTS: the distinct category multiples the board actually uses,
 *   sorted ascending, which the rows also index into.
 * - ROWS: one compact array per row: the name, the category's index, the
 *   TVL, the implied value, the multiple's index, the first two chains,
 *   the chain count, the age, a status code and the raw seven-day growth.
 *   The status code is 0 for an early row below the watchlist floor, 4 for
 *   a watchlist row, 5 for a watchlist row doubted as a pre-token subject
 *   and 6 for a watchlist row whose token went live after the snapshot.
 */
export interface DashboardData {
  cats: string[];
  mults: number[];
  rows: unknown[][];
}

export function dashboardData(board: BoardRow[], watchlist: readonly string[]): DashboardData {
  const cats = [...new Set(board.map((r) => r.category ?? 'Other'))].sort();
  const mults = [...new Set(board.map((r) => r.model.base_multiple))].sort((a, b) => a - b);
  const onWatchlist = new Set(watchlist);
  const rows = board.map((r) => {
    const flagged = flagStatusCode(r.slug);
    const status = flagged !== 0 ? flagged : onWatchlist.has(r.slug) ? 4 : 0;
    return [
      r.name,
      cats.indexOf(r.category ?? 'Other'),
      r.tvl_usd,
      r.implied_value_usd,
      mults.indexOf(r.model.base_multiple),
      r.chains[0] ?? '',
      r.chains[1] ?? '',
      r.chains.length,
      r.age_days,
      status,
      r.change_7d,
    ];
  });
  return { cats, mults, rows };
}
