import { useState } from "react";
import { Routes, Route } from "react-router";
import { loadUser } from "./api.js";
import Header from "./components/Header.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

export default function App() {
  // Who is logged in. Starts from localStorage, so a page refresh keeps you logged in.
  const [user, setUser] = useState(loadUser());

  return (
    <>
      <Header user={user} setUser={setUser} />
      <main className="page">
        <Routes>
          <Route path="/" element={<p>Listings coming in the next step.</p>} />
          <Route path="/login" element={<LoginPage setUser={setUser} />} />
          <Route path="/register" element={<RegisterPage setUser={setUser} />} />
        </Routes>
      </main>
    </>
  );
}
