import assert from 'node:assert/strict'
import { test } from 'node:test'
import { handleApi } from '../src/lib/api.ts'
import { FUNDS, RAW_FUNDS, STOCKS, findStock } from '../src/lib/holdings.ts'
import { clearQuoteCache } from '../src/lib/quotes.ts'

const call = (path: string, init?: RequestInit) => handleApi(new Request(`https://example.test${path}`, init))
const body = async (path: string) => {
  const response = await call(path)
  assert.equal(response.status, 200, path)
  return response.json()
}
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

test('every fund reconciles with its filing totals', () => {
  assert.deepEqual(FUNDS.map((f) => f.ticker), ['BETZ', 'CABZ', 'CCML', 'CHAT', 'DRAM', 'HUMN', 'LOHA', 'LYTE', 'MAGS', 'MARS', 'MEME', 'METV', 'NCLD', 'NERD', 'OZEM', 'UX'])
  for (const fund of RAW_FUNDS) {
    assert.equal(sum(fund.holdings.map((h) => h.valueUsd)), fund.totalInvestmentsUsd, fund.ticker)
    assert.equal(fund.totalInvestmentsUsd + fund.otherAssetsNetUsd, fund.netAssetsUsd, fund.ticker)
    assert.match(fund.filing.url, /^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\//)
  }
  for (const fund of FUNDS) {
    assert.ok(Math.abs(sum(Object.values(fund.composition)) - 100) < 0.01, fund.ticker)
    assert.equal(new Set(fund.positions.map((p) => p.id)).size, fund.positions.length, fund.ticker)
  }
  assert.equal(FUNDS.find((f) => f.ticker === 'CHAT')!.reportDate, '2026-04-30')
})

test('swaps are separate from held shares and add to exposure', () => {
  const mags = FUNDS.find((f) => f.ticker === 'MAGS')!
  assert.equal(mags.positions.length, 7)
  for (const position of mags.positions) {
    // The fund targets one seventh each: shares plus swap notional.
    assert.ok(Math.abs(position.exposurePct! - 100 / 7) < 0.25, `${position.id} ${position.exposurePct}`)
    assert.equal(position.swaps.length, 3)
    assert.equal(position.exposure, 'direct+swap')
  }
  const apple = mags.positions.find((p) => p.id === 'AAPL')!
  assert.equal(apple.shares, 939991)
  assert.equal(apple.valueUsd, 313035803)
  assert.equal(apple.reportedValuePerShareUsd, 333.02)
})

test('a non-USD swap notional is reported, never converted', () => {
  const betz = FUNDS.find((f) => f.ticker === 'BETZ')!
  const evolution = betz.positions.find((p) => p.id === 'EVO.ST')!
  assert.equal(evolution.exposure, 'swap')
  assert.equal(evolution.shares, 0)
  assert.equal(evolution.exposurePct, null)
  assert.equal(evolution.reportedValuePerShareUsd, null)
  assert.deepEqual(betz.swapNotional.unconverted, [{ name: 'Evolution AB', currency: 'SEK', notional: 71319437 }])
})

test('lines that trade at a different price per unit stay separate', () => {
  const dram = FUNDS.find((f) => f.ticker === 'DRAM')!
  const position = (id: string) => dram.positions.find((p) => p.id === id)!
  assert.equal(position('000660.KS').shares, 3262056)
  assert.equal(position('SKHY').shares, 850000)
  assert.equal(position('005930.KS').shares, 24410287)
  assert.equal(position('005935.KS').shares, 187520)
})

test('a short sale lowers exposure and is never netted into held shares', () => {
  const micron = FUNDS.find((f) => f.ticker === 'DRAM')!.positions.find((p) => p.id === 'MU')!
  assert.equal(micron.exposure, 'swap')
  assert.equal(micron.shares, 0)
  assert.equal(micron.shortShares, 16610)
  assert.equal(micron.shortWeightPct, 0.0682)
  assert.equal(micron.exposurePct, Number((micron.swapNotionalPct! - 0.0682).toFixed(4)))
})

test('a closed-end trust is a position, not a cash-like asset', () => {
  const ux = FUNDS.find((f) => f.ticker === 'UX')!
  assert.deepEqual(ux.positions.map((p) => p.id), ['U-UN.TO', 'YCA.L'])
  assert.equal(ux.positions[0].exposure, 'direct+swap')
  assert.equal(ux.positions[0].shares, 47141)
  assert.equal(ux.positions[1].exposurePct, null) // sterling notional
  assert.ok(ux.composition.closedEnd > 19)
})

test('cash, bills and funds are never listed as stocks', () => {
  for (const stock of STOCKS) assert.doesNotMatch(stock.name, /Treasury|Money Market|Government Obligations|Liquid Assets|Box Spread/)
})

test('one stock is found across ETFs with its own report dates', () => {
  const nvidia = findStock('nvda')!
  assert.deepEqual(nvidia.etfs.map((h) => h.etf).sort(), ['CABZ', 'CHAT', 'HUMN', 'MAGS', 'METV'])
  assert.equal(new Set(nvidia.etfs.map((h) => h.reportDate)).size, 2)
  assert.equal(findStock('yushu-technology-co-ltd')!.symbol, null) // unlisted: never guessed
  assert.equal(findStock('LNW.AX')!.name, 'Light & Wonder, Inc.')
})

test('sectors are the filed headings, per fund, never filled in', async () => {
  assert.equal(findStock('GOOGL')!.etfs.find((h) => h.etf === 'MAGS')!.sector, 'Communication Services')
  assert.equal(findStock('GOOGL')!.etfs.find((h) => h.etf === 'CHAT')!.sector, 'Media')
  assert.equal(findStock('DKNG')!.etfs[0].sector, null) // swap only: no heading printed
  assert.equal(findStock('CCXI')!.etfs[0].sector, null) // SPAC section has none
  const mags = (await body('/api/v1/etfs/MAGS?sector=information%20technology')).etf
  assert.deepEqual(mags.positions.map((p: { id: string }) => p.id).sort(), ['AAPL', 'MSFT', 'NVDA'])
  assert.equal(mags.sectors.length, 3)
  assert.equal((await body('/api/v1/stocks?etf=CHAT&sector=Media')).count, 4)
  assert.equal((await body('/api/v1/stocks?etf=MAGS&sector=Media')).count, 0)
  assert.equal((await body('/api/v1/stocks?etf=BETZ&sector=unclassified')).count, 3)
  assert.ok((await body('/api/v1/sectors')).sectors.some((s: { sector: string }) => s.sector === 'unclassified'))
  assert.equal((await call('/api/v1/stocks?sector=Nonsense')).status, 400)
})

test('JSON endpoints', async () => {
  assert.equal((await body('/api/v1')).coverage.length, 16)
  assert.equal((await body('/api/v1/etfs')).etfs.length, 16)
  assert.equal((await body('/api/v1/etfs/mags')).etf.ticker, 'MAGS')
  assert.equal((await body('/api/v1/stocks/NVDA')).stock.etfs.length, 5)
  const search = await body('/api/v1/stocks?q=tencent')
  assert.deepEqual(search.stocks.map((s: { id: string }) => s.id), ['0700.HK'])
  assert.equal((await body('/api/v1/stocks?etf=mags')).count, 7)
  assert.equal((await body('/api/watchlist')).MAGS.length, 7)
  assert.ok('open' in (await body('/api/market_status')))
  assert.ok((await body('/openapi.json')).paths['/api/v1/stocks/{id}'])
})

test('charts are SVG and escape text', async () => {
  for (const path of ['/api/v1/etfs/CHAT/chart.svg', '/api/v1/etfs/BETZ/chart.svg?theme=dark&limit=60', '/api/v1/stocks/NVDA/chart.svg']) {
    const response = await call(path)
    assert.equal(response.status, 200, path)
    assert.match(response.headers.get('content-type')!, /^image\/svg\+xml/)
    const svg = await response.text()
    assert.match(svg, /^<svg [\s\S]*<\/svg>$/)
    assert.doesNotMatch(svg, /&(?!amp;|lt;|gt;|quot;|apos;)/, path)
    assert.doesNotMatch(svg, /NaN|Infinity|undefined/, path)
  }
  assert.match(await (await call('/api/v1/etfs/BETZ/chart.svg')).text(), /Sports Betting &amp; iGaming/)
})

test('caching, CORS and conditional requests', async () => {
  const first = await call('/api/v1/etfs')
  assert.equal(first.headers.get('access-control-allow-origin'), '*')
  assert.match(first.headers.get('cache-control')!, /s-maxage=3600/)
  const etag = first.headers.get('etag')!
  assert.equal((await call('/api/v1/etfs', { headers: { 'if-none-match': etag } })).status, 304)
  assert.equal(await (await call('/api/v1/etfs', { method: 'HEAD' })).text(), '')
  assert.equal((await call('/api/v1/etfs', { method: 'OPTIONS' })).status, 204)
})

test('failures are JSON, uncached and explicit', async () => {
  const cases: [string, number, string, RequestInit?][] = [
    ['/api/v1/etfs/NOPE', 404, 'etf_not_covered'],
    ['/api/v1/stocks/NOPE', 404, 'stock_not_found'],
    ['/api/v1/stocks?etf=NOPE', 404, 'etf_not_covered'],
    ['/api/v1/etfs/MAGS/chart.svg?limit=0', 400, 'invalid_limit'],
    ['/api/v1/etfs/MAGS/chart.svg?theme=neon', 400, 'invalid_theme'],
    ['/api/v1/stocks/%E0%A4%A', 400, 'invalid_path'],
    ['/api/v1/nope', 404, 'not_found'],
    ['/api/v1/etfs/MAGS/chart.svg/extra', 404, 'not_found'],
    ['/api/prices?symbols=NVDA&period=2w', 400, 'invalid_period'],
    ['/api/v1/stocks/yushu-technology-co-ltd/prices', 404, 'no_symbol'],
    ['/api/watchlist', 405, 'read_only', { method: 'POST', body: '{"symbol":"X"}' }],
    ['/api/watchlist/AAPL', 405, 'read_only', { method: 'DELETE' }],
  ]
  for (const [path, status, code, init] of cases) {
    const response = await call(path, init)
    assert.equal(response.status, status, path)
    assert.equal(response.headers.get('cache-control'), 'no-store', path)
    assert.equal((await response.json()).error.code, code, path)
  }
})

// Upstream responses below are synthetic fixtures, used only to test the adapter.
const chart = (timestamp: number[], close: (number | null)[], gmtoffset: number, currency: string) => ({
  chart: { result: [{ meta: { gmtoffset, currency }, timestamp, indicators: { quote: [{ close }] } }] },
})

async function withUpstream(reply: (url: URL) => Response, run: (calls: URL[]) => Promise<void>) {
  const real = globalThis.fetch
  const calls: URL[] = []
  globalThis.fetch = (async (url: URL) => {
    calls.push(url)
    return reply(url)
  }) as typeof fetch
  clearQuoteCache()
  try {
    await run(calls)
  } finally {
    globalThis.fetch = real
    clearQuoteCache()
  }
}

const at = (iso: string) => Date.parse(iso) / 1000

test('daily bars are dated where the stock trades, gaps are skipped, none invented', async () => {
  // 00:00 UTC is 09:00 in Seoul on the same date.
  const reply = chart([at('2026-01-02T00:00:00Z'), at('2026-01-05T00:00:00Z'), at('2026-01-06T00:00:00Z')], [100, null, 104], 32400, 'KRW')
  await withUpstream(() => Response.json(reply), async (calls) => {
    const response = await call('/api/v1/stocks/005930.KS/prices?period=6mo')
    assert.equal(response.status, 200)
    assert.match(response.headers.get('cache-control')!, /s-maxage=21600/)
    const { series } = await response.json()
    assert.equal(series.currency, 'KRW')
    assert.deepEqual(series.prices, [{ date: '2026-01-02', close: 100 }, { date: '2026-01-06', close: 104 }])
    assert.equal(calls[0].searchParams.get('interval'), '1d')
  })
})

test('the US session filter applies to US listings only', async () => {
  // 08:00 New York (pre-market) and 10:00 New York on a Monday.
  const reply = chart([at('2026-01-05T13:00:00Z'), at('2026-01-05T15:00:00Z')], [10, 11], -18000, 'USD')
  await withUpstream(() => Response.json(reply), async () => {
    const us = await (await call('/api/v1/stocks/NVDA/prices?period=1mo')).json()
    assert.equal(us.series.prices.length, 1)
    const seoul = await (await call('/api/v1/stocks/005930.KS/prices?period=1mo')).json()
    assert.equal(seoul.series.prices.length, 2)
  })
})

test('one failed symbol is reported inline and unknown symbols never leave', async () => {
  const ok = chart([at('2026-01-05T15:00:00Z')], [10], -18000, 'USD')
  const reply = (url: URL) => (url.pathname.endsWith('/AAPL') ? new Response('', { status: 429 }) : Response.json(ok))
  await withUpstream(reply, async (calls) => {
    const response = await call('/api/prices?symbols=NVDA,AAPL,%5EGSPC,ZZZZ&period=6mo')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const rows = await response.json()
    assert.deepEqual(rows.map((r: { symbol: string }) => r.symbol), ['NVDA', 'AAPL', '^GSPC', 'ZZZZ'])
    assert.equal(rows[0].prices.length, 1)
    assert.match(rows[1].error, /rate limit/)
    assert.match(rows[3].error, /covered filing/)
    assert.equal(calls.length, 3)
    await call('/api/prices?symbols=NVDA,AAPL&period=6mo')
    assert.equal(calls.length, 4) // success cached, failure retried
  })
  const tooMany = `/api/prices?symbols=${Array.from({ length: 61 }, (_, i) => `S${i}`).join(',')}`
  assert.equal((await call(tooMany)).status, 400)
})
