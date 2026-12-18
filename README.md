<p align="center"><img src="https://nodemind-rho.vercel.app/logo.png" width="120" alt="NodeMind logo" /></p>

<p align="center"><a href="https://nodemind-rho.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel" alt="Live demo" /></a> <img src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js" /> <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /> <img src="https://img.shields.io/badge/Python-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" /></p>

# NodeMind — visual AI workflow builder

**Live demo:** https://nodemind-rho.vercel.app  
**Demo login:** `demo@nodemind.app` / `demo1234` (prefilled on the login page; demo data only)

**Wire live signals. Run the circuit.** A dark signal-lab canvas for LLM pipelines:
drag nodes onto the bench, wire port to port, execute the graph with live per-node
output — including real free APIs — then export working LangGraph Python generated
from your actual graph. Generated logo: `public/logo.png` (mint node-graph mark).

> **Attribution / originality:** NodeMind is 100% original code, written from scratch.
> It is *pattern-inspired* by the visual AI-workflow-builder category — notably
> [Langflow](https://github.com/langflow-ai/langflow) (MIT) — in the same way a new
> drawing board is inspired by earlier drawing boards. No Langflow code, assets or
> UI were copied; the canvas, execution engine, TF-IDF ranker and code generator
> here are hand-rolled (no react-flow).

## Demo login

`demo@nodemind.app` / `demo1234` — free, instant, no card, no API key.

## What's inside

**Canvas editor** (hand-rolled, SVG bezier edges + pointer events)
- 12 node types: Input, Prompt Template, LLM, Retriever/RAG, Web Search, Calculator,
  Code/Transform, Condition (T/F branch ports), Output, plus three LIVE nodes —
  Weather (Open-Meteo), Currency (frankfurter.app), Wikipedia — all free, no key
- Drag nodes (grid snap), pan, scroll-zoom to cursor, fit-view, minimap
- Drag port → port to wire; click a wire to delete it; Del removes selection
- Inspector edits every config: prompt `{variables}`, model, temperature slider,
  top-k, expressions, regex tests…
- Flow list with create / rename / duplicate / delete, autosave to localStorage

**Real execution engine** (zero paid keys)
- Topological execution; cycle detection + unconnected-input warnings before run
- Nodes light up in order with live output, ms timing and token estimates;
  untaken branches report "skipped", errors land on the node that failed
- Prompt templates really substitute `{input}` and `{node_title}` variables
- Calculator is a safe recursive-descent evaluator (`x * 0.17`, `round(x/212, 1)`, `sqrt(x)`…)
- Transform does real text ops: extract emails/numbers, word count, JSON pick, case, trim
- Condition branches on contains / regex / greater-than
- Retriever + Web Search rank seeded corpora with genuine TF-IDF cosine similarity,
  scores shown (12 Halden Supply policy docs; 10 dated demo-index articles)
- **Live free APIs, honestly labelled:** Weather → api.open-meteo.com, Currency →
  api.frankfurter.app (ECB rates; PKR/AED honestly absent), Wikipedia → en.wikipedia.org,
  LLM → Pollinations keyless API (rate-limited). Every live output stamps source +
  fetch time; failures show the real error, and the LLM fallback is labelled "demo".
  Seeded "Live signal brief" flow runs weather + currency + Wikipedia + LLM in parallel.
- LLM node engines: `pollinations-free` (default, real), `demo-local` (offline composer:
  classification, JSON extraction, briefs, streaming), `byok-key` — paste a free
  Groq/Gemini key (or OpenAI/Anthropic) in
  Settings and LLM nodes call the live model. Key stays in your browser.

**Export**
- Flow JSON download + import
- **Export Python** generates LangGraph code from the actual graph: typed `State`,
  one function per node, `add_conditional_edges` for conditions, prompt variables
  preserved, calculator expressions compiled. Preview, copy, or download the `.py`.

**Seeded sheets**
1. *Support ticket triage* — retriever + classifier + urgent branch + reply drafter
2. *Research brief generator* — web search → sourced brief → word count → reading time
3. *Invoice data extractor* — JSON extraction → subtotal pick → 17% GST cross-check

Plus: Cmd+K command palette, toasts with undo, settings, mobile layout
(inspector becomes a bottom panel, canvas pans by touch).

## Stack

- **Next.js 15 + TypeScript + React 19**, minimal deps (next/react only),
  `globals.css` design system, `next/font/google` (Space Grotesk, IBM Plex Mono, Caveat)
- **API routes:** `/api/health`, `/api/flows`, `/api/stats`
- **PostgreSQL:** `db/schema.sql` (users, flows, nodes, edges, runs, run_steps,
  corpus_docs) + `db/seed.sql` — ready for Neon/Supabase free tier
- **Python service:** `services/api/` — FastAPI mirror of the engine
  (`/health`, `/flows`, `/validate`, `/codegen`, `/retrieve`) with the same
  LangGraph code generator; `py_compile`-verified. The web demo doesn't depend on it.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000  →  /login  →  demo@nodemind.app / demo1234
npm run build      # production build
```

Python service (optional):

```bash
cd services/api && pip install -r requirements.txt
uvicorn main:app --reload --port 8077
```

## Design

"Blueprint / circuit drafting table": warm drafting-paper cream, blueprint-blue ink,
red-pencil accents and handwritten margin notes, grid-paper background, dimension
lines, spec-sheet tables and a title-block footer. Space Grotesk + IBM Plex Mono.
Animation on every action (packet-travelling hero canvas, node pulse while running,
dashed active wires), `prefers-reduced-motion` respected, mobile-first layout safety
(scoped image sizes, `min-width: 0`, nothing clipped at 390px).

## Honest scope

Demo mode is seeded and local (localStorage) with zero paid keys — that's deliberate,
so the whole product runs free. Production mode wires the same graph model to
PostgreSQL (`db/schema.sql`) and a vector store in place of TF-IDF; the exported
Python marks those hooks clearly. LLM answers in demo mode come from a small
deterministic composer, not a hosted model — add a free key for live models.

## Architecture

- Next.js 15 (App Router) + TypeScript + React 19, hand-written CSS design system (no UI kit).
- Seeded demo state in the browser (`localStorage`) so the live demo runs with zero keys and zero cost; numbers on screen are computed from that data.
- Node.js API routes under the app's `api/` folder mirror the domain for health/stats/data checks.
- `db/schema.sql` (+ seed where present) is the PostgreSQL schema for a production deployment on a free tier such as Neon or Supabase.
- `services/api/` — optional Python FastAPI service (see below); the web demo does not depend on it.

## License

MIT © 2026 Muhammad Ammar Amjad. See [LICENSE](LICENSE).

Pattern inspiration: Langflow (MIT). Original code; no source copied.
