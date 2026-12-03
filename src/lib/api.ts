// The whole public HTTP surface. Routes only forward here, so tests can call it
// with plain Request objects.
import { createHash } from 'node:crypto'
import {
  DISCLAIMER,
  FUNDS,
  SECTORS,
  SECTOR_NOTE,
  SNAPSHOT_DATE,
  STOCKS,
  findFund,
  findStock,
  matchesSector,
  searchStocks,
} from './holdings.ts'
import type { Fund, Stock } from './holdings.ts'
import { getMarketStatus } from './market.ts'
import { openapi } from './openapi.ts'
import { fundChart, stockChart } from './svg.ts'
import type { Theme } from './svg.ts'
import {
  MAX_SYMBOLS,
  PROVIDER,
  QuoteError,
  getSeries,
  isPeriod,
  isSupportedListing,
  periodTtl,
  quotePage,
  quoteStatus,
} from './quotes.ts'
import type { Period, QuoteEnv } from './quotes.ts'

// The data only changes with a deployment, which also clears the CDN cache.
const CACHE = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, HEAD, OPTIONS',
  'access-control-expose-headers': 'etag',
  'x-content-type-options': 'nosniff',
}

class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

function send(request: Request, body: string, type: string, cache = CACHE) {
  const etag = `"${createHash('sha1').update(body).digest('base64url')}"`
  const headers = { ...CORS, 'content-type': type, 'cache-control': cache, etag }
  const seen = request.headers.get('if-none-match')
  if (seen && seen.replace(/^W\//, '') === etag) return new Response(null, { status: 304, headers })
  return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers })
}

const json = (request: Request, data: unknown, cache?: string) =>
  send(request, JSON.stringify(data), 'application/json; charset=utf-8', cache)

function fail(status: number, code: string, message: string, extra: Record<string, string> = {}, details: object = {}) {
  return new Response(JSON.stringify({ error: { code, message }, ...details }), {
    status,
    headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  })
}

const meta = { snapshotDate: SNAPSHOT_DATE, disclaimer: DISCLAIMER, sectorNote: SECTOR_NOTE }

const fundSummary = ({ positions, other, ...fund }: Fund) => ({
  ...fund,
  topPositions: positions.slice(0, 5).map(({ id, name, exposurePct }) => ({ id, name, exposurePct })),
  links: { self: `/api/v1/etfs/${fund.ticker}`, chart: `/api/v1/etfs/${fund.ticker}/chart.svg` },
})

const stockSummary = (stock: Stock) => ({
  id: stock.id,
  symbol: stock.symbol,
  name: stock.name,
  etfs: stock.etfs.map(({ etf, reportDate, sector, exposurePct, exposure }) => ({
    etf,
    reportDate,
    sector,
    exposurePct,
    exposure,
  })),
  links: { self: `/api/v1/stocks/${encodeURIComponent(stock.id)}` },
})

const index = (env: QuoteEnv) => ({
  name: 'Frankie Stocks API',
  ...meta,
  data: 'Historical ETF holdings from SEC filings. Market quotes are separate and only served when a licensed provider is configured.',
  quotes: quoteStatus(env),
  symbolNote: 'Filings list company names only. Symbols are mapped by this project and may be null.',
  coverage: FUNDS.map(({ ticker, name, reportDate, filing }) => ({ ticker, name, reportDate, filing })),
  endpoints: Object.keys(openapi.paths),
  openapi: '/openapi.json',
})

function theme(url: URL): Theme {
  const value = url.searchParams.get('theme') ?? 'auto'
  if (value === 'auto' || value === 'light' || value === 'dark') return value
  throw new ApiError(400, 'invalid_theme', 'theme must be auto, light or dark')
}

function limit(url: URL) {
  const raw = url.searchParams.get('limit')
  if (raw == null) return 15
  const value = Number(raw)
  if (Number.isInteger(value) && value >= 1 && value <= 60) return value
  throw new ApiError(400, 'invalid_limit', 'limit must be a whole number from 1 to 60')
}

function requireFund(ticker: string) {
  const fund = findFund(ticker)
  if (fund) return fund
  const covered = FUNDS.map((f) => f.ticker).join(', ')
  throw new ApiError(404, 'etf_not_covered', `No holdings for that ETF. Covered: ${covered}`)
}

function requireStock(id: string) {
  const stock = findStock(id)
  if (stock) return stock
  throw new ApiError(404, 'stock_not_found', 'That security is not in any covered filing. Search /api/v1/stocks?q=')
}

function sectorFilter(url: URL) {
  const value = url.searchParams.get('sector') || undefined
  if (!value || SECTORS.some((s) => matchesSector(s.sector, value))) return value
  throw new ApiError(400, 'unknown_sector', 'No filing prints that heading. See /api/v1/sectors')
}

const stockPayload = (stock: Stock, env: QuoteEnv) => {
  const status = quoteStatus(env)
  const supported = isSupportedListing(stock.symbol)
  return {
    ...stock,
    quotePage: quotePage(stock.symbol, stock.name),
    quotes: {
      available: status.available && supported,
      provider: status.provider,
      reason: status.reason ?? (supported ? null : 'Price history is only supported for US listings.'),
      url: status.available && supported ? `/api/v1/stocks/${encodeURIComponent(stock.id)}/prices` : null,
    },
  }
}

function period(url: URL): Period {
  const value = url.searchParams.get('period') || '3mo'
  if (isPeriod(value)) return value
  throw new ApiError(400, 'invalid_period', 'period must be 1d, 5d, 1mo, 3mo, 6mo, ytd, 1y, 2y, 5y, 10y or max')
}

const quoteCache = (value: Period) => `public, max-age=${Math.min(60, periodTtl(value))}, s-maxage=${periodTtl(value)}`

async function stockPrices(request: Request, url: URL, id: string, env: QuoteEnv) {
  const stock = requireStock(id)
  const page = { quotePage: quotePage(stock.symbol, stock.name) }
  const status = quoteStatus(env)
  if (!status.available) return fail(503, 'quotes_unavailable', status.reason, {}, page)
  if (!isSupportedListing(stock.symbol)) {
    return fail(422, 'quotes_unsupported_listing', 'Price history is only supported for US listings.', {}, page)
  }
  const wanted = period(url)
  try {
    const series = await getSeries(stock.symbol, wanted, env)
    return json(request, { id: stock.id, period: wanted, provider: PROVIDER, ...page, series }, quoteCache(wanted))
  } catch (error) {
    if (!(error instanceof QuoteError)) throw error
    return fail(502, 'quotes_upstream_error', error.message, {}, page)
  }
}

/** The original /api/prices shape: one entry per symbol, errors inline. */
async function prices(request: Request, url: URL, env: QuoteEnv) {
  const status = quoteStatus(env)
  if (!status.available) {
    return fail(503, 'quotes_unavailable', status.reason, {}, { holdings: '/api/v1/stocks' })
  }
  const wanted = period(url)
  const symbols = [...new Set((url.searchParams.get('symbols') ?? '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))]
  if (symbols.length > MAX_SYMBOLS) {
    throw new ApiError(400, 'too_many_symbols', `Ask for at most ${MAX_SYMBOLS} symbols at a time.`)
  }
  // Only covered securities, so the deployment's key is not an open proxy.
  let failed = false
  const result = await Promise.all(
    symbols.map(async (symbol) => {
      const covered = findStock(symbol)
      if (!covered || !isSupportedListing(covered.symbol)) {
        return { symbol, error: covered ? 'Only US listings are supported.' : 'Not in any covered filing.' }
      }
      try {
        return await getSeries(covered.symbol, wanted, env)
      } catch (error) {
        if (!(error instanceof QuoteError)) throw error
        failed = true
        return { symbol, error: error.message }
      }
    }),
  )
  return json(request, result, failed ? 'no-store' : quoteCache(wanted))
}

async function route(request: Request, url: URL, env: QuoteEnv): Promise<Response> {
  const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)
  const svg = (body: string) => send(request, body, 'image/svg+xml; charset=utf-8')

  if (url.pathname === '/openapi.json') return json(request, openapi)

  const [, first, resource, id, leaf, ...rest] = parts

  if (first === 'market_status' && !resource) return json(request, getMarketStatus(), 'public, max-age=0, s-maxage=30')
  if (first === 'watchlist' && !resource) {
    return json(request, Object.fromEntries(FUNDS.map((fund) => [fund.ticker, fund.positions.map((p) => p.id)])))
  }
  if (first === 'prices' && !resource) return prices(request, url, env)

  if (first === 'v1' && !rest.length) {
    if (!resource) return json(request, index(env))
    if (resource === 'etfs') {
      if (!id) return json(request, { ...meta, etfs: FUNDS.map(fundSummary) })
      if (!leaf) {
        const fund = requireFund(id)
        const sector = sectorFilter(url)
        if (!sector) return json(request, { ...meta, etf: fund })
        const positions = fund.positions.filter((p) => matchesSector(p.sector, sector))
        return json(request, { ...meta, filter: { sector }, etf: { ...fund, positions } })
      }
      if (leaf === 'chart.svg') return svg(fundChart(requireFund(id), limit(url), theme(url)))
    }
    if (resource === 'sectors' && !id) return json(request, { ...meta, sectors: SECTORS })
    if (resource === 'stocks') {
      if (!id) {
        const etf = url.searchParams.get('etf') ?? undefined
        if (etf) requireFund(etf)
        const stocks = searchStocks(url.searchParams.get('q') ?? '', etf, sectorFilter(url))
        return json(request, { ...meta, total: STOCKS.length, count: stocks.length, stocks: stocks.map(stockSummary) })
      }
      if (!leaf) return json(request, { ...meta, stock: stockPayload(requireStock(id), env) })
      if (leaf === 'prices') return stockPrices(request, url, id, env)
      if (leaf === 'chart.svg') return svg(stockChart(requireStock(id), theme(url)))
    }
  }

  throw new ApiError(404, 'not_found', 'Unknown API path. See /api/v1')
}

export async function handleApi(request: Request, env: QuoteEnv = process.env): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return fail(405, 'read_only', 'This API is read-only.', { allow: 'GET, HEAD, OPTIONS' })
  }
  try {
    return await route(request, new URL(request.url), env)
  } catch (error) {
    if (error instanceof ApiError) return fail(error.status, error.code, error.message)
    if (error instanceof URIError) return fail(400, 'invalid_path', 'The path is not valid URL encoding.')
    console.error(error)
    return fail(500, 'internal', 'Something went wrong.')
  }
}
