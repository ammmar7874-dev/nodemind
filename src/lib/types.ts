export type NodeKind =
  | "input" | "prompt" | "llm" | "retriever" | "websearch"
  | "calculator" | "transform" | "condition" | "output"
  | "weather" | "currency" | "wikipedia";

export type ConfigValue = string | number;

export interface FlowNode {
  id: string;
  kind: NodeKind;
  title: string;
  x: number;
  y: number;
  config: Record<string, ConfigValue>;
}

export interface FlowEdge {
  id: string;
  from: string;
  to: string;
  /** "out" for normal nodes; "true" | "false" for condition branches */
  fromPort: string;
}

export interface Flow {
  id: string;
  name: string;
  desc: string;
  updated: string;
  sampleInput: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface FieldSpec {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "range" | "select";
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  rows?: number;
}

export interface NodeSpec {
  kind: NodeKind;
  code: string;
  label: string;
  blurb: string;
  ports: string;
  defaults: Record<string, ConfigValue>;
  fields: FieldSpec[];
}

export const NODE_SPECS: NodeSpec[] = [
  {
    kind: "input", code: "NM-01", label: "Input", ports: "— → out",
    blurb: "Where the run begins. Whatever you type in the run panel enters the graph here.",
    defaults: { placeholder: "Paste the ticket, topic or document text…", variable: "input" },
    fields: [
      { key: "variable", label: "Variable name", type: "text", hint: "Referenced downstream as {input}." },
      { key: "placeholder", label: "Placeholder shown in run panel", type: "text" },
    ],
  },
  {
    kind: "prompt", code: "NM-02", label: "Prompt Template", ports: "in → out",
    blurb: "A template with {variables}. Upstream output lands in {input}; named nodes land in {their_title}.",
    defaults: { template: "You are a careful assistant.\n\nTask: summarise the following in three bullets.\n\n{input}" },
    fields: [
      { key: "template", label: "Template", type: "textarea", rows: 8, hint: "Use {input} for joined upstream output, or {node_title} for a specific upstream node." },
    ],
  },
  {
    kind: "llm", code: "NM-03", label: "LLM", ports: "in → out",
    blurb: "Calls a real language model. No key: free Pollinations API (rate-limited). Your key in Settings: Groq/Gemini/OpenAI/Anthropic. Offline fallback is labelled demo.",
    defaults: { engine: "pollinations-free", model: "llama-3.3-70b-versatile", temperature: 0.4, maxTokens: 512, system: "Answer precisely. No filler." },
    fields: [
      { key: "engine", label: "Engine", type: "select", options: ["pollinations-free", "demo-local", "byok-key"], hint: "pollinations-free = real keyless API, rate-limited · byok-key = your Settings key · demo-local = offline composer." },
      { key: "model", label: "BYOK model", type: "select", options: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "gemini-2.0-flash", "gpt-4o-mini", "claude-3-5-haiku-latest"] },
      { key: "temperature", label: "Temperature", type: "range", min: 0, max: 1.5, step: 0.05 },
      { key: "maxTokens", label: "Max output tokens", type: "number", min: 32, max: 4096, step: 32 },
      { key: "system", label: "System instruction", type: "textarea", rows: 3 },
    ],
  },
  {
    kind: "retriever", code: "NM-04", label: "Retriever / RAG", ports: "in → out",
    blurb: "TF-IDF search over the seeded Halden Supply policy corpus. Returns the top-k passages with scores.",
    defaults: { topK: 3, corpus: "halden-policies" },
    fields: [
      { key: "topK", label: "Top-k passages", type: "range", min: 1, max: 6, step: 1 },
      { key: "corpus", label: "Corpus", type: "select", options: ["halden-policies"] },
    ],
  },
  {
    kind: "websearch", code: "NM-05", label: "Web Search", ports: "in → out",
    blurb: "Searches the seeded demo web index (dated articles with sources) using the same TF-IDF ranker.",
    defaults: { topK: 4, freshness: "any" },
    fields: [
      { key: "topK", label: "Results", type: "range", min: 1, max: 8, step: 1 },
      { key: "freshness", label: "Freshness", type: "select", options: ["any", "past-year", "past-month"] },
    ],
  },
  {
    kind: "calculator", code: "NM-06", label: "Calculator", ports: "in → out",
    blurb: "Real arithmetic. x is the first number found upstream. Supports + − × ÷ % ^, sqrt(), round(), min(), max().",
    defaults: { expression: "x * 0.17", label: "GST at 17%" },
    fields: [
      { key: "expression", label: "Expression (x = upstream number)", type: "text", hint: "Try: x * 1.17, round(x / 212, 1), sqrt(x)" },
      { key: "label", label: "Result label", type: "text" },
    ],
  },
  {
    kind: "transform", code: "NM-07", label: "Code / Transform", ports: "in → out",
    blurb: "Deterministic text operations — extract emails, pick a JSON field, count words, trim, case-fold.",
    defaults: { op: "extract-emails", arg: "" },
    fields: [
      { key: "op", label: "Operation", type: "select", options: ["extract-emails", "extract-numbers", "word-count", "json-pick", "uppercase", "lowercase", "trim-lines", "first-sentence"] },
      { key: "arg", label: "Argument (JSON field for json-pick)", type: "text", hint: "e.g. total_due for json-pick." },
    ],
  },
  {
    kind: "condition", code: "NM-08", label: "Condition", ports: "in → true / false",
    blurb: "Branches the graph. Wire the T port and the F port to different downstream paths.",
    defaults: { mode: "contains", test: "urgent" },
    fields: [
      { key: "mode", label: "Test type", type: "select", options: ["contains", "regex", "greater-than"] },
      { key: "test", label: "Test value", type: "text", hint: "contains: substring · regex: pattern · greater-than: number" },
    ],
  },
  {
    kind: "weather", code: "NM-10", label: "Weather · LIVE", ports: "in → out",
    blurb: "Real current weather from the free Open-Meteo API — no key. Type a known city upstream (Lahore, Karachi, London…) or set coordinates here.",
    defaults: { place: "Lahore, PK", latitude: 31.55, longitude: 74.34 },
    fields: [
      { key: "place", label: "Place label", type: "text", hint: "Used when upstream text names no known city." },
      { key: "latitude", label: "Latitude", type: "number", step: 0.01 },
      { key: "longitude", label: "Longitude", type: "number", step: 0.01 },
    ],
  },
  {
    kind: "currency", code: "NM-11", label: "Currency · LIVE", ports: "in → out",
    blurb: "Real exchange rates from frankfurter.app (ECB reference rates, free, no key). Amount = first number upstream, else the amount below.",
    defaults: { amount: 250, from: "USD", to: "EUR" },
    fields: [
      { key: "amount", label: "Amount (if none upstream)", type: "number", min: 0, step: 1 },
      { key: "from", label: "From", type: "select", options: ["USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "CNY", "INR", "SGD", "HKD", "KRW", "ZAR", "TRY", "SEK", "NZD"] },
      { key: "to", label: "To", type: "select", options: ["EUR", "USD", "GBP", "JPY", "CHF", "CAD", "AUD", "CNY", "INR", "SGD", "HKD", "KRW", "ZAR", "TRY", "SEK", "NZD"], hint: "ECB list only — PKR/AED are not published by the ECB, so they are honestly absent." },
    ],
  },
  {
    kind: "wikipedia", code: "NM-12", label: "Wikipedia · LIVE", ports: "in → out",
    blurb: "Real Wikipedia lookup (free API, no key): searches your topic, returns the top article's intro with its URL.",
    defaults: { topic: "", sentences: 4 },
    fields: [
      { key: "topic", label: "Topic (blank = use upstream text)", type: "text", hint: "e.g. Lahore, LangGraph, solid-state battery" },
      { key: "sentences", label: "Intro sentences", type: "range", min: 1, max: 8, step: 1 },
    ],
  },
  {
    kind: "output", code: "NM-09", label: "Output", ports: "in → —",
    blurb: "Collects whatever arrives and presents it as a named result of the run.",
    defaults: { format: "text" },
    fields: [
      { key: "format", label: "Render as", type: "select", options: ["text", "json", "markdown"] },
    ],
  },
];

export const SPEC_BY_KIND: Record<NodeKind, NodeSpec> = Object.fromEntries(
  NODE_SPECS.map((s) => [s.kind, s])
) as Record<NodeKind, NodeSpec>;

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "node";

export const uid = (p = "n") =>
  `${p}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
