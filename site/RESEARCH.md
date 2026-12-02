# Stocks: a visual instrument, with visible assumptions

Research checked 2026-12-02. Scope: the Pages introduction only. No market requests, credentials, environment files, shared watchlist writes or runtime changes.

## Primary sources

1. Jeffrey Heer, Nicholas Kong and Maneesh Agrawala, *Sizing the Horizon* (CHI 2009), author lab page: https://idl.uw.edu/papers/horizon ; paper: https://idl.cs.washington.edu/files/2009-TimeSeries-CHI.pdf . Pages 1–3 describe banding, layering and mirror/offset variants. Pages 4–5 report increasing estimation time with more bands and increased error with four bands. The study is about graphical perception, not investment outcomes. It credits earlier technique work to Saito et al. and commercial branding to Panopticon; do not call these authors the inventors.
2. `src/components/HorizonRow.tsx`: H=38, four bands, normal equal intervals or `[0,.236,.382,.618,1] × max`, progressively increasing opacity. Positive paths rise from bottom, negative paths descend from top: offset orientation, not mirrored negative slopes. D3 monotone interpolation; band magnitudes saturate at maximum.
3. `src/routes/index.tsx`, `buildModel`: each series uses its own first returned close as base. Percent change is `(close-base)/base*100`. Benchmark separately rebased, subtracted by exact date key; missing benchmark key falls back to zero. Union of watchlist date keys is sorted and assigned equal ordinal positions (not elapsed-time distances). Local mode stretches each row's own samples. Shared and local magnitude domains use 98th percentiles of absolute displayed values. Fewer than two returned points produces an empty row. These are source facts, not assurances of comparable histories.
4. `src/lib/stocks.ts`, `fetchYahooChart`, `getPricesFromQuery`, `resamplePrices`: direct Yahoo chart adapter reads `indicators.quote.close`, not `adjclose`. Requests events but does not reinvest dividends or consume corporate-action events. Numeric-close/date filters, weekday ET 09:30–16:00 intraday heuristic, isolated 2.5×/0.4× neighbour-spike filter, period filtering and rounded bucket-mean resampling preserving endpoints. Date keys use intraday ISO or ET dates. Per-symbol exceptions become errors, not invented data.
5. `src/lib/stocks.ts`, cache helpers: expiring in-process cache and pending-request deduplication; longer periods also use a JSON file accepted only for the current ET date, with best-effort writes. Disk data can be reused within that date independently of the short memory TTL. Filesystem watchlist is shared by server instance, not a personal account.
6. `site/ASSET-INVENTORY.md`: dashboard-current.png is an earlier genuine application capture. The 2026-12-02 live recording showed no data; no claim that this image reflects today's market. Preserve source PNG and explicit caption.

## Claim ledger

| Status | Claim | Owner |
| --- | --- | --- |
| Confirmed | Horizon layering trades screen space for decoding work | Paper pp. 1–5 |
| Confirmed | This chart implements four offset-oriented bands and two threshold sets | HorizonRow.tsx |
| Confirmed | Values are close-price changes from each series' first returned sample; benchmark is subtraction in percentage points | index.tsx buildModel |
| Confirmed | Missing benchmark dates contribute zero subtraction; histories need not align | index.tsx buildModel |
| Confirmed | 98th-percentile scale clips visual magnitudes above the domain | index.tsx + HorizonRow.tsx |
| Confirmed | Data is filtered/resampled and cached; no tick-for-tick fidelity claim | stocks.ts |
| Inference | The useful editorial question is what is lost when many series share a compact display | Design reading of source and paper |
| Unknown | Source completeness, adjustment semantics upstream, current provider availability, durable deployment storage | No verification attempted |
| Unsupported | Total return, true real-time feed, calibrated calendar, superior decision quality, performance benchmarks | Do not publish |

## Pages role and composition

One earlier honest App screenshot with link opens the page. Then a generous, quietly analytical essay: (1) the space/perception problem and original literature, (2) four bands and unequal thresholds in this implementation, (3) the meaning of zero, benchmark subtraction, ordinal time and 98th-percentile domain, (4) the actual route from remote closes through filtering/resampling/caches to pixels. A static threshold ruler can explain encoding; it must be labelled conceptual and never look like a simulated market chart. End with primary reading and source links. EN/ZH share this structure. Remove gallery, animated tour and all demo/settings controls.
