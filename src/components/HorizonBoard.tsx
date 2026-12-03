// Price history of a set of holdings as horizon charts: one strip per stock,
// a shared scrub line, an optional index comparison and a ranked view.
import { Link } from '@tanstack/react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MAX_SYMBOLS } from '~/lib/quotes.ts'
import { AnimatedNumber } from './AnimatedNumber'
import { HorizonRow } from './HorizonRow'
import type { RowPoint, ScaleMode, XDomainMode } from './HorizonRow'

export type BoardItem = { id: string; symbol: string | null; name: string; note?: string }
export type BoardGroup = { title: string | null; items: BoardItem[] }

type PriceBar = { date: string; close: number }
type PriceSeries = { symbol: string; prices?: PriceBar[]; currency?: string | null; error?: string }

const PERIODS = [
  { key: '1d', label: 'D' },
  { key: '5d', label: 'W' },
  { key: '1mo', label: 'M' },
  { key: '6mo', label: '6M' },
  { key: '1y', label: 'Y' },
  { key: '5y', label: '5Y' },
  { key: 'max', label: 'MAX' },
] as const
type Period = (typeof PERIODS)[number]['key']

const BENCHMARKS = [
  { key: 'none', label: 'No benchmark' },
  { key: '^GSPC', label: 'vs S&P 500' },
  { key: '^IXIC', label: 'vs Nasdaq' },
  { key: '^DJI', label: 'vs Dow' },
] as const

const STALE: Record<Period, number> = { '1d': 20_000, '5d': 90_000, '1mo': 600_000, '6mo': 21_600_000, '1y': 21_600_000, '5y': 21_600_000, max: 21_600_000 }

// Row grid chrome: label + value + gaps (keep in sync with app.css .row).
const CHROME_NARROW = 92 + 62 + 12
const CHROME_WIDE = 160 + 74 + 20

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', options)
const etTime = format({ timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const etDayTime = format({ timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const etDay = format({ timeZone: 'America/New_York', month: 'short', day: 'numeric' })
const utcDay = format({ timeZone: 'UTC', month: 'short', day: 'numeric' })
const utcDayYear = format({ timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
const utcMonthYear = format({ timeZone: 'UTC', month: 'short', year: 'numeric' })

function fmtDate(date: string, period: Period) {
  const intraday = date.includes('T')
  const d = new Date(intraday ? date : `${date}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return date
  if (period === '1d') return intraday ? `${etTime.format(d)} ET` : etDay.format(d)
  if (period === '5d') return intraday ? `${etDayTime.format(d)} ET` : etDay.format(d)
  if (period === '5y' || period === 'max') return utcMonthYear.format(d)
  if (intraday) return etDay.format(d)
  if (period === '6mo' || period === '1y') return utcDayYear.format(d)
  return utcDay.format(d)
}

function fmtCompactPct(value: number, digits: number) {
  const sign = value >= 0 ? '+' : '−'
  const abs = Math.abs(value)
  if (abs >= 10_000) return `${sign}${(abs / 1000).toFixed(0)}k%`
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}k%`
  return `${sign}${abs.toFixed(digits)}%`
}

/** Index change at or before a date, so differing market calendars still compare. */
function benchmarkAt(bars: PriceBar[]) {
  const base = bars[0]?.close
  return (date: string) => {
    let low = 0
    let high = bars.length - 1
    let found = -1
    while (low <= high) {
      const mid = (low + high) >> 1
      if (bars[mid].date <= date) {
        found = mid
        low = mid + 1
      } else high = mid - 1
    }
    return found < 0 ? 0 : ((bars[found].close - base) / base) * 100
  }
}

type Row = BoardItem & { pts: RowPoint[]; localMax: number; currency?: string | null; error?: string }

const lastValue = (row: Row) => row.pts.at(-1)?.v ?? -Infinity
const percentile98 = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(0.98 * (values.length - 1))] || 1

function buildModel(groups: BoardGroup[], series: PriceSeries[] | undefined, benchmark: string) {
  const bySymbol = new Map((series ?? []).map((s) => [s.symbol, s]))
  const bench = benchmarkAt((benchmark !== 'none' && bySymbol.get(benchmark)?.prices) || [])
  const held = groups.flatMap((g) => g.items)
  // Shared time axis: the union of every bar date among the holdings.
  const dates = [...new Set(held.flatMap((item) => bySymbol.get(item.symbol ?? '')?.prices?.map((b) => b.date) ?? []))].sort()
  const fraction = new Map(dates.map((date, i) => [date, dates.length > 1 ? i / (dates.length - 1) : 0]))

  const magnitudes: number[] = []
  const sections = groups.map((group) => ({
    title: group.title,
    rows: group.items
      .map((item): Row => {
        const entry = bySymbol.get(item.symbol ?? '')
        if (!entry?.prices || entry.prices.length < 2) return { ...item, pts: [], localMax: 1, error: entry?.error }
        const base = entry.prices[0].close
        const own: number[] = []
        const last = entry.prices.length - 1
        const pts = entry.prices.map((bar, index) => {
          const v = ((bar.close - base) / base) * 100 - bench(bar.date)
          own.push(Math.abs(v))
          magnitudes.push(Math.abs(v))
          return { xf: fraction.get(bar.date) ?? 0, localXf: index / last, close: bar.close, v }
        })
        return { ...item, pts, localMax: percentile98(own), currency: entry.currency }
      })
      .sort((a, b) => lastValue(b) - lastValue(a)),
  }))

  const priced = sections.flatMap((s) => s.rows).filter((r) => r.pts.length >= 2)
  const stats = priced.length
    ? {
        avg: priced.reduce((sum, r) => sum + lastValue(r), 0) / priced.length,
        best: priced.reduce((a, b) => (lastValue(b) > lastValue(a) ? b : a)),
        worst: priced.reduce((a, b) => (lastValue(b) < lastValue(a) ? b : a)),
        count: priced.length,
      }
    : null

  return { sections, dates, globalMax: magnitudes.length ? percentile98(magnitudes) : 1, stats }
}

export function HorizonBoard({ groups, single = false }: { groups: BoardGroup[]; single?: boolean }) {
  const [period, setPeriod] = useState<Period>('6mo')
  const [benchmark, setBenchmark] = useState<string>('none')
  const [ranked, setRanked] = useState(false)
  const [scaleMode, setScaleMode] = useState<ScaleMode>('fibonacci')
  const [domain, setDomain] = useState<XDomainMode>('global')
  const [scrubIndex, setScrubIndex] = useState<number | null>(null)
  const [width, setWidth] = useState(0)
  const board = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = board.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width)
      setWidth((prev) => (Math.abs(prev - next) > 4 ? next : prev))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const symbols = useMemo(
    () => [...new Set(groups.flatMap((g) => g.items).flatMap((i) => (i.symbol ? [i.symbol] : [])))],
    [groups],
  )
  const wanted = benchmark === 'none' ? symbols : [...symbols, benchmark]
  const wide = typeof window !== 'undefined' && window.innerWidth >= 520
  const chartWidth = Math.max(0, width - (wide ? CHROME_WIDE : CHROME_NARROW))
  const points = period === 'max' ? 100 : chartWidth > 0 ? Math.min(800, Math.max(160, Math.round(chartWidth / 20) * 20)) : 0
  // The endpoint takes a limited number of symbols, so large funds need several requests.
  const paths = Array.from({ length: Math.ceil(wanted.length / MAX_SYMBOLS) }, (_, i) =>
    `/api/prices?symbols=${encodeURIComponent(wanted.slice(i * MAX_SYMBOLS, (i + 1) * MAX_SYMBOLS).join(','))}&period=${period}&points=${points}`,
  )

  const prices = useQuery({
    queryKey: paths,
    enabled: symbols.length > 0 && points > 0,
    queryFn: async ({ signal }) => {
      const batches = await Promise.all(
        paths.map(async (path) => {
          const response = await fetch(path, { signal })
          const body = await response.json().catch(() => null)
          if (!response.ok) throw new Error(body?.error?.message || `Request failed (${response.status})`)
          return body as PriceSeries[]
        }),
      )
      return batches.flat()
    },
    staleTime: STALE[period],
    refetchInterval: period === '1d' ? 60_000 : false,
    placeholderData: keepPreviousData,
    retry: 1,
  })

  const { sections, dates, globalMax, stats } = useMemo(
    () => buildModel(groups, prices.data, benchmark),
    [groups, prices.data, benchmark],
  )
  const shown = ranked
    ? [{ title: null, rows: sections.flatMap((s) => s.rows).sort((a, b) => lastValue(b) - lastValue(a)) }]
    : sections

  // Markets in different time zones barely overlap within a day, so intraday
  // strips use each row's own axis for them.
  const mixedIntraday = Boolean(dates[0]?.includes('T')) && symbols.some((s) => s.includes('.'))
  const xDomain: XDomainMode = mixedIntraday ? 'local' : domain

  const frame = useRef(0)
  const onScrub = useCallback(
    (value: number | null) => {
      cancelAnimationFrame(frame.current)
      if (value == null || dates.length === 0) return setScrubIndex(null)
      const next = Math.max(0, Math.min(dates.length - 1, Math.round(value * (dates.length - 1))))
      frame.current = requestAnimationFrame(() => setScrubIndex(next))
    },
    [dates.length],
  )
  useEffect(() => setScrubIndex(null), [period, benchmark, dates.length])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const scrubFrac = scrubIndex != null && dates.length > 1 ? scrubIndex / (dates.length - 1) : null
  const fmtPct = useCallback((v: number) => fmtCompactPct(v, period === '1d' ? 2 : 1), [period])
  const failed = (prices.data ?? []).filter((s) => s.error && symbols.includes(s.symbol)).length

  return (
    <section className="board" aria-label="Price history" ref={board}>
      <div className="controls">
        <div className="periods">
          {PERIODS.map((p) => (
            <button key={p.key} type="button" aria-pressed={period === p.key} onClick={() => setPeriod(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
        <select className="bench" value={benchmark} onChange={(e) => setBenchmark(e.target.value)} aria-label="Benchmark">
          {BENCHMARKS.map((b) => (
            <option key={b.key} value={b.key}>
              {b.label}
            </option>
          ))}
        </select>
      </div>

      {!single && symbols.length > 0 && (
        <div className="summary">
          {stats ? (
            <>
              <div className="summary-item">
                <span>{benchmark === 'none' ? 'Avg' : 'Avg excess'}</span>
                <strong className={stats.avg >= 0 ? 'pos' : 'neg'}>
                  <AnimatedNumber value={stats.avg} formatter={fmtPct} />
                </strong>
              </div>
              {(['best', 'worst'] as const).map((kind) => (
                <div className="summary-item" key={kind}>
                  <span>{kind}</span>
                  <strong className={lastValue(stats[kind]) >= 0 ? 'pos' : 'neg'}>
                    {stats[kind].symbol} <AnimatedNumber value={lastValue(stats[kind])} formatter={fmtPct} />
                  </strong>
                </div>
              ))}
            </>
          ) : (
            <div className="muted">{prices.isPending ? 'Loading prices…' : 'No price data'}</div>
          )}
          <button type="button" className="rank-toggle" aria-pressed={ranked} onClick={() => setRanked((v) => !v)}>
            Rank
          </button>
        </div>
      )}

      {prices.isError && (
        <div className="notice" role="alert">
          <span>Couldn’t load prices: {prices.error.message}</span>
          <button type="button" onClick={() => prices.refetch()}>
            Retry
          </button>
        </div>
      )}
      {failed > 0 && (
        <div className="notice" role="status">
          <span>
            {failed} of {symbols.length} price requests failed.
          </span>
          <button type="button" onClick={() => prices.refetch()}>
            Retry
          </button>
        </div>
      )}

      {dates.length > 1 && (
        <div className="ruler">
          <span>{xDomain === 'local' ? 'Row start' : fmtDate(dates[0], period)}</span>
          <span className="ruler-scrub">
            {scrubFrac == null ? '' : xDomain === 'local' ? `${Math.round(scrubFrac * 100)}%` : fmtDate(dates[scrubIndex!], period)}
          </span>
          <span>{xDomain === 'local' ? 'Latest' : fmtDate(dates.at(-1)!, period)}</span>
        </div>
      )}

      {shown.map((section) => (
        <div key={section.title ?? 'all'} className="sector">
          {section.title && <h3>{section.title}</h3>}
          {section.rows.map((row) => (
            <HorizonRow
              key={row.id}
              label={
                single ? (
                  <strong>{row.symbol}</strong>
                ) : (
                  <Link to="/" search={{ tab: 'stocks', stock: row.id }} title={row.name}>
                    <strong>{row.symbol ?? '—'}</strong>
                    <small>{row.name}</small>
                  </Link>
                )
              }
              note={row.note}
              currency={row.currency}
              emptyText={!row.symbol ? 'no ticker mapped' : prices.isPending ? 'loading…' : (row.error ?? 'no data')}
              pts={row.pts}
              width={chartWidth}
              max={xDomain === 'global' ? globalMax : row.localMax}
              scaleMode={scaleMode}
              xDomainMode={xDomain}
              scrubFrac={scrubFrac}
              onScrub={onScrub}
              fmtPct={fmtPct}
            />
          ))}
        </div>
      ))}

      <div className="advanced">
        <label>
          <span>Scale</span>
          <select value={scaleMode} onChange={(e) => setScaleMode(e.target.value as ScaleMode)}>
            <option value="fibonacci">Fibonacci bands</option>
            <option value="normal">Normal</option>
          </select>
        </label>
        <label>
          <span>Domain</span>
          <select value={xDomain} disabled={mixedIntraday} onChange={(e) => setDomain(e.target.value as XDomainMode)}>
            <option value="global">Global</option>
            <option value="local">Local per stock</option>
          </select>
        </label>
      </div>

      <p className="source">
        Each strip is the % price change from the start of the period, in the stock’s own currency
        {benchmark === 'none' ? '' : ', minus the index change'}. Darker bands mean a larger move; green is up, red is down.
        {mixedIntraday ? ' These markets trade at different hours, so D, W and M use a separate time axis per row.' : ''} Prices from Yahoo
        Finance (unofficial, may be delayed).{' '}
        {paths.map((path) => (
          <code key={path}>GET {path} </code>
        ))}
      </p>
    </section>
  )
}
