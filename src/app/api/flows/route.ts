import { NextResponse } from "next/server";
import { SEED_FLOWS } from "@/lib/seed";
import { validateFlow } from "@/lib/engine";
export const runtime = "nodejs";
/** GET /api/flows — the seeded circuits with graph health. */
export function GET() {
  return NextResponse.json({
    count: SEED_FLOWS.length,
    flows: SEED_FLOWS.map((f) => ({
      id: f.id, name: f.name, desc: f.desc, updated: f.updated,
      nodes: f.nodes.length, edges: f.edges.length,
      kinds: [...new Set(f.nodes.map((n) => n.kind))],
      validation: validateFlow(f),
      graph: f,
    })),
  });
}
