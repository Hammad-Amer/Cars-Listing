import express from "express";
import requireLogin from "../middleware/auth.js";

const router = express.Router();

// Send messages to the AI and return its reply as text.
// Works with any OpenAI-compatible API (Groq by default, or Ollama), set in .env.
// extraBody lets a route add more options (used by the AI search in the next step).
export async function askAI(messages, extraBody = {}) {
  const response = await fetch(`${process.env.AI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL,
      messages,
      ...extraBody,
    }),
    signal: AbortSignal.timeout(15000), // give up after 15 seconds
  });

  if (!response.ok) {
    throw new Error(`AI request failed with status ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("AI returned an empty answer");
  }
  return content;
}

const DESCRIPTION_PROMPT =
  "You write short descriptions for used-car listings. " +
  "Write 2 to 3 honest, friendly sentences using ONLY the details given. " +
  "Do not invent anything: no features, condition, interior, maintenance, " +
  "reliability, history or prices that are not in the details. " +
  "It is fine to mention what the given details mean for a buyer " +
  "(for example, low mileage or an automatic gearbox for city driving). " +
  "Reply with plain text only: no title, no lists, no markdown.";

// POST /api/ai/description - write a listing description from the car's details
router.post("/description", requireLogin, async (req, res) => {
  const body = req.body ?? {};

  // "Make: Honda", "Year: 2019"... skipping anything left empty
  const labels = {
    make: "Make",
    model: "Model",
    year: "Year",
    mileage: "Mileage (km)",
    color: "Colour",
    transmission: "Transmission",
  };
  const details = Object.entries(labels)
    .filter(([name]) => body[name] !== undefined && String(body[name]).trim() !== "")
    .map(([name, label]) => `${label}: ${String(body[name]).trim().slice(0, 100)}`)
    .join("\n");

  try {
    const description = await askAI(
      [
        { role: "system", content: DESCRIPTION_PROMPT },
        { role: "user", content: details },
      ],
      { reasoning_effort: "low" }
    );
    res.json({ description });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "AI is unavailable right now" });
  }
});

// ---------- AI search ----------

const TEXT_FILTERS = ["q", "make", "color", "transmission"];
const NUMBER_FILTERS = ["minPrice", "maxPrice", "minYear", "maxYear"];

// Keep only the filters our search understands, with the right types.
// Whatever the AI sends back, only these 8 keys can come out of here.
export function cleanFilters(raw) {
  const filters = {};

  for (const name of TEXT_FILTERS) {
    if (typeof raw[name] === "string" && raw[name].trim() !== "") {
      filters[name] = raw[name].trim();
    }
  }
  for (const name of NUMBER_FILTERS) {
    // Accept 20000 or "20000"; anything else (true, [], "lots", objects) is dropped
    const isNumberLike = typeof raw[name] === "number" || (typeof raw[name] === "string" && raw[name].trim() !== "");
    if (isNumberLike && Number.isFinite(Number(raw[name]))) {
      filters[name] = Number(raw[name]);
    }
  }

  // Only the two values the database uses: "auto" → "Automatic", "manual" → "Manual"
  if (filters.transmission) {
    const lower = filters.transmission.toLowerCase();
    if (lower.startsWith("auto")) filters.transmission = "Automatic";
    else if (lower.startsWith("manual")) filters.transmission = "Manual";
    else delete filters.transmission;
  }

  return filters;
}

const SEARCH_PROMPT =
  "You turn a person's description of the car they want into search filters for a used-car site. " +
  "Fields: q = a model name (e.g. Corolla, Civic), only if one is mentioned; make = brand (e.g. Toyota); " +
  "color; transmission = Automatic or Manual; minPrice and maxPrice in US dollars; " +
  "minYear and maxYear = model year. " +
  'Numbers only for prices and years: "20k" = 20000, "under 20k" = maxPrice 20000, ' +
  '"from 2018 on" = minYear 2018, "newer than 2018" = minYear 2019. ' +
  "Only fill in fields the person actually mentioned. Use null for everything else. " +
  "There are no fields for body type, mileage or vague words like cheap or nice: skip just those words " +
  'and still fill in the rest. Example: "cheap automatic hatchback" → transmission Automatic, everything else null.';

// Each field is text/number OR null; all must be present; nothing extra allowed
const nullableText = { type: ["string", "null"] };
const nullableNumber = { type: ["number", "null"] };
const FILTER_SCHEMA = {
  type: "object",
  properties: {
    q: nullableText,
    make: nullableText,
    color: nullableText,
    transmission: nullableText,
    minPrice: nullableNumber,
    maxPrice: nullableNumber,
    minYear: nullableNumber,
    maxYear: nullableNumber,
  },
  required: [...TEXT_FILTERS, ...NUMBER_FILTERS],
  additionalProperties: false,
};

// POST /api/ai/search - turn "red Toyota under 20k" into filters
router.post("/search", async (req, res) => {
  const text = String(req.body?.text ?? "").trim().slice(0, 200);
  if (!text) {
    return res.status(400).json({ error: "Type what you're looking for" });
  }

  try {
    const answer = await askAI(
      [
        { role: "system", content: SEARCH_PROMPT },
        { role: "user", content: text },
      ],
      {
        reasoning_effort: "low",
        // Force the reply to be JSON matching our schema
        response_format: {
          type: "json_schema",
          json_schema: { name: "filters", strict: true, schema: FILTER_SCHEMA },
        },
      }
    );
    const filters = cleanFilters(JSON.parse(answer));
    res.json({ filters });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "AI is unavailable right now" });
  }
});

export default router;
