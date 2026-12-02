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
  const [photo, setPhoto] = useState(null); // the newly chosen file, if any
  const [preview, setPreview] = useState(""); // what the photo box shows
  const [writing, setWriting] = useState(false); // waiting for the AI
  const [aiMessage, setAiMessage] = useState(""); // AI problem shown under the description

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
        setPreview(car.image); // show the current photo (or "" for none)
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

  // A photo was picked (by clicking) or dropped onto the box
  function choosePhoto(file) {
    if (!file) return;
    setPhoto(file);
    setPreview(URL.createObjectURL(file)); // a temporary local address to preview it
  }

  function handleDrop(event) {
    event.preventDefault(); // stop the browser from opening the dropped file
    choosePhoto(event.dataTransfer.files[0]);
  }

  // Ask the server's AI to write a description from the details filled in so far
  async function writeDescription() {
    if (!form.make.trim() || !form.model.trim()) {
      setAiMessage("Fill in make and model first");
      return;
    }
    setAiMessage("");
    setWriting(true);
    try {
      const data = await apiFetch("/api/ai/description", {
        method: "POST",
        body: {
          make: form.make,
          model: form.model,
          year: form.year,
          mileage: form.mileage,
          color: form.color,
          transmission: form.transmission,
        },
      });
      setForm({ ...form, description: data.description });
    } catch {
      setAiMessage("Couldn't write a description. Try again or write your own.");
    } finally {
      setWriting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    // FormData can carry text fields AND a file in one request
    const data = new FormData();
    for (const [name, value] of Object.entries(form)) {
      data.append(name, value);
    }
    if (photo) {
      data.append("image", photo);
    }

    try {
      const car = await apiFetch(isEdit ? `/api/vehicles/${id}` : "/api/vehicles", {
        method: isEdit ? "PUT" : "POST",
        body: data,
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
        {/* Clicking anywhere on the label opens the hidden file picker */}
        <label className="photo-box" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
          {preview ? (
            <img src={preview} alt="Chosen photo" className="photo-preview" />
          ) : (
            <span>
              <strong>Add a photo</strong>
              <br />
              <span className="muted">Drag it here or click to choose</span>
            </span>
          )}
          <span className="muted photo-hint">
            {preview ? "Click or drop to change the photo" : "JPG, PNG or WebP, up to 5 MB"}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="visually-hidden"
            onChange={(e) => choosePhoto(e.target.files[0])}
          />
        </label>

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

          <div className="field">
            <div className="description-head">
              <label htmlFor="description">
                <span>Description</span>
              </label>
              <button type="button" className="btn btn-sticker btn-small" onClick={writeDescription} disabled={writing}>
                {writing ? "Writing…" : "✨ Write it for me"}
              </button>
            </div>
            <textarea id="description" name="description" value={form.description} onChange={handleChange} />
            {aiMessage ? (
              <span className="error ai-message">{aiMessage}</span>
            ) : (
              <span className="muted hint">
                The AI writes a draft from the details above. You can edit it before saving.
              </span>
            )}
          </div>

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
