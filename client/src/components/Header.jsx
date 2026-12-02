import { Link, useNavigate } from "react-router";
import { logout } from "../api.js";

export default function Header({ user, setUser }) {
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    setUser(null);
    navigate("/");
  }

  return (
    <header className="site-header">
      <Link to="/" className="logo cond">
        AutoList
      </Link>

      <nav className="nav">
        {user ? (
          <>
            <Link to="/sell" className="btn">
              Sell a car
            </Link>
            <Link to="/my-listings">My listings</Link>
            <span className="muted">{user.name}</span>
            <button type="button" className="link-button" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/sell" className="btn">
              Sell a car
            </Link>
            <Link to="/login">Log in</Link>
            <Link to="/register">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
