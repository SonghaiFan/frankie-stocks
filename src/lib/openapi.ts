const path = (summary: string, parameters: object[] = [], contentType = 'application/json') => ({
  get: {
    summary,
    parameters,
    responses: {
      '200': { description: 'OK', content: { [contentType]: {} } },
      ...(parameters.length ? { '400': { description: 'Invalid parameter' }, '404': { description: 'Not found' } } : {}),
    },
  },
})

const inPath = (name: string, description: string) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string' },
})
const inQuery = (name: string, description: string, schema: object = { type: 'string' }) => ({
  name,
  in: 'query',
  description,
  schema,
})

const ticker = inPath('ticker', 'ETF ticker, for example MAGS')
const stock = inPath('id', 'Stock symbol such as NVDA, or the id returned by /api/v1/stocks')
const sector = inQuery('sector', 'Filed industry heading, or unclassified; see /api/v1/sectors')
const period = inQuery('period', '1d, 5d, 1mo, 3mo (default), 6mo, ytd, 1y, 2y, 5y, 10y or max')
const quoteResponses = {
  '200': { description: 'Prices from the configured licensed provider' },
  '502': { description: 'The provider failed' },
  '503': { description: 'quotes_unavailable: no licensed provider is configured' },
}
const theme = inQuery('theme', 'Chart colours', { type: 'string', enum: ['auto', 'light', 'dark'], default: 'auto' })

export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'Frankie Stocks API',
    version: '1.0.0',
    description:
      'Anonymous, read-only historical ETF holdings transcribed from SEC filings; every record carries its report date and filing link. Market quotes are a separate, optional feature.',
  },
  servers: [{ url: '/' }],
  paths: {
    '/api/v1': path('Coverage, report dates and endpoint list'),
    '/api/v1/etfs': path('Covered ETFs with composition'),
    '/api/v1/etfs/{ticker}': path('One ETF: securities, swaps and other assets', [ticker, sector]),
    '/api/v1/sectors': path('Industry headings as printed in the filings'),
    '/api/v1/etfs/{ticker}/chart.svg': path(
      'Bar chart of an ETF’s largest exposures',
      [ticker, inQuery('limit', 'Rows to draw', { type: 'integer', minimum: 1, maximum: 60, default: 15 }), theme],
      'image/svg+xml',
    ),
    '/api/v1/stocks': path('Securities across all covered ETFs', [
      inQuery('q', 'Match name or symbol'),
      inQuery('etf', 'Only securities in this ETF'),
      sector,
    ]),
    '/api/v1/stocks/{id}': path('One security across ETFs: shares, value, weight', [stock]),
    '/api/v1/stocks/{id}/chart.svg': path('Bar chart of one security across ETFs', [stock, theme], 'image/svg+xml'),
    '/api/v1/stocks/{id}/prices': {
      get: { summary: 'Price history, only when quotes are configured (US listings)', parameters: [stock, period], responses: quoteResponses },
    },
    '/api/prices': {
      get: {
        summary: 'Compatibility price series, only when quotes are configured',
        parameters: [inQuery('symbols', 'Up to 8 covered symbols, comma separated'), period],
        responses: quoteResponses,
      },
    },
    '/api/watchlist': path('Compatibility: ETF ticker to security ids'),
    '/api/market_status': path('US clock-based market status (holidays not modelled)'),
  },
}
