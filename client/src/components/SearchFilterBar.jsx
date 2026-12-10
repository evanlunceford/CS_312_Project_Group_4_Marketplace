import { useEffect, useState } from "react";

export default function SearchFilterBar({
  filters,
  onFiltersChange,
  onClearFilters,
  categories = ["Electronics", "Furniture", "Books", "Clothing", "Other"],
  locations = ["Campus", "Downtown", "Northside", "Southside"],
}) {
  const [draftKeyword, setDraftKeyword] = useState(filters.q || "");

  useEffect(() => {
    setDraftKeyword(filters.q || "");
  }, [filters.q]);

  // Debounce keyword input by 300ms
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (draftKeyword !== filters.q) {
        onFiltersChange({ ...filters, q: draftKeyword });
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [draftKeyword, filters, onFiltersChange]);

  const updateField = (field) => (event) => {
    onFiltersChange({ ...filters, [field]: event.target.value });
  };

  return (
    <div className="search-filter-bar">
      <div className="filter-field">
        <label htmlFor="keyword-search">Search</label>
        <input
          id="keyword-search"
          type="search"
          placeholder="Search listings..."
          value={draftKeyword}
          onChange={(e) => setDraftKeyword(e.target.value)}
        />
      </div>

      <div className="filter-field">
        <label htmlFor="category-select">Category</label>
        <select id="category-select" value={filters.category} onChange={updateField("category")}>
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="location-select">Location</label>
        <select id="location-select" value={filters.location} onChange={updateField("location")}>
          <option value="all">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="price-slider">Max Price: ${filters.maxPrice || 500}</label>
        <input
          id="price-slider"
          type="range"
          min="0"
          max="500"
          step="5"
          value={filters.maxPrice || 500}
          onChange={updateField("maxPrice")}
        />
        <div className="price-inputs">
          <input
            type="number"
            min="0"
            placeholder="Min"
            aria-label="Minimum price"
            value={filters.minPrice}
            onChange={updateField("minPrice")}
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            aria-label="Maximum price"
            value={filters.maxPrice}
            onChange={updateField("maxPrice")}
          />
        </div>
      </div>

      <div className="filter-field">
        <label htmlFor="sort-select">Sort</label>
        <select id="sort-select" value={filters.sort} onChange={updateField("sort")}>
          <option value="newest">Newest First</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <button type="button" className="clear-filters-btn" onClick={onClearFilters}>
        Clear
      </button>
    </div>
  );
}