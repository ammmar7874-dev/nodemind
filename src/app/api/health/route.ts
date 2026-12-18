import { NextResponse } from "next/server";
export const runtime = "nodejs";
export function GET() {
  return NextResponse.json({
    ok: true, service: "nodemind",
    mode: process.env.DATABASE_URL ? "postgres" : "demo-seeded",
    model: "Pollinations keyless LLM (rate-limited) + BYOK Groq/Gemini/OpenAI/Anthropic",
    liveApis: ["api.open-meteo.com", "api.frankfurter.app", "en.wikipedia.org", "text.pollinations.ai"],
    time: new Date().toISOString(),
  });
}
