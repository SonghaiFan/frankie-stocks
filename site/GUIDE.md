# Stocks introduction maintenance / Stocks 介绍页维护

English `/`, Chinese `/zh/`. This independent Python build creates a visual essay about the chart and its data transformations; the runtime application remains separate.

## Page responsibility / 页面职责

One genuine application screenshot and an App link open the page. The rest explains horizon layering and perception, the four-band implementation, return baselines and coordinate domains, then the data pipeline. No gallery, interactive chart toy, settings controls or animated tour is rendered. The conceptual threshold ruler is static and explicitly is not price data.

页面先展示一张真实历史截图与应用链接，再解释视觉编码、比较前提与数据处理。双语内容同步维护，不重复应用的操作界面。

## Owning files / 维护入口

- `landing.json`: English/Chinese article, captions and source labels.
- `landing.py`: semantic essay composition, references and hashed CSS URLs.
- `landing.css`: analytical canvas, sans typography, editorial columns, system dark theme, focus and reduced-motion handling.
- `build.py`: standard-library scaffold, metadata, canonical links and approved family branding. Calls `landing.py` last. Does not build the App or request market data.
- `RESEARCH.md`: primary sources, implementation ownership and claim ledger.
- `DESIGN.md`: composition and review rationale.

Legacy `content.json`, `style.css`, `demo.js`, additional screenshots and GIF remain source artifacts, but are not referenced by this essay. Do not reintroduce them as a product tour.

## Source changes to recheck / 源码核对

`src/components/HorizonRow.tsx` owns the 38px/four-band geometry, offset orientation, opacity and thresholds. `src/routes/index.tsx` owns first-returned-close baselines, exact-date benchmark subtraction and missing-key fallback, ordinal time axis and 98th-percentile magnitude domains. `src/lib/stocks.ts` owns the Yahoo quote.close adapter, ET session heuristic, isolated-spike filtering, bucket-mean sampling and cache/storage behavior. Recheck these before editing claims. Do not claim total return, a calibrated exchange calendar or durable personal accounts.

The primary conceptual reference is [Sizing the Horizon](https://idl.uw.edu/papers/horizon), Heer, Kong and Agrawala, CHI 2009. It studies graphical perception, not investment outcomes. The article distinguishes this implementation from the paper's equal-band examples.

## Asset provenance / 素材来源

`assets/dashboard-current.png` is an earlier genuine capture retained for its chart encoding. Its capture date is not newly established. The page caption identifies it as historical and records that the live App showed no data in the December 2, 2026 review. CSS crops unused outer margins; no values are manufactured. See `ASSET-INVENTORY.md`. Approved lockups, signature and family icons are reused unchanged.

Do not alter the public shared watchlist to stage screenshots, fetch paid data, or turn an empty current response into fictional live prices. The genuine empty-state recording remains archived and is not displayed.

## Build and review / 构建与检查

```sh
python3 site/build.py
python3 -m http.server 8363 --directory _site --bind 127.0.0.1
```

Review EN/ZH at 1440, 390 and 320px, light/dark and reduced motion. Confirm exactly one `.app-visual img`, zero demo controls, no overflow, all images loaded, working internal references, App/source/language links and visible keyboard focus. Check captions and canonical links. Existing `#chart`, `#use`, `#screens` and `#start` anchors remain meaningful destinations. No App keys or environment reads are needed. Build, commit, push and deployment are separate states.
