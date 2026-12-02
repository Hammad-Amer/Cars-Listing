import { Link } from "react-router";
import CarPhoto from "./CarPhoto.jsx";

// One car in a grid. Clicking it opens the detail page.
// Anything put between <CarCard>...</CarCard> (like Edit/Delete buttons)
// is shown underneath.
export default function CarCard({ car, children }) {
  const title = `${car.year} ${car.make} ${car.model}`;
  const mileage = (car.mileage ?? 0).toLocaleString("en-US");

  return (
    <article className="car-card">
      <Link to={`/cars/${car._id}`} className="car-card-link">
        <CarPhoto image={car.image} price={car.price} alt={title} />
        <h2 className="car-title cond">{title}</h2>
        <p className="muted car-meta">
          {mileage} km{car.transmission && `, ${car.transmission.toLowerCase()}`}
        </p>
      </Link>
      {children && <div className="card-actions">{children}</div>}
    </article>
  );
}
