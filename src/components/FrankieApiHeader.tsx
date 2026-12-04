// Frankie API masthead: one lockup, the handwritten Frankie signature and tracked
// API read as one name, a thin divider, then this product's name. Other Frankie
// APIs are not listed here; each page names only its own product.
export function FrankieApiHeader({ product }: { product: string }) {
  return (
    <header className="family-head">
      {/* The lockup is the page heading, so the product is named once here. */}
      <h1 className="family-title">
        <a className="api-lockup" href="/" aria-label={`Frankie API · ${product}`} translate="no">
          <span className="api-lockup-mark" aria-hidden="true" />
          <span className="api-lockup-label" aria-hidden="true">
            API
          </span>
          <span className="api-lockup-rule" aria-hidden="true" />
          <span className="api-lockup-product" aria-hidden="true">
            {product}
          </span>
        </a>
      </h1>
    </header>
  )
}
