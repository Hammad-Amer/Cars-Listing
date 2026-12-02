import express from "express";
import Vehicle from "../models/Vehicle.js";
import requireLogin from "../middleware/auth.js";

const router = express.Router();

// The only fields a user is allowed to set. Anything else in the request
// (like "owner" or "image") is ignored, so nobody can sneak extra data in.
const ALLOWED_FIELDS = ["make", "model", "year", "price", "mileage", "color", "transmission", "description"];

export function pickVehicleFields(body) {
  const fields = {};
  for (const name of ALLOWED_FIELDS) {
    // Only copy fields that were actually sent. An empty string IS copied,
    // so the edit form can clear an optional field like the description.
    if (body[name] !== undefined) {
      fields[name] = body[name];
    }
  }
  return fields;
}

// Put a backslash before characters that have a special meaning in a regex
// (like . * ?), so "c.*" searches for those exact characters.
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Turn the URL's query (?make=Toyota&maxPrice=20000...) into a MongoDB filter.
// Only these known names are used; anything else in the URL is ignored.
export function buildQuery(params) {
  const query = {};

  // Only accept plain text values (blocks tricks like ?make[$ne]=x)
  const text = (name) => (typeof params[name] === "string" ? params[name].trim() : "");
  const number = (name) => {
    const value = text(name);
    return value !== "" && Number.isFinite(Number(value)) ? Number(value) : null;
  };

  // Exact match, any capitals: "toyota" finds "Toyota" but not "Toyotas"
  for (const name of ["make", "color", "transmission"]) {
    if (text(name)) {
      query[name] = { $regex: "^" + escapeRegex(text(name)) + "$", $options: "i" };
    }
  }

  // Keyword: found anywhere in the make, model or colour
  if (text("q")) {
    const keyword = { $regex: escapeRegex(text("q")), $options: "i" };
    query.$or = [{ make: keyword }, { model: keyword }, { color: keyword }];
  }

  // Price and year ranges ($gte = at least, $lte = at most)
  if (number("minPrice") !== null) query.price = { ...query.price, $gte: number("minPrice") };
  if (number("maxPrice") !== null) query.price = { ...query.price, $lte: number("maxPrice") };
  if (number("minYear") !== null) query.year = { ...query.year, $gte: number("minYear") };
  if (number("maxYear") !== null) query.year = { ...query.year, $lte: number("maxYear") };

  return query;
}

// The allowed sort options (1 = smallest first, -1 = biggest first)
export const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  year_desc: { year: -1 },
  mileage_asc: { mileage: 1 },
};

// GET /api/vehicles - all cars, with optional search, filters and sort
router.get("/", async (req, res) => {
  const sort = SORTS[req.query.sort] || SORTS.newest;
  const cars = await Vehicle.find(buildQuery(req.query)).sort(sort);
  res.json(cars);
});

// GET /api/vehicles/mine - the logged-in user's own cars.
// This must come BEFORE "/:id", otherwise Express would think "mine" is an id.
router.get("/mine", requireLogin, async (req, res) => {
  const cars = await Vehicle.find({ owner: req.userId }).sort({ createdAt: -1 });
  res.json(cars);
});

// GET /api/vehicles/:id - one car, with the seller's name
router.get("/:id", async (req, res) => {
  const car = await Vehicle.findById(req.params.id).populate("owner", "name");
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  res.json(car);
});

// POST /api/vehicles - add a car (must be logged in)
router.post("/", requireLogin, async (req, res) => {
  const car = await Vehicle.create({ ...pickVehicleFields(req.body ?? {}), owner: req.userId });
  res.status(201).json(car);
});

// PUT /api/vehicles/:id - change a car (owner only)
router.put("/:id", requireLogin, async (req, res) => {
  const car = await Vehicle.findById(req.params.id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  if (car.owner.toString() !== req.userId) {
    return res.status(403).json({ error: "You can only change your own listings" });
  }
  Object.assign(car, pickVehicleFields(req.body ?? {}));
  await car.save();
  res.json(car);
});

// DELETE /api/vehicles/:id - remove a car (owner only)
router.delete("/:id", requireLogin, async (req, res) => {
  const car = await Vehicle.findById(req.params.id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  if (car.owner.toString() !== req.userId) {
    return res.status(403).json({ error: "You can only change your own listings" });
  }
  await car.deleteOne();
  res.json({ message: "Deleted" });
});

export default router;
