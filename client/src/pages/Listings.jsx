import { useEffect, useState } from "react";
import { Link } from "react-router";
import { listingApi } from "../api/listingApi.js";
import { getErrorMessage } from "../api/httpClient.js";
import ListingCard from "../components/ListingCard.jsx";
import "../styles/pages/Listings.css";

const DEFAULT_FILTERS = {
  search: "",
  category: "all",
  location: "all",
  minPrice: "",
  maxPrice: "",
  status: "active",
  sort: "newest",
};

export default function Listings() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [allCategories, setAllCategories] = useState([]);
  const [allLocations, setAllLocations] = useState([]);
  const [listings, setListings] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Debounce keyword typing by 300ms
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedSearch(filters.search.trim());
    }, 300);

    return () => clearTimeout(timerId);
  }, [filters.search]);

  // Populate category and location dropdown options from existing listings
  useEffect(() => {
    let cancelled = false;

    async function loadFilterOptions() {
      try {
        const response = await listingApi.getAll();
        if (cancelled) return;

        const items = Array.isArray(response?.data)
          ? response.data
          : response?.data?.listings || [];

        const cats = [
          ...new Set(items.map((item) => item.category).filter(Boolean)),
        ].sort((a, b) => a.localeCompare(b));

        const locs = [
          ...new Set(items.map((item) => item.location).filter(Boolean)),
        ].sort((a, b) => a.localeCompare(b));

        setAllCategories(cats);
        setAllLocations(locs);
      } catch {
        // Non-blocking: dropdowns still allow "All" if option lookup fails
      }
    }

    loadFilterOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch filtered & sorted listings from the backend search endpoint
  useEffect(() => {
    const controller = new AbortController();

    async function loadFilteredListings() {
      setIsLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (filters.category && filters.category !== "all") {
        params.set("category", filters.category);
      }
      if (filters.location && filters.location !== "all") {
        params.set("location", filters.location);
      }
      if (filters.minPrice !== "") params.set("minPrice", filters.minPrice);
      if (filters.maxPrice !== "") params.set("maxPrice", filters.maxPrice);

      const backendSortMap = {
        newest: "newest",
        "price-low": "price_asc",
        "price-high": "price_desc",
      };
      if (backendSortMap[filters.sort]) {
        params.set("sort", backendSortMap[filters.sort]);
      }

      try {
        const response = await fetch(`/api/listings/search?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch filtered listings");
        }

        const payload = await response.json();
        const rows = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.listings)
            ? payload.listings
            : Array.isArray(payload)
              ? payload
              : [];

        setListings(rows);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadFilteredListings();
    return () => controller.abort();
  }, [
    debouncedSearch,
    filters.category,
    filters.location,
    filters.minPrice,
    filters.maxPrice,
    filters.sort,
  ]);

  function updateFilter(field) {
    return (event) => {
      const value = event.target.value;
      setFilters((prev) => ({ ...prev, [field]: value }));
    };
  }

  function clearFilters() {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch("");
  }

  // Apply client-side status filter + any extra sort options ("oldest", "title")
  const visibleListings = [...listings]
    .filter((listing) => {
      if (filters.status === "all" || !listing.status) return true;
      return listing.status === filters.status;
    })
    .sort((first, second) => {
      switch (filters.sort) {
        case "price-low":
          return Number(first.price) - Number(second.price);
        case "price-high":
          return Number(second.price) - Number(first.price);
        case "oldest":
          return new Date(first.created_at) - new Date(second.created_at);
        case "title":
          return String(first.title || "").localeCompare(String(second.title || ""));
        default:
          return new Date(second.created_at) - new Date(first.created_at);
      }
    });

  return (
    <main className="listings-page">
      <header className="listings-header">
        <div>
          <h1>Explore Marketplace</h1>
          <p>
            Discover items, find great deals, and connect with other sellers.
          </p>
        </div>

        <Link to="/listings/new" className="listings-create-button">
          + Sell an item
        </Link>
      </header>

      <section className="listings-filters" aria-label="Listing filters">
        <div className="listings-search">
          <label htmlFor="listing-search">Search marketplace</label>
          <input
            id="listing-search"
            type="search"
            placeholder="Search items, categories or sellers..."
            value={filters.search}
            onChange={updateFilter("search")}
          />
        </div>

        <div className="listings-filter-row">
          <div className="listings-filter-field">
            <label htmlFor="listing-category">Category</label>
            <select
              id="listing-category"
              value={filters.category}
              onChange={updateFilter("category")}
            >
              <option value="all">All categories</option>
              {allCategories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="listings-filter-field">
            <label htmlFor="listing-location">Location</label>
            <select
              id="listing-location"
              value={filters.location}
              onChange={updateFilter("location")}
            >
              <option value="all">All locations</option>
              {allLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="listings-filter-field">
            <label htmlFor="listing-max-price">
              Max price: ${filters.maxPrice || 500}
            </label>
            <input
              id="listing-max-price"
              type="range"
              min="0"
              max="500"
              step="5"
              value={filters.maxPrice || 500}
              onChange={updateFilter("maxPrice")}
            />
            <div className="listings-price-range">
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Min $"
                aria-label="Minimum price"
                value={filters.minPrice}
                onChange={updateFilter("minPrice")}
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Max $"
                aria-label="Maximum price"
                value={filters.maxPrice}
                onChange={updateFilter("maxPrice")}
              />
            </div>
          </div>

          <div className="listings-filter-field">
            <label htmlFor="listing-status">Availability</label>
            <select
              id="listing-status"
              value={filters.status}
              onChange={updateFilter("status")}
            >
              <option value="active">Available</option>
              <option value="sold">Sold</option>
              <option value="all">All listings</option>
            </select>
          </div>

          <div className="listings-filter-field">
            <label htmlFor="listing-sort">Sort by</label>
            <select
              id="listing-sort"
              value={filters.sort}
              onChange={updateFilter("sort")}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="title">Title: A to Z</option>
            </select>
          </div>

          <button
            type="button"
            className="listings-clear-button"
            onClick={clearFilters}
          >
            Reset filters
          </button>
        </div>
      </section>

      {isLoading && (
        <p className="listings-message" role="status">
          Loading listings...
        </p>
      )}

      {error && (
        <p className="listings-error" role="alert">
          {error}
        </p>
      )}

      {!isLoading && !error && (
        <>
          <div className="listings-results-header">
            <p role="status">
              {visibleListings.length}{" "}
              {visibleListings.length === 1 ? "listing" : "listings"} found
            </p>
          </div>

          {visibleListings.length > 0 ? (
            <div className="listings-grid">
              {visibleListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="listings-empty">
              <h2>No listings found</h2>
              <p>Try changing your search or filter options.</p>
              <button
                type="button"
                className="listings-clear-button"
                onClick={clearFilters}
              >
                Reset filters
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}