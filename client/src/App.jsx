import { useState } from "react";
import { Routes, Route } from "react-router";
import { loadUser } from "./api.js";
import Header from "./components/Header.jsx";
import ListingsPage from "./pages/ListingsPage.jsx";
import CarDetailPage from "./pages/CarDetailPage.jsx";
import SellPage from "./pages/SellPage.jsx";
import MyListingsPage from "./pages/MyListingsPage.jsx";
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
          <Route path="/" element={<ListingsPage />} />
          <Route path="/cars/:id" element={<CarDetailPage user={user} />} />
          <Route path="/cars/:id/edit" element={<SellPage user={user} />} />
          <Route path="/sell" element={<SellPage user={user} />} />
          <Route path="/my-listings" element={<MyListingsPage user={user} />} />
          <Route path="/login" element={<LoginPage setUser={setUser} />} />
          <Route path="/register" element={<RegisterPage setUser={setUser} />} />
        </Routes>
      </main>
    </>
  );
}
