/// <reference types="vite/client" />
// Official Roundhill fund logos (provenance: src/assets/roundhill/SOURCE.md),
// bundled by Vite so each render uses a local hashed URL. A ticker without a
// logo renders nothing and the chip keeps its text label.
const urls = import.meta.glob<string>('../assets/roundhill/*.svg', { eager: true, query: '?url', import: 'default' })

const byTicker: Record<string, string> = Object.fromEntries(
  Object.entries(urls).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.svg'.length), url]),
)

// Decorative: the ticker text beside it is the accessible label.
export function FundIcon({ ticker }: { ticker: string }) {
  const src = byTicker[ticker.toUpperCase()]
  if (!src) return null
  return <img className="fund-icon" src={src} alt="" aria-hidden="true" width={16} height={16} loading="lazy" decoding="async" />
}
