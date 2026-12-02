import express from "express";
import Vehicle from "../models/Vehicle.js";

const router = express.Router();

// The only fields a user is allowed to set. Anything else in the request
// (like "owner" or "image") is ignored, so nobody can sneak extra data in.
const ALLOWED_FIELDS = ["make", "model", "year", "price", "mileage", "color", "transmission", "description"];

export function pickVehicleFields(body) {
  const fields = {};
  for (const name of ALLOWED_FIELDS) {
    if (body[name] !== undefined && body[name] !== "") {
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

// GET /api/vehicles/:id - one car
router.get("/:id", async (req, res) => {
  const car = await Vehicle.findById(req.params.id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  res.json(car);
});

// POST /api/vehicles - add a car
router.post("/", async (req, res) => {
  const car = await Vehicle.create(pickVehicleFields(req.body ?? {}));
  res.status(201).json(car);
});

// PUT /api/vehicles/:id - change a car
router.put("/:id", async (req, res) => {
  const car = await Vehicle.findById(req.params.id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  Object.assign(car, pickVehicleFields(req.body ?? {}));
  await car.save();
  res.json(car);
});

// DELETE /api/vehicles/:id - remove a car
router.delete("/:id", async (req, res) => {
  const car = await Vehicle.findByIdAndDelete(req.params.id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  res.json({ message: "Deleted" });
});

export default router;
