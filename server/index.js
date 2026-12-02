import express from "express";
import mongoose from "mongoose";
import vehicleRoutes from "./routes/vehicles.js";
import authRoutes from "./routes/auth.js";

const app = express();

// Read JSON request bodies into req.body
app.use(express.json());

// API routes
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/auth", authRoutes);

// Error handler: Express 5 sends any error thrown in a route here.
// We turn known errors into clear messages, and hide everything else.
app.use((err, req, res, next) => {
  if (err.name === "CastError") {
    return res.status(404).json({ error: "Car not found" });
  }
  if (err.name === "ValidationError") {
    const first = Object.values(err.errors)[0];
    // "abc" typed into a number field gives a CastError inside the ValidationError
    const message = first.name === "CastError" ? `${first.path} must be a number` : first.message;
    return res.status(400).json({ error: message });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

// Connect to the database first, then start listening for requests
const PORT = process.env.PORT || 5000;
await mongoose.connect(process.env.MONGODB_URI);
console.log("Connected to MongoDB");
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
