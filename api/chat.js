// Vercel serverless endpoint for ASKSPACE Assistant.
// Required Vercel environment variable: GEMINI_API_KEY
// Supabase access tokens are verified before any Gemini request is made.

const SUPABASE_URL = "https://fqhmiffjtljntqxvkxuz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo";
const ALLOWED_ORIGIN = "https://askspace-blond.vercel.app";
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const origin = req.headers.origin;
  if (origin && origin !== ALLOWED_ORIGIN) {
    return res.status(403).json({ error: "Request origin not allowed." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "The AI service is not configured yet." });
  }

  try {
    const { accessToken, messages } = req.body || {};
    if (typeof accessToken !== "string" || accessToken.length < 20) {
      return res.status(401).json({ error: "Please log in to ASKSPACE first." });
    }

    // Verify the Supabase session with the Auth user endpoint.
    const verifyResponse = await fetch(SUPABASE_URL + "/auth/v1/user", {
      method: "GET",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + accessToken
      }
    });

    if (!verifyResponse.ok) {
      return res.status(401).json({ error: "Your session could not be verified. Please log in again." });
    }

    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
      return res.status(400).json({ error: "Send between 1 and 12 recent messages." });
    }

    const contents = [];
    for (const message of messages) {
      if (!message || !["user", "model"].includes(message.role) ||
          typeof message.text !== "string" || !message.text.trim() ||
          message.text.length > 2500) {
        return res.status(400).json({ error: "One of the messages is invalid or too long." });
      }
      contents.push({
        role: message.role,
        parts: [{ text: message.text.trim() }]
      });
    }

    let result = null;
    let lastProviderError = null;

    // Try the lightweight model first, then a current Flash fallback.
    // Retry temporary capacity/rate-limit errors before switching models.
    for (const model of MODELS) {
      let modelWorked = false;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
              },
              body: JSON.stringify({
                systemInstruction: {
                  parts: [{
                    text: "You are ASKSPACE Assistant, a helpful and age-appropriate learning companion for a public community that may include users under 18. Be respectful, clear, and encouraging. Use simple explanations when helpful. Do not request personal contact details, precise location, passwords, or other sensitive information. Do not provide sexual content, instructions for dangerous activities, self-harm details, or help breaking laws. For urgent safety concerns, encourage the user to contact a trusted adult or local emergency support. Be honest when you are unsure. Keep answers focused and useful."
                  }]
                },
                contents,
                generationConfig: {
                  temperature: 0.7,
                  maxOutputTokens: 700
                }
              })
            }
          );

          const payload = await response.json().catch(() => ({}));
          if (response.ok) {
            result = payload;
            modelWorked = true;
            break;
          }

          const status = payload?.error?.status || response.status;
          lastProviderError = status;
          console.error("Gemini model request failed:", model, status);

          // A missing/inaccessible model should immediately try the fallback.
          if (response.status === 404 || status === "NOT_FOUND") break;

          // Retry temporary rate-limit/capacity/server errors once.
          if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 1) break;
          await new Promise(resolve => setTimeout(resolve, 700 * (attempt + 1)));
        } catch (error) {
          lastProviderError = error?.message || "NETWORK_ERROR";
          console.error("Gemini request failed:", model, lastProviderError);
          if (attempt === 1) break;
          await new Promise(resolve => setTimeout(resolve, 700 * (attempt + 1)));
        }
      }
      if (modelWorked) break;
    }

    if (!result) {
      console.error("All ASKSPACE Gemini models failed:", lastProviderError || "UNKNOWN");
      return res.status(502).json({ error: "ASKSPACE AI is temporarily busy. Please try again in a moment." });
    }

    const answer = result?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return res.status(502).json({ error: "The AI did not return a text response. Please try again." });
    }

    return res.status(200).json({ answer });
  } catch (error) {
    console.error("ASKSPACE assistant error:", error?.message || "Unknown error");
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}
