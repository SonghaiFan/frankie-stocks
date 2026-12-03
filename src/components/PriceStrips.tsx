// The horizon-chart view of price history, fed by /api/prices. Rendered only
// when the deployment reports a licensed quote provider.
import { useQuery } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { HorizonRow } from './HorizonRow'

type Series = { symbol: string; prices?: { date: string; close: number }[]; currency?: string | null; error?: string }

const PERIODS = [
  ['1d', 'D'],
  ['5d', 'W'],
  ['1mo', 'M'],
  ['6mo', '6M'],
  ['1y', 'Y'],
  ['5y', '5Y'],
  ['max', 'MAX'],
] as const

const fmtPct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}%`

export function PriceStrips({ symbols, provider }: { symbols: string[]; provider: { name: string; url: string } }) {
  const [period, setPeriod] = useState<string>('1mo')
  const [scrub, setScrub] = useState<number | null>(null)
  const [width, setWidth] = useState(0)
  const path = `/api/prices?symbols=${encodeURIComponent(symbols.join(','))}&period=${period}`
  const query = useQuery({
    queryKey: [path],
    queryFn: async ({ signal }) => {
      const response = await fetch(path, { signal })
      const body = await response.json().catch(() => null)
      if (!response.ok) throw new Error(body?.error?.message || `Request failed (${response.status})`)
      return body as Series[]
    },
    staleTime: 60_000,
    retry: 1,
  })

  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const rows = (query.data ?? []).map((series) => {
    const prices = series.prices ?? []
    const base = prices[0]?.close
    const last = prices.length - 1
    return {
      ...series,
      last: prices[last],
      points: prices.map((bar, i) => {
        const xf = last > 0 ? i / last : 0
        return { xf, localXf: xf, close: bar.close, v: ((bar.close - base) / base) * 100 }
      }),
    }
  })
  const max = Math.max(1, ...rows.flatMap((row) => row.points.map((p) => Math.abs(p.v))))
  const chartWidth = Math.max(0, width - (width >= 500 ? 148 : 122))

  return (
    <section className="prices" aria-label="Price history" ref={measure}>
      <h3>Price history</h3>
      <div className="periods">
        {PERIODS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}>
            {label}
          </button>
        ))}
      </div>
      {query.isPending && <div className="notice">Loading prices…</div>}
      {query.error && (
        <div className="notice" role="alert">
          <span>Couldn’t load prices: {query.error.message}</span>
          <button type="button" onClick={() => query.refetch()}>
            Retry
          </button>
        </div>
      )}
      {rows.map((row) =>
        row.error ? (
          <div className="notice" key={row.symbol}>
            {row.symbol}: {row.error}
          </div>
        ) : (
          <div key={row.symbol}>
            <HorizonRow
              symbol={row.symbol}
              pts={row.points}
              width={chartWidth}
              max={max}
              scaleMode="fibonacci"
              xDomainMode="local"
              scrubFrac={scrub}
              onScrub={setScrub}
              fmtPct={fmtPct}
            />
            {symbols.length === 1 && row.last && (
              <p className="source">
                Last close {row.last.close} {row.currency} on {row.last.date} · change across {row.points.length} samples
              </p>
            )}
          </div>
        ),
      )}
      <p className="source">
        Prices from{' '}
        <a href={provider.url} target="_blank" rel="noreferrer">
          {provider.name}
        </a>
        . <code>GET {path}</code>
      </p>
    </section>
  )
}
