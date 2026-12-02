import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { apiFetch } from "../api.js";
import CarCard from "../components/CarCard.jsx";

export default function MyListingsPage({ user }) {
  const location = useLocation();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    apiFetch("/api/vehicles/mine")
      .then((data) => setCars(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  async function handleDelete(carId) {
    if (!window.confirm("Delete this listing?")) return;
    try {
      await apiFetch(`/api/vehicles/${carId}`, { method: "DELETE" });
      // Remove it from the list on screen without reloading
      setCars(cars.filter((car) => car._id !== carId));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p className="muted">Loading your cars…</p>;

  return (
    <>
      <h1 className="page-title cond">My listings</h1>
      <p className="muted">
        {cars.length} {cars.length === 1 ? "car" : "cars"} listed
      </p>

      {error && <p className="error">{error}</p>}

      {cars.length === 0 ? (
        <div className="empty">
          <p>You haven't listed any cars yet.</p>
          <Link to="/sell" className="btn">
            Sell a car
          </Link>
        </div>
      ) : (
        <div className="car-grid">
          {cars.map((car) => (
            <CarCard key={car._id} car={car}>
              <Link to={`/cars/${car._id}/edit`} className="btn btn-ghost">
                Edit
              </Link>
              <button type="button" className="btn btn-danger" onClick={() => handleDelete(car._id)}>
                Delete
              </button>
            </CarCard>
          ))}
        </div>
      )}
    </>
  );
}
