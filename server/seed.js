// Fills the database with demo data. Run with: npm run seed
// WARNING: it deletes all existing users and cars first.
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Vehicle from "./models/Vehicle.js";

await mongoose.connect(process.env.MONGODB_URI);

await Vehicle.deleteMany({});
await User.deleteMany({});

// Two demo accounts, so you can show that one user can't edit the other's cars
const password = await bcrypt.hash("demo1234", 10);
const demo = await User.create({ name: "Demo Seller", email: "demo@autolist.test", password });
const sam = await User.create({ name: "Sam Second", email: "sam@autolist.test", password });

// "photo" is a file in server/seed-images (who took each photo: seed-images/CREDITS.md)
const cars = [
  // Two red Toyotas under $20k from 2018 on, for the AI search demo
  { make: "Toyota", model: "Corolla", year: 2019, price: 16500, mileage: 48000, color: "Red", transmission: "Automatic", owner: demo._id,
    photo: "toyota-corolla-2019.jpg",
    description: "One owner with full service history. Smooth, economical and very easy to live with in city traffic." },
  { make: "Toyota", model: "Yaris", year: 2020, price: 13900, mileage: 31000, color: "Red", transmission: "Manual", owner: sam._id,
    photo: "toyota-yaris-2020.jpg",
    description: "Small, nippy and cheap to run. New tyres fitted last spring." },
  { make: "Toyota", model: "Camry", year: 2021, price: 24900, mileage: 26000, color: "Silver", transmission: "Automatic", owner: demo._id,
    photo: "toyota-camry-2021.jpg" },
  { make: "Toyota", model: "Corolla", year: 2015, price: 9800, mileage: 112000, color: "Red", transmission: "Automatic", owner: demo._id,
    photo: "toyota-corolla-2015.jpg",
    description: "Older but reliable. Regularly serviced, a few small marks on the rear bumper." },
  { make: "Honda", model: "Civic", year: 2019, price: 18500, mileage: 42000, color: "Red", transmission: "Automatic", owner: demo._id,
    photo: "honda-civic-2019.jpg",
    description: "Clean interior, 1.5L engine that is easy on fuel. Never smoked in." },
  { make: "Honda", model: "City", year: 2017, price: 11200, mileage: 76000, color: "White", transmission: "Manual", owner: demo._id,
    photo: "honda-city-2017.jpg" },
  { make: "Suzuki", model: "Swift", year: 2022, price: 14300, mileage: 15000, color: "White", transmission: "Manual", owner: sam._id,
    photo: "suzuki-swift-2022.jpg",
    description: "Nearly new and still under warranty. Great first car." },
  { make: "Kia", model: "Sportage", year: 2021, price: 24300, mileage: 22000, color: "Grey", transmission: "Automatic", owner: demo._id,
    photo: "kia-sportage-2021.jpg" },
  { make: "Hyundai", model: "Tucson", year: 2018, price: 17800, mileage: 64000, color: "White", transmission: "Automatic", owner: demo._id,
    photo: "hyundai-tucson-2018.jpg",
    description: "Spacious family SUV with a big boot and rear parking camera." },
  { make: "Volkswagen", model: "Golf", year: 2018, price: 15200, mileage: 58000, color: "Grey", transmission: "Manual", owner: sam._id,
    photo: "volkswagen-golf-2018.jpg" },
  { make: "BMW", model: "3 Series", year: 2020, price: 32500, mileage: 39000, color: "Black", transmission: "Automatic", owner: demo._id,
    photo: "bmw-3-series-2020.jpg",
    description: "Sporty and comfortable, with leather seats and full dealer service history." },
  { make: "Suzuki", model: "Alto", year: 2012, price: 6000, mileage: 135000, color: "White", transmission: "Manual", owner: demo._id,
    photo: "suzuki-alto-2012.jpg" },
];

// Copy each photo into the uploads folder, so it is served (and deleted)
// exactly like a photo a user uploaded.
const SEED_IMAGES = path.join(import.meta.dirname, "seed-images");
const UPLOAD_DIR = path.join(import.meta.dirname, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function withPhoto({ photo, ...car }) {
  const fileName = "seed-" + photo;
  fs.copyFileSync(path.join(SEED_IMAGES, photo), path.join(UPLOAD_DIR, fileName));
  return { ...car, image: "/uploads/" + fileName };
}

// Give each car a different "listed" date (today, 1 day ago, 2 days ago...)
// so sorting by newest and "Listed N days ago" look realistic.
const ONE_DAY = 24 * 60 * 60 * 1000;
await Vehicle.insertMany(
  cars.map((car, index) => ({ ...withPhoto(car), createdAt: new Date(Date.now() - index * ONE_DAY) }))
);

console.log(`Seeded 2 users and ${cars.length} cars`);
console.log("Log in with demo@autolist.test / demo1234 (or sam@autolist.test / demo1234)");

await mongoose.disconnect();
