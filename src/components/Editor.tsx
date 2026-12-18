"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Flow, FlowNode, NodeKind } from "@/lib/types";
import { NODE_SPECS, SPEC_BY_KIND, slugify, uid } from "@/lib/types";
import { SEED_FLOWS, blankFlow } from "@/lib/seed";
import { codegenPython, estimateTokens, executeNode, topoOrder, validateFlow } from "@/lib/engine";

const NODE_W = 212;
const portY = (node: FlowNode, port: string) =>
  node.kind === "condition" ? (port === "true" ? 26 : 56) : 34;

type NodeStatus = { state: "idle" | "running" | "done" | "error" | "skipped"; ms?: number; tokens?: number };
interface LogEntry { nodeId: string; title: string; kind: NodeKind; text: string; ms?: number; tokens?: number; state: string }
interface Toast { id: string; msg: string; undo?: () => void }
interface Settings { provider: string; apiKey: string; model: string; snap: boolean }

const download = (name: string, text: string, type = "text/plain") => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 800);
};

export default function Editor() {
  const [flows, setFlows] = useState<Flow[]>(SEED_FLOWS);
  const [activeId, setActiveId] = useState(SEED_FLOWS[0].id);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 30, y: 40 });
  const [zoom, setZoom] = useState(0.82);
  const [tab, setTab] = useState<"inspector" | "run">("inspector");
  const [leftOpen, setLeftOpen] = useState(false);
  const [runInput, setRunInput] = useState(SEED_FLOWS[0].sampleInput);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<Record<string, NodeStatus>>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [finals, setFinals] = useState<{ title: string; text: string }[]>([]);
  const [runMeta, setRunMeta] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [modal, setModal] = useState<null | "settings" | "python" | "palette">(null);
  const [paletteQ, setPaletteQ] = useState("");
  const [paletteSel, setPaletteSel] = useState(0);
  const [settings, setSettings] = useState<Settings>({ provider: "groq", apiKey: "", model: "", snap: true });
  const [tempEdge, setTempEdge] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [totalRuns, setTotalRuns] = useState(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<null | { type: string; nodeId?: string; fromId?: string; fromPort?: string; startX: number; startY: number; origX: number; origY: number; moved: boolean }>(null);
  const cancelRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef({ pan, zoom, flows, activeId, settings });
  stateRef.current = { pan, zoom, flows, activeId, settings };

  const flow = flows.find((f) => f.id === activeId) || flows[0];
  const validation = useMemo(() => (flow ? validateFlow(flow) : { errors: [], warnings: [] }), [flow]);
  const selNode = flow?.nodes.find((n) => n.id === selected) || null;
  const selEdge = flow?.edges.find((e) => e.id === selectedEdge) || null;

  /* ----- persistence ----- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("nodemind-v2");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.flows) && parsed.flows.length) {
          setFlows(parsed.flows);
          const act = parsed.flows.find((f: Flow) => f.id === parsed.activeId) || parsed.flows[0];
          setActiveId(act.id); setRunInput(act.sampleInput || "");
        }
      }
      const s = localStorage.getItem("nodemind-settings-v1");
      if (s) setSettings((prev) => ({ ...prev, ...JSON.parse(s) }));
      setTotalRuns(Number(localStorage.getItem("nodemind-runs") || 0));
    } catch { /* fresh seed */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      localStorage.setItem("nodemind-v2", JSON.stringify({ flows, activeId }));
      setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    }, 350);
    return () => clearTimeout(t);
  }, [flows, activeId, loaded]);

  useEffect(() => {
    if (loaded) localStorage.setItem("nodemind-settings-v1", JSON.stringify(settings));
  }, [settings, loaded]);

  const toast = useCallback((msg: string, undo?: () => void) => {
    const id = uid("t");
    setToasts((ts) => [...ts.slice(-2), { id, msg, undo }]);
    setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 6500);
  }, []);

  const updateFlow = useCallback((fn: (f: Flow) => Flow) => {
    setFlows((fs) => fs.map((f) => (f.id === stateRef.current.activeId ? { ...fn(f), updated: new Date().toISOString().slice(0, 10) } : f)));
  }, []);

  const snapshotUndo = useCallback((msg: string) => {
    const snap = JSON.stringify(stateRef.current.flows);
    const act = stateRef.current.activeId;
    toast(msg, () => { setFlows(JSON.parse(snap)); setActiveId(act); });
  }, [toast]);

  /* ----- flow CRUD ----- */
  const switchFlow = (id: string) => {
    const f = flows.find((x) => x.id === id);
    if (!f) return;
    setActiveId(id); setSelected(null); setSelectedEdge(null);
    setStatus({}); setLog([]); setFinals([]); setRunMeta("");
    setRunInput(f.sampleInput || ""); setLeftOpen(false);
    setTimeout(() => fitView(f), 30);
  };
  const newFlow = () => {
    const f = blankFlow(uid("flow"), `Untitled circuit ${flows.length + 1}`);
    setFlows((fs) => [...fs, f]);
    setTimeout(() => switchFlow(f.id), 10);
    toast("New circuit on the bench — Input → Prompt → LLM → Output, ready to rewire.");
  };
  const duplicateFlow = (id: string) => {
    const src = flows.find((f) => f.id === id); if (!src) return;
    const copy: Flow = JSON.parse(JSON.stringify(src));
    copy.id = uid("flow"); copy.name = `${src.name} (copy)`;
    setFlows((fs) => [...fs, copy]);
    toast(`Duplicated “${src.name}”.`);
  };
  const deleteFlow = (id: string) => {
    if (flows.length <= 1) { toast("Keep at least one circuit on the bench."); return; }
    snapshotUndo("Circuit deleted.");
    setFlows((fs) => {
      const next = fs.filter((f) => f.id !== id);
      if (id === activeId) { setActiveId(next[0].id); setRunInput(next[0].sampleInput || ""); }
      return next;
    });
  };

  /* ----- node / edge ops ----- */
  const addNode = (kind: NodeKind) => {
    const spec = SPEC_BY_KIND[kind];
    const wrap = wrapRef.current;
    const cx = wrap ? (wrap.clientWidth / 2 - pan.x) / zoom - NODE_W / 2 : 200;
    const cy = wrap ? (wrap.clientHeight / 2 - pan.y) / zoom - 60 : 200;
    const jitter = (flow.nodes.length % 5) * 26;
    const node: FlowNode = {
      id: uid("n"), kind, title: spec.label, x: Math.round(cx + jitter), y: Math.round(cy + jitter),
      config: { ...spec.defaults },
    };
    updateFlow((f) => ({ ...f, nodes: [...f.nodes, node] }));
    setSelected(node.id); setSelectedEdge(null); setTab("inspector");
    toast(`${spec.label} placed — drag from its round port to wire it in.`);
  };
  const deleteNode = (id: string) => {
    const n = flow.nodes.find((x) => x.id === id);
    snapshotUndo(`Deleted “${n?.title}” and its wires.`);
    updateFlow((f) => ({ ...f, nodes: f.nodes.filter((x) => x.id !== id), edges: f.edges.filter((e) => e.from !== id && e.to !== id) }));
    setSelected(null);
  };
  const duplicateNode = (id: string) => {
    const n = flow.nodes.find((x) => x.id === id); if (!n) return;
    const copy: FlowNode = { ...JSON.parse(JSON.stringify(n)), id: uid("n"), title: `${n.title} copy`, x: n.x + 34, y: n.y + 34 };
    updateFlow((f) => ({ ...f, nodes: [...f.nodes, copy] }));
    setSelected(copy.id);
  };
  const deleteEdge = (id: string) => {
    snapshotUndo("Wire removed.");
    updateFlow((f) => ({ ...f, edges: f.edges.filter((e) => e.id !== id) }));
    setSelectedEdge(null);
  };
  const patchNode = (id: string, patch: Partial<FlowNode>) =>
    updateFlow((f) => ({ ...f, nodes: f.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  const patchConfig = (id: string, key: string, value: string | number) =>
    updateFlow((f) => ({ ...f, nodes: f.nodes.map((n) => (n.id === id ? { ...n, config: { ...n.config, [key]: value } } : n)) }));

  /* ----- canvas geometry ----- */
  const fitView = useCallback((f?: Flow) => {
    const target = f || stateRef.current.flows.find((x) => x.id === stateRef.current.activeId);
    const wrap = wrapRef.current;
    if (!target || !wrap || !target.nodes.length) return;
    const minX = Math.min(...target.nodes.map((n) => n.x));
    const maxX = Math.max(...target.nodes.map((n) => n.x + NODE_W));
    const minY = Math.min(...target.nodes.map((n) => n.y));
    const maxY = Math.max(...target.nodes.map((n) => n.y + 150));
    const z = Math.min(1.05, Math.max(0.32, Math.min(wrap.clientWidth / (maxX - minX + 90), wrap.clientHeight / (maxY - minY + 90))));
    setZoom(z);
    setPan({ x: (wrap.clientWidth - (maxX - minX) * z) / 2 - minX * z, y: (wrap.clientHeight - (maxY - minY) * z) / 2 - minY * z });
  }, []);

  useEffect(() => { if (loaded) fitView(); }, [loaded, fitView]);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    const { pan: p, zoom: z } = stateRef.current;
    return { x: (clientX - rect.left - p.x) / z, y: (clientY - rect.top - p.y) / z };
  };

  useEffect(() => {
    const move = (ev: PointerEvent) => {
      const d = dragRef.current; if (!d) return;
      const { zoom: z, settings: s } = stateRef.current;
      const dx = (ev.clientX - d.startX) / z, dy = (ev.clientY - d.startY) / z;
      if (Math.abs(ev.clientX - d.startX) + Math.abs(ev.clientY - d.startY) > 3) d.moved = true;
      if (d.type === "pan") {
        setPan({ x: d.origX + (ev.clientX - d.startX), y: d.origY + (ev.clientY - d.startY) });
      } else if (d.type === "node" && d.nodeId) {
        let nx = d.origX + dx, ny = d.origY + dy;
        if (s.snap) { nx = Math.round(nx / 13) * 13; ny = Math.round(ny / 13) * 13; }
        const id = d.nodeId;
        setFlows((fs) => fs.map((f) => f.id === stateRef.current.activeId
          ? { ...f, nodes: f.nodes.map((n) => (n.id === id ? { ...n, x: Math.round(nx), y: Math.round(ny) } : n)) } : f));
      } else if (d.type === "connect") {
        const w = toWorld(ev.clientX, ev.clientY);
        setTempEdge((t) => (t ? { ...t, x2: w.x, y2: w.y } : t));
      }
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current; dragRef.current = null;
      if (!d) return;
      if (d.type === "connect" && d.fromId) {
        const w = toWorld(ev.clientX, ev.clientY);
        const f = stateRef.current.flows.find((x) => x.id === stateRef.current.activeId)!;
        const target = f.nodes.find((n) => n.id !== d.fromId && n.kind !== "input" &&
          Math.hypot(w.x - n.x, w.y - (n.y + 34)) < 34);
        setTempEdge(null);
        if (target) {
          const exists = f.edges.some((e) => e.from === d.fromId && e.to === target.id && e.fromPort === d.fromPort);
          if (exists) toast("That wire already exists.");
          else {
            setFlows((fs) => fs.map((x) => x.id === f.id
              ? { ...x, edges: [...x.edges, { id: uid("e"), from: d.fromId!, to: target.id, fromPort: d.fromPort || "out" }] } : x));
            toast(`Wired → “${target.title}”.`);
          }
        }
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [toast]);

  const onWheel = (ev: React.WheelEvent) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    const mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
    const nz = Math.min(1.6, Math.max(0.32, zoom * (ev.deltaY < 0 ? 1.09 : 0.92)));
    setPan({ x: mx - ((mx - pan.x) / zoom) * nz, y: my - ((my - pan.y) / zoom) * nz });
    setZoom(nz);
  };

  /* ----- run ----- */
  const runFlow = async () => {
    if (running || !flow) return;
    const v = validateFlow(flow);
    setTab("run");
    if (v.errors.length) { toast("Fix the errors in the run panel first — the graph can't execute yet."); return; }
    cancelRef.current = false;
    setRunning(true); setLog([]); setFinals([]); setRunMeta("");
    setStatus(Object.fromEntries(flow.nodes.map((n) => [n.id, { state: "idle" as const }])));
    const { order } = topoOrder(flow);
    const outputs = new Map<string, string>();
    const activeEdges = new Set<string>();
    const gatedEdges = new Set<string>(); // condition branches not taken — they gate their target
    const doneOk = new Set<string>();
    const t0 = performance.now();
    let totalTokens = 0;
    const byok = settings.apiKey.trim() ? { provider: settings.provider, apiKey: settings.apiKey, model: settings.model } : null;

    for (const id of order) {
      if (cancelRef.current) { toast("Run stopped."); break; }
      const node = flow.nodes.find((n) => n.id === id)!;
      const incoming = flow.edges.filter((e) => e.to === id);
      const reachable = node.kind === "input" || incoming.length === 0 ||
        (incoming.some((e) => activeEdges.has(e.id)) && !incoming.some((e) => gatedEdges.has(e.id)));
      if (!reachable) {
        setStatus((s) => ({ ...s, [id]: { state: "skipped" } }));
        setLog((l) => [...l, { nodeId: id, title: node.title, kind: node.kind, text: "Skipped — its branch wasn't taken.", state: "skip" }]);
        continue;
      }
      setStatus((s) => ({ ...s, [id]: { state: "running" } }));
      setLog((l) => [...l, { nodeId: id, title: node.title, kind: node.kind, text: "…", state: "run" }]);
      const start = performance.now();
      try {
        const result = await executeNode(flow, node, {
          userInput: runInput, outputs, byok,
          onStream: (nid, partial) => setLog((l) => l.map((e) => (e.nodeId === nid ? { ...e, text: partial } : e))),
        });
        const ms = Math.max(1, Math.round(performance.now() - start));
        const tokens = estimateTokens(result.output);
        totalTokens += tokens;
        outputs.set(id, result.output);
        doneOk.add(id);
        for (const e of flow.edges.filter((x) => x.from === id)) {
          if (node.kind === "condition") {
            if ((result.branch && e.fromPort === "true") || (!result.branch && e.fromPort === "false")) activeEdges.add(e.id);
            else gatedEdges.add(e.id);
          } else activeEdges.add(e.id);
        }
        setStatus((s) => ({ ...s, [id]: { state: "done", ms, tokens } }));
        setLog((l) => l.map((e) => (e.nodeId === id ? { ...e, text: result.output, ms, tokens, state: "ok" } : e)));
        if (node.kind === "output") setFinals((fs) => [...fs, { title: node.title, text: result.output }]);
      } catch (err) {
        const ms = Math.max(1, Math.round(performance.now() - start));
        const msg = err instanceof Error ? err.message : String(err);
        setStatus((s) => ({ ...s, [id]: { state: "error", ms } }));
        setLog((l) => l.map((e) => (e.nodeId === id ? { ...e, text: `Error: ${msg}`, ms, state: "err" } : e)));
        toast(`“${node.title}” failed — downstream nodes on that path were skipped.`);
      }
      await new Promise((r) => setTimeout(r, 130));
    }
    const totalMs = Math.round(performance.now() - t0);
    setRunMeta(`${doneOk.size}/${flow.nodes.length} nodes · ${totalMs.toLocaleString()} ms · ~${totalTokens.toLocaleString()} tokens · ${byok ? `live ${byok.provider}` : "free live APIs"}`);
    const runs = totalRuns + 1;
    setTotalRuns(runs);
    localStorage.setItem("nodemind-runs", String(runs));
    setRunning(false);
  };

  /* ----- export / import ----- */
  const exportJSON = () => { download(`${slugify(flow.name)}.flow.json`, JSON.stringify(flow, null, 2), "application/json"); toast("Flow JSON downloaded."); };
  const exportPython = () => setModal("python");
  const importJSON = (file: File) => {
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text);
        if (!parsed.nodes || !parsed.edges) throw new Error("shape");
        const f: Flow = { ...parsed, id: uid("flow"), name: `${parsed.name || "Imported flow"} (imported)` };
        setFlows((fs) => [...fs, f]);
        setTimeout(() => switchFlow(f.id), 10);
        toast(`Imported “${f.name}” — ${f.nodes.length} nodes, ${f.edges.length} wires.`);
      } catch { toast("That file isn't a NodeMind flow JSON."); }
    });
  };

  /* ----- keyboard ----- */
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault(); setPaletteQ(""); setPaletteSel(0); setModal("palette"); return;
      }
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "s") { ev.preventDefault(); toast("Autosaved to this browser — every change, as you make it."); return; }
      if (ev.key === "Escape") { setModal(null); setSelected(null); setSelectedEdge(null); return; }
      if (typing || modal) return;
      if ((ev.key === "Delete" || ev.key === "Backspace")) {
        if (selected) deleteNode(selected);
        else if (selectedEdge) deleteEdge(selectedEdge);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const paletteActions = useMemo(() => {
    const acts: { label: string; hint: string; run: () => void }[] = [
      { label: "Run flow", hint: "execute graph", run: runFlow },
      { label: "Fit canvas to flow", hint: "zoom", run: () => fitView() },
      { label: "Export Python (LangGraph)", hint: ".py", run: exportPython },
      { label: "Export flow JSON", hint: ".json", run: exportJSON },
      { label: "New circuit", hint: "flow", run: newFlow },
      { label: "Settings & API key", hint: "BYOK", run: () => setModal("settings") },
      ...NODE_SPECS.map((s) => ({ label: `Add node: ${s.label}`, hint: s.code, run: () => addNode(s.kind) })),
      ...flows.filter((f) => f.id !== activeId).map((f) => ({ label: `Open circuit: ${f.name}`, hint: `${f.nodes.length} nodes`, run: () => switchFlow(f.id) })),
    ];
    const q = paletteQ.trim().toLowerCase();
    return q ? acts.filter((a) => a.label.toLowerCase().includes(q)) : acts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paletteQ, flows, activeId, flow, running, settings, runInput]);

  if (!flow) return <div className="ed" />;
  const byokOn = !!settings.apiKey.trim();
  const pythonCode = modal === "python" ? codegenPython(flow) : "";

  const edgePath = (x1: number, y1: number, x2: number, y2: number) => {
    const bend = Math.max(46, Math.abs(x2 - x1) / 2);
    return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
  };
  const nodeById = (id: string) => flow.nodes.find((n) => n.id === id);

  return (
    <div className="ed">
      {/* top bar */}
      <header className="ed-top">
        <button className="icon-btn" onClick={() => setLeftOpen((o) => !o)} aria-label="Toggle circuits panel">☰</button>
        <Link href="/" className="logo"><img src="/logo.png" alt="" width={30} height={30} />NodeMind</Link>
        <input className="flow-name" value={flow.name} aria-label="Flow name"
          onChange={(e) => updateFlow((f) => ({ ...f, name: e.target.value }))} />
        <span className="chip">{flow.nodes.length} nodes · {flow.edges.length} wires</span>
        <span className="chip" style={{ borderColor: "var(--mint)", color: "var(--mint)" }}>
          {byokOn ? `LIVE · YOUR ${settings.provider.toUpperCase()} KEY` : "LIVE FREE APIs · NO KEY"}
        </span>
        <span className="saved-dot">{savedAt ? <>autosaved <b>{savedAt}</b></> : "autosave on"}</span>
        <div className="ed-actions">
          <button className="icon-btn" onClick={() => { setPaletteQ(""); setModal("palette"); }}>⌘K</button>
          <button className="icon-btn" onClick={exportJSON}>Export JSON</button>
          <button className="icon-btn" onClick={() => fileRef.current?.click()}>Import</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) importJSON(f); e.target.value = ""; }} />
          <button className="icon-btn blue" onClick={exportPython}>Export Python</button>
          <button className="icon-btn" onClick={() => setModal("settings")}>Settings</button>
          {running
            ? <button className="icon-btn primary" onClick={() => { cancelRef.current = true; }}>■ Stop</button>
            : <button className="icon-btn primary" onClick={runFlow}>▶ Run flow</button>}
        </div>
      </header>

      <div className="ed-main">
        <nav className="ed-rail" aria-label="Bench sections">
          <button className={!leftOpen ? "active" : ""} title="Circuits & catalogue" onClick={() => setLeftOpen((o) => !o)}>▦<small>Nodes</small></button>
          <button title="Run panel" onClick={() => setTab("run")}>▶<small>Run</small></button>
          <button title="Inspector" onClick={() => setTab("inspector")}>◎<small>Inspect</small></button>
          <button title="Export Python" onClick={exportPython}>{"</>"}<small>Python</small></button>
          <button title="Settings & API key" onClick={() => setModal("settings")}>⚙<small>Keys</small></button>
          <span className="rail-live" title="Live free APIs wired">●<small>Live</small></span>
        </nav>
        {/* left: circuits + palette */}
        <aside className={`ed-left${leftOpen ? " open" : ""}`}>
          <h4>Circuits on the bench</h4>
          {flows.map((f) => (
            <div key={f.id} className={`flow-item${f.id === activeId ? " active" : ""}`} onClick={() => switchFlow(f.id)}>
              <b>{f.name}</b>
              <span>{f.nodes.length} nodes · rev. {f.updated}</span>
              <div className="row" onClick={(e) => e.stopPropagation()}>
                <button className="mini-btn" onClick={() => duplicateFlow(f.id)}>Duplicate</button>
                <button className="mini-btn danger" onClick={() => deleteFlow(f.id)}>Delete</button>
              </div>
            </div>
          ))}
          <button className="btn btn-sm" style={{ width: "100%", justifyContent: "center" }} onClick={newFlow}>+ New circuit</button>
          <h4 style={{ marginTop: 22 }}>Signal catalogue — click to place</h4>
          <div className="palette">
            {NODE_SPECS.map((s) => (
              <button key={s.kind} className="pal-item" onClick={() => addNode(s.kind)} title={s.blurb}>
                <i className={`k-${s.kind}`} />{s.label}<small>{s.code}</small>
              </button>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 16 }}>
            Drag a node's round port onto another node's left port to wire them.
            {totalRuns > 0 && <> You've run {totalRuns} flow{totalRuns === 1 ? "" : "s"} on this bench.</>}
          </p>
        </aside>

        {/* canvas */}
        <div className="ed-canvas-wrap" ref={wrapRef} onWheel={onWheel}
          style={{ backgroundSize: `${26 * zoom}px ${26 * zoom}px`, backgroundPosition: `${pan.x}px ${pan.y}px` }}
          onPointerDown={(ev) => {
            if ((ev.target as HTMLElement).closest(".gnode,.canvas-tools,.minimap")) return;
            dragRef.current = { type: "pan", startX: ev.clientX, startY: ev.clientY, origX: pan.x, origY: pan.y, moved: false };
            setSelected(null); setSelectedEdge(null);
          }}>
          <div className="canvas-hint">drag background to pan · scroll to zoom · drag port → port to wire · Del removes selection</div>
          <div className="ed-canvas" style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})` }}>
            <svg className="edges" width="10" height="10">
              {flow.edges.map((e) => {
                const a = nodeById(e.from), b = nodeById(e.to);
                if (!a || !b) return null;
                const st = status[e.from]?.state;
                const cls = selectedEdge === e.id ? "selected" : running && st === "running" ? "active" : st === "skipped" ? "dim" : "";
                return (
                  <g key={e.id}>
                    <path d={edgePath(a.x + NODE_W, a.y + portY(a, e.fromPort), b.x, b.y + 34)}
                      stroke="transparent" strokeWidth={16} fill="none" style={{ pointerEvents: "stroke", cursor: "pointer" }}
                      onClick={(ev) => { ev.stopPropagation(); setSelectedEdge(e.id); setSelected(null); setTab("inspector"); }} />
                    <path className={`edge-path ${cls}`}
                      d={edgePath(a.x + NODE_W, a.y + portY(a, e.fromPort), b.x, b.y + 34)} />
                    <circle cx={b.x} cy={b.y + 34} r={3.4} fill="var(--blue)" />
                  </g>
                );
              })}
              {tempEdge && <path className="temp-edge" d={edgePath(tempEdge.x1, tempEdge.y1, tempEdge.x2, tempEdge.y2)} />}
            </svg>

            {flow.nodes.map((node) => {
              const spec = SPEC_BY_KIND[node.kind];
              const st = status[node.id];
              const cfgPreview =
                node.kind === "prompt" ? String(node.config.template || "").slice(0, 110)
                : node.kind === "llm" ? `${node.config.engine || "pollinations-free"} · temp ${node.config.temperature}`
                : node.kind === "calculator" ? `${node.config.expression}  (${node.config.label || ""})`
                : node.kind === "condition" ? `${node.config.mode}: “${node.config.test}”`
                : node.kind === "transform" ? `${node.config.op}${node.config.arg ? ` · ${node.config.arg}` : ""}`
                : node.kind === "retriever" ? `top-${node.config.topK} · ${node.config.corpus}`
                : node.kind === "websearch" ? `top-${node.config.topK} · demo index`
                : node.kind === "weather" ? `● LIVE ${node.config.place} · ${node.config.latitude}, ${node.config.longitude}`
                : node.kind === "currency" ? `● LIVE ${node.config.amount} ${node.config.from} → ${node.config.to}`
                : node.kind === "wikipedia" ? `● LIVE ${node.config.topic || "topic from upstream"}`
                : node.kind === "input" ? `{${node.config.variable}} ← run panel`
                : `render: ${node.config.format}`;
              return (
                <div key={node.id} className={`gnode${selected === node.id ? " selected" : ""}${st ? ` ${st.state}` : ""}`}
                  style={{ left: node.x, top: node.y }}
                  onPointerDown={(ev) => ev.stopPropagation()}
                  onClick={() => { setSelected(node.id); setSelectedEdge(null); }}>
                  <div className="gnode-head"
                    onPointerDown={(ev) => {
                      ev.stopPropagation();
                      setSelected(node.id); setSelectedEdge(null);
                      dragRef.current = { type: "node", nodeId: node.id, startX: ev.clientX, startY: ev.clientY, origX: node.x, origY: node.y, moved: false };
                    }}>
                    <i className={`k-${node.kind}`} /><b>{node.title}</b><span className="code">{spec.code}</span>
                  </div>
                  <div className="gnode-body">
                    {spec.label}
                    <div className="cfg">{cfgPreview}</div>
                  </div>
                  <div className="gnode-foot">
                    {st?.state === "running" && <span className="status-pill run">running…</span>}
                    {st?.state === "done" && <span className="status-pill ok">✓ {st.ms} ms · ~{st.tokens} tok</span>}
                    {st?.state === "error" && <span className="status-pill err">error</span>}
                    {st?.state === "skipped" && <span className="status-pill">skipped</span>}
                  </div>
                  {node.kind !== "input" && <span className="port in" title="input port" />}
                  {node.kind === "condition" ? (
                    <>
                      <span className="port-label" style={{ left: NODE_W - 22, top: 26 }}>T</span>
                      <span className="port-label" style={{ left: NODE_W - 22, top: 56 }}>F</span>
                      {(["true", "false"] as const).map((p) => (
                        <button key={p} className={`port ${p}`} aria-label={`${p} port`}
                          onPointerDown={(ev) => {
                            ev.stopPropagation();
                            dragRef.current = { type: "connect", fromId: node.id, fromPort: p, startX: ev.clientX, startY: ev.clientY, origX: 0, origY: 0, moved: false };
                            setTempEdge({ x1: node.x + NODE_W, y1: node.y + portY(node, p), x2: node.x + NODE_W + 30, y2: node.y + portY(node, p) });
                          }} />
                      ))}
                    </>
                  ) : node.kind !== "output" && (
                    <button className="port out" aria-label="output port — drag to wire"
                      onPointerDown={(ev) => {
                        ev.stopPropagation();
                        dragRef.current = { type: "connect", fromId: node.id, fromPort: "out", startX: ev.clientX, startY: ev.clientY, origX: 0, origY: 0, moved: false };
                        setTempEdge({ x1: node.x + NODE_W, y1: node.y + 34, x2: node.x + NODE_W + 30, y2: node.y + 34 });
                      }} />
                  )}
                </div>
              );
            })}
          </div>

          <div className="canvas-tools">
            <button className="icon-btn" onClick={() => setZoom((z) => Math.min(1.6, z * 1.18))}>＋</button>
            <button className="icon-btn" onClick={() => setZoom((z) => Math.max(0.32, z * 0.85))}>－</button>
            <button className="icon-btn" onClick={() => fitView()}>Fit</button>
            <span className="chip">{Math.round(zoom * 100)}%</span>
          </div>

          {/* minimap */}
          {flow.nodes.length > 0 && (() => {
            const minX = Math.min(...flow.nodes.map((n) => n.x)) - 60;
            const maxX = Math.max(...flow.nodes.map((n) => n.x + NODE_W)) + 60;
            const minY = Math.min(...flow.nodes.map((n) => n.y)) - 60;
            const maxY = Math.max(...flow.nodes.map((n) => n.y + 150)) + 60;
            const sx = 172 / (maxX - minX), sy = 112 / (maxY - minY), s = Math.min(sx, sy);
            const wrap = wrapRef.current;
            return (
              <div className="minimap" aria-hidden>
                {flow.nodes.map((n) => (
                  <span key={n.id} className={`mm-node k-${n.kind}`} style={{
                    left: (n.x - minX) * s, top: (n.y - minY) * s, width: NODE_W * s, height: Math.max(5, 92 * s),
                  }} />
                ))}
                {wrap && <span className="mm-view" style={{
                  left: (-pan.x / zoom - minX) * s, top: (-pan.y / zoom - minY) * s,
                  width: (wrap.clientWidth / zoom) * s, height: (wrap.clientHeight / zoom) * s,
                }} />}
              </div>
            );
          })()}
        </div>

        {/* right: inspector / run */}
        <aside className="ed-right">
          <div className="ed-tabs">
            <button className={tab === "inspector" ? "active" : ""} onClick={() => setTab("inspector")}>Inspector</button>
            <button className={tab === "run" ? "active" : ""} onClick={() => setTab("run")}>Run {running ? "●" : ""}</button>
          </div>
          <div className="ed-panel">
            {tab === "inspector" && (
              selNode ? (
                <div className="group">
                  <div className="insp-head">
                    <i className={`k-${selNode.kind}`} />
                    <div style={{ minWidth: 0 }}>
                      <h3>{SPEC_BY_KIND[selNode.kind].label}</h3>
                      <p>{SPEC_BY_KIND[selNode.kind].blurb}</p>
                    </div>
                  </div>
                  <div>
                    <label className="flabel">Node title (variable: {"{"}{slugify(selNode.title)}{"}"})</label>
                    <input className="field" value={selNode.title} onChange={(e) => patchNode(selNode.id, { title: e.target.value })} />
                  </div>
                  {SPEC_BY_KIND[selNode.kind].fields.map((f) => (
                    <div key={f.key}>
                      <label className="flabel">{f.label}</label>
                      {f.type === "textarea" ? (
                        <textarea className="field" rows={f.rows || 4} value={String(selNode.config[f.key] ?? "")}
                          onChange={(e) => patchConfig(selNode.id, f.key, e.target.value)} />
                      ) : f.type === "select" ? (
                        <select className="field" value={String(selNode.config[f.key] ?? "")}
                          onChange={(e) => patchConfig(selNode.id, f.key, e.target.value)}>
                          {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : f.type === "range" ? (
                        <div className="range-row">
                          <input type="range" min={f.min} max={f.max} step={f.step}
                            value={Number(selNode.config[f.key] ?? f.min ?? 0)}
                            onChange={(e) => patchConfig(selNode.id, f.key, Number(e.target.value))} />
                          <output>{selNode.config[f.key]}</output>
                        </div>
                      ) : (
                        <input className="field" type={f.type === "number" ? "number" : "text"}
                          value={String(selNode.config[f.key] ?? "")}
                          onChange={(e) => patchConfig(selNode.id, f.key, f.type === "number" ? Number(e.target.value) : e.target.value)} />
                      )}
                      {f.hint && <div className="hint">{f.hint}</div>}
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="icon-btn" onClick={() => duplicateNode(selNode.id)}>Duplicate node</button>
                    <button className="icon-btn" style={{ color: "var(--red)" }} onClick={() => deleteNode(selNode.id)}>Delete node</button>
                  </div>
                  <p className="hint">Position {Math.round(selNode.x)}, {Math.round(selNode.y)} · {SPEC_BY_KIND[selNode.kind].code} · ports {SPEC_BY_KIND[selNode.kind].ports}</p>
                </div>
              ) : selEdge ? (
                <div className="group">
                  <div className="insp-head"><div>
                    <h3>Wire</h3>
                    <p>“{nodeById(selEdge.from)?.title}” {selEdge.fromPort !== "out" ? `(${selEdge.fromPort.toUpperCase()} branch) ` : ""}→ “{nodeById(selEdge.to)?.title}”</p>
                  </div></div>
                  <button className="icon-btn" style={{ color: "var(--red)", justifyContent: "center" }} onClick={() => deleteEdge(selEdge.id)}>Remove this wire</button>
                </div>
              ) : (
                <div className="group">
                  <div className="insp-head"><div>
                    <h3>{flow.name}</h3><p>{flow.desc}</p>
                  </div></div>
                  <div>
                    <label className="flabel">Circuit description</label>
                    <textarea className="field" rows={3} value={flow.desc}
                      onChange={(e) => updateFlow((f) => ({ ...f, desc: e.target.value }))} />
                  </div>
                  <div>
                    <label className="flabel">Sample run input</label>
                    <textarea className="field" rows={4} value={flow.sampleInput}
                      onChange={(e) => { updateFlow((f) => ({ ...f, sampleInput: e.target.value })); setRunInput(e.target.value); }} />
                  </div>
                  {validation.errors.map((e) => <div key={e} className="err-box">⛔ {e}</div>)}
                  {validation.warnings.map((w) => <div key={w} className="warn-box">⚠ {w}</div>)}
                  {!validation.errors.length && !validation.warnings.length &&
                    <div className="ok-box">✓ Graph checks out — no cycles, every node wired. Hit ▶ Run flow.</div>}
                  <p className="hint">Click a node to edit its config. Click a wire to remove it. Everything autosaves to this browser.</p>
                </div>
              )
            )}

            {tab === "run" && (
              <div>
                <label className="flabel">Run input → Input node</label>
                <textarea className="field" rows={6} value={runInput} onChange={(e) => setRunInput(e.target.value)}
                  placeholder={String(flow.nodes.find((n) => n.kind === "input")?.config.placeholder || "Type the run input…")} />
                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  {running
                    ? <button className="btn btn-red" onClick={() => { cancelRef.current = true; }}>■ Stop run</button>
                    : <button className="btn btn-red" onClick={runFlow}>▶ Run “{flow.name}”</button>}
                  <button className="btn" onClick={() => setRunInput(flow.sampleInput)}>Reset sample</button>
                </div>
                <p className="hint" style={{ marginTop: 10 }}>
                  {byokOn
                    ? <>LLM nodes call <b>{settings.provider}</b> live with your key (stored only in this browser). Weather/currency/Wikipedia nodes always call their free APIs.</>
                    : <>Weather, currency and Wikipedia nodes fetch <b>real live data</b> (free APIs, no key). LLM nodes use the free Pollinations API unless set to demo-local.</>}
                </p>
                {validation.errors.map((e) => <div key={e} className="err-box" style={{ marginTop: 10 }}>⛔ {e}</div>)}
                {validation.warnings.map((w) => <div key={w} className="warn-box" style={{ marginTop: 10 }}>⚠ {w}</div>)}
                {runMeta && <div className="ok-box" style={{ marginTop: 12 }}>Run complete — {runMeta}</div>}
                {finals.map((f, i) => (
                  <div key={i} className="final-out">
                    <h5>⬢ {f.title}</h5>
                    <pre>{f.text}</pre>
                    <button className="mini-btn" style={{ marginTop: 10 }}
                      onClick={() => { navigator.clipboard?.writeText(f.text); toast("Output copied."); }}>Copy output</button>
                  </div>
                ))}
                <div className="run-log">
                  {log.length === 0 && (
                    <div className="empty-note"><span className="hand">nothing run yet —</span>
                      press ▶ and watch each node light up in topological order, with its real output, time and token estimate.</div>
                  )}
                  {log.map((e, i) => (
                    <div key={`${e.nodeId}-${i}`} className={`log-entry${e.state === "err" ? " err" : e.state === "skip" ? " skip" : ""}`}>
                      <div className="log-head">
                        <span className={`node-tag`}><i className={`k-${e.kind}`} /></span>
                        <b>{e.title}</b>
                        <span className="meta">{e.state === "run" ? "running…" : e.ms !== undefined ? `${e.ms} ms${e.tokens ? ` · ~${e.tokens} tok` : ""}` : e.state}</span>
                      </div>
                      <div className="log-out">{e.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* modals */}
      {modal === "settings" && (
        <div className="modal-back" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="eyebrow">Settings · bench NM-SET</div>
            <h3 style={{ marginTop: 10 }}>Bring your own key</h3>
            <p className="sub">NodeMind already calls real free APIs with no key — Open-Meteo, frankfurter.app, Wikipedia, and Pollinations for LLM nodes (rate-limited). Paste a free <b>Groq</b> or <b>Gemini</b> key (or OpenAI / Anthropic) for faster, higher-quality LLM calls instead. The key never leaves this browser — it's stored in localStorage and sent only to the provider you pick.</p>
            <div className="group" style={{ display: "grid", gap: 15 }}>
              <div>
                <label className="flabel">Provider</label>
                <select className="field" value={settings.provider} onChange={(e) => setSettings((s) => ({ ...s, provider: e.target.value }))}>
                  <option value="groq">Groq (free tier — llama-3.3-70b)</option>
                  <option value="gemini">Google Gemini (free tier — gemini-2.0-flash)</option>
                  <option value="openai">OpenAI (gpt-4o-mini)</option>
                  <option value="anthropic">Anthropic (claude-3-5-haiku)</option>
                </select>
              </div>
              <div>
                <label className="flabel">API key</label>
                <input className="field" type="password" placeholder="gsk_… / AIza… / sk-… (leave empty = free Pollinations)"
                  value={settings.apiKey} onChange={(e) => setSettings((s) => ({ ...s, apiKey: e.target.value }))} />
              </div>
              <div>
                <label className="flabel">Model override (optional)</label>
                <input className="field" placeholder="blank = each LLM node's own model setting"
                  value={settings.model} onChange={(e) => setSettings((s) => ({ ...s, model: e.target.value }))} />
              </div>
              <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14.5 }}>
                <input type="checkbox" checked={settings.snap} onChange={(e) => setSettings((s) => ({ ...s, snap: e.target.checked }))} />
                Snap nodes to the circuit grid while dragging
              </label>
            </div>
            <div className="row-end" style={{ justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="icon-btn" onClick={() => {
                  localStorage.removeItem("nodemind-v2");
                  setFlows(SEED_FLOWS); setActiveId(SEED_FLOWS[0].id); setRunInput(SEED_FLOWS[0].sampleInput);
                  setStatus({}); setLog([]); setFinals([]); setModal(null);
                  toast("Demo circuits restored — live brief, triage, research and invoice.");
                  setTimeout(() => fitView(SEED_FLOWS[0]), 40);
                }}>Reset demo data</button>
                <button className="icon-btn" onClick={() => { localStorage.removeItem("nodemind-auth"); window.location.href = "/login"; }}>Sign out</button>
              </div>
              <button className="btn btn-blue" onClick={() => { setModal(null); toast(byokOn ? `Live mode on — LLM nodes will call ${settings.provider}.` : "Free live APIs it is — Pollinations + Open-Meteo + frankfurter + Wikipedia."); }}>Done</button>
            </div>
          </div>
        </div>
      )}

      {modal === "python" && (
        <div className="modal-back" onClick={() => setModal(null)}>
          <div className="modal" style={{ width: "min(820px,100%)" }} onClick={(e) => e.stopPropagation()}>
            <div className="eyebrow">Code export · generated from this graph</div>
            <h3 style={{ marginTop: 10 }}>{slugify(flow.name)}.py — LangGraph</h3>
            <p className="sub">Every node, wire and branch on the canvas became a typed state field, a node function and an edge below. Conditions export as <span className="mono">add_conditional_edges</span>; prompts keep their {"{variables}"}.</p>
            <pre className="code">{pythonCode}</pre>
            <div className="row-end">
              <button className="btn" onClick={() => { navigator.clipboard?.writeText(pythonCode); toast("Python copied to clipboard."); }}>Copy code</button>
              <button className="btn btn-blue" onClick={() => { download(`${slugify(flow.name)}.py`, pythonCode, "text/x-python"); toast("Python file downloaded — pip install langgraph langchain-groq and run it."); }}>Download .py</button>
            </div>
          </div>
        </div>
      )}

      {modal === "palette" && (
        <div className="modal-back" style={{ alignItems: "start", paddingTop: "12dvh" }} onClick={() => setModal(null)}>
          <div className="palette-box" onClick={(e) => e.stopPropagation()}>
            <input autoFocus placeholder="Run, add a node, open a circuit…" value={paletteQ}
              onChange={(e) => { setPaletteQ(e.target.value); setPaletteSel(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setPaletteSel((s) => Math.min(paletteActions.length - 1, s + 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setPaletteSel((s) => Math.max(0, s - 1)); }
                if (e.key === "Enter" && paletteActions[paletteSel]) { setModal(null); paletteActions[paletteSel].run(); }
              }} />
            <div className="palette-list">
              {paletteActions.length === 0 && <div className="empty-note">Nothing on the bench matches “{paletteQ}”.</div>}
              {paletteActions.map((a, i) => (
                <button key={a.label} className={i === paletteSel ? "sel" : ""}
                  onMouseEnter={() => setPaletteSel(i)}
                  onClick={() => { setModal(null); a.run(); }}>
                  {a.label}<small>{a.hint}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <span style={{ minWidth: 0 }}>{t.msg}</span>
            {t.undo && <button onClick={() => { t.undo!(); setToasts((ts) => ts.filter((x) => x.id !== t.id)); }}>Undo</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
