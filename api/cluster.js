// Serverless proxy — runs on Vercel. The API key lives ONLY here (server-side
// environment variable), never in the browser. The front-end calls /api/cluster.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server is not configured (missing API key)." });
  }

  const keywords = Array.isArray(req.body?.keywords) ? req.body.keywords : [];
  if (keywords.length < 2) {
    return res.status(400).json({ error: "Send at least 2 keywords." });
  }
  // Guardrail so a public app can't be abused for huge requests.
  if (keywords.length > 150) {
    return res.status(400).json({ error: "Too many keywords (max 150)." });
  }

  const prompt = `Ти си SEO стратег. Групирай следните ключови думи по семантична близост и search intent.
Ключови думи:
${keywords.join("\n")}

Върни САМО валиден JSON масив, без markdown, без обяснения. Всеки елемент:
{
  "topic": "кратко име на топика на български",
  "intent": "informational | transactional | commercial | navigational",
  "pillar_page": "предложено заглавие на pillar страница",
  "keywords": ["дума1", "дума2"]
}
Всяка входна ключова дума трябва да е точно в един клъстер.`;

  try {
    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-5",
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!anthropicRes.ok) {
      const detail = await anthropicRes.text();
      return res.status(502).json({ error: "Upstream API error", detail });
    }

    const data = await anthropicRes.json();
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .replace(/```json|```/g, "")
      .trim();

    let clusters;
    try {
      clusters = JSON.parse(text);
    } catch {
      return res.status(502).json({ error: "Could not parse model output." });
    }
    if (!Array.isArray(clusters) || clusters.length === 0) {
      return res.status(502).json({ error: "Empty result." });
    }

    return res.status(200).json({ clusters });
  } catch (e) {
    return res.status(500).json({ error: "Request failed.", detail: String(e) });
  }
}
