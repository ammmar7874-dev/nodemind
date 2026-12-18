import { NextResponse } from "next/server";
import { SEED_FLOWS, POLICY_CORPUS, WEB_INDEX } from "@/lib/seed";
import { NODE_SPECS } from "@/lib/types";
export const runtime = "nodejs";
/** GET /api/stats — catalogue + corpus sizes for the signal bench. */
export function GET() {
  return NextResponse.json({
    nodeKinds: NODE_SPECS.length,
    catalogue: NODE_SPECS.map((s) => ({ code: s.code, kind: s.kind, label: s.label, ports: s.ports })),
    seededFlows: SEED_FLOWS.length,
    seededNodes: SEED_FLOWS.reduce((a, f) => a + f.nodes.length, 0),
    seededEdges: SEED_FLOWS.reduce((a, f) => a + f.edges.length, 0),
    policyCorpusDocs: POLICY_CORPUS.length,
    webIndexDocs: WEB_INDEX.length,
    providers: ["pollinations (keyless, free)", "demo-local (offline)", "groq", "gemini", "openai", "anthropic"],
    liveApis: ["open-meteo weather", "frankfurter.app currency", "wikipedia", "pollinations llm"],
  });
}
