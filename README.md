# token-launch-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/zhoutong9261/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/zhoutong9261/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Ranks the 135 pre-token protocols with the most implied value in the sealed snapshot of 2026-11-14, and shows the farm plan for each one. Pure TVL times category multiple; growth and maturity are set to 1.0, so the board is a control ranking, not a prediction.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>

## Method (all from the snapshot itself)

- **Family-level category multiples.** One comparable per live token: protocols
  sharing a ticker are grouped (TVL summed), except PUMP and SWAP, which are
  split by protocol (PumpBTC vs PumpSwap, Team Finance vs HyperSwap v2/v3).
  Multiples are winsorized at the 90th percentile; the category multiple is the
  median, claimed only with n >= 3 families, shrunk toward the global median
  with pseudo-count k = 3 and capped at 3.0x.
- **Eligibility.** Pre-token only (no market cap, no CoinGecko id, no symbol),
  and not a bridge, liquid-staking / liquid-restaking / restaked-BTC product,
  not a CEX, no wrapped/staked/staking word, no exchange-name prefix, no
  version marker. 198 protocols pass.
- **Sub-products removed.** 63 rows are child products of a parent protocol
  (found by the 2026-12-08 live DefiLlama `parentProtocol` cross-check, in
  `data/analysis.json`). Ranking one would count the parent's single future
  token twice. The snapshot carries no `parentProtocol` field, so the list is
  documented data, not valuation.
- **Flags.** USDD and Bittensor dTAO stay on the board — they are on the
  official watchlist, so dropping them would break the coverage gate — and
  carry a qualification-doubtful flag. Doppler Finance (XDP) and infiniFi
  (INFI) carry a token-live-since-snapshot flag.

## Results

135 rows, 40/40 watchlist coverage. Top 3: Steakhouse Financial $563.4M,
Gauntlet $322.8M, Veda $319.8M; board total $3.13B. Every row carries six farm
steps generated from its own record (category, chains, TVL, age).

## Reproduce

```sh
# from this repo, with the sealed snapshot at ../input/snapshot.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

`main.ts` (Node 22, standard library only) scores the snapshot, writes
`board.json`, regenerates the dashboard's embedded data from the same board,
and writes `dossier.json` with the vendored `vendor/makefun-board.ts`. Two runs
on the same snapshot produce byte-identical output.

## Layout

- `main.ts` — entry program; reads `/input/snapshot.json`, writes `/output/`.
- `lib/model.ts` — the model: families, multiples, eligibility, farm plans.
- `vendor/makefun-board.ts` — the kit's library, unchanged.
- `dashboard/` — the static page (index.html, styles.css, app.js), no network.
- `screenshots/` — board.png, detail.png, filtered.png.
- `data/analysis.json` — the 63 removed sub-products and the 4 flags, with sources.

## License

MIT (see `LICENSE`).
