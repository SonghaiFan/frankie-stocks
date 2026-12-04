<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/icon-dark.svg">
    <img src=".github/brand/icon-light.svg" width="56" height="56" alt="">
  </picture><br>
  Frankie Stocks
</h1>

<p align="center"><b>See how the stocks inside thematic ETFs are moving, as horizon charts, with a free read-only API.</b></p>

<p align="center">用地平线图看主题 ETF 持仓股的走势，并提供免费的只读 API。</p>

<p align="center">
  <a href="https://frank-stocks.vercel.app">Try the API / 试用接口</a> ·
  <a href="https://frank-stocks.vercel.app/?tab=etf">Usage demo: Roundhill dashboard / 用例：Roundhill 看板</a> ·
  <a href="docs/guide.md">Guide / 指南</a> ·
  <a href="https://github.com/SonghaiFan/frankie-stocks/issues">Issues</a>
</p>

<p align="center"><img src="docs/readme/assets/showcase-etf.png" width="600" alt="Horizon charts of the MAGS holdings, captured 2026-12-03 / MAGS 持仓的地平线图，2026-12-03 采集"></p>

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
> Holdings are historical, as of each fund's report date, not current holdings. Prices come from an unofficial free source and may be wrong or missing. Not investment advice.<br>持仓是各基金报告日的历史数据，并非当前持仓；价格来自非官方免费来源，可能缺失或有误。不构成投资建议。

## Coverage / 覆盖范围

Sixteen Roundhill thematic ETFs, transcribed from SEC EDGAR schedules of investments. Not covered: WEED and MAGC (both scheduled to stop trading on 2026-12-16), MAGP (listed 2026-11-12, no schedule filed yet), and Roundhill’s income, leveraged and single-stock funds.

覆盖 16 只 Roundhill 主题 ETF，数据转录自 SEC EDGAR 上的投资明细表。未收录：WEED 与 MAGC（均定于 2026-12-16 停止交易）、MAGP（2026-11-12 上市，尚无持仓披露），以及 Roundhill 的收益型、杠杆型和单一股票基金。

| ETF | Theme / 主题 | Report date / 报告日 | Source / 来源 |
| --- | --- | --- | --- |
| [DRAM](https://www.roundhillinvestments.com/etf/dram/) | Memory | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031428/memory.htm) |
| [NCLD](https://www.roundhillinvestments.com/etf/ncld/) | Neocloud | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031439/neocloud.htm) |
| [LYTE](https://www.roundhillinvestments.com/etf/lyte/) | Photonics & Optics | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031448/photonics.htm) |
| [CCML](https://www.roundhillinvestments.com/etf/ccml/) | MLCC & Electronic Components | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031432/mlcc.htm) |
| [MAGS](https://www.roundhillinvestments.com/etf/mags/) | Magnificent Seven | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476323/magnificent-seven.htm) |
| [CHAT](https://www.roundhillinvestments.com/etf/chat/) | Generative AI & Technology | **2026-04-30** | [N-CSR annual report](https://www.sec.gov/Archives/edgar/data/1924868/000199937126014632/chat-ncsr_043026.htm) |
| [HUMN](https://www.roundhillinvestments.com/etf/humn/) | Humanoid Robotics | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031413/humanoidrobo.htm) |
| [CABZ](https://www.roundhillinvestments.com/etf/cabz/) | Robotaxi, Autonomous Vehicles & Technology | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031418/robotaxi.htm) |
| [MARS](https://www.roundhillinvestments.com/etf/mars/) | Space & Technology | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031442/space.htm) |
| [METV](https://www.roundhillinvestments.com/etf/metv/) | Metaverse | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476321/metaverse.htm) |
| [NERD](https://www.roundhillinvestments.com/etf/nerd/) | Video Games | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476333/video-game.htm) |
| [BETZ](https://www.roundhillinvestments.com/etf/betz/) | Sports Betting & iGaming | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1683471/000119312526476334/sport-betting.htm) |
| [MEME](https://www.roundhillinvestments.com/etf/meme/) | Meme Stock | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031403/meme.htm) |
| [LOHA](https://www.roundhillinvestments.com/etf/loha/) | HALO | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031404/halo.htm) |
| [OZEM](https://www.roundhillinvestments.com/etf/ozem/) | GLP-1 & Weight Loss | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031411/glp.htm) |
| [UX](https://www.roundhillinvestments.com/etf/ux/) | Uranium | 2026-09-30 | [N-PORT exhibit](https://www.sec.gov/Archives/edgar/data/1976517/000089418926031416/uranium2.htm) |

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
| [`/api/v1/stocks/{id}/prices?period=`](https://frank-stocks.vercel.app/api/v1/stocks/NVDA/prices?period=6mo) | Price history for one stock / 单只股票价格序列 |
| [`/api/prices?symbols=&period=`](https://frank-stocks.vercel.app/api/prices?symbols=NVDA,AAPL&period=6mo) | Up to 60 covered stocks at once / 一次最多 60 只 |
| [`/openapi.json`](https://frank-stocks.vercel.app/openapi.json) | OpenAPI 3.1 |

Earlier routes remain: `/api/watchlist` now returns ETF ticker → security ids (read-only), `/api/market_status` is unchanged (clock-based, holidays not modelled), and `/api/prices` keeps its response shape. The anonymous add and remove routes are gone.

原有入口保留：`/api/watchlist` 现在返回“ETF 代码 → 证券 id”（只读），`/api/market_status` 不变（按时钟判断，未考虑休市日），`/api/prices` 沿用原返回格式。匿名增删接口已移除。

Errors are `{"error":{"code","message"}}` with `Cache-Control: no-store`. Successful data responses carry an `ETag`, cached five minutes in browsers and an hour at the edge.

错误返回 `{"error":{"code","message"}}` 且不缓存；成功响应带 `ETag`，浏览器缓存五分钟，边缘缓存一小时。

## What the numbers mean / 数值含义

- `shares` and `valueUsd` are what the fund reported holding. `reportedValuePerShareUsd` is value ÷ shares: a filing-date valuation in USD, not a quote.<br>`shares`、`valueUsd` 为基金申报的持股数与市值；`reportedValuePerShareUsd` 是两者相除得到的申报日每股美元估值，不是行情。
- Weights are percentages of net assets. `directWeightPct` is held shares; `swapNotionalPct` is total return swap notional, which is off balance sheet; `exposurePct` adds them and subtracts any short position (`shortWeightPct`).<br>权重为占净资产百分比：`directWeightPct` 是直接持股，`swapNotionalPct` 是总收益掉期名义金额（表外），`exposurePct` 为两者之和再减去空头（`shortWeightPct`）。
- A non-USD swap notional is reported in its own currency and never converted, so that exposure is `null`.<br>非美元掉期名义金额按原币种列示、不做换算，对应敞口为 `null`。
- Treasury bills, money market funds, lending collateral, other ETFs and net other assets are listed apart and never counted as stocks.<br>国库券、货币基金、证券借贷抵押品、其他 ETF 与其他净资产单独列示，不计入股票。
- The same security can appear in several funds, each with its own report date. Do not add weights across funds.<br>同一证券可属于多只基金，各自有报告日，权重不可跨基金相加。
- `sector` is the heading printed in that filing, kept verbatim. CHAT uses a different set of headings from the others; they are not mapped. It is `null` where none is printed (swap-only names, SPACs). Where a filing states it uses GICS, GICS® is a service mark of MSCI and S&P Global.<br>`sector` 为该份披露印出的行业标题原文；CHAT 与其他基金的分类体系不同，不做映射；未印出时为 `null`（仅掉期持仓、SPAC）。披露注明采用 GICS 的，GICS® 为 MSCI 与 S&P Global 的服务标志。
- Filings give company names only. `symbol` is added by this project and is `null` where unmapped.<br>披露只给公司名称，`symbol` 由本项目补充，未映射时为 `null`。

## Horizon charts and prices / 地平线图与行情

Choose an ETF and every holding gets a strip, grouped by the heading in its filing. Switch D, W, M, 6M, Y, 5Y or MAX, scrub all rows together, subtract the S&P 500, Nasdaq or Dow, rank by return, and change the band scale or domain. Each stock page charts that stock and links to its quote page.

选择一只 ETF，每只持仓股一条地平线图，按披露中的行业标题分组。可切换 D、W、M、6M、Y、5Y、MAX，跨行同步读数，减去 S&P 500、Nasdaq 或 Dow 的涨跌，按收益排名，并调整色带与坐标。个股页单独绘图并链接到报价页。

A strip folds the percentage change since the start of the period into four bands: gains rise from the bottom, drops hang from the top, darker means larger.

色带把自周期起点的涨跌幅折叠为四层：涨幅自下向上，跌幅自上向下，颜色越深幅度越大。

<p align="center"><img src="docs/readme/assets/showcase-ranked.png" width="600" alt="HUMN holdings ranked by six-month change, captured 2026-12-03 / HUMN 持仓按六个月涨跌排名，2026-12-03 采集"></p>

Everything here is free: no key, no account. Prices come from Yahoo Finance's public chart endpoint, which is unofficial and grants no redistribution licence; it can be delayed, rate limited, wrong or withdrawn. A failed or missing symbol is shown as such and never filled in. Changes are in each stock's own currency, adjusted for splits by the source, without reinvested dividends.

全部免费：无需密钥和账户。价格来自 Yahoo Finance 的公开图表接口，它并非官方 API，也不授予转发许可，可能延迟、限流、出错或停用。请求失败或缺失会如实显示，不做填补。涨跌幅按各股本币计算，由来源做拆股调整，未计股息再投资。

## Verification / 验证程度

- **Holdings:** every section subtotal, total investments, net assets, swap totals and printed heading percentage was checked against the filing (one CHAT heading differs by 0.06 points through the filing's own rounding). The text was transcribed from the linked SEC pages as of 2026-12-03; the repository has no automatic refresh.<br>**持仓：**各分类小计、投资总额、净资产、掉期合计和行业标题百分比均与披露核对（CHAT 有一个标题因披露自身取整相差 0.06 个百分点）。文本于 2026-12-03 前取自所链 SEC 页面；仓库不会自动更新。
- **Symbols:** on 2026-12-03, Yahoo's close on each report date, converted to USD, agreed within 4% with the filed value per share for 153 of 156 holdings checked this way. Two differ because of later splits (SNDK 8:1, 688256.SS 1.49:1); Yahoo returned no report-date price for CCXI. One company (unlisted) has no symbol.<br>**代码：**2026-12-03 用报告日收盘价折美元与披露每股价值比对，156 条持仓中 153 条误差在 4% 以内。两条差异源于其后拆股（SNDK 8:1、688256.SS 1.49:1），CCXI 在 Yahoo 没有报告日价格。一家未上市公司没有代码。
- **Prices:** the adapter is covered by tests with synthetic responses, and every covered fund was charted in a browser on 2026-12-03. Availability afterwards is not guaranteed.<br>**行情：**适配器有合成数据测试，所有基金于 2026-12-03 在浏览器中实际绘图；之后的可用性不作保证。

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

TanStack Start and Router, React, TanStack Query, TypeScript, Vite and Nitro on Vercel; D3 for the horizon charts.

TanStack Start / Router、React、TanStack Query、TypeScript、Vite、Nitro（部署于 Vercel），地平线图使用 D3。

- `src/data/` — Holdings snapshot (`holdings.json`) and symbol map (`symbols.json`).<br>持仓快照与代码映射。
- `src/lib/` — Read model (`holdings.ts`), HTTP surface (`api.ts`), SVG charts, OpenAPI and price adapter (`quotes.ts`).<br>数据模型、接口、SVG 图表、OpenAPI 与行情适配。
- `src/components/` — Horizon board and rows.<br>地平线看板与单行图。
- `src/routes/` — Stock API page (`index.tsx`: API reference at the root, Roundhill dashboard and by-stock lookup as usage demos) and the API forwarding routes.<br>Stock API 页面（根路径为接口文档，Roundhill 看板与按股票查询为用例）与接口转发路由。
- `tests/` — Reconciliation, API and adapter tests.<br>对账、接口与适配器测试。

## Development & Testing / 开发与测试

| Command / 命令 | Description / 说明 |
| --- | --- |
| `npm run dev` | Development server / 开发服务器 |
| `npm test` | Data, API and price adapter tests / 数据、接口与行情适配测试 |
| `npm run build` | Production build and type check / 生产构建与类型检查 |
| `npm run preview` | Preview the build / 预览构建结果 |

## Contributing / 参与贡献

1. Fork this repository and create a branch from `main`.<br>Fork 本仓库并从 `main` 创建分支。
2. Run `npm test` and `npm run build`.<br>运行 `npm test` 与 `npm run build`。
3. Open a pull request. When changing data, link the filing it comes from.<br>提交 Pull Request；改动数据时请附来源披露链接。

## License / 许可证

Original code is licensed under the [MIT License](LICENSE). The licence does not cover filing data, classification marks or price data; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Frankie Stocks is not affiliated with Roundhill Investments or the SEC.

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
