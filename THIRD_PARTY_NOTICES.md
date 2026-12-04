# Third-party notices

The MIT License applies to the original source code, documentation, and original artwork in this repository.

The following third-party asset is excluded from the MIT License and remains subject to its own license:
- `.github/brand/series/guitar.svg` embeds the "Wood Pattern" (`wood-pattern.png`) texture created by Alexey Usoltsev for Subtle Patterns / Transparent Textures, licensed under Creative Commons Attribution-ShareAlike 3.0 Unported (CC BY-SA 3.0): https://creativecommons.org/licenses/by-sa/3.0/

Data and marks not covered by the MIT License:

- Holdings in `src/data/holdings.json` are facts transcribed from public filings on SEC EDGAR; each fund record links to its filing. Fund names belong to their owners.
- Industry headings are copied as printed in those filings. Several filings state that the Global Industry Classification Standard (GICS®) was developed by and/or is the exclusive property of MSCI Inc. and Standard & Poor’s Financial Services LLC, that GICS is a service mark of MSCI and S&P, and that it was licensed for use by U.S. Bank Global Fund Services. This repository holds no GICS licence of its own.
- Fund logos in `src/assets/roundhill/` are Roundhill Investments’ marks, copied unmodified from roundhillinvestments.com to identify each fund in the ETF demo; sources and SHA-256 are in `src/assets/roundhill/SOURCE.md`.
- Ticker symbols are mapped by this project.
- No market prices are bundled. Price history is fetched at runtime from Yahoo Finance’s unofficial chart endpoint, which grants no redistribution licence; anyone deploying or reusing it is responsible for Yahoo’s terms.
