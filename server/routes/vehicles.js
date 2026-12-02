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

// GET /api/vehicles - all cars, newest first
router.get("/", async (req, res) => {
  const cars = await Vehicle.find().sort({ createdAt: -1 });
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
