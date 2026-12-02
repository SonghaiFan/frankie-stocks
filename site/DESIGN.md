# Stocks / editorial design

Reading this as an editorial companion for people curious about visualization and engineering, with a quiet analytical language and native CSS. Design variance 6, motion 1, density 3. The explicit one-real-visual brief takes precedence over skill defaults for generated imagery or multiple product shots; the one-agent-per-App brief takes precedence over research-skill delegation.

The opening pairs large, tightly set sans typography with one genuine historical chart capture. It retains the approved Stocks lockup and handwritten family signature. The canvas borrows the application's pale analytical tone, but the following article has its own generous whitespace and reading rhythm. A two-column grid separates succinct section headings from readable prose; on phones it becomes a single reading sequence.

The central subject is what compact comparison requires: band reconstruction, meaningful baselines, coordinate choices and processed data. A static two-row threshold ruler is the only added figure. Its interval widths correspond to source thresholds; it is explicitly conceptual and contains no price series, controls or implied market data. References link to the original lab paper and the three owning source files.

Removed the UI-led gallery, value chapters, supplementary UI demo, settings widget and GIF tour. Historical source assets are preserved without display below the hero. No invented founding narrative, completeness claim or numerical performance claim is introduced.

The existing Python pipeline now only copies the hero capture and required approved branding. CSS URLs are content-hashed. EN/ZH preserve canonical and alternate links, metadata, useful historical anchors and family navigation. Dark mode follows the system; the screenshot remains an honest light-theme capture. Reduced motion disables smooth scrolling; there is no decorative motion.

## Verification

`python3 site/build.py` passed and rebuilt canonical `_site`. Ego Lite review through `http://127.0.0.1:8340/frankie-stocks/?review=story` used disabled cache and content-hashed CSS. EN/ZH at 1440, 390 and 320px in both light and dark: no horizontal overflow, broken images or demo controls; exactly one App image in every case. Reduced-motion mode, keyboard skip-link focus, language navigation, canonical URLs and all internal reference targets were checked. Inspected desktop article/threshold ruler and mobile light/dark screenshots. Python syntax compilation passed with a temporary cache directory. Existing unrelated `src/routeTree.gen.ts` diff remains 18 additions/18 deletions; no App source changed. No commit, push or deployment performed.
