import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiFetch } from "../api.js";
import CarCard from "../components/CarCard.jsx";
import FilterBar, { EMPTY_FILTERS } from "../components/FilterBar.jsx";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Cheapest first" },
  { value: "price_desc", label: "Most expensive first" },
  { value: "year_desc", label: "Newest model year" },
  { value: "mileage_asc", label: "Lowest mileage" },
];

export default function ListingsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiText, setAiText] = useState(""); // what the user typed in the AI box
  const [searching, setSearching] = useState(false); // waiting for the AI
  const [aiNote, setAiNote] = useState(""); // shown when we fall back to keywords

  // Load the cars again whenever a filter or the sort changes
  useEffect(() => {
    // Build "?make=Toyota&maxPrice=20000" from the filters that are filled in
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(filters)) {
      if (value !== "") params.set(name, value);
    }

    // If the filters change again before this answer arrives, ignore this
    // (older) answer, so a slow response can't overwrite a newer one.
    let ignore = false;
    apiFetch(`/api/vehicles?${params}`)
      .then((data) => {
        if (!ignore) {
          setCars(data);
          setError("");
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [filters]);

  function clearFilters() {
    setFilters({ ...EMPTY_FILTERS, sort: filters.sort });
    setAiNote("");
  }

  // Ask the AI to turn the sentence into filters, then fill in the filter row
  async function handleAiSearch(event) {
    event.preventDefault(); // it's a form: Enter submits, but don't reload the page
    const text = aiText.trim();
    if (!text) return;

    setSearching(true);
    setAiNote("");
    try {
      const data = await apiFetch("/api/ai/search", { method: "POST", body: { text } });
      // The filter inputs hold text, so turn numbers like 20000 into "20000"
      const fromAi = {};
      for (const [name, value] of Object.entries(data.filters)) {
        fromAi[name] = String(value);
      }
      setFilters({ ...EMPTY_FILTERS, sort: filters.sort, ...fromAi });
    } catch {
      // AI not working: search the typed words as a plain keyword instead
      setFilters({ ...EMPTY_FILTERS, sort: filters.sort, q: text });
      setAiNote("AI search is unavailable, showing keyword matches instead");
    } finally {
      setSearching(false);
    }
  }

  // Is any filter (other than the sort order) filled in?
  const hasFilters = Object.entries(filters).some(([name, value]) => name !== "sort" && value !== "");

  return (
    <>
      <form className="ai-search" onSubmit={handleAiSearch}>
        <input
          value={aiText}
          onChange={(e) => setAiText(e.target.value)}
          placeholder={'Describe the car you want, like "red Toyota under 20k from 2018 on"'}
          maxLength={200}
          aria-label="Describe the car you want"
        />
        <button type="submit" className="btn" disabled={searching}>
          {searching ? "Searching…" : "Find cars"}
        </button>
      </form>
      {aiNote && <p className="ai-note">{aiNote}</p>}

      <FilterBar filters={filters} onChange={setFilters} onClear={clearFilters} />

      <div className="results-bar">
        <strong>{loading ? "Loading…" : `${cars.length} ${cars.length === 1 ? "car" : "cars"}`}</strong>
        <label className="sort">
          <span className="muted">Sort</span>
          <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      {!loading && cars.length === 0 ? (
        hasFilters ? (
          <div className="empty">
            <p>No cars match these filters.</p>
            <button type="button" className="btn" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="empty">
            <p>No cars listed yet.</p>
            <Link to="/sell" className="btn">
              Sell a car
            </Link>
          </div>
        )
      ) : (
        <div className="car-grid">
          {cars.map((car) => (
            <CarCard key={car._id} car={car} />
          ))}
        </div>
      )}
    </>
  );
}
