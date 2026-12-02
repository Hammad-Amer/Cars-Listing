// Fills the database with demo data. Run with: npm run seed
// WARNING: it deletes all existing users and cars first.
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

const cars = [
  // Two red Toyotas under $20k from 2018 on, for the AI search demo
  { make: "Toyota", model: "Corolla", year: 2019, price: 16500, mileage: 48000, color: "Red", transmission: "Automatic", owner: demo._id,
    description: "One owner with full service history. Smooth, economical and very easy to live with in city traffic." },
  { make: "Toyota", model: "Yaris", year: 2020, price: 13900, mileage: 31000, color: "Red", transmission: "Manual", owner: sam._id,
    description: "Small, nippy and cheap to run. New tyres fitted last spring." },
  { make: "Toyota", model: "Camry", year: 2021, price: 24900, mileage: 26000, color: "Silver", transmission: "Automatic", owner: demo._id },
  { make: "Toyota", model: "Corolla", year: 2015, price: 9800, mileage: 112000, color: "Red", transmission: "Automatic", owner: demo._id,
    description: "Older but reliable. Regularly serviced, a few small marks on the rear bumper." },
  { make: "Honda", model: "Civic", year: 2019, price: 18500, mileage: 42000, color: "Red", transmission: "Automatic", owner: demo._id,
    description: "Clean interior, 1.5L engine that is easy on fuel. Never smoked in." },
  { make: "Honda", model: "City", year: 2017, price: 11200, mileage: 76000, color: "White", transmission: "Manual", owner: demo._id },
  { make: "Suzuki", model: "Swift", year: 2022, price: 14300, mileage: 15000, color: "Blue", transmission: "Manual", owner: sam._id,
    description: "Nearly new and still under warranty. Great first car." },
  { make: "Kia", model: "Sportage", year: 2021, price: 24300, mileage: 22000, color: "Grey", transmission: "Automatic", owner: demo._id },
  { make: "Hyundai", model: "Tucson", year: 2018, price: 17800, mileage: 64000, color: "Black", transmission: "Automatic", owner: demo._id,
    description: "Spacious family SUV with a big boot and rear parking camera." },
  { make: "Volkswagen", model: "Golf", year: 2018, price: 15200, mileage: 58000, color: "Blue", transmission: "Manual", owner: sam._id },
  { make: "BMW", model: "3 Series", year: 2020, price: 32500, mileage: 39000, color: "Black", transmission: "Automatic", owner: demo._id,
    description: "Sporty and comfortable, with leather seats and full dealer service history." },
  { make: "Suzuki", model: "Alto", year: 2012, price: 6000, mileage: 135000, color: "White", transmission: "Manual", owner: demo._id },
];

// Give each car a different "listed" date (today, 1 day ago, 2 days ago...)
// so sorting by newest and "Listed N days ago" look realistic.
const ONE_DAY = 24 * 60 * 60 * 1000;
await Vehicle.insertMany(
  cars.map((car, index) => ({ ...car, createdAt: new Date(Date.now() - index * ONE_DAY) }))
);

console.log(`Seeded 2 users and ${cars.length} cars`);
console.log("Log in with demo@autolist.test / demo1234 (or sam@autolist.test / demo1234)");

await mongoose.disconnect();
