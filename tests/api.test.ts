import assert from 'node:assert/strict'
import { test } from 'node:test'
import { handleApi } from '../src/lib/api.ts'
import { FUNDS, RAW_FUNDS, STOCKS, findStock } from '../src/lib/holdings.ts'
import { clearQuoteCache } from '../src/lib/quotes.ts'
import type { QuoteEnv } from '../src/lib/quotes.ts'

const call = (path: string, init?: RequestInit, env: QuoteEnv = {}) =>
  handleApi(new Request(`https://example.test${path}`, init), env)
const body = async (path: string) => {
  const response = await call(path)
  assert.equal(response.status, 200, path)
  return response.json()
}
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

test('every fund reconciles with its filing totals', () => {
  assert.deepEqual(FUNDS.map((f) => f.ticker), ['BETZ', 'CHAT', 'HUMN', 'MAGS', 'METV', 'NERD'])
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

test('cash, bills and funds are never listed as stocks', () => {
  for (const stock of STOCKS) assert.doesNotMatch(stock.name, /Treasury|Money Market|Government Obligations|Liquid Assets|Box Spread/)
})

test('one stock is found across ETFs with its own report dates', () => {
  const nvidia = findStock('nvda')!
  assert.deepEqual(nvidia.etfs.map((h) => h.etf).sort(), ['CHAT', 'HUMN', 'MAGS', 'METV'])
  assert.equal(new Set(nvidia.etfs.map((h) => h.reportDate)).size, 2)
  assert.equal(findStock('coffee-stain-group-ab')!.symbol, null)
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
  assert.equal((await body('/api/v1')).coverage.length, 6)
  assert.equal((await body('/api/v1/etfs')).etfs.length, 6)
  assert.equal((await body('/api/v1/etfs/mags')).etf.ticker, 'MAGS')
  assert.equal((await body('/api/v1/stocks/NVDA')).stock.etfs.length, 4)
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
    ['/api/prices?symbols=MSFT', 503, 'quotes_unavailable'],
    ['/api/v1/stocks/NVDA/prices', 503, 'quotes_unavailable'],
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

// Provider responses below are synthetic fixtures, used only to test the adapter.
const LICENSED = { TWELVE_DATA_API_KEY: 'test-key', TWELVE_DATA_DISPLAY_LICENSED: 'true' }

async function withProvider(reply: unknown, run: (calls: { url: string; auth: string }[]) => Promise<void>) {
  const real = globalThis.fetch
  const calls: { url: string; auth: string }[] = []
  globalThis.fetch = (async (url: URL, init: RequestInit) => {
    calls.push({ url: String(url), auth: (init.headers as Record<string, string>).authorization })
    return Response.json(reply)
  }) as typeof fetch
  clearQuoteCache()
  try {
    await run(calls)
  } finally {
    globalThis.fetch = real
    clearQuoteCache()
  }
}

test('without a licence confirmation nothing is requested or served', async () => {
  await withProvider({}, async (calls) => {
    const response = await call('/api/v1/stocks/NVDA/prices', undefined, { TWELVE_DATA_API_KEY: 'test-key' })
    assert.equal(response.status, 503)
    const payload = await response.json()
    assert.equal(payload.quotePage.url, 'https://finance.yahoo.com/quote/NVDA')
    assert.equal(payload.series, undefined)
    assert.equal(calls.length, 0)
  })
  const stock = (await body('/api/v1/stocks/NVDA')).stock
  assert.equal(stock.quotes.available, false)
  assert.equal(stock.etfs.length, 4)
})

test('a configured provider is passed through oldest first', async () => {
  const reply = { status: 'ok', meta: { currency: 'USD' }, values: [{ datetime: '2026-01-03', close: '12.5' }, { datetime: '2026-01-02', close: '10' }] }
  await withProvider(reply, async (calls) => {
    const response = await call('/api/v1/stocks/NVDA/prices?period=1mo', undefined, LICENSED)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('cache-control')!, /s-maxage=900/)
    assert.deepEqual((await response.json()).series.prices, [{ date: '2026-01-02', close: 10 }, { date: '2026-01-03', close: 12.5 }])
    assert.equal(calls[0].auth, 'apikey test-key')
    assert.doesNotMatch(calls[0].url, /test-key/)
    const legacy = await (await call('/api/prices?symbols=NVDA,005930.KS,ZZZZ&period=1mo', undefined, LICENSED)).json()
    assert.equal(legacy[0].prices.length, 2)
    assert.match(legacy[1].error, /US listings/)
    assert.match(legacy[2].error, /covered filing/)
    assert.equal(calls.length, 1) // cached, and unsupported symbols never leave
    assert.equal((await call('/api/v1/stocks/005930.KS/prices', undefined, LICENSED)).status, 422)
  })
})

test('provider failures are explicit, uncached and invent nothing', async () => {
  await withProvider({ status: 'error', code: 429, message: 'account detail' }, async (calls) => {
    const response = await call('/api/v1/stocks/NVDA/prices', undefined, LICENSED)
    assert.equal(response.status, 502)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const payload = await response.json()
    assert.match(payload.error.message, /rate limit/)
    assert.doesNotMatch(JSON.stringify(payload), /account detail/)
    await call('/api/v1/stocks/NVDA/prices', undefined, LICENSED)
    assert.equal(calls.length, 2)
  })
  const tooMany = '/api/prices?symbols=A,B,C,D,E,F,G,H,I'
  assert.equal((await call(tooMany, undefined, LICENSED)).status, 400)
})
