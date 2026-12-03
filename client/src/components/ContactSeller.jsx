import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiFetch } from "../api.js";

// "Interested in this car?" box on the car page.
// Logged out: a link to log in (which brings you back here afterwards).
// Logged in: an "Email the seller" button that opens your email app,
// already addressed to the seller with a subject line.
export default function ContactSeller({ carId, title, user }) {
  const [seller, setSeller] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return; // the email is only sent to logged-in users
    let ignore = false; // stops a late answer for an old car from showing up
    apiFetch(`/api/vehicles/${carId}/contact`)
      .then((data) => !ignore && setSeller(data))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [carId, user]);

  if (!user) {
    return (
      <div className="contact">
        <h2 className="cond">Interested in this car?</h2>
        <p>
          <Link to="/login" state={{ from: `/cars/${carId}` }}>
            Log in
          </Link>{" "}
          to contact the seller.
        </p>
      </div>
    );
  }

  // "mailto:" links open the email app. encodeURIComponent turns spaces etc.
  // into a form that is safe inside a link.
  const subject = encodeURIComponent(`About your ${title} on AutoList`);
  const body = encodeURIComponent(`Hi ${seller?.name ?? ""},\n\nIs your ${title} still available? I'd like to come and see it.\n\nThanks`);

  return (
    <div className="contact">
      <h2 className="cond">Interested in this car?</h2>
      {error && <p className="error">{error}</p>}
      {seller && (
        <>
          <a className="btn" href={`mailto:${seller.email}?subject=${subject}&body=${body}`}>
            Email the seller
          </a>
          <p className="muted contact-email">
            Or write to {seller.name} at {seller.email}
          </p>
        </>
      )}
    </div>
  );
}
