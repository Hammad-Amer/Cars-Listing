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

export default router;
