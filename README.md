<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/icon-dark.svg">
    <img src=".github/brand/icon-light.svg" width="56" height="56" alt="">
  </picture><br>
  Frankie Stocks
</h1>

<p align="center"><b>Thematic ETF holdings as a read-only API, SVG charts and a dashboard built on them.</b></p>

<p align="center">主题 ETF 持仓的只读 API、SVG 图表，以及直接调用它们的看板。</p>

<p align="center">
  <a href="https://frank-stocks.vercel.app">Open dashboard / 打开看板</a> ·
  <a href="https://frank-stocks.vercel.app/?tab=api">Try the API / 试用接口</a> ·
  <a href="docs/guide.md">Guide / 指南</a> ·
  <a href="https://github.com/SonghaiFan/frankie-stocks/issues">Issues</a>
</p>

<p align="center"><img src="docs/readme/assets/showcase-etf.png" width="600" alt="Dashboard showing the MAGS holdings as reported on 2026-09-30 / 看板：MAGS 在 2026-09-30 报告日的持仓"></p>

## First request / 第一个请求

No key. `GET` only, `Access-Control-Allow-Origin: *`.

无需密钥，只接受 `GET`，允许跨域。

```sh
curl https://frank-stocks.vercel.app/api/v1/stocks/NVDA
curl https://frank-stocks.vercel.app/api/v1/etfs/MAGS
```

```html
<img src="https://frank-stocks.vercel.app/api/v1/etfs/MAGS/chart.svg" alt="MAGS holdings">
```

> [!IMPORTANT]
> Holdings are historical, as of each fund's report date. They are not current holdings, not market prices and not investment advice.<br>持仓是各基金报告日的历史数据，不是当前持仓，不是市场价格，也不构成投资建议。

## Coverage / 覆盖范围

Six Roundhill thematic ETFs, transcribed from SEC EDGAR schedules of investments. Roundhill lists more funds than these; the others are not covered.

首版覆盖六只 Roundhill 主题 ETF，数据转录自 SEC EDGAR 上的投资明细表。Roundhill 的其他基金未覆盖。

| ETF | Theme / 主题 | Report date / 报告日 | Source / 来源 |
| --- | --- | --- | --- |
| [MAGS](https://www.roundhillinvestments.com/etf/mags/) | Magnificent Seven | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476323/magnificent-seven.htm) |
| [METV](https://www.roundhillinvestments.com/etf/metv/) | Metaverse | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476321/metaverse.htm) |
| [BETZ](https://www.roundhillinvestments.com/etf/betz/) | Sports Betting & iGaming | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476334/sport-betting.htm) |
| [NERD](https://www.roundhillinvestments.com/etf/nerd/) | Video Games | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476333/video-game.htm) |
| [HUMN](https://www.roundhillinvestments.com/etf/humn/) | Humanoid Robotics | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031413/humanoidrobo.htm) |
| [CHAT](https://www.roundhillinvestments.com/etf/chat/) | Generative AI & Technology | **2026-04-30** | [N-CSR annual report](https://www.sec.gov/Archives/edgar/data/1924868/000199937126014632/chat-ncsr_043026.htm) |

## API / 接口

| Route / 路由 | Returns / 返回 |
| --- | --- |
| [`/api/v1`](https://frank-stocks.vercel.app/api/v1) | Coverage, report dates, quote status / 覆盖、报告日、行情状态 |
| [`/api/v1/etfs`](https://frank-stocks.vercel.app/api/v1/etfs) | Funds with composition and headings / 基金、资产构成与行业标题 |
| [`/api/v1/etfs/{ticker}?sector=`](https://frank-stocks.vercel.app/api/v1/etfs/MAGS) | Securities, swaps, other assets / 证券、掉期、其他资产 |
| [`/api/v1/etfs/{ticker}/chart.svg?limit=&theme=`](https://frank-stocks.vercel.app/api/v1/etfs/MAGS/chart.svg) | ETF bar chart / 基金条形图 |
| [`/api/v1/sectors`](https://frank-stocks.vercel.app/api/v1/sectors) | Headings as filed / 披露原文行业标题 |
| [`/api/v1/stocks?q=&etf=&sector=`](https://frank-stocks.vercel.app/api/v1/stocks?q=tencent) | Search across funds / 跨基金检索 |
| [`/api/v1/stocks/{id}`](https://frank-stocks.vercel.app/api/v1/stocks/NVDA) | One security in every fund / 单只证券在各基金的持仓 |
| [`/api/v1/stocks/{id}/chart.svg`](https://frank-stocks.vercel.app/api/v1/stocks/NVDA/chart.svg) | Security bar chart / 个股条形图 |
| `/api/v1/stocks/{id}/prices?period=` | Price history, only if configured / 价格序列，需配置 |
| [`/openapi.json`](https://frank-stocks.vercel.app/openapi.json) | OpenAPI 3.1 |

Earlier routes remain: `/api/watchlist` now returns ETF ticker → security ids (read-only), `/api/market_status` is unchanged (clock-based, holidays not modelled), and `/api/prices` keeps its response shape when quotes are configured. The anonymous add and remove routes are gone.

原有入口保留：`/api/watchlist` 现在返回“ETF 代码 → 证券 id”（只读），`/api/market_status` 不变（按时钟判断，未考虑休市日），`/api/prices` 在配置行情后沿用原返回格式。匿名增删接口已移除。

Errors are `{"error":{"code","message"}}` with `Cache-Control: no-store`. Successful data responses carry an `ETag`, cached five minutes in browsers and an hour at the edge.

错误返回 `{"error":{"code","message"}}` 且不缓存；成功响应带 `ETag`，浏览器缓存五分钟，边缘缓存一小时。

## What the numbers mean / 数值含义

- `shares` and `valueUsd` are what the fund reported holding. `reportedValuePerShareUsd` is value ÷ shares: a filing-date valuation in USD, not a quote.<br>`shares`、`valueUsd` 为基金申报的持股数与市值；`reportedValuePerShareUsd` 是两者相除得到的申报日每股美元估值，不是行情。
- Weights are percentages of net assets. `directWeightPct` is held shares; `swapNotionalPct` is total return swap notional, which is off balance sheet; `exposurePct` adds them.<br>权重为占净资产百分比：`directWeightPct` 是直接持股，`swapNotionalPct` 是总收益掉期名义金额（表外），`exposurePct` 为两者之和。
- A non-USD swap notional is reported in its own currency and never converted, so that exposure is `null`.<br>非美元掉期名义金额按原币种列示、不做换算，对应敞口为 `null`。
- Treasury bills, money market funds, lending collateral, other ETFs and net other assets are listed apart and never counted as stocks.<br>国库券、货币基金、证券借贷抵押品、其他 ETF 与其他净资产单独列示，不计入股票。
- The same security can appear in several funds, each with its own report date. Do not add weights across funds.<br>同一证券可属于多只基金，各自有报告日，权重不可跨基金相加。
- `sector` is the heading printed in that filing, kept verbatim. CHAT uses a different set of headings from the others; they are not mapped. It is `null` where none is printed (swap-only names, SPACs). Where a filing states it uses GICS, GICS® is a service mark of MSCI and S&P Global.<br>`sector` 为该份披露印出的行业标题原文；CHAT 与其他基金的分类体系不同，不做映射；未印出时为 `null`（仅掉期持仓、SPAC）。披露注明采用 GICS 的，GICS® 为 MSCI 与 S&P Global 的服务标志。
- Filings give company names only. `symbol` is added by this project and is `null` where unmapped.<br>披露只给公司名称，`symbol` 由本项目补充，未映射时为 `null`。

## Market quotes / 行情

The public deployment serves **no market prices**: there is no licensed provider configured. `/api/prices` and the per-stock price route answer `503 quotes_unavailable`, nothing is estimated, and each stock page links to its Yahoo Finance quote page.

线上部署**不提供行情**：尚未配置获得授权的供应商。价格接口返回 `503 quotes_unavailable`，不做任何估算；个股页提供指向 Yahoo Finance 报价页的链接。

To enable them, set both variables on the server. The second is your confirmation that your [Twelve Data](https://twelvedata.com/terms) subscription permits public display; a key alone is not enough.

启用需在服务端同时设置两个变量；第二个表示你确认自己的 Twelve Data 订阅允许公开展示，只有密钥不会生效。

```sh
TWELVE_DATA_API_KEY=your-key
TWELVE_DATA_DISPLAY_LICENSED=true
```

Only covered US listings are supported, at most eight symbols per request. With quotes on, the dashboard shows horizon-chart price history for a stock and for a fund's first eight US listings.

仅支持覆盖范围内的美股代码，每次最多八个。启用后看板会为个股及基金前八只美股显示地平线价格走势图。

## Verification / 验证程度

- **Holdings:** every section subtotal, total investments, net assets, swap totals and printed heading percentage was checked against the filing (one CHAT heading differs by 0.06 points through the filing's own rounding). The text was transcribed from the linked SEC pages as of 2026-12-03; the repository has no automatic refresh.<br>**持仓：**各分类小计、投资总额、净资产、掉期合计和行业标题百分比均与披露核对（CHAT 有一个标题因披露自身取整相差 0.06 个百分点）。文本于 2026-12-03 前取自所链 SEC 页面；仓库不会自动更新。
- **Symbols:** the 135 mapped symbols each resolved to a matching company name on Yahoo Finance on 2026-12-03.<br>**代码：**135 个映射代码于 2026-12-03 在 Yahoo Finance 上均对应同名公司。
- **Quotes:** the adapter is covered by tests with synthetic responses and was tried locally with Twelve Data's public `demo` key (AAPL only). It has not been run with a paid or licensed key.<br>**行情：**适配器有合成数据测试，并在本地用 Twelve Data 公开的 `demo` 密钥试过（仅 AAPL）；未用付费或授权密钥运行过。

## Run locally / 本地运行

Requires Node.js 22.x. Holdings are committed, so no key or network access is needed for them.

需要 Node.js 22.x。持仓数据随仓库提供，无需密钥或联网。

```sh
git clone https://github.com/SonghaiFan/frankie-stocks.git
cd frankie-stocks
npm ci
npm run dev
```

## Architecture & Structure / 技术栈与目录结构

TanStack Start and Router, React, TanStack Query, TypeScript, Vite and Nitro on Vercel; D3 for the price horizon charts.

TanStack Start / Router、React、TanStack Query、TypeScript、Vite、Nitro（部署于 Vercel），价格地平线图使用 D3。

- `src/data/` — Holdings snapshot (`holdings.json`) and symbol map (`symbols.json`).<br>持仓快照与代码映射。
- `src/lib/` — Read model (`holdings.ts`), HTTP surface (`api.ts`), SVG charts, OpenAPI and quote adapter.<br>数据模型、接口、SVG 图表、OpenAPI 与行情适配。
- `src/routes/` — Dashboard (`index.tsx`) and the API forwarding routes.<br>看板页面与接口转发路由。
- `tests/` — Reconciliation, API and adapter tests.<br>对账、接口与适配器测试。

## Development & Testing / 开发与测试

| Command / 命令 | Description / 说明 |
| --- | --- |
| `npm run dev` | Development server / 开发服务器 |
| `npm test` | Data, API and quote adapter tests / 数据、接口与行情适配测试 |
| `npm run build` | Production build and type check / 生产构建与类型检查 |
| `npm run preview` | Preview the build / 预览构建结果 |

## Contributing / 参与贡献

1. Fork this repository and create a branch from `main`.<br>Fork 本仓库并从 `main` 创建分支。
2. Run `npm test` and `npm run build`.<br>运行 `npm test` 与 `npm run build`。
3. Open a pull request. When changing data, link the filing it comes from.<br>提交 Pull Request；改动数据时请附来源披露链接。

## License / 许可证

Original code is licensed under the [MIT License](LICENSE). The licence does not cover filing data, classification marks or market data; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Frankie Stocks is not affiliated with Roundhill Investments or the SEC.

原创代码采用 [MIT 许可证](LICENSE)，许可不涵盖披露数据、分类商标与行情数据，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本项目与 Roundhill Investments 及 SEC 无隶属关系。

---

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/frankie-dictionary"><picture data-monochrome="frankie-dictionary"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-dictionary-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-dictionary.png" width="32" height="32" alt="Blue Dictionary" title="Blue Dictionary" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-mbti"><picture data-monochrome="frankie-mbti"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-mbti-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-mbti.png" width="32" height="32" alt="Frankie MBTI" title="Frankie MBTI" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-cards"><picture data-monochrome="frankie-cards"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-cards-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-cards.png" width="32" height="32" alt="Frankie Cards" title="Frankie Cards" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-onitama"><picture data-monochrome="frankie-onitama"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-onitama-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-onitama.png" width="32" height="32" alt="Frankie Onitama" title="Frankie Onitama" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-tarot"><picture data-monochrome="frankie-tarot"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot.png" width="32" height="32" alt="Frankie Tarot" title="Frankie Tarot" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-owspace-api"><picture data-monochrome="frankie-owspace-api"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-owspace-api-badge-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-owspace-api-badge.png" width="32" height="32" alt="OWSPACE Archive" title="OWSPACE Archive · API" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-poker"><picture data-monochrome="frankie-poker"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-poker-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-poker.png" width="32" height="32" alt="Frankie Poker" title="Frankie Poker" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-werewolf"><picture data-monochrome="frankie-werewolf"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-werewolf-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-werewolf.png" width="32" height="32" alt="Werewolf Local" title="Werewolf Local" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-guitar"><picture data-monochrome="frankie-guitar"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-guitar-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-guitar.png" width="32" height="32" alt="Frankie Guitar" title="Frankie Guitar" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-generative-art"><picture data-monochrome="frankie-generative-art"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-generative-art-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-generative-art.png" width="32" height="32" alt="Frankie Generative Art Gallery" title="Frankie Generative Art Gallery" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-brain"><picture data-monochrome="frankie-brain"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-brain-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-brain.png" width="32" height="32" alt="Frankie Brain" title="Frankie Brain" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-list"><picture data-monochrome="frankie-list"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-list-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-list.png" width="32" height="32" alt="Frank’s Life List" title="Frank’s Life List" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-stocks"><picture data-monochrome="frankie-stocks"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-stocks-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-stocks.png" width="32" height="32" alt="Frankie Stocks" title="Frankie Stocks" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-tarot-api"><picture data-monochrome="frankie-tarot-api"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-api-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-api.png" width="32" height="32" alt="Frankie Tarot API" title="Frankie Tarot · API" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-goal"><picture data-monochrome="frankie-goal"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-goal-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-goal.png" width="32" height="32" alt="Frankie Goal" title="Frankie Goal" /></picture></a>
</p>

<p align="center"><sub>Frankie series · Made by <a href="https://github.com/SonghaiFan">Songhai Fan</a></sub></p>

<!-- series-footer:end -->

<p align="right"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/brand/signature-dark.svg"><img src=".github/brand/signature-light.svg" width="90" alt="Frankie"></picture></p>
