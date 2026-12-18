import type { Flow, FlowNode } from "./types";
import { slugify } from "./types";
import { POLICY_CORPUS, WEB_INDEX, type CorpusDoc } from "./seed";

/* ---------- graph helpers ---------- */

export function topoOrder(flow: Flow): { order: string[]; cycle: string[] } {
  const indeg = new Map<string, number>(flow.nodes.map((n) => [n.id, 0]));
  const adj = new Map<string, string[]>(flow.nodes.map((n) => [n.id, []]));
  for (const e of flow.edges) {
    if (!indeg.has(e.from) || !indeg.has(e.to)) continue;
    indeg.set(e.to, (indeg.get(e.to) || 0) + 1);
    adj.get(e.from)!.push(e.to);
  }
  const queue = flow.nodes.filter((n) => (indeg.get(n.id) || 0) === 0).map((n) => n.id);
  const order: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const next of adj.get(id) || []) {
      indeg.set(next, (indeg.get(next) || 0) - 1);
      if (indeg.get(next) === 0) queue.push(next);
    }
  }
  const cycle = flow.nodes.map((n) => n.id).filter((id) => !order.includes(id));
  return { order, cycle };
}

export interface Validation { errors: string[]; warnings: string[] }

export function validateFlow(flow: Flow): Validation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { cycle } = topoOrder(flow);
  if (cycle.length) {
    const names = cycle.map((id) => flow.nodes.find((n) => n.id === id)?.title || id);
    errors.push(`Cycle detected — these nodes loop back on themselves: ${names.join(" → ")}. Break the loop before running.`);
  }
  if (!flow.nodes.some((n) => n.kind === "input")) errors.push("No Input node — the run has nowhere to start.");
  if (!flow.nodes.some((n) => n.kind === "output")) warnings.push("No Output node — results will show in the run log only.");
  const hasIn = new Set(flow.edges.map((e) => e.to));
  for (const n of flow.nodes) {
    if (n.kind !== "input" && !hasIn.has(n.id))
      warnings.push(`“${n.title}” has no incoming wire — it will run on empty input.`);
    if (n.kind === "condition") {
      const ports = new Set(flow.edges.filter((e) => e.from === n.id).map((e) => e.fromPort));
      if (!ports.has("true")) warnings.push(`Condition “${n.title}” — the T port is not wired.`);
      if (!ports.has("false")) warnings.push(`Condition “${n.title}” — the F port is not wired.`);
    }
    if (n.kind === "prompt" && !String(n.config.template || "").includes("{"))
      warnings.push(`Prompt “${n.title}” has no {variables} — upstream output won't be used.`);
  }
  return { errors, warnings };
}

/* ---------- text utilities ---------- */

export const estimateTokens = (s: string) => Math.max(1, Math.ceil(s.length / 4));
export const firstNumber = (s: string): number | null => {
  const m = s.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
};
export const fmtNum = (v: number) =>
  Number.isInteger(v) ? v.toLocaleString("en-US") : String(Math.round(v * 1000) / 1000);

/* ---------- calculator: safe recursive-descent evaluator ---------- */

export function evaluateExpression(expr: string, x: number): number {
  const tokens: (string | number)[] = [];
  let i = 0;
  const src = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++;
      tokens.push(parseFloat(src.slice(i, j))); i = j; continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let j = i; while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j++;
      tokens.push(src.slice(i, j).toLowerCase()); i = j; continue;
    }
    if ("+-*/%^(),".includes(c)) { tokens.push(c); i++; continue; }
    throw new Error(`Unexpected character “${c}” in expression.`);
  }
  let pos = 0;
  const peek = () => tokens[pos];
  const eat = (t?: string) => { if (t && tokens[pos] !== t) throw new Error(`Expected “${t}”.`); return tokens[pos++]; };
  const FUNCS: Record<string, (...a: number[]) => number> = {
    sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil,
    round: (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d,
    min: Math.min, max: Math.max, log: Math.log10, ln: Math.log,
  };
  function parseExpr(): number {
    let v = parseTerm();
    while (peek() === "+" || peek() === "-") { const op = eat(); const r = parseTerm(); v = op === "+" ? v + r : v - r; }
    return v;
  }
  function parseTerm(): number {
    let v = parsePower();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = eat(); const r = parsePower();
      if ((op === "/" || op === "%") && r === 0) throw new Error("Division by zero.");
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function parsePower(): number {
    const base = parseUnary();
    if (peek() === "^") { eat(); return base ** parsePower(); }
    return base;
  }
  function parseUnary(): number {
    if (peek() === "-") { eat(); return -parseUnary(); }
    if (peek() === "+") { eat(); return parseUnary(); }
    return parseAtom();
  }
  function parseAtom(): number {
    const t = eat();
    if (typeof t === "number") return t;
    if (t === "(") { const v = parseExpr(); eat(")"); return v; }
    if (t === "x") return x;
    if (t === "pi") return Math.PI;
    if (typeof t === "string" && FUNCS[t]) {
      eat("(");
      const args = [parseExpr()];
      while (peek() === ",") { eat(); args.push(parseExpr()); }
      eat(")");
      return FUNCS[t](...args);
    }
    throw new Error(`Unknown name “${t}”. Use x, numbers, + − × ÷ % ^ and sqrt/round/min/max.`);
  }
  const result = parseExpr();
  if (pos < tokens.length) throw new Error("Expression has trailing characters I can't parse.");
  if (!Number.isFinite(result)) throw new Error("Result is not a finite number.");
  return result;
}

/* ---------- TF-IDF retrieval ---------- */

const STOP = new Set("the a an and or of to in for on with is are was were be been it its this that as at by from we you your our can will if not no do does have has had".split(" "));
const tokenize = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export interface ScoredDoc { doc: CorpusDoc; score: number }

export function tfidfSearch(query: string, corpus: CorpusDoc[], topK: number): ScoredDoc[] {
  const docs = corpus.map((d) => tokenize(`${d.title} ${d.title} ${d.body}`));
  const df = new Map<string, number>();
  docs.forEach((terms) => new Set(terms).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
  const idf = (t: string) => Math.log(1 + corpus.length / (1 + (df.get(t) || 0)));
  const qTerms = tokenize(query);
  const qVec = new Map<string, number>();
  qTerms.forEach((t) => qVec.set(t, (qVec.get(t) || 0) + idf(t)));
  const qNorm = Math.sqrt([...qVec.values()].reduce((a, v) => a + v * v, 0)) || 1;
  return corpus
    .map((doc, idx) => {
      const tf = new Map<string, number>();
      docs[idx].forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
      let dot = 0, norm = 0;
      tf.forEach((count, t) => {
        const w = (1 + Math.log(count)) * idf(t);
        norm += w * w;
        if (qVec.has(t)) dot += w * qVec.get(t)!;
      });
      return { doc, score: dot / ((Math.sqrt(norm) || 1) * qNorm) };
    })
    .filter((r) => r.score > 0.01)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/* ---------- transforms ---------- */

export function runTransform(op: string, arg: string, text: string): string {
  switch (op) {
    case "extract-emails": {
      const found = [...new Set(text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [])];
      return found.length ? found.join("\n") : "(no email addresses found upstream)";
    }
    case "extract-numbers": {
      const found = text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/g) || [];
      return found.length ? found.join("\n") : "(no numbers found upstream)";
    }
    case "word-count": {
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      return `${words}`;
    }
    case "json-pick": {
      const m = text.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("No JSON object found upstream to pick from.");
      let obj: Record<string, unknown>;
      try { obj = JSON.parse(m[0]); } catch { throw new Error("Upstream JSON didn't parse — check the extractor output."); }
      const key = arg.trim();
      if (!(key in obj)) throw new Error(`Field “${key}” not in JSON. Available: ${Object.keys(obj).join(", ")}`);
      return String(obj[key]);
    }
    case "uppercase": return text.toUpperCase();
    case "lowercase": return text.toLowerCase();
    case "trim-lines": return text.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
    case "first-sentence": {
      const m = text.trim().match(/^[^.!?]+[.!?]/);
      return m ? m[0].trim() : text.trim().slice(0, 160);
    }
    default: return text;
  }
}

/* ---------- demo LLM composer (no key needed) ---------- */

function sentencesOf(s: string): string[] {
  return s.replace(/\s+/g, " ").match(/[^.!?]+[.!?]/g)?.map((x) => x.trim()).filter((x) => x.length > 25) || [];
}

export function composeDemoLLM(prompt: string, system: string): string {
  const p = prompt.toLowerCase();
  // Invoice / JSON extraction — really parse the invoice text out of the prompt
  if (p.includes("json") && (p.includes("invoice") || p.includes("total_due"))) {
    const grab = (re: RegExp) => prompt.match(re)?.[1]?.trim() || "";
    const money = (label: string) => {
      const m = prompt.replace(/,/g, "").match(new RegExp(`${label}[^0-9\\n]*([0-9]+(?:\\.[0-9]+)?)`, "i"));
      return m ? parseFloat(m[1]) : 0;
    };
    const email = prompt.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] || "";
    const vendorLine = prompt.split("\n").find((l) => /invoice/i.test(l) && l.includes("—")) || "";
    const obj = {
      vendor: vendorLine.split("—")[1]?.split(",")[0]?.trim() || grab(/from:\s*(.+)/i) || "Unknown vendor",
      invoice_no: grab(/invoice\s*#?:?\s*([A-Z0-9-]+)/i) || grab(/\b([A-Z]{2,}-\d{4}-\d+)\b/) || "—",
      date: grab(/date:?\s*([0-9]{1,2}\s+\w+\s+\d{4})/i) || "—",
      currency: /pkr|rs\.?/i.test(prompt) ? "PKR" : /\$|usd/i.test(prompt) ? "USD" : "—",
      subtotal: money("subtotal"),
      tax: money("gst") || money("tax"),
      total_due: money("total due") || money("total"),
      contact_email: email,
    };
    return JSON.stringify(obj, null, 2);
  }
  // Ticket classification
  if (p.includes("classify") && p.includes("category")) {
    const ticket = prompt.split(/ticket:/i).pop() || prompt;
    const t = ticket.toLowerCase();
    const urgent = /urgent|burning|smell|smoke|swelling|legal|regulator|friday|deadline|asap/.test(t);
    const category = /cracked|damaged|broken|defect|not working/.test(t) ? "damage"
      : /refund|return/.test(t) ? "returns"
      : /charge|billing|invoice|paid twice/.test(t) ? "billing"
      : /parcel|delivery|shipping|late|tracking/.test(t) ? "shipping"
      : /password|locked|login|account/.test(t) ? "account" : "other";
    const policy = prompt.match(/\[\d\]\s*([^\n(]+)/)?.[1]?.trim() || "Escalation — when to page a human lead";
    const reason = urgent
      ? "Safety signal plus a hard Friday deadline — policy says page the duty lead."
      : "No safety or deadline signal; standard queue with a drafted reply.";
    return `Category: ${category}\nPriority: ${urgent ? "urgent" : "normal"}\nPolicy cited: ${policy}\nReason: ${reason}`;
  }
  // Support reply draft
  if (p.includes("support reply") || p.includes("halden support")) {
    const order = prompt.match(/order\s+([A-Z]{2}-\d+)/i)?.[1];
    return `Hi there — thanks for flagging this, and sorry the drill arrived cracked. That's on us.\n\nI've shipped a replacement today${order ? ` against order ${order}` : ""} and emailed you a prepaid return label; there's no need to send the damaged unit back first. If Friday is tight, reply to this email and we'll upgrade the replacement to express at no charge.\n\n— Halden Support`;
  }
  // Research brief
  if (p.includes("research brief") || p.includes("cite them inline")) {
    const sources = [...prompt.matchAll(/\[(\d+)\]\s*([^\n]+)\n([\s\S]*?)(?=\n\[\d+\]|\nStructure:|$)/g)];
    const topic = prompt.match(/brief on:\s*(.+)/i)?.[1]?.trim() || "the topic";
    if (sources.length) {
      const findings = sources.slice(0, 3).map((s) => {
        const body = s[3].replace(/\s+/g, " ").trim();
        const withNumber = sentencesOf(body).find((x) => /\d/.test(x)) || sentencesOf(body)[0] || body.slice(0, 140);
        const src = s[2].match(/\(([^)]+)\)/)?.[1] || "source";
        return `• ${withNumber} [${src}]`;
      });
      const open = sentencesOf(sources[0][3]).slice(-1)[0] || "Cost and timeline remain the open variables.";
      return `Brief: ${topic}\n\nSummary — The sources agree the field is moving from lab results to pilot-scale reality, but cost and yield still gate mass adoption. Numbers below are taken directly from the retrieved articles.\n\nFindings:\n${findings.join("\n")}\n\nOpen question — ${open}`;
    }
  }
  // Generic: summarise / answer from the material inside the prompt
  const material = prompt.split(/\n{2,}/).slice(1).join("\n\n") || prompt;
  const sents = sentencesOf(material);
  if (/summar|bullet/.test(p) && sents.length >= 2) {
    return sents.slice(0, 3).map((s) => `• ${s}`).join("\n");
  }
  const first = sents[0] || material.trim().slice(0, 220);
  return `${first}\n\n[demo-local — composed in your browser, no model called. Switch this node's engine to pollinations-free for a real keyless LLM.]`;
}

/* ---------- BYOK live model call ---------- */

export interface ByokSettings { provider: string; apiKey: string; model: string }

export async function callLiveLLM(s: ByokSettings, system: string, prompt: string, temperature: number, maxTokens: number): Promise<string> {
  const key = s.apiKey.trim();
  if (s.provider === "gemini") {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${s.model || "gemini-2.0-flash"}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature, maxOutputTokens: maxTokens } }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 180)}`);
    const j = await res.json();
    return j.candidates?.[0]?.content?.parts?.map((x: { text?: string }) => x.text || "").join("") || "(empty response)";
  }
  if (s.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: s.model || "claude-3-5-haiku-latest", max_tokens: maxTokens, temperature, system, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}: ${(await res.text()).slice(0, 180)}`);
    const j = await res.json();
    return j.content?.map((x: { text?: string }) => x.text || "").join("") || "(empty response)";
  }
  const base = s.provider === "openai" ? "https://api.openai.com/v1" : "https://api.groq.com/openai/v1";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: s.model || (s.provider === "openai" ? "gpt-4o-mini" : "llama-3.3-70b-versatile"),
      temperature, max_tokens: maxTokens,
      messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`${s.provider} ${res.status}: ${(await res.text()).slice(0, 180)}`);
  const j = await res.json();
  return j.choices?.[0]?.message?.content || "(empty response)";
}

/* ---------- free live APIs (no key, CORS-enabled) ---------- */

const fetchedAt = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

async function fetchJSON(url: string, timeoutMs = 15000): Promise<unknown> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    return await res.json();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError")
      throw new Error(`Timed out after ${Math.round(timeoutMs / 1000)}s calling ${new URL(url).hostname} — check your connection and re-run.`);
    throw err;
  } finally { clearTimeout(timer); }
}

const KNOWN_CITIES: Record<string, { place: string; lat: number; lon: number }> = {
  lahore: { place: "Lahore, PK", lat: 31.55, lon: 74.34 },
  karachi: { place: "Karachi, PK", lat: 24.86, lon: 67.0 },
  islamabad: { place: "Islamabad, PK", lat: 33.73, lon: 73.09 },
  vehari: { place: "Vehari, PK", lat: 30.04, lon: 72.35 },
  london: { place: "London, UK", lat: 51.51, lon: -0.13 },
  dubai: { place: "Dubai, AE", lat: 25.2, lon: 55.27 },
  "new york": { place: "New York, US", lat: 40.71, lon: -74.01 },
  toronto: { place: "Toronto, CA", lat: 43.65, lon: -79.38 },
  sydney: { place: "Sydney, AU", lat: -33.87, lon: 151.21 },
  tokyo: { place: "Tokyo, JP", lat: 35.68, lon: 139.69 },
  delhi: { place: "Delhi, IN", lat: 28.61, lon: 77.21 },
  berlin: { place: "Berlin, DE", lat: 52.52, lon: 13.4 },
};

const WMO: Record<number, string> = {
  0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast",
  45: "fog", 48: "rime fog", 51: "light drizzle", 53: "drizzle", 55: "dense drizzle",
  61: "light rain", 63: "rain", 65: "heavy rain", 71: "light snow", 73: "snow", 75: "heavy snow",
  80: "rain showers", 81: "rain showers", 82: "violent rain showers",
  95: "thunderstorm", 96: "thunderstorm with hail", 99: "thunderstorm with heavy hail",
};

export async function liveWeather(upstream: string, cfg: Record<string, string | number>): Promise<string> {
  const lower = upstream.toLowerCase();
  const hit = Object.keys(KNOWN_CITIES).find((c) => lower.includes(c));
  const place = hit ? KNOWN_CITIES[hit].place : String(cfg.place || "Lahore, PK");
  const lat = hit ? KNOWN_CITIES[hit].lat : Number(cfg.latitude ?? 31.55);
  const lon = hit ? KNOWN_CITIES[hit].lon : Number(cfg.longitude ?? 74.34);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`;
  const j = (await fetchJSON(url)) as {
    current?: Record<string, number>; daily?: Record<string, number[]>; timezone?: string;
  };
  const c = j.current || {};
  const d = j.daily || {};
  const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(((c.wind_direction_10m ?? 0) % 360) / 45) % 8];
  return [
    `${place} — ${WMO[c.weather_code] || `weather code ${c.weather_code}`}, ${c.temperature_2m}°C (feels ${c.apparent_temperature}°C)`,
    `Humidity ${c.relative_humidity_2m}% · wind ${c.wind_speed_10m} km/h from ${compass} (${c.wind_direction_10m}°)`,
    `Today: ${d.temperature_2m_min?.[0]}°C – ${d.temperature_2m_max?.[0]}°C · rain chance ${d.precipitation_probability_max?.[0] ?? "—"}% · zone ${j.timezone || "local"}`,
    `[live · source: api.open-meteo.com · fetched ${fetchedAt()}]`,
  ].join("\n");
}

export async function liveCurrency(upstream: string, cfg: Record<string, string | number>): Promise<string> {
  const from = String(cfg.from || "USD").toUpperCase();
  const to = String(cfg.to || "EUR").toUpperCase();
  const amount = firstNumber(upstream) ?? Number(cfg.amount ?? 100);
  if (from === to) return `${fmtNum(amount)} ${from} = ${fmtNum(amount)} ${to} (same currency)\n[live · no conversion needed · ${fetchedAt()}]`;
  const url = `https://api.frankfurter.app/latest?amount=${encodeURIComponent(amount)}&from=${from}&to=${to}`;
  const j = (await fetchJSON(url)) as { amount?: number; base?: string; date?: string; rates?: Record<string, number> };
  const converted = j.rates?.[to];
  if (converted === undefined) throw new Error(`frankfurter.app returned no ${to} rate (ECB does not publish every currency).`);
  const rate = converted / amount;
  return [
    `${fmtNum(amount)} ${from} = ${converted.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${to}`,
    `Rate: 1 ${from} = ${rate.toFixed(5)} ${to} · ECB reference date ${j.date || "latest"}`,
    `[live · source: api.frankfurter.app · fetched ${fetchedAt()}]`,
  ].join("\n");
}

export async function liveWikipedia(upstream: string, cfg: Record<string, string | number>): Promise<string> {
  const topic = String(cfg.topic || "").trim() ||
    upstream.replace(/^(what is|who is|tell me about|search|wiki(pedia)?[:\s]*)/i, "").trim().split("\n")[0].slice(0, 120);
  if (!topic) throw new Error("No topic — type one in the inspector or wire text upstream.");
  const search = (await fetchJSON(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=1&format=json&origin=*`
  )) as { query?: { search?: { title: string }[] } };
  const title = search.query?.search?.[0]?.title;
  if (!title) throw new Error(`Wikipedia has no article matching “${topic}”.`);
  const page = (await fetchJSON(
    `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=1&titles=${encodeURIComponent(title)}&format=json&origin=*`
  )) as { query?: { pages?: Record<string, { title: string; extract?: string }> } };
  const first = Object.values(page.query?.pages || {})[0];
  const extract = (first?.extract || "").trim();
  if (!extract) throw new Error(`Wikipedia article “${title}” returned an empty intro.`);
  const want = Math.max(1, Number(cfg.sentences ?? 4));
  const sents = extract.match(/[^.!?]+[.!?]+/g) || [extract];
  return [
    `${first.title} — ${sents.slice(0, want).join(" ").trim()}`,
    `https://en.wikipedia.org/wiki/${encodeURIComponent(first.title.replace(/ /g, "_"))}`,
    `[live · source: en.wikipedia.org · fetched ${fetchedAt()}]`,
  ].join("\n");
}

/** Keyless LLM via Pollinations (free, rate-limited). Throws on failure so the caller can label the fallback. */
export async function callPollinations(system: string, prompt: string): Promise<string> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 45000);
  try {
    const res = await fetch("https://text.pollinations.ai/", {
      method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai-fast",
        messages: [
          { role: "system", content: system.slice(0, 1500) },
          { role: "user", content: prompt.slice(0, 6000) },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Pollinations HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
    const text = (await res.text()).trim();
    if (!text) throw new Error("Pollinations returned an empty reply.");
    return text;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw new Error("Pollinations timed out after 45s (free tier queue).");
    throw err;
  } finally { clearTimeout(timer); }
}

/* ---------- node execution ---------- */

export interface RunContext {
  userInput: string;
  outputs: Map<string, string>; // nodeId -> output text
  byok: ByokSettings | null;
  onStream?: (nodeId: string, partial: string) => void;
}

export interface NodeResult { output: string; branch?: boolean }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function executeNode(flow: Flow, node: FlowNode, ctx: RunContext): Promise<NodeResult> {
  const incoming = flow.edges.filter((e) => e.to === node.id);
  const upstream = incoming
    .map((e) => ({ node: flow.nodes.find((n) => n.id === e.from)!, text: ctx.outputs.get(e.from) || "" }))
    .filter((u) => u.node);
  const joined = upstream.map((u) => u.text).filter(Boolean).join("\n\n");
  const cfg = node.config;

  switch (node.kind) {
    case "input":
      return { output: ctx.userInput };
    case "prompt": {
      let out = String(cfg.template || "");
      out = out.replace(/\{input\}/g, joined || ctx.userInput);
      for (const u of upstream) out = out.replaceAll(`{${slugify(u.node.title)}}`, u.text);
      out = out.replace(/\{([a-z0-9_]+)\}/g, (m, name) => {
        const hit = flow.nodes.find((n) => slugify(n.title) === name);
        return hit && ctx.outputs.has(hit.id) ? ctx.outputs.get(hit.id)! : m;
      });
      return { output: out };
    }
    case "weather":
      return { output: await liveWeather(joined || ctx.userInput, cfg) };
    case "currency":
      return { output: await liveCurrency(joined || ctx.userInput, cfg) };
    case "wikipedia":
      return { output: await liveWikipedia(joined || ctx.userInput, cfg) };
    case "llm": {
      const prompt = joined || ctx.userInput;
      const system = String(cfg.system || "Answer precisely.");
      const engine = String(cfg.engine || "pollinations-free");
      if (ctx.byok?.apiKey && engine !== "demo-local") {
        const text = await callLiveLLM(
          { ...ctx.byok, model: ctx.byok.model || String(cfg.model || "") },
          system, prompt, Number(cfg.temperature ?? 0.4), Number(cfg.maxTokens ?? 512)
        );
        return { output: `${text}\n\n[live · your ${ctx.byok.provider} key · fetched ${fetchedAt()}]` };
      }
      if (engine === "byok-key" && !ctx.byok?.apiKey)
        throw new Error("This node is set to BYOK but no key is saved — add one in Settings, or switch the engine to pollinations-free.");
      if (engine === "pollinations-free") {
        try {
          const text = await callPollinations(system, prompt);
          return { output: `${text}\n\n[live · Pollinations free API, no key · fetched ${fetchedAt()}]` };
        } catch (err) {
          const why = err instanceof Error ? err.message : String(err);
          const full = composeDemoLLM(prompt, system);
          return { output: `${full}\n\n[demo fallback — Pollinations failed: ${why}]` };
        }
      }
      const full = composeDemoLLM(prompt, system);
      // stream word-chunks so the run panel feels alive
      const words = full.split(/(?<=\s)/);
      let acc = "";
      for (let i = 0; i < words.length; i += 3) {
        acc += words.slice(i, i + 3).join("");
        ctx.onStream?.(node.id, acc);
        await sleep(24);
      }
      return { output: full };
    }
    case "retriever": {
      const results = tfidfSearch(joined || ctx.userInput, POLICY_CORPUS, Number(cfg.topK ?? 3));
      if (!results.length) return { output: "(no policy passages matched — try different wording)" };
      return {
        output: results.map((r, i) => `[${i + 1}] ${r.doc.title} (${r.doc.source}, score ${r.score.toFixed(3)})\n${r.doc.body}`).join("\n\n"),
      };
    }
    case "websearch": {
      const results = tfidfSearch(joined || ctx.userInput, WEB_INDEX, Number(cfg.topK ?? 4));
      if (!results.length) return { output: "(demo index has nothing on that yet — try “batteries”, “RAG” or “heat pumps”)" };
      return {
        output: results.map((r, i) => `[${i + 1}] ${r.doc.title} (${r.doc.source}${r.doc.date ? `, ${r.doc.date}` : ""}, score ${r.score.toFixed(3)})\n${r.doc.body}`).join("\n\n"),
      };
    }
    case "calculator": {
      const x = firstNumber(joined);
      if (x === null) throw new Error("No number found upstream for x. Wire a node that outputs a number.");
      const value = evaluateExpression(String(cfg.expression || "x"), x);
      return { output: `${fmtNum(value)}${cfg.label ? `  ← ${cfg.label} (x = ${fmtNum(x)})` : ""}` };
    }
    case "transform":
      return { output: runTransform(String(cfg.op || "trim-lines"), String(cfg.arg || ""), joined || ctx.userInput) };
    case "condition": {
      const mode = String(cfg.mode || "contains");
      const test = String(cfg.test || "");
      let branch: boolean;
      if (mode === "regex") {
        try { branch = new RegExp(test, "i").test(joined); }
        catch { throw new Error(`Invalid regex: /${test}/`); }
      } else if (mode === "greater-than") {
        const x = firstNumber(joined);
        if (x === null) throw new Error("No number upstream to compare.");
        branch = x > parseFloat(test);
      } else {
        branch = joined.toLowerCase().includes(test.toLowerCase());
      }
      return { output: `${branch ? "TRUE" : "FALSE"} — ${mode} “${test}”\n\n${joined}`, branch };
    }
    case "output":
      return { output: joined || "(nothing arrived at this output)" };
    default:
      return { output: joined };
  }
}

/* ---------- LangGraph Python codegen (real, from the actual graph) ---------- */

const pyStr = (s: string) => JSON.stringify(s);

export function codegenPython(flow: Flow): string {
  const { order } = topoOrder(flow);
  const nodes = order.map((id) => flow.nodes.find((n) => n.id === id)!).filter(Boolean);
  const fn = (n: FlowNode) => `node_${slugify(n.title)}`;
  const lines: string[] = [];
  lines.push(`"""`);
  lines.push(`${flow.name} — generated by NodeMind from the visual graph.`);
  lines.push(flow.desc);
  lines.push(`Run:  pip install langgraph langchain-groq   (or swap the model below)`);
  lines.push(`      GROQ_API_KEY=... python ${slugify(flow.name)}.py`);
  lines.push(`"""`);
  lines.push(`import os, re, json`);
  lines.push(`from typing import TypedDict`);
  lines.push(`from langgraph.graph import StateGraph, START, END`);
  lines.push(`from langchain_groq import ChatGroq`);
  lines.push(``);
  lines.push(`llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=os.environ["GROQ_API_KEY"])`);
  lines.push(``);
  lines.push(`class State(TypedDict, total=False):`);
  lines.push(`    input: str`);
  for (const n of nodes) lines.push(`    ${slugify(n.title)}: str`);
  lines.push(``);

  for (const n of nodes) {
    const key = slugify(n.title);
    const upstreamKeys = flow.edges.filter((e) => e.to === n.id)
      .map((e) => flow.nodes.find((x) => x.id === e.from)).filter(Boolean)
      .map((u) => slugify(u!.title));
    const joinedExpr = upstreamKeys.length
      ? `"\\n\\n".join(state.get(k, "") for k in ${JSON.stringify(upstreamKeys)})`
      : `state.get("input", "")`;
    lines.push(`def ${fn(n)}(state: State) -> State:  # ${n.kind} · ${n.title}`);
    switch (n.kind) {
      case "input":
        lines.push(`    return {${pyStr(key)}: state.get("input", "")}`);
        break;
      case "prompt": {
        lines.push(`    template = ${pyStr(String(n.config.template || ""))}`);
        lines.push(`    text = template.replace("{input}", ${joinedExpr})`);
        for (const k of upstreamKeys) lines.push(`    text = text.replace("{${k}}", state.get(${pyStr(k)}, ""))`);
        lines.push(`    return {${pyStr(key)}: text}`);
        break;
      }
      case "llm":
        lines.push(`    model = ChatGroq(model=${pyStr(String(n.config.model || "llama-3.3-70b-versatile"))}, temperature=${Number(n.config.temperature ?? 0.4)}, max_tokens=${Number(n.config.maxTokens ?? 512)})`);
        lines.push(`    reply = model.invoke([("system", ${pyStr(String(n.config.system || ""))}), ("user", ${joinedExpr})])`);
        lines.push(`    return {${pyStr(key)}: reply.content}`);
        break;
      case "retriever":
        lines.push(`    # TODO: point this at your vector store (Chroma/pgvector). Demo corpus: ${pyStr(String(n.config.corpus || "halden-policies"))}`);
        lines.push(`    query = ${joinedExpr}`);
        lines.push(`    passages = retrieve(query, top_k=${Number(n.config.topK ?? 3)})  # your retriever here`);
        lines.push(`    return {${pyStr(key)}: "\\n\\n".join(passages)}`);
        break;
      case "websearch":
        lines.push(`    results = web_search(${joinedExpr}, top_k=${Number(n.config.topK ?? 4)})  # Tavily / Serper / Brave`);
        lines.push(`    return {${pyStr(key)}: "\\n\\n".join(results)}`);
        break;
      case "calculator":
        lines.push(`    x = float(re.search(r"-?\\d+(?:\\.\\d+)?", ${joinedExpr}.replace(",", "")).group())`);
        lines.push(`    return {${pyStr(key)}: str(${String(n.config.expression || "x").replace(/\^/g, "**")})}  # ${String(n.config.label || "")}`);
        break;
      case "transform":
        lines.push(`    text = ${joinedExpr}`);
        if (n.config.op === "extract-emails") lines.push(`    found = sorted(set(re.findall(r"[\\w.+-]+@[\\w-]+\\.[\\w.]+", text)))`);
        else if (n.config.op === "word-count") lines.push(`    found = [str(len(text.split()))]`);
        else if (n.config.op === "json-pick") lines.push(`    found = [str(json.loads(re.search(r"\\{[\\s\\S]*\\}", text).group())[${pyStr(String(n.config.arg || ""))}])]`);
        else if (n.config.op === "uppercase") lines.push(`    found = [text.upper()]`);
        else lines.push(`    found = [text.strip()]  # op: ${String(n.config.op)}`);
        lines.push(`    return {${pyStr(key)}: "\\n".join(found)}`);
        break;
      case "condition": {
        const test = String(n.config.test || "");
        if (n.config.mode === "regex") lines.push(`    hit = bool(re.search(${pyStr(test)}, ${joinedExpr}, re.I))`);
        else if (n.config.mode === "greater-than") lines.push(`    hit = float(re.search(r"-?\\d+(?:\\.\\d+)?", ${joinedExpr}).group()) > ${parseFloat(test) || 0}`);
        else lines.push(`    hit = ${pyStr(test.toLowerCase())} in (${joinedExpr}).lower()`);
        lines.push(`    return {${pyStr(key)}: ("TRUE" if hit else "FALSE") + "\\n\\n" + (${joinedExpr})}`);
        break;
      }
      case "weather":
        lines.push(`    import requests  # free, no key`);
        lines.push(`    r = requests.get("https://api.open-meteo.com/v1/forecast", params={`);
        lines.push(`        "latitude": ${Number(n.config.latitude ?? 31.55)}, "longitude": ${Number(n.config.longitude ?? 74.34)},`);
        lines.push(`        "current": "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m", "timezone": "auto"}, timeout=15)`);
        lines.push(`    r.raise_for_status()`);
        lines.push(`    cur = r.json()["current"]`);
        lines.push(`    return {${pyStr(key)}: f"${String(n.config.place || "Lahore, PK")}: {cur['temperature_2m']}°C, humidity {cur['relative_humidity_2m']}%, wind {cur['wind_speed_10m']} km/h"}`);
        break;
      case "currency":
        lines.push(`    import requests  # frankfurter.app — ECB rates, free, no key`);
        lines.push(`    m = re.search(r"-?\\d+(?:\\.\\d+)?", (${joinedExpr}).replace(",", ""))`);
        lines.push(`    amount = float(m.group()) if m else ${Number(n.config.amount ?? 100)}`);
        lines.push(`    r = requests.get("https://api.frankfurter.app/latest", params={"amount": amount, "from": ${pyStr(String(n.config.from || "USD"))}, "to": ${pyStr(String(n.config.to || "EUR"))}}, timeout=15)`);
        lines.push(`    r.raise_for_status()`);
        lines.push(`    j = r.json()`);
        lines.push(`    return {${pyStr(key)}: f"{amount} ${String(n.config.from || "USD")} = {j['rates'][${pyStr(String(n.config.to || "EUR"))}]} ${String(n.config.to || "EUR")} (ECB {j['date']})"}`);
        break;
      case "wikipedia":
        lines.push(`    import requests  # Wikipedia API — free, no key`);
        lines.push(`    topic = ${pyStr(String(n.config.topic || ""))} or (${joinedExpr}).strip().splitlines()[0][:120]`);
        lines.push(`    s = requests.get("https://en.wikipedia.org/w/api.php", params={"action": "query", "list": "search", "srsearch": topic, "srlimit": 1, "format": "json"}, timeout=15).json()`);
        lines.push(`    title = s["query"]["search"][0]["title"]`);
        lines.push(`    p = requests.get("https://en.wikipedia.org/w/api.php", params={"action": "query", "prop": "extracts", "explaintext": 1, "exintro": 1, "titles": title, "format": "json"}, timeout=15).json()`);
        lines.push(`    page = next(iter(p["query"]["pages"].values()))`);
        lines.push(`    return {${pyStr(key)}: page["title"] + " — " + page.get("extract", "")[:900]}`);
        break;
      case "output":
        lines.push(`    print(${joinedExpr})`);
        lines.push(`    return {${pyStr(key)}: ${joinedExpr}}`);
        break;
    }
    lines.push(``);
  }

  if (nodes.some((n) => n.kind === "retriever")) {
    lines.push(`def retrieve(query: str, top_k: int = 3) -> list[str]:`);
    lines.push(`    raise NotImplementedError("Wire your vector store here — NodeMind demo used TF-IDF over a seeded corpus.")`);
    lines.push(``);
  }
  if (nodes.some((n) => n.kind === "websearch")) {
    lines.push(`def web_search(query: str, top_k: int = 4) -> list[str]:`);
    lines.push(`    raise NotImplementedError("Wire Tavily/Serper/Brave here — NodeMind demo used a seeded index.")`);
    lines.push(``);
  }

  lines.push(`graph = StateGraph(State)`);
  for (const n of nodes) lines.push(`graph.add_node(${pyStr(slugify(n.title))}, ${fn(n)})`);
  const roots = nodes.filter((n) => !flow.edges.some((e) => e.to === n.id));
  for (const r of roots) lines.push(`graph.add_edge(START, ${pyStr(slugify(r.title))})`);
  for (const n of nodes) {
    const outs = flow.edges.filter((e) => e.from === n.id);
    if (n.kind === "condition" && outs.length) {
      const t = outs.find((e) => e.fromPort === "true");
      const f = outs.find((e) => e.fromPort === "false");
      const nameOf = (id?: string) => id ? slugify(flow.nodes.find((x) => x.id === id)?.title || id) : "END";
      lines.push(`graph.add_conditional_edges(${pyStr(slugify(n.title))},`);
      lines.push(`    lambda s: "true" if s.get(${pyStr(slugify(n.title))}, "").startswith("TRUE") else "false",`);
      lines.push(`    {"true": ${pyStr(nameOf(t?.to))}, "false": ${pyStr(nameOf(f?.to))}})`);
    } else {
      for (const e of outs) {
        const target = flow.nodes.find((x) => x.id === e.to);
        if (target) lines.push(`graph.add_edge(${pyStr(slugify(n.title))}, ${pyStr(slugify(target.title))})`);
      }
      if (!outs.length && n.kind !== "output") lines.push(`graph.add_edge(${pyStr(slugify(n.title))}, END)`);
      if (n.kind === "output") lines.push(`graph.add_edge(${pyStr(slugify(n.title))}, END)`);
    }
  }
  lines.push(``);
  lines.push(`app = graph.compile()`);
  lines.push(``);
  lines.push(`if __name__ == "__main__":`);
  lines.push(`    result = app.invoke({"input": ${pyStr(flow.sampleInput.slice(0, 400))}})`);
  lines.push(`    print(json.dumps(result, indent=2)[:2000])`);
  return lines.join("\n") + "\n";
}
