import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router";
import { apiFetch } from "../api.js";

const EMPTY_FORM = {
  make: "",
  model: "",
  year: "",
  price: "",
  mileage: "",
  color: "",
  transmission: "Automatic",
  description: "",
};

// One page for both "Sell a car" (/sell) and "Edit listing" (/cars/:id/edit)
export default function SellPage({ user }) {
  const { id } = useParams();
  const isEdit = Boolean(id); // there's an id in the URL → we're editing
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [notOwner, setNotOwner] = useState(false);
  const [saving, setSaving] = useState(false);

  // When editing, load the car and fill the form with its current values
  useEffect(() => {
    if (!isEdit || !user) return;
    apiFetch(`/api/vehicles/${id}`)
      .then((car) => {
        if (car.owner._id !== user.id) {
          setNotOwner(true);
          return;
        }
        setForm({
          make: car.make,
          model: car.model,
          year: String(car.year),
          price: String(car.price),
          mileage: String(car.mileage ?? 0),
          color: car.color || "",
          transmission: car.transmission || "Automatic",
          description: car.description || "",
        });
      })
      .catch((err) => setError(err.message));
  }, [id, isEdit, user]);

  // Not logged in: go to the login page, and come back here afterwards
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (notOwner) {
    return (
      <div className="empty">
        <p>You can only edit your own listings</p>
        <Link to="/">Back to all cars</Link>
      </div>
    );
  }

  // One change handler for every field: the input's "name" says which field it is
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const car = await apiFetch(isEdit ? `/api/vehicles/${id}` : "/api/vehicles", {
        method: isEdit ? "PUT" : "POST",
        body: form,
      });
      navigate(`/cars/${car._id}`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="sell-form" onSubmit={handleSubmit}>
      <h1 className="page-title cond">{isEdit ? "Edit listing" : "Sell a car"}</h1>

      <div className="sell-layout">
        <div className="photo-box muted">Photo upload comes in a later step.</div>

        <div className="sell-fields">
          <div className="field-grid">
            <label className="field">
              <span>Make</span>
              <input name="make" value={form.make} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>Model</span>
              <input name="model" value={form.model} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>Year</span>
              <input name="year" type="number" value={form.year} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>Price ($)</span>
              <input name="price" type="number" min="0" value={form.price} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>Mileage (km)</span>
              <input name="mileage" type="number" min="0" value={form.mileage} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>Colour</span>
              <input name="color" value={form.color} onChange={handleChange} />
            </label>
            <label className="field">
              <span>Transmission</span>
              <select name="transmission" value={form.transmission} onChange={handleChange}>
                <option>Automatic</option>
                <option>Manual</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Description</span>
            <textarea name="description" value={form.description} onChange={handleChange} />
          </label>

          {error && <p className="error">{error}</p>}

          <div className="actions actions-end">
            <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Publish listing"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
