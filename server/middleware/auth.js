import jwt from "jsonwebtoken";

// Put this in front of any route that needs a logged-in user.
// It reads the token from the "Authorization: Bearer <token>" header,
// checks it, and saves the user's id in req.userId for the route to use.
export default function requireLogin(req, res, next) {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Please log in" });
  }

  const token = header.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    // The token is fake, changed, or expired
    return res.status(401).json({ error: "Please log in" });
  }
}
