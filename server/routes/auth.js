import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// Both register and login answer the same way: a token plus the user's
// public details. The password hash is never sent back.
function sendLogin(res, user, status) {
  const token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res.status(status).json({
    token,
    user: { id: user._id.toString(), name: user.name, email: user.email },
  });
}

// POST /api/auth/register - create an account
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required" });
  }

  // String(...) makes sure we only ever work with text. If someone sends an
  // object like { "$gt": "" } it becomes the harmless text "[object Object]".
  const cleanName = String(name).trim();
  const cleanEmail = String(email).toLowerCase().trim();
  const cleanPassword = String(password);

  if (cleanPassword.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    return res.status(400).json({ error: "An account with this email already exists" });
  }

  const hashedPassword = await bcrypt.hash(cleanPassword, 10);
  const user = await User.create({ name: cleanName, email: cleanEmail, password: hashedPassword });
  sendLogin(res, user, 201);
});

// POST /api/auth/login - log in to an existing account
router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });

  // Same message for "no such email" and "wrong password",
  // so nobody can find out which emails have accounts.
  if (!user || !(await bcrypt.compare(String(password), user.password))) {
    return res.status(401).json({ error: "Wrong email or password" });
  }

  sendLogin(res, user, 200);
});

export default router;
