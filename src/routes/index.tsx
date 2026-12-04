// Stock API page. The root is the API reference; the Roundhill ETF dashboard
// and the by-stock lookup (both drawn as horizon charts) are usage demos built
// only from the public /api/v1 endpoints, and each demo shows its requests.
import { Link, createFileRoute } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { FrankieApiHeader } from '~/components/FrankieApiHeader'
import { FundIcon } from '~/components/FundIcon'
import { HorizonBoard } from '~/components/HorizonBoard'
import type { BoardGroup } from '~/components/HorizonBoard'
import type { Fund, Stock } from '~/lib/holdings.ts'

type Tab = 'etf' | 'stocks' | 'api'
type Search = { tab?: Tab; etf?: string; stock?: string; q?: string; sector?: string }

// Old links keep their view: ?etf= and ?sector= (without a tab) were the ETF
// dashboard, the former default. A bare root is now the API reference.
const viewOf = ({ tab, etf, sector }: Search): Tab => tab ?? (etf || sector ? 'etf' : 'api')

const text = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : undefined

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    tab: search.tab === 'etf' || search.tab === 'stocks' || search.tab === 'api' ? search.tab : undefined,
    etf: text(search.etf),
    stock: text(search.stock),
    q: text(search.q),
    sector: text(search.sector),
  }),
  component: App,
})

type StockPayload = Stock & {
  quotePage: { site: string; url: string }
  quotes: { available: boolean; reason: string | null }
}

type FundSummary = Omit<Fund, 'positions' | 'other'> & {
  topPositions: { id: string; name: string; exposurePct: number | null }[]
}
type StockSummary = {
  id: string
  symbol: string | null
  name: string
  etfs: { etf: string; reportDate: string; sector: string | null; exposurePct: number | null }[]
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw Object.assign(new Error(body?.error?.message || `Request failed (${response.status})`), {
      status: response.status,
    })
  }
  return body as T
}

function useApi<T>(url: string) {
  return useQuery({
    queryKey: [url],
    queryFn: ({ signal }) => getJson<T>(url, signal),
    staleTime: 5 * 60_000,
    retry: (count, error) => count < 2 && !((error as { status?: number }).status! < 500),
  })
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 })
const usdExact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const percent = (value: number | null) => (value == null ? 'n/a' : `${value.toFixed(2)}%`)
const day = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' })
const reportDay = (date: string) => day.format(new Date(`${date}T00:00:00Z`))

// The router marks partial matches as current; these links need exact ones.
const EXACT = { exact: true, includeSearch: true }

function State({ query }: { query: { isPending: boolean; error: Error | null; refetch: () => unknown } }) {
  if (query.error) {
    return (
      <div className="notice" role="alert">
        <span>Couldn’t load this from the API: {query.error.message}</span>
        <button type="button" onClick={() => query.refetch()}>
          Retry
        </button>
      </div>
    )
  }
  return query.isPending ? <div className="notice">Loading from the API…</div> : null
}

function Requests({ json, chart }: { json: string; chart?: string }) {
  const [copied, setCopied] = useState('')
  const [chartFailed, setChartFailed] = useState('')
  const copy = async (path: string) => {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href)
      setCopied(path)
    } catch {
      setCopied('')
    }
  }
  return (
    <section className="requests" aria-label="API requests for this view">
      <h3>Use this from the API</h3>
      {[json, chart].filter((path): path is string => Boolean(path)).map((path) => (
        <div className="request" key={path}>
          <code>GET {path}</code>
          <button type="button" onClick={() => copy(path)}>
            {copied === path ? 'Copied' : 'Copy URL'}
          </button>
          <a href={path} target="_blank" rel="noreferrer">
            Open
          </a>
        </div>
      ))}
      {chart &&
        (chartFailed === chart ? (
          <div className="notice" role="alert">
            The chart request failed. The table above is unaffected.
          </div>
        ) : (
          <img className="chart" src={chart} alt="Chart returned by the API for this view" onError={() => setChartFailed(chart)} />
        ))}
    </section>
  )
}

function Bar({ direct, swap, max }: { direct: number; swap: number; max: number }) {
  return (
    <span className="bar" aria-hidden>
      <i style={{ width: `${(Math.max(0, direct) / max) * 100}%` }} />
      <i className="swap" style={{ width: `${(Math.max(0, swap) / max) * 100}%` }} />
    </span>
  )
}

const COMPOSITION: [keyof Fund['composition'], string][] = [
  ['equity', 'Shares'],
  ['spac', 'SPACs'],
  ['closedEnd', 'Closed-end trusts'],
  ['fund', 'Other ETFs'],
  ['treasury', 'Treasury bills'],
  ['moneyMarket', 'Money market'],
  ['securitiesLendingCollateral', 'Lending collateral'],
  ['otherAssetsNet', 'Other assets, net'],
]

const theme = (name: string) => name.replace(/^Roundhill | ETF$/g, '')
const sectorKey = (sector: string | null) => sector ?? 'unclassified'
const sectorLabel = (sector: string | null) => (sector && sector !== 'unclassified' ? sector : 'No heading in filing')

function EtfView({ selected, sector }: { selected?: string; sector?: string }) {
  const list = useApi<{ etfs: FundSummary[] }>('/api/v1/etfs')
  const ticker = (selected ?? 'MAGS').toUpperCase()
  const base = `/api/v1/etfs/${encodeURIComponent(ticker)}`
  const path = sector ? `${base}?sector=${encodeURIComponent(sector)}` : base
  const detail = useApi<{ etf: Fund }>(path)
  const fund = detail.data?.etf
  const newest = list.data?.etfs.reduce((latest, f) => (f.reportDate > latest ? f.reportDate : latest), '')
  const max = Math.max(1, ...(fund?.positions.map((p) => p.exposurePct ?? 0) ?? []))
  // Grouped by the heading the filing prints, as the old watchlist grouped by theme.
  const groups = useMemo<BoardGroup[]>(() => {
    if (!fund) return []
    // Rows without a printed heading go last.
    const headings = [...new Set(fund.positions.map((p) => p.sector))].sort((a, b) => Number(a == null) - Number(b == null))
    return headings.map((heading) => ({
      title: sectorLabel(heading),
      items: fund.positions
        .filter((p) => p.sector === heading)
        .map((p) => ({ id: p.id, symbol: p.symbol, name: p.name, note: p.exposurePct == null ? 'swap' : `${p.exposurePct.toFixed(1)}% wt` })),
    }))
  }, [fund])

  return (
    <>
      <State query={list} />
      <nav className="chips" aria-label="Covered ETFs">
        {list.data?.etfs.map((f) => (
          <Link key={f.ticker} to="/" search={{ etf: f.ticker }} activeOptions={EXACT} className="chip" title={f.name} aria-current={f.ticker === ticker ? 'true' : undefined}>
            <FundIcon ticker={f.ticker} />
            <strong>{f.ticker}</strong>
            <small>{theme(f.name)}</small>
          </Link>
        ))}
      </nav>

      <State query={detail} />
      {fund && (
        <>
          <section className="fund-head">
            <h2>{fund.name}</h2>
            <p>
              Holdings as reported <strong>{reportDay(fund.reportDate)}</strong> · net assets {usd.format(fund.netAssetsUsd)} ·{' '}
              <a href={fund.filing.url} target="_blank" rel="noreferrer">
                SEC filing
              </a>{' '}
              ·{' '}
              <a href={fund.issuerUrl} target="_blank" rel="noreferrer">
                Fund page
              </a>
            </p>
            {newest && fund.reportDate < newest && (
              <p className="warning">Older report period than the other funds ({fund.filing.form}). Don’t compare weights across dates as if they were simultaneous.</p>
            )}
          </section>

          <nav className="filters" aria-label="Industry heading in this filing">
            <Link to="/" search={{ etf: fund.ticker }} activeOptions={EXACT} resetScroll={false} aria-current={!sector ? 'true' : undefined}>
              All
            </Link>
            {fund.sectors.map((s) => (
              <Link
                key={sectorKey(s.sector)}
                to="/"
                search={{ etf: fund.ticker, sector: sectorKey(s.sector) }}
                activeOptions={EXACT}
                resetScroll={false}
                aria-current={sector === sectorKey(s.sector) ? 'true' : undefined}
              >
                {sectorLabel(s.sector)} <small>{s.securities}</small>
              </Link>
            ))}
          </nav>

          <HorizonBoard key={fund.ticker} groups={groups} />

          <details className="filed">
            <summary>As filed: weights, shares and values</summary>
            <dl className="composition">
              {COMPOSITION.filter(([key]) => fund.composition[key] !== 0).map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{percent(fund.composition[key])}</dd>
                </div>
              ))}
              {fund.swapNotional.usdPct > 0 && (
                <div className="off-balance">
                  <dt>Swap notional (off balance sheet)</dt>
                  <dd>{percent(fund.swapNotional.usdPct)}</dd>
                </div>
              )}
              {fund.swapNotional.unconverted.map((swap) => (
                <div className="off-balance" key={swap.name}>
                  <dt>{swap.name} swap notional</dt>
                  <dd>
                    {swap.currency} {whole.format(swap.notional)}
                  </dd>
                </div>
              ))}
            </dl>

          <div className="legend">
            <span>
              <i /> Held directly
            </span>
            <span>
              <i className="swap" /> Swap notional
            </span>
            <span className="legend-end">% of net assets</span>
          </div>
          <ol className="rows">
            {fund.positions.map((p) => (
              <li key={p.id}>
                <Link to="/" search={{ tab: 'stocks', stock: p.id }}>
                  <span className="row-name">
                    <strong>{p.symbol ?? '—'}</strong> {p.name}
                  </span>
                  <Bar direct={p.directWeightPct} swap={p.swapNotionalPct ?? 0} max={max} />
                  <span className="row-value">{percent(p.exposurePct)}</span>
                  <small>
                    {p.shares
                      ? `${sectorLabel(p.sector)} · ${whole.format(p.shares)} shares · ${usd.format(p.valueUsd)} · ${usdExact.format(p.reportedValuePerShareUsd!)} per share at report`
                      : 'Swap only · no shares held'}
                    {p.shortShares > 0 && ` · ${whole.format(p.shortShares)} shares sold short`}
                  </small>
                </Link>
              </li>
            ))}
          </ol>

          {fund.other.length > 0 && (
            <details>
              <summary>Other assets: not individual stocks ({fund.other.length})</summary>
              <ul className="plain">
                {fund.other.map((h) => (
                  <li key={h.name}>
                    <span>{h.name}</span>
                    <span>{percent(h.weightPct)}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          </details>

          <Requests json={path} chart={`${base}/chart.svg`} />
        </>
      )}
    </>
  )
}

function StockChart({ stock }: { stock: StockPayload }) {
  const groups = useMemo<BoardGroup[]>(
    () => [{ title: null, items: [{ id: stock.id, symbol: stock.symbol, name: stock.name }] }],
    [stock.id, stock.symbol, stock.name],
  )
  return <HorizonBoard key={stock.id} groups={groups} single />
}

function StockDetail({ id }: { id: string }) {
  const path = `/api/v1/stocks/${encodeURIComponent(id)}`
  const detail = useApi<{ stock: StockPayload }>(path)
  const stock = detail.data?.stock
  return (
    <>
      <p className="back">
        <Link to="/" search={{ tab: 'stocks' }}>
          ← All stocks
        </Link>
      </p>
      <State query={detail} />
      {stock && (
        <>
          <section className="fund-head">
            <h2>
              {stock.symbol && <span className="symbol">{stock.symbol}</span>} {stock.name}
            </h2>
            <p>
              In {stock.etfs.length} covered {stock.etfs.length === 1 ? 'ETF' : 'ETFs'}. Each figure belongs to that fund’s report date.
            </p>
          </section>
          <p className="quote-link">
            <a href={stock.quotePage.url} target="_blank" rel="noreferrer">
              Market price for {stock.symbol ?? stock.name} on {stock.quotePage.site} ↗
            </a>
          </p>
          {stock.quotes.available ? <StockChart stock={stock} /> : <p className="source">{stock.quotes.reason}</p>}
          <p className="source">The figures below are from filings on each fund’s report date, not current holdings.</p>
          {stock.etfs.map((h) => (
            <article className="holding" key={h.etf}>
              <header>
                <Link to="/" search={{ etf: h.etf }}>
                  <strong>{h.etf}</strong> {h.etfName}
                </Link>
                <span>{percent(h.exposurePct)}</span>
              </header>
              <dl className="composition">
                <div>
                  <dt>Report date</dt>
                  <dd>{reportDay(h.reportDate)}</dd>
                </div>
                <div>
                  <dt>Filed sector</dt>
                  <dd>{sectorLabel(h.sector)}</dd>
                </div>
                <div>
                  <dt>Shares held</dt>
                  <dd>{h.shares ? whole.format(h.shares) : 'None'}</dd>
                </div>
                {h.shortShares > 0 && (
                  <div>
                    <dt>Shares sold short</dt>
                    <dd>
                      {whole.format(h.shortShares)} ({percent(h.shortWeightPct)})
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Reported value</dt>
                  <dd>{h.shares ? usd.format(h.valueUsd) : '—'}</dd>
                </div>
                <div>
                  <dt>Value per share at report</dt>
                  <dd>{h.reportedValuePerShareUsd == null ? '—' : usdExact.format(h.reportedValuePerShareUsd)}</dd>
                </div>
                <div>
                  <dt>Direct weight</dt>
                  <dd>{percent(h.directWeightPct)}</dd>
                </div>
                <div>
                  <dt>Swap notional</dt>
                  <dd>{h.swaps.length ? percent(h.swapNotionalPct) : 'None'}</dd>
                </div>
              </dl>
              {h.swaps.length > 0 && (
                <details>
                  <summary>Swap contracts ({h.swaps.length})</summary>
                  <ul className="plain">
                    {h.swaps.map((s) => (
                      <li key={`${s.counterparty}-${s.maturity}`}>
                        <span>
                          {s.counterparty} · matures {reportDay(s.maturity)}
                        </span>
                        <span>
                          {s.notionalCurrency} {whole.format(s.notional)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <p className="source">
                <a href={h.filingUrl} target="_blank" rel="noreferrer">
                  SEC filing
                </a>
              </p>
            </article>
          ))}
          <Requests json={path} chart={`${path}/chart.svg`} />
        </>
      )}
    </>
  )
}

function StockList({ initial, sector }: { initial: string; sector?: string }) {
  const navigate = Route.useNavigate()
  const [query, setQuery] = useState(initial)
  const sectors = useApi<{ sectors: { sector: string; securities: number }[] }>('/api/v1/sectors')
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query.trim())
  if (sector) params.set('sector', sector)
  const path = params.size ? `/api/v1/stocks?${params}` : '/api/v1/stocks'
  const list = useApi<{ count: number; total: number; stocks: StockSummary[] }>(path)
  return (
    <>
      <input
        className="search"
        type="search"
        value={query}
        placeholder="Search name or symbol, e.g. NVDA"
        aria-label="Search stocks"
        onChange={(event) => {
          setQuery(event.target.value)
          void navigate({ search: { tab: 'stocks', sector, q: event.target.value || undefined }, replace: true, resetScroll: false })
        }}
      />
      <select
        className="search"
        value={sector ?? ''}
        aria-label="Filed sector"
        onChange={(event) =>
          void navigate({ search: { tab: 'stocks', q: query || undefined, sector: event.target.value || undefined }, replace: true, resetScroll: false })
        }
      >
        <option value="">Any filed sector</option>
        {sectors.data?.sectors.map((s) => (
          <option key={s.sector} value={s.sector}>
            {sectorLabel(s.sector)} ({s.securities})
          </option>
        ))}
      </select>
      <State query={list} />
      {list.data && (
        <>
          <p className="count">
            {list.data.count} of {list.data.total} securities. Most widely held first.
          </p>
          {list.data.count === 0 && <div className="notice">Nothing in the covered filings matches this search.</div>}
          <ul className="stock-list">
            {list.data.stocks.map((s) => (
              <li key={s.id}>
                <Link to="/" search={{ tab: 'stocks', stock: s.id }}>
                  <span className="row-name">
                    <strong>{s.symbol ?? '—'}</strong> {s.name}
                  </span>
                  <span className="in-etfs">
                    {s.etfs.map((h) => (
                      <em key={h.etf} title={sectorLabel(h.sector)}>
                        {h.etf} {percent(h.exposurePct)}
                      </em>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Requests json={path} />
        </>
      )}
    </>
  )
}

const ENDPOINTS: [string, string][] = [
  ['/api/v1', 'Coverage and report dates'],
  ['/api/v1/etfs', 'All covered ETFs'],
  ['/api/v1/etfs/MAGS', 'One ETF’s securities, swaps and other assets'],
  ['/api/v1/etfs/MAGS/chart.svg?limit=10', 'ETF chart (limit, theme=auto|light|dark)'],
  ['/api/v1/sectors', 'Industry headings as filed'],
  ['/api/v1/stocks?q=tencent', 'Search securities (q, etf, sector)'],
  ['/api/v1/etfs/CHAT?sector=Media', 'One ETF filtered by filed heading'],
  ['/api/v1/stocks/NVDA', 'One security across ETFs'],
  ['/api/v1/stocks/NVDA/chart.svg', 'Security chart across ETFs'],
  ['/openapi.json', 'OpenAPI description'],
  ['/api/watchlist', 'ETF ticker to security ids'],
  ['/api/market_status', 'Clock-based US market status'],
  ['/api/v1/stocks/NVDA/prices?period=6mo', 'Price history for one stock'],
  ['/api/prices?symbols=NVDA,AAPL&period=6mo', 'Price history for several stocks'],
]

function ApiView() {
  // Filled in after mount so the server and first client render match.
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  return (
    <section className="docs" aria-labelledby="try-title">
      <h2 id="try-title">Try it</h2>
      <p>Anonymous, read-only, CORS enabled. No key.</p>
      <pre>
        <code>curl {origin}/api/v1/stocks/NVDA</code>
      </pre>
      <ul className="endpoints">
        {ENDPOINTS.map(([path, label]) => (
          <li key={path}>
            <a href={path} target="_blank" rel="noreferrer">
              <code>{path}</code>
            </a>
            <span>{label}</span>
          </li>
        ))}
      </ul>
      <h3>Embed a chart</h3>
      <pre>
        <code>{`<img src="${origin}/api/v1/etfs/MAGS/chart.svg" alt="MAGS holdings">`}</code>
      </pre>
      <h3>Responses</h3>
      <p>
        Successful responses carry an ETag and are cached for five minutes in browsers and an hour at the edge. Errors are{' '}
        <code>{'{ "error": { "code", "message" } }'}</code> and are not cached.
      </p>
      <section className="demos" aria-labelledby="demos-title">
        <h3 id="demos-title">Usage demos</h3>
        <p>Two small apps built only on the endpoints above. Each view lists the requests it made.</p>
        <ul>
          <li>
            <Link to="/" search={{ tab: 'etf' }}>
              <strong>Roundhill ETFs</strong>
              <span>Horizon charts of each covered Roundhill ETF’s holdings, grouped by the heading in its filing.</span>
            </Link>
          </li>
          <li>
            <Link to="/" search={{ tab: 'stocks' }}>
              <strong>By stock</strong>
              <span>Search a security and see every covered ETF that holds it, with its own horizon chart.</span>
            </Link>
          </li>
        </ul>
      </section>
    </section>
  )
}

const DEMO_NOTE: Record<Exclude<Tab, 'api'>, string> = {
  etf: 'Roundhill ETF dashboard drawn as horizon charts, built only from the public API.',
  stocks: 'Look up one security across the covered ETFs, built only from the public API.',
}

function Showcase() {
  const search = Route.useSearch()
  const { etf, stock, q, sector } = search
  const tab = viewOf(search)
  return (
    <div className="app">
      <FrankieApiHeader product="Stock" />
      <p className="lede">
        Read-only API for what thematic ETFs hold, from <strong>historical SEC filings</strong>. JSON and SVG charts, no key.
      </p>
      <nav className="tabs" aria-label="Stock API">
        <Link to="/" search={{}} activeOptions={EXACT} aria-current={tab === 'api' ? 'page' : undefined}>
          API
        </Link>
        <span className="tabs-group" aria-hidden="true">
          Usage demos
        </span>
        <Link to="/" search={{ tab: 'etf' }} activeOptions={EXACT} aria-current={tab === 'etf' ? 'page' : undefined}>
          <span className="sr">Usage demo: </span>Roundhill ETFs
        </Link>
        <Link to="/" search={{ tab: 'stocks' }} activeOptions={EXACT} aria-current={tab === 'stocks' ? 'page' : undefined}>
          <span className="sr">Usage demo: </span>By stock
        </Link>
      </nav>
      <main>
        {tab !== 'api' && (
          <p className="demo-note">
            <strong>Usage demo</strong> {DEMO_NOTE[tab]}
          </p>
        )}
        {tab === 'etf' && <EtfView selected={etf} sector={sector} />}
        {tab === 'stocks' && (stock ? <StockDetail id={stock} /> : <StockList initial={q ?? ''} sector={sector} />)}
        {tab === 'api' && <ApiView />}
      </main>
      <footer className="colophon">
        Source: SEC EDGAR schedules of investments for a subset of Roundhill ETFs; report dates differ by fund. Ticker symbols are mapped by this
        project and are not part of the filings. Prices are from Yahoo Finance’s unofficial chart data. Sector is the heading printed in each filing; where a filing uses GICS, GICS is a service mark of MSCI
        and S&P Global. Historical holdings only: not current, not a quote, not investment advice. Not affiliated with
        Roundhill Investments or the SEC. <a href="https://github.com/SonghaiFan/frankie-stocks">Project on GitHub</a>.
      </footer>
    </div>
  )
}

function App() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { gcTime: 15 * 60_000 } } }))
  return (
    <QueryClientProvider client={client}>
      <Showcase />
    </QueryClientProvider>
  )
}
