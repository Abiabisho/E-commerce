/**
 * @component ProductGrid
 * @description Displays a searchable, sortable grid of product cards.
 * Now includes sort dropdown for API-backed sorting.
 */

import ProductCard from './ProductCard';
import './ProductGrid.css';

function ProductGrid({ products, searchQuery, onSearchChange, onAddToCart, onViewDetail, allProducts, sortBy, onSortChange }) {
  return (
    <div className="product-grid-container">
      {/* Search + Sort Bar */}
      <div className="search-bar">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            className="search-input"
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button className="search-clear" onClick={() => onSearchChange('')} aria-label="Clear search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          )}
        </div>

        {/* Sort dropdown */}
        {onSortChange && (
          <select className="sort-select" value={sortBy || 'newest'} onChange={(e) => onSortChange(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
            <option value="rating">Top Rated</option>
          </select>
        )}
      </div>

      {/* Product Count */}
      <div className="grid-header">
        <span className="product-count">{products.length} {products.length === 1 ? 'product' : 'products'} found</span>
      </div>

      {/* Product Grid */}
      {products.length > 0 ? (
        <div className="products-grid">
          {products.map((product) => (
            <ProductCard
              key={product._id || product.id}
              product={product}
              onAddToCart={onAddToCart}
              onViewDetail={onViewDetail}
              allProducts={allProducts}
            />
          ))}
        </div>
      ) : (
        <div className="empty-products">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{color: 'var(--gray-300)'}}>
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <h3>No products found</h3>
          <p>Try adjusting your search or filter criteria.</p>
        </div>
      )}
    </div>
  );
}

export default ProductGrid;
