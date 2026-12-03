// Optional market quotes. Nothing is served unless the deployment has both a
// provider key and an explicit confirmation that its plan allows public display.
// No quote is ever synthesised, estimated or substituted.

export type QuoteEnv = Record<string, string | undefined>
export type PriceBar = { date: string; close: number }
export type Series = { symbol: string; prices: PriceBar[]; interval: string; currency: string | null }

export const PROVIDER = { name: 'Twelve Data', url: 'https://twelvedata.com' }

export const MAX_SYMBOLS = 8

const PERIODS = {
  '1d': { interval: '5min', outputsize: 100, ttl: 60 },
  '5d': { interval: '30min', outputsize: 65, ttl: 300 },
  '1mo': { interval: '1day', outputsize: 23, ttl: 900 },
  '3mo': { interval: '1day', outputsize: 66, ttl: 3600 },
  '6mo': { interval: '1day', outputsize: 128, ttl: 21600 },
  ytd: { interval: '1day', outputsize: 260, ttl: 21600 },
  '1y': { interval: '1day', outputsize: 253, ttl: 21600 },
  '2y': { interval: '1day', outputsize: 505, ttl: 21600 },
  '5y': { interval: '1week', outputsize: 261, ttl: 21600 },
  '10y': { interval: '1week', outputsize: 522, ttl: 21600 },
  max: { interval: '1month', outputsize: 5000, ttl: 21600 },
} as const

export type Period = keyof typeof PERIODS
export const isPeriod = (value: string): value is Period => Object.hasOwn(PERIODS, value)
export const periodTtl = (period: Period) => PERIODS[period].ttl

export function quoteStatus(env: QuoteEnv = process.env) {
  if (!env.TWELVE_DATA_API_KEY) {
    return { available: false as const, provider: null, reason: 'No market data provider is configured on this deployment.' }
  }
  if (env.TWELVE_DATA_DISPLAY_LICENSED !== 'true') {
    return {
      available: false as const,
      provider: null,
      reason: 'A provider key is set, but public display of its data has not been confirmed as licensed.',
    }
  }
  return { available: true as const, provider: PROVIDER, reason: null }
}

/** A third-party page to look the price up on; a link only, no data is fetched. */
export function quotePage(symbol: string | null, name: string) {
  return {
    site: 'Yahoo Finance',
    url: symbol
      ? `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`
      : `https://finance.yahoo.com/lookup/?s=${encodeURIComponent(name)}`,
  }
}

/** The adapter only handles US listings, which need no exchange suffix. */
export const isSupportedListing = (symbol: string | null): symbol is string => symbol != null && !symbol.includes('.')

export class QuoteError extends Error {}

const cache = new Map<string, { expires: number; series: Promise<Series> }>()

async function request(symbol: string, period: Period, env: QuoteEnv, fetcher: typeof fetch): Promise<Series> {
  const { interval, outputsize } = PERIODS[period]
  const url = new URL('https://api.twelvedata.com/time_series')
  url.searchParams.set('symbol', symbol)
  url.searchParams.set('interval', interval)
  url.searchParams.set('outputsize', String(outputsize))
  if (period === 'ytd') url.searchParams.set('start_date', `${new Date().getUTCFullYear()}-01-01`)

  let body: { status?: string; code?: number; meta?: { currency?: string }; values?: { datetime?: string; close?: string }[] }
  try {
    const response = await fetcher(url, {
      headers: { authorization: `apikey ${env.TWELVE_DATA_API_KEY}`, accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    body = await response.json()
  } catch {
    throw new QuoteError('The market data provider did not respond.')
  }
  if (body?.status !== 'ok' || !Array.isArray(body.values)) {
    // Provider messages can mention the account, so only a category is passed on.
    throw new QuoteError(body?.code === 429 ? 'The market data provider rate limit was reached.' : 'The market data provider returned no data.')
  }

  let prices = body.values
    .map((v) => ({ date: String(v.datetime ?? ''), close: Number(v.close) }))
    .filter((bar) => bar.date && Number.isFinite(bar.close) && bar.close > 0)
    .reverse()
  if (period === '1d' && prices.length) {
    const lastDay = prices[prices.length - 1].date.slice(0, 10)
    prices = prices.filter((bar) => bar.date.startsWith(lastDay))
  }
  if (!prices.length) throw new QuoteError('The market data provider returned no data.')
  return { symbol, prices, interval, currency: body.meta?.currency ?? null }
}

export function getSeries(symbol: string, period: Period, env: QuoteEnv = process.env, fetcher: typeof fetch = fetch) {
  const key = `${symbol}|${period}`
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return hit.series
  const series = request(symbol, period, env, fetcher)
  cache.set(key, { expires: Date.now() + PERIODS[period].ttl * 1000, series })
  series.catch(() => cache.delete(key)) // failures are never cached
  return series
}

export const clearQuoteCache = () => cache.clear()
