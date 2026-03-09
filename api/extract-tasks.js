export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { clientName, transcript } = req.body;

  if (!transcript || !clientName) {
    return res.status(400).json({ error: "Missing clientName or transcript" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "API key not configured" });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: `You are a monday.com workflow assistant for Shah, an API developer at CarbonWeb. Extract actionable tasks from a Zoom call transcript. Return ONLY a valid JSON array — no markdown, no backticks, no preamble. Each item: { "title": string, "hours": number, "status": "To Do"|"In Progress"|"Done", "notes": string }. Hours = realistic estimates 0.25–4. Return [] if nothing found.`,
        messages: [
          {
            role: "user",
            content: `Client: ${clientName}\n\nTranscript:\n${transcript}\n\nJSON array only.`,
          },
        ],
      }),
    });

    const data = await response.json();
    const raw = data.content?.find((b) => b.type === "text")?.text || "[]";
    const tasks = JSON.parse(raw.replace(/```json|```/g, "").trim());

    return res.status(200).json({ tasks });
  } catch (err) {
    console.error("Anthropic API error:", err);
    return res.status(500).json({ error: "Failed to extract tasks", tasks: [] });
  }
}
