import type { Flow } from "./types";

export interface CorpusDoc { id: string; title: string; body: string; source: string; date?: string }

/** Seeded RAG corpus — Halden Supply Co. support policies (fictional, written for this demo). */
export const POLICY_CORPUS: CorpusDoc[] = [
  { id: "p01", title: "Returns window — 45 days, no questions", source: "halden-policies/returns", body: "Customers may return any unused item within 45 days of delivery for a full refund to the original payment method. Opened consumables are refunded as store credit. Return shipping is prepaid for orders over $60; below that a $6.50 label fee is deducted. Refunds land 3–5 business days after the parcel is scanned at our Reno depot." },
  { id: "p02", title: "Damaged or defective on arrival", source: "halden-policies/damage", body: "If an item arrives damaged, cracked or not working, we ship a replacement the same business day and email a prepaid return label — no need to return the damaged unit first. Photo evidence speeds this up but is not required for orders under $120. Report damage within 14 days of delivery." },
  { id: "p03", title: "Shipping SLAs and late parcels", source: "halden-policies/shipping", body: "Standard shipping is 3–5 business days, express is 1–2. A parcel is officially late after 7 business days (standard) or 3 (express). Late parcels qualify for a shipping-fee refund and a $10 credit. Lost parcels — no scan for 10 days — are reshipped free or refunded in full, customer's choice." },
  { id: "p04", title: "Warranty — two years on tools", source: "halden-policies/warranty", body: "All Halden hand tools carry a two-year warranty against manufacturing defects, including handles, hinges and calibration drift beyond 0.4%. Warranty claims need the order number and a short description; we repair, replace or refund at our discretion. Accidental damage is covered once per customer under the goodwill programme." },
  { id: "p05", title: "Billing disputes and double charges", source: "halden-policies/billing", body: "Duplicate charges are reversed within 48 hours once confirmed — the customer never needs to open a bank dispute. For unrecognised charges, check whether a household member ordered under a different email before treating it as fraud. Chargebacks pause the account until resolved; contact billing@haldensupply.example first." },
  { id: "p06", title: "Password reset and locked accounts", source: "halden-policies/accounts", body: "Reset links expire after 30 minutes and can be re-sent three times per hour. Accounts lock after five failed attempts for 15 minutes. Support cannot see or set passwords; identity is verified by order number plus postcode for account changes such as email updates." },
  { id: "p07", title: "Address changes after dispatch", source: "halden-policies/address", body: "Before dispatch, addresses can be changed free in account settings. After dispatch we can attempt a carrier intercept for $9, success not guaranteed. Parcels delivered to an old address because of a customer typo are reshipped at 50% of item cost as goodwill." },
  { id: "p08", title: "Bulk and trade discounts", source: "halden-policies/trade", body: "Trade accounts get 12% off list, rising to 18% above $4,000 quarterly spend. Bulk orders of 25+ units of one SKU qualify for a quoted price within one business day. Trade invoices are net-30; late payment pauses the discount tier, not the account." },
  { id: "p09", title: "Escalation — when to page a human lead", source: "halden-policies/escalation", body: "Page the duty lead immediately for: safety hazards (burning smell, swelling batteries), legal threats, press enquiries, or any customer mentioning a regulator. Urgent tickets get a first human reply within 30 minutes during coverage hours 06:00–22:00 PT. Everything else is answered within one business day." },
  { id: "p10", title: "Gift cards and store credit", source: "halden-policies/credit", body: "Gift cards never expire and can be split across orders. Store credit from returns expires after 24 months. Lost gift card codes can be reissued to the purchaser's email after identity verification. Gift cards cannot buy other gift cards." },
  { id: "p11", title: "International orders, duties and VAT", source: "halden-policies/international", body: "We ship to 31 countries. Duties and VAT are calculated at checkout for EU, UK, CA and AU; elsewhere the customer pays on delivery. International returns are accepted within 45 days but return postage is the customer's unless the item was damaged or wrong." },
  { id: "p12", title: "Wrong item sent — pick errors", source: "halden-policies/pick-errors", body: "If we sent the wrong item, the correct one ships express free and the wrong item is collected with a prepaid label — or kept free if it costs under $25 to return. Pick errors are logged against the depot shift, never against the customer." },
];

/** Seeded demo web index for the Web Search node (dated, sourced, fictionalised summaries). */
export const WEB_INDEX: CorpusDoc[] = [
  { id: "w01", title: "Solid-state batteries reach pilot lines in three countries", source: "batteryreview.example", date: "2026-11-28", body: "Pilot production of sulfide solid-state cells began this quarter at plants in Japan, South Korea and Germany. Early yields hover near 71%, with energy density around 412 Wh/kg in lab-verified samples. Automakers caution that cost per kWh remains roughly 2.3× lithium-ion, pushing mass-market vehicles to 2028 at the earliest." },
  { id: "w02", title: "Lahore's orange line carries 212,000 riders a day, audit finds", source: "citytransit.example", date: "2026-10-14", body: "An independent audit puts daily ridership on Lahore's metro at about 212,000, up 18% year on year. Peak headways of 4.5 minutes still leave platforms crowded at Anarkali and Chauburji. The report recommends 27 additional trainsets and fare integration with feeder buses before 2027." },
  { id: "w03", title: "Retrieval-augmented generation, two years on: what actually stuck", source: "mlsystems.example", date: "2026-09-03", body: "Surveying 340 production RAG systems, researchers found hybrid search (BM25 plus embeddings) in 68% of deployments and rerankers in 41%. Chunk sizes settled near 512 tokens. The biggest failure mode was not retrieval quality but stale indexes — 29% of wrong answers traced to documents older than the policy they contradicted." },
  { id: "w04", title: "Small language models close the gap on tool use", source: "agentbench.example", date: "2026-11-02", body: "On a 1,900-task tool-use benchmark, fine-tuned 8B models reached 83% of frontier-model success at one-ninth the inference cost. The remaining gap concentrates in multi-step error recovery: small models retry the same failing call 3.1 times on average before changing strategy." },
  { id: "w05", title: "Karachi's desalination pilot produces water at $0.61 per cubic metre", source: "watertech.example", date: "2026-08-19", body: "A 12,000 m³/day reverse-osmosis pilot outside Karachi reported levelised costs of $0.61/m³ using off-peak solar and energy-recovery turbines. Brine discharge remains the open question; the environmental review is due in March 2027." },
  { id: "w06", title: "The quiet return of the personal website", source: "webculture.example", date: "2026-07-30", body: "Domain registrations for personal sites rose 14% this year, the fastest since 2011. Surveyed owners cite algorithmic feeds and a desire for a permanent address. Static-site generators and RSS readers both report double-digit growth, led by writers under 30." },
  { id: "w07", title: "Heat pumps outsell gas boilers in northern Europe for third year", source: "energyledger.example", date: "2026-11-21", body: "Heat-pump installations reached 1.9 million units across northern Europe, outselling gas boilers by 1.4 to 1. Average seasonal COP in monitored homes was 3.2. Installers remain the bottleneck: certified crews grew only 6% against 23% demand growth." },
  { id: "w08", title: "Open-weight models and the new economics of fine-tuning", source: "mlsystems.example", date: "2026-10-27", body: "LoRA fine-tunes of open-weight 7–14B models now cost under $40 on rented GPUs for typical support-ticket workloads. Teams report the hard part shifting from training to evaluation: 61% of surveyed projects lacked a held-out test set when they shipped." },
  { id: "w09", title: "Freight rail through the Khyber corridor: feasibility study lands", source: "tradewire.example", date: "2026-06-11", body: "The long-discussed Peshawar–Kabul rail link would cut freight time from 3 days by road to 11 hours, the study estimates, at a build cost near $4.8bn. Gauge conversion at the border remains the thorniest engineering and political question." },
  { id: "w10", title: "Type designers are drawing for variable fonts first", source: "typereview.example", date: "2026-09-25", body: "A survey of 212 independent type foundries found 74% now design the variable-font axes before static weights. Optical-size axes saw the fastest adoption, appearing in 58% of new releases, as browsers finally render them reliably." },
];

const n = (id: string, kind: Flow["nodes"][number]["kind"], title: string, x: number, y: number, config: Record<string, string | number>) =>
  ({ id, kind, title, x, y, config });
const e = (id: string, from: string, to: string, fromPort = "out") => ({ id, from, to, fromPort });

export const SEED_FLOWS: Flow[] = [
  {
    id: "flow_live",
    name: "Live signal brief",
    desc: "Three free live APIs in parallel — Open-Meteo weather, frankfurter.app currency, Wikipedia — fused by a real keyless LLM. Press Run: every number is fetched fresh, nothing is seeded.",
    updated: "2026-12-18",
    sampleInput: "Lahore — convert 250 for the trip and brief me on the city",
    nodes: [
      n("l_in", "input", "Brief request", 40, 230, { variable: "request", placeholder: "City + amount + topic, e.g. Lahore — convert 250…" }),
      n("l_wx", "weather", "Lahore weather", 330, 60, { place: "Lahore, PK", latitude: 31.55, longitude: 74.34 }),
      n("l_fx", "currency", "USD to EUR", 330, 240, { amount: 250, from: "USD", to: "EUR" }),
      n("l_wiki", "wikipedia", "City dossier", 330, 420, { topic: "Lahore", sentences: 3 }),
      n("l_prompt", "prompt", "Fuse prompt", 640, 230, {
        template:
          "Write a tight 5-line signal brief for a traveller, using ONLY the live data below. Quote the temperature, the converted amount and one fact about the city. No invented numbers.\n\nWEATHER:\n{lahore_weather}\n\nMONEY:\n{usd_to_eur}\n\nCITY:\n{city_dossier}",
      }),
      n("l_llm", "llm", "Brief writer", 940, 230, { engine: "pollinations-free", model: "llama-3.3-70b-versatile", temperature: 0.4, maxTokens: 420, system: "You write tight, factual briefs. Quote numbers exactly as given." }),
      n("l_out", "output", "Signal brief", 1240, 230, { format: "markdown" }),
    ],
    edges: [
      e("le1", "l_in", "l_wx"), e("le2", "l_in", "l_fx"), e("le3", "l_in", "l_wiki"),
      e("le4", "l_wx", "l_prompt"), e("le5", "l_fx", "l_prompt"), e("le6", "l_wiki", "l_prompt"),
      e("le7", "l_prompt", "l_llm"), e("le8", "l_llm", "l_out"),
    ],
  },
  {
    id: "flow_triage",
    name: "Support ticket triage",
    desc: "Reads a ticket, pulls the matching Halden policy, classifies urgency, and drafts the reply — escalations skip the draft queue.",
    updated: "2026-12-15",
    sampleInput:
      "Subject: Drill arrived cracked, need it Friday\n\nHi, my Halden cordless drill (order HS-88412) arrived this morning with a cracked housing and it smells faintly of burning when I squeeze the trigger. I need a working one by Friday for a job. Please help urgently — also can you email the return label to workshop@fernandezbuilds.example?",
    nodes: [
      n("t_in", "input", "Ticket in", 40, 190, { variable: "ticket", placeholder: "Paste the customer ticket…" }),
      n("t_ret", "retriever", "Policy lookup", 320, 90, { topK: 3, corpus: "halden-policies" }),
      n("t_prompt", "prompt", "Classify prompt", 320, 320, {
        template:
          "You are triaging a support ticket for Halden Supply Co.\n\nRelevant policy passages:\n{policy_lookup}\n\nTicket:\n{ticket_in}\n\nClassify the ticket. Reply with exactly:\nCategory: <damage|returns|billing|shipping|account|other>\nPriority: <urgent|normal>\nPolicy cited: <title>\nReason: <one sentence>",
      }),
      n("t_llm", "llm", "Classifier", 620, 210, { engine: "demo-local", model: "llama-3.1-8b-instant", temperature: 0.1, maxTokens: 220, system: "You classify support tickets. Follow the output format exactly." }),
      n("t_cond", "condition", "Urgent?", 900, 210, { mode: "contains", test: "Priority: urgent" }),
      n("t_esc", "output", "Escalation queue", 1180, 90, { format: "text" }),
      n("t_reply_p", "prompt", "Reply draft prompt", 1180, 330, {
        template:
          "Draft a warm, specific support reply (under 130 words) based on this triage result:\n\n{classifier}\n\nOriginal ticket:\n{ticket_in}\n\nSign off as “— Halden Support”.",
      }),
      n("t_reply", "llm", "Reply writer", 1460, 330, { engine: "pollinations-free", model: "llama-3.3-70b-versatile", temperature: 0.55, maxTokens: 340, system: "You write concise, human support replies." }),
      n("t_out", "output", "Draft for agent", 1740, 330, { format: "markdown" }),
    ],
    edges: [
      e("te1", "t_in", "t_ret"), e("te2", "t_in", "t_prompt"), e("te3", "t_ret", "t_prompt"),
      e("te4", "t_prompt", "t_llm"), e("te5", "t_llm", "t_cond"),
      e("te6", "t_cond", "t_esc", "true"), e("te7", "t_cond", "t_reply_p", "false"),
      e("te8", "t_llm", "t_reply_p"), e("te9", "t_in", "t_reply_p"),
      e("te10", "t_reply_p", "t_reply"), e("te11", "t_reply", "t_out"),
    ],
  },
  {
    id: "flow_brief",
    name: "Research brief generator",
    desc: "Searches the demo web index, writes a sourced brief, then checks how long it takes to read.",
    updated: "2026-12-12",
    sampleInput: "solid-state batteries pilot production cost and timeline",
    nodes: [
      n("b_in", "input", "Topic in", 40, 200, { variable: "topic", placeholder: "Research topic or question…" }),
      n("b_search", "websearch", "Web search", 320, 200, { topK: 4, freshness: "any" }),
      n("b_prompt", "prompt", "Brief prompt", 620, 200, {
        template:
          "Write a research brief on: {topic_in}\n\nUse only these sources, cite them inline like [batteryreview.example]:\n{web_search}\n\nStructure: 2-sentence summary, three findings with numbers, one open question.",
      }),
      n("b_llm", "llm", "Brief writer", 920, 200, { engine: "pollinations-free", model: "llama-3.3-70b-versatile", temperature: 0.45, maxTokens: 640, system: "You write tight, sourced research briefs. Never invent numbers." }),
      n("b_words", "transform", "Word count", 1220, 110, { op: "word-count", arg: "" }),
      n("b_read", "calculator", "Reading time", 1220, 320, { expression: "round(x / 212, 1)", label: "minutes to read at 212 wpm" }),
      n("b_out", "output", "Brief out", 1520, 200, { format: "markdown" }),
    ],
    edges: [
      e("be1", "b_in", "b_search"), e("be2", "b_in", "b_prompt"), e("be3", "b_search", "b_prompt"),
      e("be4", "b_prompt", "b_llm"), e("be5", "b_llm", "b_words"), e("be6", "b_words", "b_read"),
      e("be7", "b_llm", "b_out"), e("be8", "b_read", "b_out"),
    ],
  },
  {
    id: "flow_invoice",
    name: "Invoice data extractor",
    desc: "Pulls structured fields out of a messy invoice, picks the total, and cross-checks the 17% GST.",
    updated: "2026-12-09",
    sampleInput:
      "TAX INVOICE — Crescent Print & Pack, Lahore\nInvoice #: CPP-2026-1187   Date: 04 Dec 2026\nBilled to: Web Excels (Pvt) Ltd\n\n250 × A5 flyers (170gsm) ......... PKR 18,750\n12 × vinyl banners 3×2 ft ........ PKR 21,600\nDelivery (Gulberg) ............... PKR 850\nSubtotal ......................... PKR 41,200\nGST 17% .......................... PKR 7,004\nTOTAL DUE ........................ PKR 48,204\nDue within 14 days. Queries: accounts@crescentprint.example",
    nodes: [
      n("i_in", "input", "Invoice text", 40, 200, { variable: "invoice", placeholder: "Paste invoice text…" }),
      n("i_prompt", "prompt", "Extraction prompt", 320, 200, {
        template:
          "Extract fields from this invoice and reply with ONLY a JSON object:\n{\"vendor\": string, \"invoice_no\": string, \"date\": string, \"currency\": string, \"subtotal\": number, \"tax\": number, \"total_due\": number, \"contact_email\": string}\n\nInvoice:\n{invoice_text}",
      }),
      n("i_llm", "llm", "Extractor", 620, 200, { engine: "demo-local", model: "llama-3.1-8b-instant", temperature: 0, maxTokens: 300, system: "You extract structured data. Output valid JSON only." }),
      n("i_pick", "transform", "Pick subtotal", 920, 110, { op: "json-pick", arg: "subtotal" }),
      n("i_gst", "calculator", "GST cross-check", 1220, 110, { expression: "round(x * 0.17, 0)", label: "expected GST at 17% (PKR)" }),
      n("i_emails", "transform", "Contact emails", 920, 330, { op: "extract-emails", arg: "" }),
      n("i_out", "output", "Extracted record", 1520, 210, { format: "json" }),
    ],
    edges: [
      e("ie1", "i_in", "i_prompt"), e("ie2", "i_prompt", "i_llm"),
      e("ie3", "i_llm", "i_pick"), e("ie4", "i_pick", "i_gst"),
      e("ie5", "i_in", "i_emails"),
      e("ie6", "i_llm", "i_out"), e("ie7", "i_gst", "i_out"), e("ie8", "i_emails", "i_out"),
    ],
  },
];

export const blankFlow = (id: string, name: string): Flow => ({
  id, name, desc: "Untitled circuit — wire something up.", updated: new Date().toISOString().slice(0, 10),
  sampleInput: "Type the run input here…",
  nodes: [
    n(`${id}_in`, "input", "Input", 60, 200, { variable: "input", placeholder: "Run input…" }),
    n(`${id}_p`, "prompt", "Prompt", 340, 200, { template: "Summarise this in two sentences:\n\n{input}" }),
    n(`${id}_llm`, "llm", "LLM", 620, 200, { engine: "pollinations-free", model: "llama-3.3-70b-versatile", temperature: 0.4, maxTokens: 512, system: "Answer precisely. No filler." }),
    n(`${id}_out`, "output", "Output", 900, 200, { format: "text" }),
  ],
  edges: [e(`${id}_e1`, `${id}_in`, `${id}_p`), e(`${id}_e2`, `${id}_p`, `${id}_llm`), e(`${id}_e3`, `${id}_llm`, `${id}_out`)],
});
