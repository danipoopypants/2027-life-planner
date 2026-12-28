import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { prompt, subject, mode } = await req.json();
    const host = process.env.OLLAMA_BASE_URL || "https://ollama.com";
    const apiKey = process.env.OLLAMA_API_KEY;
    const model = process.env.OLLAMA_MODEL || "gpt-oss:120b";

    if (!apiKey && host.includes("ollama.com")) {
      return NextResponse.json(
        { error: "Missing OLLAMA_API_KEY in .env.local" },
        { status: 500 }
      );
    }

    const systemPrompt =
      mode === "flashcards"
        ? `You are a concise study assistant for ${subject || "General Studies"}. Generate 3 high-yield flashcards based on the user prompt. Return ONLY a valid JSON array in this exact format: [{"question":"...","answer":"..."}] with no markdown code fences.`
        : `You are Dani's friendly, sharp AI Study Tutor for ${subject || "General Studies"}. Explain clearly with bullet points, examples, and quick memory tips.`;

    const res = await fetch(`${host}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error || "Ollama request failed" },
        { status: res.status }
      );
    }

    let reply = data?.message?.content || "";
    if (mode === "flashcards") {
      reply = reply.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
    }

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error)?.message || "Ollama connection error" },
      { status: 500 }
    );
  }
}
