import Link from "next/link";
import HeroCanvas from "@/components/HeroCanvas";
import { NODE_SPECS } from "@/lib/types";
import { SEED_FLOWS } from "@/lib/seed";
import { codegenPython } from "@/lib/engine";

const livePython = codegenPython(SEED_FLOWS[0]).split("\n").slice(0, 40).join("\n");

const TICKER = [
  "● LIVE WEATHER — OPEN-METEO", "● LIVE CURRENCY — FRANKFURTER.APP", "● LIVE WIKIPEDIA",
  "● KEYLESS LLM — POLLINATIONS", "12 NODE TYPES", "LANGGRAPH PYTHON EXPORT",
  "CYCLE DETECTION BEFORE YOU RUN", "BYOK — GROQ / GEMINI / OPENAI / ANTHROPIC",
  "ZERO KEYS · ZERO CARD", "⌘K EVERYTHING",
];

export default function Landing() {
  return (
    <main>
      <header className="topbar">
        <div className="topbar-in">
          <Link href="/" className="logo">
            <img src="/logo.png" alt="" width={34} height={34} />
            <span>NodeMind<small>SIGNAL LAB FOR AI WORKFLOWS</small></span>
          </Link>
          <nav className="topnav">
            <a href="#catalogue">Channels</a>
            <a href="#live">Live APIs</a>
            <a href="#export">Python export</a>
            <a href="#pricing">Signal tiers</a>
            <a href="#faq">FAQ</a>
          </nav>
          <Link href="/login" className="btn btn-sm" style={{ marginLeft: "auto" }}>Sign in</Link>
          <Link href="/app" className="btn btn-sm btn-mint">Open the bench →</Link>
        </div>
      </header>

      {/* full-viewport live canvas hero */}
      <section className="hero">
        <HeroCanvas />
        <div className="hero-overlay">
          <div className="eyebrow reveal">Visual AI workflow builder · Bench NM-00 · signal live</div>
          <h1 className="reveal reveal-1">Wire live signals.<br /><span className="mint">Run the circuit.</span></h1>
          <p className="lede reveal reveal-2">
            Twelve kinds of nodes on a dark bench — three of them call real free APIs the second you press
            run: weather from Open-Meteo, exchange rates from frankfurter.app, facts from Wikipedia, and a
            keyless LLM to fuse it all. No key, no card, no pretend data.
          </p>
          <div className="hero-ctas reveal reveal-3">
            <Link href="/app" className="btn btn-mint">Run the live brief — free</Link>
            <a href="#export" className="btn">See the Python it writes</a>
          </div>
          <div className="hero-stats reveal reveal-4">
            <div><b>12</b><span>node types</span></div>
            <div><b>4</b><span>free live APIs wired</span></div>
            <div><b>0</b><span>keys required</span></div>
          </div>
        </div>
        <div className="ticker" aria-hidden>
          <div className="ticker-track">
            {[...TICKER, ...TICKER].map((t, i) => <span key={i}>{t} ✦</span>)}
          </div>
        </div>
      </section>

      {/* live APIs */}
      <section className="block" id="live">
        <div className="wrap">
          <div className="sec-head">
            <div className="eyebrow">Real signals · no lies</div>
            <h2>Press run. Real data comes back.</h2>
            <p>Every live node prints its source and the time it fetched. If an API is down or rate-limited,
              the node shows the real error — never a made-up number dressed as live.</p>
          </div>
          <div className="scope-grid">
            {[
              { ch: "CH-A", name: "Weather · Open-Meteo", body: "Current temperature, feels-like, humidity, wind and today's range for any coordinates — or just type a city upstream: Lahore, Karachi, London, Dubai…", meta: "api.open-meteo.com · no key · CORS open" },
              { ch: "CH-B", name: "Currency · frankfurter.app", body: "ECB reference exchange rates. The amount is read from your upstream text, so “convert 250” in the input becomes a real 250 USD → EUR conversion with the rate date printed.", meta: "api.frankfurter.app · no key · ECB list" },
              { ch: "CH-C", name: "Wikipedia · live lookup", body: "Searches Wikipedia for your topic and returns the top article's intro with its URL — grounding for the LLM node instead of hallucinated facts.", meta: "en.wikipedia.org · no key · origin=*" },
              { ch: "CH-D", name: "LLM · Pollinations (keyless)", body: "A real language model with no signup. Free tier is rate-limited, so failures fall back to a clearly-labelled local demo composer — or paste your own Groq/Gemini key for speed.", meta: "text.pollinations.ai · no key · rate-limited" },
            ].map((c) => (
              <article key={c.ch} className="scope">
                <div className="scope-head"><span>{c.ch}</span><span className="live-dot">● LIVE</span></div>
                <svg className="scope-wave" viewBox="0 0 300 44" preserveAspectRatio="none" aria-hidden>
                  <path d="M0 22 H38 L52 6 L66 38 L80 22 H128 L142 10 L156 34 L170 22 H300"
                    fill="none" stroke="#3DF5A8" strokeWidth="2" />
                </svg>
                <h3>{c.name}</h3>
                <p>{c.body}</p>
                <div className="scope-meta">{c.meta}</div>
              </article>
            ))}
          </div>
          <figure className="photo-band">
            <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1600&auto=format&fit=crop"
              alt="Close-up of a circuit board with glowing traces and components" loading="lazy" />
            <figcaption>SIGNAL PATH — EVERY WIRE ON THE BENCH CARRIES SOMETHING REAL</figcaption>
          </figure>
        </div>
      </section>

      {/* catalogue */}
      <section className="block" id="catalogue">
        <div className="wrap">
          <div className="sec-head">
            <div className="eyebrow">Channel catalogue · NM-CAT</div>
            <h2>Twelve channels. Every one does its job.</h2>
            <p>The calculator evaluates, the retriever ranks with TF-IDF, the condition really branches,
              and the four LIVE channels call the open internet — all from your browser.</p>
          </div>
          <div className="spec-table">
            <table>
              <thead><tr><th>Code</th><th>Node</th><th>Ports</th><th>What it does on the bench</th></tr></thead>
              <tbody>
                {NODE_SPECS.map((s) => (
                  <tr key={s.kind}>
                    <td className="mono">{s.code}</td>
                    <td><span className="node-tag"><i className={`k-${s.kind}`} />{s.label}</span></td>
                    <td className="mono" style={{ whiteSpace: "nowrap" }}>{s.ports}</td>
                    <td>{s.blurb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* export terminal */}
      <section className="block" id="export">
        <div className="wrap split">
          <div>
            <div className="eyebrow">Code export · generated, not templated</div>
            <h2 className="h2">The circuit <em>is</em> the source code.</h2>
            <p className="body-copy">
              This is the actual generated Python for the live brief in the hero — weather, currency and
              Wikipedia nodes become real <span className="mono">requests</span> calls, the prompt keeps its
              {" {variables}"}, and the graph compiles to LangGraph edges. Rename a node and its state
              field renames with it.
            </p>
            <ul className="check-list">
              <li>Typed <span className="mono">State</span>, one field per node</li>
              <li>Live nodes export as working free-API calls — no key needed to run them</li>
              <li>Conditions become <span className="mono">add_conditional_edges</span> with a router</li>
              <li>Flow JSON export/import for moving circuits between benches</li>
            </ul>
            <div style={{ marginTop: 26, display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/app" className="btn btn-mint">Export your own circuit</Link>
            </div>
          </div>
          <div className="terminal">
            <div className="terminal-head">
              <span className="dots"><i /><i /><i /></span>
              <span>live_signal_brief.py</span><span className="sp" /><span>GENERATED FROM THE GRAPH</span>
            </div>
            <pre>{livePython}{"\n"}<span className="term-dim"># … full file downloads from the bench</span></pre>
          </div>
        </div>
      </section>

      {/* method */}
      <section className="block">
        <div className="wrap">
          <div className="sec-head">
            <div className="eyebrow">Method · three passes</div>
            <h2>Wire it, run it, ship the code.</h2>
          </div>
          <div className="steps">
            <div className="step">
              <span className="no">PASS 01 — WIRE</span>
              <h3>Port to port</h3>
              <p>Click a channel in the catalogue to place it, drag it on the grid, pull a wire from its
                glowing port to the next input. Conditions get T and F ports because real workflows branch.</p>
            </div>
            <div className="step">
              <span className="no">PASS 02 — RUN</span>
              <h3>Watch signals flow</h3>
              <p>NodeMind topologically sorts the graph, flags cycles before you run, then executes node by
                node — live fetches included — with real output, milliseconds and token estimates per node.</p>
            </div>
            <div className="step">
              <span className="no">PASS 03 — EXPORT</span>
              <h3>Take the Python</h3>
              <p>One click turns the circuit into LangGraph code with the free-API calls intact. Your graph,
                your code, no lock-in — autosaved to your browser the whole time.</p>
            </div>
          </div>
          <figure className="photo-band">
            <img src="https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=1600&auto=format&fit=crop"
              alt="Retro electronics and glowing screens on a workbench" loading="lazy" />
            <figcaption>THE BENCH — WHERE SIGNALS GET WIRED BEFORE THEY GET SHIPPED</figcaption>
          </figure>
        </div>
      </section>

      {/* pricing */}
      <section className="block" id="pricing">
        <div className="wrap">
          <div className="sec-head">
            <div className="eyebrow">Pricing · signal tiers</div>
            <h2>Free while it's a signal. Fair when it's a studio.</h2>
            <p>The bench on this page is the whole product — every node, every live API, every export.</p>
          </div>
          <div className="tiers">
            <div className="tier">
              <span className="tname">Signal</span>
              <div className="price">$0<small> forever</small></div>
              <ul>
                <li>Unlimited circuits in your browser</li>
                <li>All 12 node types, real execution</li>
                <li>4 free live APIs — weather, currency, Wikipedia, LLM</li>
                <li>JSON + LangGraph Python export</li>
                <li>BYOK for Groq/Gemini/OpenAI/Anthropic</li>
              </ul>
              <Link href="/app" className="btn" style={{ justifyContent: "center" }}>Start wiring</Link>
            </div>
            <div className="tier hot">
              <span className="tname">Bench</span>
              <div className="price">$12<small> / month</small></div>
              <ul>
                <li>Everything in Signal</li>
                <li>Cloud sync + version history per circuit</li>
                <li>Your own corpora for the retriever (pgvector)</li>
                <li>Scheduled runs + run-history search</li>
                <li>Shareable read-only circuit links</li>
              </ul>
              <Link href="/login" className="btn" style={{ justifyContent: "center" }}>Join the waitlist</Link>
            </div>
            <div className="tier">
              <span className="tname">Array</span>
              <div className="price">$39<small> / seat / month</small></div>
              <ul>
                <li>Everything in Bench</li>
                <li>Multiplayer canvas with live cursors</li>
                <li>Team API keys with per-circuit budgets</li>
                <li>Audit log of every run and export</li>
                <li>SSO + priority support from a human</li>
              </ul>
              <Link href="/login" className="btn" style={{ justifyContent: "center" }}>Talk to us</Link>
            </div>
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="block" id="faq" style={{ paddingBottom: 10 }}>
        <div className="wrap">
          <div className="sec-head">
            <div className="eyebrow">Bench notes · FAQ</div>
            <h2>Questions from the edge of the bench.</h2>
          </div>
          <div className="faq">
            <details>
              <summary>Is the data really live, or seeded to look live?</summary>
              <p>Really live. Weather comes from Open-Meteo, rates from frankfurter.app (ECB reference rates),
                facts from Wikipedia, and the default LLM engine is Pollinations' keyless API. Each live node
                stamps its output with the source and fetch time. If a call fails, you see the real error —
                the only seeded parts are the demo policy corpus and web index, and they're labelled as such.</p>
            </details>
            <details>
              <summary>What if Pollinations is rate-limited?</summary>
              <p>The LLM node falls back to a local demo composer and says so in the output
                (“demo fallback — Pollinations failed: …”). Wait a few seconds and re-run, or paste a free
                Groq/Gemini key in Settings for reliable live calls with the exact same prompt.</p>
            </details>
            <details>
              <summary>Is the exported Python real LangGraph?</summary>
              <p>Yes — each node becomes a function, each wire an edge, each condition a conditional edge.
                Live nodes export as plain <span className="mono">requests</span> calls to the same free APIs,
                so the weather/currency/Wikipedia parts run with no key at all.</p>
            </details>
            <details>
              <summary>Where do my circuits and keys live?</summary>
              <p>In this browser's localStorage — circuits autosave as you wire, and your API key is sent only
                to the provider you chose. Export JSON any time. A PostgreSQL schema ships in the repo for
                when you want a backend.</p>
            </details>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-in">
          <div>
            <Link href="/" className="logo">
              <img src="/logo.png" alt="" width={34} height={34} />
              <span>NodeMind<small>SIGNAL LAB FOR AI WORKFLOWS</small></span>
            </Link>
            <p className="foot-copy">
              A signal lab for AI workflows. Original code, pattern-inspired by the visual-builder
              category (Langflow et al.) — wired, run and exported from scratch.
            </p>
          </div>
          <table className="title-block"><tbody>
            <tr><td>Bench</td><td>NM-00 · LANDING CIRCUIT</td></tr>
            <tr><td>Signal</td><td>LIVE — OPEN-METEO · FRANKFURTER · WIKIPEDIA · POLLINATIONS</td></tr>
            <tr><td>Revision</td><td>D · DEC 2026</td></tr>
            <tr><td>Checked</td><td>DEMO LOGIN demo@nodemind.app</td></tr>
          </tbody></table>
        </div>
      </footer>
    </main>
  );
}
