<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/icon-dark.svg">
    <img src=".github/brand/icon-light.svg" width="56" height="56" alt="">
  </picture><br>
  Frankie Stocks
</h1>

<p align="center"><b>Keep a thematic watchlist and compare how its stocks move across time.</b></p>

<p align="center">按主题整理自选股，比较它们在不同时段的变化。</p>

<p align="center">
  <a href="https://frank-stocks.vercel.app">Open app / 打开应用</a> ·
  <a href="docs/guide.md">Guide / 指南</a> ·
  <a href="#api--接口">API</a> ·
  <a href="https://github.com/SonghaiFan/frankie-stocks/issues">Issues</a>
</p>

<p align="center"><img src="docs/readme/assets/live-month.png" width="600" alt="Month view of the thematic watchlist as horizon charts, captured from the live app on 2026-12-03 / 月度自选地平线图，2026-12-03 采集自线上应用"></p>

## Quick Start / 本地运行

Requires Node.js 22.x (`engines.node: "22.x"`). No API key is required; server routes fetch market data over the network and cache prices locally.

需要 Node.js 22.x（见 `package.json` 中的 `engines.node`）。无需 API key；服务端路由通过网络获取行情并在本地缓存。

```sh
git clone https://github.com/SonghaiFan/frankie-stocks.git
cd frankie-stocks
npm ci
npm run dev
```

Open the local URL printed by Vite. The local thematic watchlist is stored in `watchlist.json`, and `price_cache.json` is generated at runtime.

打开 Vite 输出的本地地址。本地主题自选列表位于 `watchlist.json`，运行期间会生成 `price_cache.json` 缓存文件。

## What it does / 可以做什么

Scan a themed watchlist as compact horizon charts, switch between D, W, M, 6M, Y, 5Y and MAX, scrub all rows together, subtract an index (S&P 500, Nasdaq or Dow), and rank every symbol in one list. Screenshots are dated captures, not current prices.

用紧凑的地平线图浏览主题自选股，在 D、W、M、6M、Y、5Y、MAX 之间切换，跨行同步查看读数，减去指数涨幅（S&P 500、Nasdaq 或 Dow），并将全部代码合并排名。截图为特定日期的记录，并非当前行情。

<table>
  <tr>
    <td width="50%"><img src="docs/readme/assets/live-ranked.png" alt="Ranked against the S&amp;P 500 / 按标普 500 超额变化排名"></td>
    <td width="50%"><img src="docs/readme/assets/dashboard-current.png" alt="Earlier capture of the ranked and themed horizon strips / 较早版本的地平线图记录"></td>
  </tr>
</table>

### Reading the chart / 读图方法

Each 38 px row folds a series into four bands: gains rise from the bottom, drops hang from the top, and stronger color marks a higher band. Default band edges are 0, 0.236, 0.382, 0.618 and 1 of the magnitude domain; equal bands are optional. The domain is the 98th percentile of absolute changes, shared across rows or per row, and larger values saturate. The technique was studied by Heer, Kong and Agrawala in [*Sizing the Horizon* (CHI 2009)](https://idl.uw.edu/papers/horizon), which measured value comparison, not financial judgment.

每行 38 像素，把一条序列折叠为四层色带：涨幅自下向上，跌幅自上向下，颜色越深层级越高。默认分带边界为幅度域的 0、0.236、0.382、0.618、1，也可改为等分。幅度域取变化绝对值的第 98 百分位，可全表共享或逐行计算，超出部分饱和。该技法见 Heer、Kong 与 Agrawala 的研究（上方链接），它测量的是数值比较，而非金融判断。

### What the numbers mean / 数值含义与限制

- Each series is `(close − first close) / first close`, from its own first returned close. It is a price change, not a dividend-reinvested total return.<br>每条序列以自身返回的首个收盘价为起点；是价格变化，不是股息再投资总回报。
- A benchmark is subtracted on exactly matching dates and treated as zero where its date is missing.<br>基准按日期精确匹配相减；缺失日期按零处理。
- The shared time axis spaces available dates evenly, not by elapsed time.<br>共享横轴按样本日期等距排列，不代表真实时间比例。
- Data comes from Yahoo's chart endpoint, then isolated spikes are removed, intraday bars are limited to US session hours and long series are averaged into buckets. It can be missing or wrong, and is not investment advice.<br>数据来自 Yahoo 图表端点，经剔除孤立突跳、按美股交易时段筛选日内数据、对长序列分桶取均值。数据可能缺失或有误，不构成投资建议。
- On Vercel, watchlist edits are written to one server instance's `/tmp`: there are no accounts, edits are not private to you and they are not durable.<br>线上版本的自选修改写入单个服务实例的 `/tmp`：没有账户，修改并非个人私有，也不会长期保存。

## API / 接口

Read-only server routes on the live deployment, used by the app itself. They carry no stability guarantee.

线上部署的只读路由，供应用自身使用，不承诺接口稳定。

| Route / 路由 | Returns / 返回 |
| --- | --- |
| [`GET /api/watchlist`](https://frank-stocks.vercel.app/api/watchlist) | Symbols grouped by theme / 按主题分组的代码 |
| [`GET /api/market_status`](https://frank-stocks.vercel.app/api/market_status) | US market clock / 美股市场状态 |
| [`GET /api/prices?symbols=MSFT,NVDA&period=1mo`](https://frank-stocks.vercel.app/api/prices?symbols=MSFT,NVDA&period=1mo) | Price series per symbol / 各代码的价格序列 |

`period`: `1d`, `5d`, `1mo`, `3mo` (default / 默认), `6mo`, `1y`, `2y`, `5y`, `10y`, `ytd`, `max`.

## Architecture & Structure / 技术栈与目录结构

Built with TanStack Start, TanStack Router, TanStack Query, React, TypeScript, Vite, Nitro, Tailwind CSS, D3, and Zod.

采用 TanStack Start、TanStack Router、TanStack Query、React、TypeScript、Vite、Nitro、Tailwind CSS、D3 与 Zod 构建。

- `src/routes/` — App entry route (`index.tsx`, `__root.tsx`) and server API routes under `api/` (`watchlist.ts`, `watchlist.$symbol.ts`, `prices.ts`, `market_status.ts`).<br>`src/routes/` — 页面入口路由与 `api/` 下的服务端路由（自选管理、行情查询、市场状态）。
- `src/components/` — `HorizonRow.tsx` (D3-backed SVG horizon charts), `AnimatedNumber.tsx`, and error/not-found boundaries.<br>`src/components/` — `HorizonRow.tsx`（基于 D3 的 SVG 地平线图）、数字动画与异常边界组件。
- `src/lib/` — Stock feed fetching, resampling, horizon calculations, and cache utilities (`stocks.ts`).<br>`src/lib/` — 行情拉取、重采样、周期收益计算与缓存工具（`stocks.ts`）。
- `src/styles/` & `watchlist.json` — Theme tokens and global styles (`app.css`), plus the default thematic watchlist.<br>`src/styles/` 与 `watchlist.json` — 主题样式变量与默认主题自选股配置。
- `docs/` — [Project guide](docs/guide.md) and README assets.<br>`docs/` — [项目指南](docs/guide.md)与 README 素材。

## Development & Testing / 开发与测试

| Command / 命令 | Script / 实际脚本 | Description / 说明 |
| --- | --- | --- |
| `npm run dev` | `vite dev` | Start TanStack Start / Vite development server / 启动本地开发服务器 |
| `npm run build` | `vite build && tsc --noEmit` | Build client/server bundles and run TypeScript check / 构建生产产物并执行类型检查 |
| `npm run preview` | `vite preview` | Preview the built bundle via Vite / 通过 Vite 预览构建结果 |
| `npm start` | `node .output/server/index.mjs` | Run the compiled Nitro production server / 启动编译后的 Nitro 生产服务 |

## Contributing / 参与贡献

1. Fork this repository and create a branch from `main`.<br>Fork 本仓库并从 `main` 创建开发分支。
2. Verify both the production build and TypeScript types with `npm run build`.<br>提交前运行 `npm run build`，确认构建与类型检查全部通过。
3. Open a pull request explaining the change and any API or chart behavior updates.<br>发起 Pull Request，说明改动内容以及对接口或图表行为的影响。

## License / 许可证

Original code is licensed under the [MIT License](LICENSE). Third-party assets retain their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

原创代码采用 [MIT 许可证](LICENSE)。第三方素材保留各自许可，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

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
