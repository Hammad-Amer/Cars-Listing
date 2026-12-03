import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { apiFetch } from "../api.js";
import CarPhoto from "../components/CarPhoto.jsx";
import ContactSeller from "../components/ContactSeller.jsx";

// "Listed today", "Listed 1 day ago", "Listed 5 days ago"
function listedText(createdAt) {
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const days = Math.floor((Date.now() - new Date(createdAt).getTime()) / ONE_DAY);
  if (days <= 0) return "Listed today";
  if (days === 1) return "Listed 1 day ago";
  return `Listed ${days} days ago`;
}

export default function CarDetailPage({ user }) {
  const { id } = useParams(); // the :id part of /cars/:id
  const navigate = useNavigate();

  const [car, setCar] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch(`/api/vehicles/${id}`)
      .then((data) => setCar(data))
      .catch((err) => setError(err.message));
  }, [id]);

  async function handleDelete() {
    if (!window.confirm("Delete this listing?")) return;
    try {
      await apiFetch(`/api/vehicles/${id}`, { method: "DELETE" });
      navigate("/my-listings");
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) {
    return (
      <div className="empty">
        <p className="error">{error}</p>
        <Link to="/">Back to all cars</Link>
      </div>
    );
  }
  if (!car) return <p className="muted">Loading…</p>;

  const title = `${car.year} ${car.make} ${car.model}`;
  // Only the person who listed the car sees Edit and Delete.
  // (The server checks this again on every request.)
  const isOwner = user && car.owner && user.id === car.owner._id;

  return (
    <>
      <Link to="/" className="back-link">
        Back to all cars
      </Link>

      <div className="detail">
        <CarPhoto image={car.image} price={car.price} alt={title} large />

        <div>
          <h1 className="detail-title cond">{title}</h1>
          <p className="muted">
            {listedText(car.createdAt)}
            {car.owner && ` by ${car.owner.name}`}
          </p>

          <table className="specs">
            <tbody>
              <tr>
                <th>Mileage</th>
                <td>{(car.mileage ?? 0).toLocaleString("en-US")} km</td>
              </tr>
              <tr>
                <th>Transmission</th>
                <td>{car.transmission || "Not given"}</td>
              </tr>
              <tr>
                <th>Colour</th>
                <td>{car.color || "Not given"}</td>
              </tr>
              <tr>
                <th>Year</th>
                <td>{car.year}</td>
              </tr>
            </tbody>
          </table>

          {car.description && <p className="description">{car.description}</p>}

          {/* Buyers see how to contact the seller; the seller sees Edit and Delete */}
          {!isOwner && <ContactSeller carId={car._id} title={title} user={user} />}

          {isOwner && (
            <div className="actions">
              <Link to={`/cars/${car._id}/edit`} className="btn btn-ghost">
                Edit listing
              </Link>
              <button type="button" className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
