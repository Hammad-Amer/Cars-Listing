# AutoList: a mini AI vehicle listing platform

AutoList is a small used-car marketplace. Sellers can list, edit and delete their cars with a photo. Buyers can browse, filter and sort, or just describe the car they want in plain English.
There are two AI features: a **plain-English search** that fills in the filters for you, and a **description writer** that drafts the listing text from the car's details.

![AI search: "red toyota under 20k from 2018 on" fills the filters and finds 2 cars](screenshots/1-ai-search.png)

## Features

- **Listings:** add, edit, delete and view cars (make, model, year, price, mileage, colour, transmission, description, photo).
- **Search, filter and sort:** keyword search, plus filters for make, colour, transmission, price range and year range. Sort by newest, price, model year or mileage.
- **Photo upload:** click or drag-and-drop, with an instant preview. JPG/PNG/WebP up to 5 MB. Old photos are deleted when they're replaced or the car is deleted.
- **AI search:** type *"red Toyota under 20k from 2018 on"*. The AI turns it into filters, which appear in the normal filter row so you can see and adjust what it understood. If the AI is unavailable, it falls back to a keyword search and tells you.
- **AI description writer:** "✨ Write it for me" on the sell form drafts 2–3 honest sentences from the details you entered. You can edit the draft before saving.
- **Accounts:** sign up and log in (bcrypt-hashed passwords, JWT). Only logged-in users can sell, and only the owner can edit or delete a listing (enforced on the server). The **My listings** page shows your own cars.
- **Contact the seller:** buyers who are logged in get an "Email the seller" button on the car page, which opens their email app already addressed to the seller. AutoList is a listing site, so the buyer and seller arrange the viewing and payment between them. Seller emails are never in the public API, only in a logged-in route.
- Works on phones; visible keyboard focus; friendly empty, loading and error states.

| Car page (owner view) | Sell form with an AI-written draft |
|---|---|
| ![Car detail page](screenshots/2-car-detail.png) | ![Sell form with AI description](screenshots/3-sell-with-ai.png) |

## Tech stack

- **Frontend:** React 19 + Vite, React Router, plain CSS (no UI library)
- **Backend:** Node.js 24 + Express 5, Mongoose 8, multer (uploads), bcryptjs + jsonwebtoken (login)
- **Database:** MongoDB Atlas (free tier)
- **AI:** Groq's free API running the open-weights model `openai/gpt-oss-20b`, called through the standard OpenAI-compatible `/chat/completions` endpoint with plain `fetch` (no SDK). It can switch to a local Ollama model by changing `.env` only.

## Run it locally

**You need:** Node.js 24+ · a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster · a free [Groq API key](https://console.groq.com/keys)

```bash
git clone https://github.com/Hammad-Amer/Cars-Listing.git
cd Cars-Listing

# 1. Backend settings
cp server/.env.example server/.env
#    then edit server/.env: MONGODB_URI, JWT_SECRET, AI_API_KEY

# 2. Install
cd server && npm install
cd ../client && npm install

# 3. Demo data (2 users, 12 cars with photos) - this wipes the cars and users collections
cd ../server && npm run seed

# 4. Start both (two terminals)
cd server && npm run dev      # API on http://localhost:5000
cd client && npm run dev      # app on http://localhost:5173
```

Open **http://localhost:5173**. Vite forwards `/api` and `/uploads` to the API, so no CORS setup is needed.

> In Atlas, under **Network Access**, allow your current IP address, or the connection will fail.

### Demo logins

| Email | Password | Owns |
|---|---|---|
| `demo@autolist.test` | `demo1234` | 9 cars |
| `sam@autolist.test` | `demo1234` | 3 cars (Yaris, Swift, Golf) |

Log in as Demo and open Sam's Yaris to see that you can't edit someone else's car.

## How the AI works

Both features go through the server (`server/routes/ai.js`), so **the API key never reaches the browser**. A single `askAI(messages, extraBody)` helper does the HTTP call, with a 15-second timeout.

**AI search** (`POST /api/ai/search`, public)
1. The sentence (capped at 200 characters) is sent with a prompt that explains our 8 filters (`q, make, color, transmission, minPrice, maxPrice, minYear, maxYear`) and conversions like "20k" → 20000.
2. `response_format` uses a **strict JSON schema**, so the model must reply with exactly those 8 keys, each a string/number or `null`.
3. `cleanFilters()` then keeps only those keys with the right types, and normalises transmission to `Automatic`/`Manual`. It never trusts the AI's output.
4. The browser puts the filters into the visible filter row, which runs the normal search (`GET /api/vehicles?...`).
5. If anything fails, the browser searches the sentence as a keyword and shows *"AI search is unavailable, showing keyword matches instead"*.

**Description writer** (`POST /api/ai/description`, login required)
Only the filled-in details are sent, each capped at 100 characters. The prompt asks for 2–3 honest sentences, and explicitly says not to invent condition, history, features or prices. The result is a draft in an editable textarea. If the AI fails, the seller sees a message and the form keeps working.

**Switch to a free local model (Ollama)** by changing two lines in `server/.env`:

```env
AI_BASE_URL=http://localhost:11434/v1
AI_MODEL=llama3.1:8b
```

## API

| Method | Path | Login | What it does |
|---|---|---|---|
| POST | `/api/auth/register` | - | Create an account → `{ token, user }` |
| POST | `/api/auth/login` | - | Log in → `{ token, user }` |
| GET | `/api/vehicles` | - | All cars. Optional query: `q, make, color, transmission, minPrice, maxPrice, minYear, maxYear, sort` (`newest`, `price_asc`, `price_desc`, `year_desc`, `mileage_asc`) |
| GET | `/api/vehicles/mine` | ✔ | The logged-in user's cars |
| GET | `/api/vehicles/:id` | - | One car, with the seller's name |
| GET | `/api/vehicles/:id/contact` | ✔ | The seller's name and email |
| POST | `/api/vehicles` | ✔ | Create (JSON or multipart with an `image` file) |
| PUT | `/api/vehicles/:id` | ✔ owner | Update; a new `image` replaces the old file |
| DELETE | `/api/vehicles/:id` | ✔ owner | Delete the car and its photo |
| POST | `/api/ai/description` | ✔ | `{ make, model, year, ... }` → `{ description }` |
| POST | `/api/ai/search` | - | `{ text }` → `{ filters }` |

Errors are always `{ "error": "message" }`: 400 bad input, 401 not logged in, 403 not your listing, 404 not found, 502 AI unavailable.

## Project layout

```
server/
  index.js              Express app: JSON, /uploads, routes, error handler, DB connect
  seed.js               Demo users and cars (copies each photo into uploads/)
  seed-images/          Demo car photos from Wikimedia Commons (credits in CREDITS.md)
  models/               Vehicle.js, User.js (Mongoose schemas + validation messages)
  middleware/auth.js    requireLogin: checks the JWT, sets req.userId
  routes/vehicles.js    CRUD, search/filter/sort (buildQuery), photo upload (multer)
  routes/auth.js        register / login
  routes/ai.js          askAI, AI description, AI search (cleanFilters)
client/src/
  api.js                apiFetch (adds the token, handles errors) + login helpers
  App.jsx               Routes
  components/           Header, CarCard, CarPhoto (price sticker), FilterBar
  pages/                Listings, CarDetail, Sell (also Edit), MyListings, Login, Register
  index.css             The whole look: black and white with a yellow price sticker
```

## Decisions and trade-offs

- **The AI fills in filters; it never writes database queries.** Letting a model write MongoDB queries risks operators like `$where`, prompt injection and invisible behaviour. Instead it returns at most 8 plain values, which are re-checked by `cleanFilters` and then by `buildQuery` (whitelisted keys, strings only, regex characters escaped). The user also sees and can fix what the AI understood.
- **A keyword fallback instead of failing.** Search keeps working when the AI is down, rate-limited or misconfigured.
- **Groq + an OpenAI-compatible API.** It's free and fast, and there's no vendor SDK: any compatible provider (Ollama, OpenAI, OpenRouter...) is a `.env` change.
- **JWT in `localStorage`.** It's simple and works well with a separate API. The trade-off is that a cross-site-scripting bug could read the token. React escapes output and the app never renders raw HTML, which lowers that risk. For production I'd use an httpOnly cookie.
- **Photos on local disk** (`server/uploads`, gitignored). They're easy to run and explain. On a host with a temporary disk, I'd move them to S3/Cloudinary; the database only stores the address, so nothing else would change.
- **Ownership is checked on the server.** Hiding Edit/Delete buttons is only for convenience; the API returns 403 for anyone but the owner.
- **Whitelisted fields** (`pickVehicleFields`), so a request can't set `owner` or `image` directly.
- **Kept small on purpose:** no Redux, no UI kit, no ORM layer beyond Mongoose. Express 5 forwards async errors to one error handler, so routes don't need try/catch.

### What I'd add next

Pagination, several photos per car, an automated test suite (I used scripted curl checks and browser checks while building), rate limiting on the AI routes, and debouncing the filter inputs.
