# Frankie Stocks / Project guide

[← README](../README.md)

Run commands from the repository root.

## Shape of the project

One read model (`src/lib/holdings.ts`) feeds the JSON API, the SVG charts and the tests. The dashboard reads only the public HTTP routes, so anything on screen can be requested by anyone. Nothing writes data.

## Updating holdings

`src/data/holdings.json` is a hand-controlled snapshot. For each fund it stores the report date, form, filing URL, net assets, total investments, other assets, every position with the industry heading printed above it, each total return swap, and any security sold short. Names are as filed. Lines that trade at a different price per unit from the issuer’s ordinary shares (an ADR held beside them, a preferred line) are listed in `SEPARATE_LINES` in `src/lib/holdings.ts` so they are not added together.

1. Take the schedule of investments from a newer SEC filing for the fund.
2. Replace that fund's record: whole-dollar values and share counts as filed, `sector` verbatim or `null`.
3. Update `snapshotDate`, and add any new company to `src/data/symbols.json` only if the symbol is certain: compare the exchange’s close on the report date, in USD, with the filed value per share.
4. Run `npm test`. It fails unless positions add up to total investments, and total investments plus other assets equal net assets.
5. Update the coverage table and verification notes in the README.

SEC automated-access rules require a declared contact in the User-Agent; supply your own if you script the download.

## Prices

`src/lib/quotes.ts` reads Yahoo Finance's chart endpoint; there is no key and no configuration. Only covered symbols and three US indices are served. Responses are cached in memory and at the edge according to the period; failures are not cached.

## Development

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Banner sources: [README artwork](readme/README.md). The banner still shows the earlier watchlist interface and is not used by the README.
