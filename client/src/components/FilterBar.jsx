// The search + filter controls above the car grid.
// All values are strings; "" means "not set".
export const EMPTY_FILTERS = {
  q: "",
  make: "",
  color: "",
  transmission: "",
  minPrice: "",
  maxPrice: "",
  minYear: "",
  maxYear: "",
  sort: "newest",
};

export default function FilterBar({ filters, onChange, onClear }) {
  // One handler for every control: the "name" says which filter it is
  function handleChange(event) {
    onChange({ ...filters, [event.target.name]: event.target.value });
  }

  return (
    <div className="filter-bar">
      <label className="field">
        <span>Keyword</span>
        <input name="q" value={filters.q} onChange={handleChange} placeholder="e.g. Civic" />
      </label>
      <label className="field">
        <span>Make</span>
        <input name="make" value={filters.make} onChange={handleChange} placeholder="Any" />
      </label>
      <label className="field">
        <span>Colour</span>
        <input name="color" value={filters.color} onChange={handleChange} placeholder="Any" />
      </label>
      <label className="field">
        <span>Transmission</span>
        <select name="transmission" value={filters.transmission} onChange={handleChange}>
          <option value="">Any</option>
          <option>Automatic</option>
          <option>Manual</option>
        </select>
      </label>
      <label className="field">
        <span>Min price ($)</span>
        <input name="minPrice" type="number" min="0" value={filters.minPrice} onChange={handleChange} />
      </label>
      <label className="field">
        <span>Max price ($)</span>
        <input name="maxPrice" type="number" min="0" value={filters.maxPrice} onChange={handleChange} />
      </label>
      <label className="field">
        <span>Year from</span>
        <input name="minYear" type="number" value={filters.minYear} onChange={handleChange} />
      </label>
      <label className="field">
        <span>Year to</span>
        <input name="maxYear" type="number" value={filters.maxYear} onChange={handleChange} />
      </label>
      <button type="button" className="btn btn-ghost filter-clear" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}
