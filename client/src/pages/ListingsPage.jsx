import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiFetch } from "../api.js";
import CarCard from "../components/CarCard.jsx";

export default function ListingsPage() {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the cars once, when the page first appears
  useEffect(() => {
    apiFetch("/api/vehicles")
      .then((data) => setCars(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Loading cars…</p>;
  if (error) return <p className="error">{error}</p>;

  if (cars.length === 0) {
    return (
      <div className="empty">
        <p>No cars listed yet.</p>
        <Link to="/sell" className="btn">
          Sell a car
        </Link>
      </div>
    );
  }

  return (
    <div className="car-grid">
      {cars.map((car) => (
        <CarCard key={car._id} car={car} />
      ))}
    </div>
  );
}
