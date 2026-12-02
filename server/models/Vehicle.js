import mongoose from "mongoose";

const nextYear = new Date().getFullYear() + 1;

const vehicleSchema = new mongoose.Schema(
  {
    make: { type: String, required: [true, "Make is required"], trim: true },
    model: { type: String, required: [true, "Model is required"], trim: true },
    year: {
      type: Number,
      required: [true, "Year is required"],
      min: [1950, "Year must be 1950 or later"],
      max: [nextYear, `Year can't be later than ${nextYear}`],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price can't be negative"],
    },
    mileage: { type: Number, min: [0, "Mileage can't be negative"], default: 0 },
    color: { type: String, trim: true },
    transmission: {
      type: String,
      enum: { values: ["Automatic", "Manual"], message: "Transmission must be Automatic or Manual" },
    },
    description: { type: String, trim: true },
    image: { type: String, default: "" },
    // Who listed this car. Set by the server from the login token, never from the form.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const Vehicle = mongoose.model("Vehicle", vehicleSchema);

export default Vehicle;
