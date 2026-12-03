// Server-rendered bar charts. Self-contained SVG so any <img> tag can use them.
import type { Fund, Stock } from './holdings.ts'

export type Theme = 'auto' | 'light' | 'dark'

const WIDTH = 720
const ROW = 24
const LABEL = 190
const VALUE = 86

const LIGHT = '--bg:#f4f3f1;--ink:#1d1c1a;--muted:#6f6c67;--line:#e3e1dc;--bar:#002fa7'
const DARK = '--bg:#151514;--ink:#eceae6;--muted:#9b978f;--line:#2a2926;--bar:#3f6fff'

const escapeXml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!)

const clip = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1)}…` : value)

type Row = { label: string; direct: number; swap: number; value: string; note?: string }

function chart(title: string, subtitle: string, rows: Row[], footer: string, theme: Theme) {
  const top = 78
  const height = top + rows.length * ROW + 40
  const max = Math.max(...rows.map((row) => row.direct + row.swap), 0.0001)
  const span = WIDTH - LABEL - VALUE - 40
  const x = 20 + LABEL
  const vars =
    theme === 'light'
      ? `svg{${LIGHT}}`
      : theme === 'dark'
        ? `svg{${DARK}}`
        : `svg{${LIGHT}}@media (prefers-color-scheme:dark){svg{${DARK}}}`

  const body = rows
    .map((row, i) => {
      const y = top + i * ROW
      const direct = (Math.max(0, row.direct) / max) * span
      const swap = (Math.max(0, row.swap) / max) * span
      return [
        `<text x="20" y="${y + 15}" class="label">${escapeXml(clip(row.label, 28))}</text>`,
        `<rect x="${x}" y="${y + 6}" width="${direct.toFixed(2)}" height="12" class="direct"/>`,
        swap ? `<rect x="${(x + direct).toFixed(2)}" y="${y + 6}" width="${swap.toFixed(2)}" height="12" class="swap"/>` : '',
        row.note ? `<text x="${(x + direct + swap + 6).toFixed(2)}" y="${y + 16}" class="small">${escapeXml(row.note)}</text>` : '',
        `<text x="${WIDTH - 20}" y="${y + 16}" text-anchor="end" class="value">${escapeXml(row.value)}</text>`,
        `<line x1="20" x2="${WIDTH - 20}" y1="${y + ROW}" y2="${y + ROW}" class="rule"/>`,
      ].join('')
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${escapeXml(`${title}. ${subtitle}`)}">
<title>${escapeXml(title)}</title>
<style>${vars}text{font-family:ui-sans-serif,system-ui,-apple-system,Helvetica,Arial,sans-serif;fill:var(--ink)}.h{font-size:16px;font-weight:650}.small{font-size:10px;fill:var(--muted)}.label{font-size:12px;font-weight:600}.value{font-size:12px;font-variant-numeric:tabular-nums}.direct{fill:var(--bar)}.swap{fill:var(--bar);opacity:.38}.rule{stroke:var(--line)}</style>
<rect width="100%" height="100%" fill="var(--bg)"/>
<text x="20" y="28" class="h">${escapeXml(title)}</text>
<text x="20" y="46" class="small">${escapeXml(subtitle)}</text>
<rect x="20" y="57" width="9" height="9" class="direct"/><text x="34" y="65" class="small">Held directly</text>
<rect x="112" y="57" width="9" height="9" class="swap"/><text x="126" y="65" class="small">Swap notional</text>
${body}
<text x="20" y="${height - 16}" class="small">${escapeXml(footer)}</text>
</svg>`
}

const percent = (value: number | null) => (value == null ? 'n/a' : `${value.toFixed(2)}%`)

export function fundChart(fund: Fund, limit: number, theme: Theme) {
  const shown = fund.positions.slice(0, limit)
  return chart(
    `${fund.ticker} · ${fund.name}`,
    `Share of net assets as reported ${fund.reportDate} · top ${shown.length} of ${fund.positions.length} securities`,
    shown.map((p) => ({
      label: p.symbol ? `${p.symbol}  ${p.name}` : p.name,
      direct: p.directWeightPct,
      swap: p.swapNotionalPct ?? 0,
      value: percent(p.exposurePct),
      note: p.exposurePct == null ? 'non-USD swap, not converted' : undefined,
    })),
    'Source: SEC filing. Historical holdings, not live prices. Frankie Stocks.',
    theme,
  )
}

export function stockChart(stock: Stock, theme: Theme) {
  return chart(
    stock.symbol ? `${stock.symbol} · ${stock.name}` : stock.name,
    'Share of each ETF’s net assets on that fund’s report date',
    stock.etfs.map((h) => ({
      label: `${h.etf}  ${h.reportDate}`,
      direct: h.directWeightPct,
      swap: h.swapNotionalPct ?? 0,
      value: percent(h.exposurePct),
      note: h.exposurePct == null ? 'non-USD swap, not converted' : undefined,
    })),
    'Source: SEC filings. Report dates differ between funds. Frankie Stocks.',
    theme,
  )
}
