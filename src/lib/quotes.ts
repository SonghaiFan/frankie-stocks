// Price history from Yahoo Finance's public chart endpoint: free, no key.
// The endpoint is unofficial, so it can be limited or change without notice.
// Nothing is synthesised: a symbol that fails reports an error.

export type PriceBar = { date: string; close: number; ts?: number }
export type Series = { symbol: string; prices: PriceBar[]; interval: string; currency: string | null }

export const PROVIDER = { name: 'Yahoo Finance', url: 'https://finance.yahoo.com' }

/** S&P 500, Nasdaq Composite, Dow Jones: the only symbols served beyond the filings. */
export const BENCHMARKS = ['^GSPC', '^IXIC', '^DJI']

/** Enough for the largest covered fund plus a benchmark. */
export const MAX_SYMBOLS = 60

const TTL = {
  '1d': 60,
  '5d': 300,
  '1mo': 900,
  '3mo': 1800,
  '6mo': 21600,
  ytd: 21600,
  '1y': 21600,
  '2y': 21600,
  '5y': 21600,
  '10y': 21600,
  max: 21600,
} as const

export type Period = keyof typeof TTL
export const isPeriod = (value: string): value is Period => Object.hasOwn(TTL, value)
export const periodTtl = (period: Period) => TTL[period]

/** A page to look the price up on. */
export function quotePage(symbol: string | null, name: string) {
  return {
    site: PROVIDER.name,
    url: symbol
      ? `${PROVIDER.url}/quote/${encodeURIComponent(symbol)}`
      : `${PROVIDER.url}/lookup/?s=${encodeURIComponent(name)}`,
  }
}

export class QuoteError extends Error {}

/** US listings and the US indices carry no exchange suffix. */
export const isUsListing = (symbol: string) => !symbol.includes('.')

function interval(period: Period, target: number) {
  if (period === '1d') return '1m'
  if (period === '5d') return '5m'
  if (period === '1mo') return '1h'
  if (period === '3mo') return target >= 560 ? '1h' : '1d'
  if (period === '5y' || period === '10y') return '1wk'
  if (period === 'max') return '1mo'
  return '1d'
}

function periodStart(period: Period, now = new Date()) {
  const start = new Date(now)
  // '1d' and '5d' reach back further so weekends still resolve to real sessions.
  if (period === '1d') start.setDate(now.getDate() - 5)
  else if (period === '5d') start.setDate(now.getDate() - 10)
  else if (period === '1mo') start.setMonth(now.getMonth() - 1)
  else if (period === '3mo') start.setMonth(now.getMonth() - 3)
  else if (period === '6mo') start.setMonth(now.getMonth() - 6)
  else if (period === 'ytd') return new Date(Date.UTC(now.getUTCFullYear(), 0, 1))
  else if (period === 'max') return new Date('1980-01-01T00:00:00Z')
  else start.setFullYear(now.getFullYear() - Number.parseInt(period, 10))
  return start
}

export function targetBars(value: string | null, period: Period) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    if (period === 'max') return 100
    if (period === '1d' || period === '5d') return 420
    if (period === '1mo') return 260
    return period === '5y' || period === '10y' ? 300 : 360
  }
  return Math.round(Math.min(1200, Math.max(80, parsed)) / 20) * 20
}

const round = (value: number) => Math.round(value * 10000) / 10000

function resample(prices: PriceBar[], target: number) {
  if (prices.length <= target) return prices
  const sampled = [prices[0]]
  const buckets = target - 2
  const inner = prices.length - 2
  for (let i = 0; i < buckets; i++) {
    const start = 1 + Math.floor((i * inner) / buckets)
    const end = 1 + Math.floor(((i + 1) * inner) / buckets)
    const bucket = prices.slice(start, Math.max(start + 1, end))
    const close = bucket.reduce((sum, bar) => sum + bar.close, 0) / bucket.length
    sampled.push({ ...bucket[Math.floor(bucket.length / 2)], close: round(close) })
  }
  sampled.push(prices[prices.length - 1])
  return sampled
}

type Quote = { time: number; close: number }

// Intraday feeds occasionally emit isolated bad ticks. Drop bars that jump more
// than 2.5x against both neighbours; real moves and splits jump on one side.
function despike(quotes: Quote[]) {
  const spike = (ratio: number) => ratio > 2.5 || ratio < 0.4
  return quotes.filter((quote, i) => {
    const prev = (quotes[i - 1] ?? quotes[i + 1])?.close
    const next = (quotes[i + 1] ?? quotes[i - 1])?.close
    if (!prev || !next) return true
    return !(spike(quote.close / prev) && spike(quote.close / next))
  })
}

const etParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function inUsSession(time: number) {
  const parts = Object.fromEntries(etParts.formatToParts(time).map((p) => [p.type, p.value]))
  const minutes = Number(parts.hour) * 60 + Number(parts.minute)
  return parts.weekday !== 'Sat' && parts.weekday !== 'Sun' && minutes >= 570 && minutes <= 960
}

type ChartBody = {
  chart?: {
    result?: {
      meta?: { currency?: string; gmtoffset?: number }
      timestamp?: number[]
      indicators?: { quote?: { close?: (number | null)[] }[] }
    }[]
  }
}

async function request(symbol: string, period: Period, target: number, fetcher: typeof fetch): Promise<Series> {
  const step = interval(period, target)
  const url = new URL(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`)
  url.searchParams.set('period1', String(Math.floor(periodStart(period).getTime() / 1000)))
  url.searchParams.set('period2', String(Math.floor(Date.now() / 1000)))
  url.searchParams.set('interval', step)
  url.searchParams.set('includePrePost', 'false')

  let status: number
  let body: ChartBody | null
  try {
    const response = await fetcher(url, {
      headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 FrankStocks/1.0' },
      signal: AbortSignal.timeout(8000),
    })
    status = response.status
    body = await response.json().catch(() => null)
  } catch {
    throw new QuoteError('Yahoo Finance did not respond.')
  }
  const result = body?.chart?.result?.[0]
  if (!result) {
    throw new QuoteError(status === 429 ? 'Yahoo Finance rate limit reached.' : 'No price data from Yahoo Finance.')
  }

  const intraday = step === '1m' || step === '5m' || step === '1h'
  const offset = result.meta?.gmtoffset ?? 0
  // Calendar date where the stock trades, so Asian sessions don't slip a day.
  const localDay = (time: number) => new Date(time + offset * 1000).toISOString().slice(0, 10)
  const closes = result.indicators?.quote?.[0]?.close ?? []

  let quotes = despike(
    (result.timestamp ?? [])
      .map((seconds, i) => ({ time: seconds * 1000, close: closes[i] as number }))
      .filter((q) => typeof q.close === 'number' && q.close > 0)
      .filter((q) => !intraday || !isUsListing(symbol) || inUsSession(q.time)),
  )
  if ((period === '1d' || period === '5d') && quotes.length) {
    const days = new Set([...new Set(quotes.map((q) => localDay(q.time)))].slice(period === '1d' ? -1 : -5))
    quotes = quotes.filter((q) => days.has(localDay(q.time)))
  }
  if (!quotes.length) throw new QuoteError('No price data from Yahoo Finance.')

  const prices = quotes.map((q) =>
    intraday
      ? { date: new Date(q.time).toISOString(), close: round(q.close), ts: q.time }
      : { date: localDay(q.time), close: round(q.close) },
  )
  return { symbol, prices: resample(prices, target), interval: step, currency: result.meta?.currency ?? null }
}

const cache = new Map<string, { expires: number; series: Promise<Series> }>()

export function getSeries(symbol: string, period: Period, target: number, fetcher: typeof fetch = fetch) {
  const key = `${symbol}|${period}|${target}`
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return hit.series
  if (cache.size > 2000) cache.clear()
  const series = request(symbol, period, target, fetcher)
  cache.set(key, { expires: Date.now() + TTL[period] * 1000, series })
  series.catch(() => cache.delete(key)) // failures are never cached
  return series
}

export const clearQuoteCache = () => cache.clear()

/** Runs at most `limit` upstream requests at once. */
export async function mapLimited<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>) {
  const results = new Array<R>(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await run(items[i])
      }
    }),
  )
  return results
}
