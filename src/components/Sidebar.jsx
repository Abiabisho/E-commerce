/**
 * @component Sidebar
 * @description Category navigation sidebar for product filtering.
 * Displays a vertical list of product categories with SVG icons,
 * product counts, and an active state indicator.
 * Used on the Products page to filter the product grid.
 */

import './Sidebar.css';

function Sidebar({ selectedCategory, onSelectCategory, products = [], categories: apiCategories = [] }) {
  const defaultCategories = [
    { name: 'All Products', iconPath: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' },
    { name: 'Electronics', iconPath: 'M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z' },
    { name: 'Clothing', iconPath: 'M20.38 3.46L16 2 12 5 8 2 3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z' },
    { name: 'Home & Living', iconPath: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10' },
    { name: 'Food & Beverage', iconPath: 'M18 8h1a4 4 0 0 1 0 8h-1 M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z M6 1v3 M10 1v3 M14 1v3' },
    { name: 'Beauty & Health', iconPath: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z' },
    { name: 'Sports & Outdoors', iconPath: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z' },
  ];

  // Merge API categories with defaults
  const categories = apiCategories.length > 0
    ? [{ name: 'All Products', iconPath: defaultCategories[0].iconPath }, ...apiCategories.map(c => {
        const match = defaultCategories.find(d => d.name === c.name);
        return { name: c.name, iconPath: match?.iconPath || 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z', count: c.productCount };
      })]
    : defaultCategories;

  /**
   * Calculates the number of products in a given category.
   * Returns total count for "All Products".
   * @param {string} categoryName - The category to count products for.
   * @returns {number} Product count for the category.
   */
  const getCount = (categoryName) => {
    if (categoryName === 'All Products') return products.length;
    return products.filter((p) => p.category === categoryName).length;
  };

  return (
    <aside className="sidebar">
      {/* Section Title with filter icon */}
      <h3 className="sidebar-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="4" y1="21" x2="4" y2="14"></line>
          <line x1="4" y1="10" x2="4" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12" y2="3"></line>
          <line x1="20" y1="21" x2="20" y2="16"></line>
          <line x1="20" y1="12" x2="20" y2="3"></line>
        </svg>
        Categories
      </h3>

      {/* Category Navigation */}
      <nav className="category-list">
        {categories.map((category) => {
          const count = getCount(category.name);
          const isActive = selectedCategory === category.name;

          return (
            <button
              key={category.name}
              className={`category-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCategory(category.name)}
            >
              {/* Category SVG Icon */}
              <svg className="category-item-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={category.iconPath}></path>
              </svg>
              <span className="category-item-name">{category.name}</span>
              {/* Product count badge */}
              {count > 0 && (
                <span className="category-item-count">{count}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Promotional Section */}
      <div className="sidebar-promo">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
          <line x1="7" y1="7" x2="7.01" y2="7"></line>
        </svg>
        <p className="promo-text">Use code <strong>MERKATO30</strong> for 30% off!</p>
      </div>
    </aside>
  );
}

export default Sidebar;
