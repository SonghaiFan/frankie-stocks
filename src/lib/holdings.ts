// Read model over the committed SEC snapshot. Pure functions, no I/O, so the
// API, the SVG charts and the tests all see exactly the same numbers.
import snapshot from '../data/holdings.json' with { type: 'json' }
import symbolMap from '../data/symbols.json' with { type: 'json' }

export type HoldingType =
  | 'equity'
  | 'spac'
  /** A closed-end trust that trades like a share, e.g. a physical uranium trust. */
  | 'closed_end'
  | 'fund'
  | 'treasury'
  | 'money_market'
  | 'securities_lending'

export type RawHolding = {
  name: string
  type: HoldingType
  /** Industry heading the filing prints above this row, verbatim; null when none. */
  sector: string | null
  quantity: number
  valueUsd: number
}
export type RawSwap = {
  name: string
  counterparty: string
  maturity: string
  financingRate: string
  notional: number
  notionalCurrency: string
  unrealizedUsd: number
}
export type RawFund = {
  ticker: string
  name: string
  reportDate: string
  filing: { form: string; url: string }
  issuerUrl: string
  netAssetsUsd: number
  totalInvestmentsUsd: number
  otherAssetsNetUsd: number
  holdings: RawHolding[]
  swaps: RawSwap[]
  /** Securities sold short, from the filing’s separate schedule. Values are positive. */
  shorts?: { name: string; quantity: number; valueUsd: number }[]
}

export const SNAPSHOT_DATE: string = snapshot.snapshotDate
export const RAW_FUNDS = snapshot.funds as RawFund[]
const SYMBOLS = symbolMap as Record<string, string>

export const SECTOR_NOTE =
  'Sector is the industry heading printed in each fund’s filing. Taxonomies differ between filings and are not mapped to each other; null means the filing gives none. Where a filing states it uses GICS, GICS is a service mark of MSCI and S&P Global.'

/** Query value that selects rows whose filing prints no industry heading. */
export const NO_SECTOR = 'unclassified'

export const matchesSector = (sector: string | null, wanted: string) =>
  (sector ?? NO_SECTOR).toLowerCase() === wanted.toLowerCase()

export const DISCLAIMER =
  'Historical holdings as reported on each fund’s report date. Not live market data, not current holdings and not investment advice. Frankie Stocks is not affiliated with Roundhill Investments or the SEC.'

// Filed lines that must not merge with the issuer's ordinary shares: they trade
// at a different price per unit.
const SEPARATE_LINES: Record<string, string> = {
  'SK hynix, Inc. - ADR': 'SK hynix, Inc. (ADR)',
  'Samsung Electronics Co. Ltd., 0.00%': 'Samsung Electronics Co. Ltd. Preferred',
}

export const issuerName = (name: string) => SEPARATE_LINES[name] ?? name.replace(/( - Class [A-Z]| - ADR|, ADR)+$/, '')

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function securityRef(name: string) {
  const issuer = issuerName(name)
  const symbol = SYMBOLS[issuer] ?? null
  return { id: symbol ?? slug(issuer), symbol, name: issuer }
}

const round = (value: number, digits = 4) => Number(value.toFixed(digits))
const pct = (value: number, total: number) => round((value / total) * 100)

type SecurityType = 'equity' | 'spac' | 'closed_end'
const isSecurity = (type: HoldingType): type is SecurityType => type === 'equity' || type === 'spac' || type === 'closed_end'

export type SwapLine = Omit<RawSwap, 'name'> & { weightPct: number | null }

export type Position = {
  id: string
  symbol: string | null
  name: string
  /** Share class or listing wording exactly as the filing prints it. */
  filedAs: string[]
  assetType: SecurityType
  /** From the directly held row. Swap-only exposure has no printed heading. */
  sector: string | null
  /** Directly held shares. Zero when the exposure is only through swaps. */
  shares: number
  valueUsd: number
  /** Reported value divided by reported shares: a filing-date valuation, not a quote. */
  reportedValuePerShareUsd: number | null
  directWeightPct: number
  /** Swap notional over net assets; null when a notional is not in USD. */
  swapNotionalPct: number | null
  /** Shares sold short and their value over net assets; both zero for most positions. */
  shortShares: number
  shortWeightPct: number
  /** Direct weight plus swap notional minus short weight; null when it cannot be added up. */
  exposurePct: number | null
  exposure: 'direct' | 'swap' | 'direct+swap'
  swaps: SwapLine[]
}

export type OtherHolding = RawHolding & { weightPct: number }

function positionsOf(fund: RawFund): Position[] {
  const byId = new Map<string, Position>()
  const entry = (name: string, assetType: SecurityType) => {
    const ref = securityRef(name)
    let position = byId.get(ref.id)
    if (!position) {
      position = {
        ...ref,
        filedAs: [],
        assetType,
        sector: null,
        shares: 0,
        valueUsd: 0,
        reportedValuePerShareUsd: null,
        directWeightPct: 0,
        shortShares: 0,
        shortWeightPct: 0,
        swapNotionalPct: 0,
        exposurePct: 0,
        exposure: 'direct',
        swaps: [],
      }
      byId.set(ref.id, position)
    }
    if (!position.filedAs.includes(name)) position.filedAs.push(name)
    return position
  }

  for (const holding of fund.holdings) {
    if (!isSecurity(holding.type)) continue
    const position = entry(holding.name, holding.type)
    position.sector ??= holding.sector
    position.shares += holding.quantity
    position.valueUsd += holding.valueUsd
  }
  for (const { name, ...swap } of fund.swaps) {
    entry(name, 'equity').swaps.push({
      ...swap,
      weightPct: swap.notionalCurrency === 'USD' ? pct(swap.notional, fund.netAssetsUsd) : null,
    })
  }

  for (const short of fund.shorts ?? []) {
    const position = entry(short.name, 'equity')
    position.shortShares += short.quantity
    position.shortWeightPct = round(position.shortWeightPct + pct(short.valueUsd, fund.netAssetsUsd))
  }

  for (const position of byId.values()) {
    position.reportedValuePerShareUsd = position.shares ? round(position.valueUsd / position.shares) : null
    position.directWeightPct = pct(position.valueUsd, fund.netAssetsUsd)
    const convertible = position.swaps.every((swap) => swap.notionalCurrency === 'USD')
    const notional = position.swaps.reduce((sum, swap) => sum + swap.notional, 0)
    position.swapNotionalPct = convertible ? pct(notional, fund.netAssetsUsd) : null
    position.exposurePct = convertible ? round(pct(position.valueUsd + notional, fund.netAssetsUsd) - position.shortWeightPct) : null
    position.exposure = !position.swaps.length ? 'direct' : position.shares ? 'direct+swap' : 'swap'
  }

  return [...byId.values()].sort(
    (a, b) => (b.exposurePct ?? -1) - (a.exposurePct ?? -1) || a.name.localeCompare(b.name),
  )
}

/** Directly held weight per printed heading. Swap notional is not included. */
function sectorsOf(positions: Position[]) {
  const groups = new Map<string | null, { sector: string | null; securities: number; directWeightPct: number }>()
  for (const p of positions) {
    const group = groups.get(p.sector) ?? { sector: p.sector, securities: 0, directWeightPct: 0 }
    group.securities += 1
    group.directWeightPct = round(group.directWeightPct + p.directWeightPct)
    groups.set(p.sector, group)
  }
  return [...groups.values()].sort((a, b) => b.directWeightPct - a.directWeightPct)
}

function buildFund(fund: RawFund) {
  const positions = positionsOf(fund)
  const other: OtherHolding[] = fund.holdings
    .filter((holding) => !isSecurity(holding.type))
    .map((holding) => ({ ...holding, weightPct: pct(holding.valueUsd, fund.netAssetsUsd) }))
  const byType = (type: HoldingType) =>
    pct(
      fund.holdings.filter((h) => h.type === type).reduce((sum, h) => sum + h.valueUsd, 0),
      fund.netAssetsUsd,
    )
  const usdSwaps = fund.swaps.filter((swap) => swap.notionalCurrency === 'USD')

  return {
    ticker: fund.ticker,
    name: fund.name,
    reportDate: fund.reportDate,
    filing: fund.filing,
    issuerUrl: fund.issuerUrl,
    netAssetsUsd: fund.netAssetsUsd,
    counts: {
      securities: positions.length,
      directlyHeld: positions.filter((p) => p.shares > 0).length,
      swapContracts: fund.swaps.length,
    },
    sectors: sectorsOf(positions),
    /** Percent of net assets. These rows add up to 100. */
    composition: {
      equity: byType('equity'),
      spac: byType('spac'),
      closedEnd: byType('closed_end'),
      fund: byType('fund'),
      treasury: byType('treasury'),
      moneyMarket: byType('money_market'),
      securitiesLendingCollateral: byType('securities_lending'),
      otherAssetsNet: pct(fund.otherAssetsNetUsd, fund.netAssetsUsd),
    },
    /** Off-balance-sheet exposure; not part of the composition total. */
    swapNotional: {
      usdPct: pct(usdSwaps.reduce((sum, swap) => sum + swap.notional, 0), fund.netAssetsUsd),
      unconverted: fund.swaps
        .filter((swap) => swap.notionalCurrency !== 'USD')
        .map((swap) => ({ name: issuerName(swap.name), currency: swap.notionalCurrency, notional: swap.notional })),
    },
    positions,
    other,
  }
}

export type Fund = ReturnType<typeof buildFund>
export const FUNDS: Fund[] = RAW_FUNDS.map(buildFund).sort((a, b) => a.ticker.localeCompare(b.ticker))

export type StockHolding = Omit<Position, 'id' | 'symbol' | 'name'> & {
  etf: string
  etfName: string
  reportDate: string
  filingUrl: string
}
export type Stock = { id: string; symbol: string | null; name: string; etfs: StockHolding[] }

function buildStocks(): Stock[] {
  const byId = new Map<string, Stock>()
  for (const fund of FUNDS) {
    for (const { id, symbol, name, ...position } of fund.positions) {
      const stock = byId.get(id) ?? { id, symbol, name, etfs: [] }
      stock.etfs.push({
        etf: fund.ticker,
        etfName: fund.name,
        reportDate: fund.reportDate,
        filingUrl: fund.filing.url,
        ...position,
      })
      byId.set(id, stock)
    }
  }
  for (const stock of byId.values()) {
    stock.etfs.sort((a, b) => (b.exposurePct ?? -1) - (a.exposurePct ?? -1) || a.etf.localeCompare(b.etf))
  }
  return [...byId.values()].sort((a, b) => b.etfs.length - a.etfs.length || a.name.localeCompare(b.name))
}

export const STOCKS: Stock[] = buildStocks()

export const findFund = (ticker: string) => FUNDS.find((fund) => fund.ticker === ticker.toUpperCase())

export function findStock(key: string) {
  const wanted = key.toLowerCase()
  return (
    STOCKS.find((stock) => stock.id.toLowerCase() === wanted) ??
    STOCKS.find((stock) => slug(stock.name) === wanted)
  )
}

/** Every printed heading, with the funds that use it. */
export const SECTORS = (() => {
  const groups = new Map<string, { sector: string; etfs: Set<string>; securities: Set<string> }>()
  for (const stock of STOCKS) {
    for (const { sector, etf } of stock.etfs) {
      const key = sector ?? NO_SECTOR
      const group = groups.get(key) ?? { sector: key, etfs: new Set<string>(), securities: new Set<string>() }
      group.etfs.add(etf)
      group.securities.add(stock.id)
      groups.set(key, group)
    }
  }
  return [...groups.values()]
    .map((g) => ({ sector: g.sector, etfs: [...g.etfs].sort(), securities: g.securities.size }))
    .sort((a, b) => a.sector.localeCompare(b.sector))
})()

/** With both etf and sector, the heading must be the one that fund printed. */
export function searchStocks(query: string, etf?: string, sector?: string) {
  const q = query.trim().toLowerCase()
  const fund = etf?.toUpperCase()
  return STOCKS.filter(
    (stock) =>
      (!q || stock.name.toLowerCase().includes(q) || stock.id.toLowerCase().includes(q)) &&
      stock.etfs.some(
        (holding) => (!fund || holding.etf === fund) && (!sector || matchesSector(holding.sector, sector)),
      ),
  )
}
