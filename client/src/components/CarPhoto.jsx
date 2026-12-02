import { formatPrice } from "../api.js";

// A car's photo with the yellow price sticker on its corner.
// Cars without a photo get a simple grey car outline instead.
export default function CarPhoto({ image, price, alt, large = false }) {
  return (
    <div className={large ? "car-photo car-photo-large" : "car-photo"}>
      {image ? <img src={image} alt={alt} /> : <CarSilhouette />}
      <div className="sticker cond">{formatPrice(price)}</div>
    </div>
  );
}

function CarSilhouette() {
  return (
    <svg className="silhouette" viewBox="0 0 64 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6 18c-2 0-3-1-3-3v-3c0-1 1-2 2-2l6-1 7-5c1-1 3-1 4-1h14c2 0 3 0 4 1l7 5 8 1c2 0 3 2 3 3v2c0 2-1 3-3 3H6z"
      />
      <circle cx="16" cy="18" r="4.5" fill="#2a2a2a" />
      <circle cx="48" cy="18" r="4.5" fill="#2a2a2a" />
    </svg>
  );
}
