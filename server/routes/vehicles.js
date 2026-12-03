import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import Vehicle from "../models/Vehicle.js";
import requireLogin from "../middleware/auth.js";

const router = express.Router();

// ---------- Photo uploads ----------

// Photos are saved in server/uploads (this file is in server/routes, hence "..")
export const UPLOAD_DIR = path.join(import.meta.dirname, "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true }); // create the folder if it's missing

// The allowed photo types, and the file extension we save each one with
const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // e.g. "1764670000000.jpg": the time makes every name unique.
    // The extension comes from the checked type, NEVER from the user's file name,
    // so a file called "evil.html" can't be saved (and later served) as a web page.
    filename: (req, file, cb) => {
      cb(null, Date.now() + EXTENSIONS[file.mimetype]);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (Object.hasOwn(EXTENSIONS, file.mimetype)) {
      cb(null, true); // accept
    } else {
      const error = new Error("Only JPG, PNG or WebP photos are allowed");
      error.status = 400;
      cb(error); // reject
    }
  },
});

// Delete a photo file. "/uploads/123-civic.jpg" → deletes server/uploads/123-civic.jpg.
// path.basename keeps only the file name, so a path like "../../x" can't escape the folder.
// Errors (e.g. the file is already gone) are ignored.
export function removeUpload(imagePath) {
  if (!imagePath) return;
  fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(imagePath))).catch(() => {});
}

// ---------- Helpers ----------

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

// ---------- Routes ----------

// GET /api/vehicles - all cars, with optional search, filters and sort
router.get("/", async (req, res) => {
  // Object.hasOwn: only OUR keys count. Plain SORTS[...] would also find built-in
  // names every object has, like "constructor", and crash the database call.
  const sort = Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : SORTS.newest;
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

// GET /api/vehicles/:id/contact - the seller's name and email, so a buyer can get in touch.
// Logged-in users only: the public car page never includes the email,
// so bots can't collect every seller's address.
router.get("/:id/contact", requireLogin, async (req, res) => {
  const car = await Vehicle.findById(req.params.id).populate("owner", "name email");
  if (!car || !car.owner) {
    return res.status(404).json({ error: "Car not found" });
  }
  res.json({ name: car.owner.name, email: car.owner.email });
});

// POST /api/vehicles - add a car (must be logged in), with an optional photo.
// requireLogin runs first, so a logged-out request never saves a file.
router.post("/", requireLogin, upload.single("image"), async (req, res) => {
  const car = await Vehicle.create({
    ...pickVehicleFields(req.body ?? {}),
    owner: req.userId,
    image: req.file ? "/uploads/" + req.file.filename : "",
  });
  res.status(201).json(car);
});

// PUT /api/vehicles/:id - change a car (owner only). A new photo replaces the old one.
router.put("/:id", requireLogin, upload.single("image"), async (req, res) => {
  const car = await Vehicle.findById(req.params.id);
  if (!car) {
    if (req.file) removeUpload(req.file.filename); // don't keep a photo for nothing
    return res.status(404).json({ error: "Car not found" });
  }
  if (car.owner.toString() !== req.userId) {
    if (req.file) removeUpload(req.file.filename);
    return res.status(403).json({ error: "You can only change your own listings" });
  }

  Object.assign(car, pickVehicleFields(req.body ?? {}));
  const oldImage = car.image;
  if (req.file) {
    car.image = "/uploads/" + req.file.filename;
  }
  await car.save();

  // Only delete the old photo once the new one is safely saved
  if (req.file) removeUpload(oldImage);
  res.json(car);
});

// DELETE /api/vehicles/:id - remove a car and its photo (owner only)
router.delete("/:id", requireLogin, async (req, res) => {
  const car = await Vehicle.findById(req.params.id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  if (car.owner.toString() !== req.userId) {
    return res.status(403).json({ error: "You can only change your own listings" });
  }
  await car.deleteOne();
  removeUpload(car.image);
  res.json({ message: "Deleted" });
});

export default router;
