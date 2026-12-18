/** Full-viewport signal graph — glowing packets travel mint wires (SVG animateMotion). */
const NODES = [
  { x: 60, y: 300, w: 168, title: "Brief request", code: "NM-01 · INPUT", color: "#F5C15D" },
  { x: 360, y: 92, w: 196, title: "Lahore weather", code: "NM-10 · LIVE OPEN-METEO", color: "#3DF5A8" },
  { x: 360, y: 300, w: 196, title: "USD → EUR", code: "NM-11 · LIVE FRANKFURTER", color: "#3DF5A8" },
  { x: 360, y: 508, w: 196, title: "City dossier", code: "NM-12 · LIVE WIKIPEDIA", color: "#3DF5A8" },
  { x: 700, y: 300, w: 184, title: "Fuse prompt", code: "NM-02 · TEMPLATE", color: "#8FB8C9" },
  { x: 1010, y: 300, w: 196, title: "Brief writer", code: "NM-03 · POLLINATIONS", color: "#3DF5A8" },
  { x: 1330, y: 300, w: 168, title: "Signal brief", code: "NM-09 · OUTPUT", color: "#E8E4D8" },
];
const H = 72;
const path = (a: number, b: number) => {
  const A = NODES[a], B = NODES[b];
  const x1 = A.x + A.w, y1 = A.y + H / 2, x2 = B.x, y2 = B.y + H / 2;
  const bend = Math.max(60, Math.abs(x2 - x1) / 2);
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
};
const EDGES = [
  { d: path(0, 1), delay: "0s", dur: "2.4s" },
  { d: path(0, 2), delay: "0.35s", dur: "2.2s" },
  { d: path(0, 3), delay: "0.7s", dur: "2.4s" },
  { d: path(1, 4), delay: "1.5s", dur: "2.4s" },
  { d: path(2, 4), delay: "1.8s", dur: "2.2s" },
  { d: path(3, 4), delay: "2.1s", dur: "2.4s" },
  { d: path(4, 5), delay: "3s", dur: "2s" },
  { d: path(5, 6), delay: "4s", dur: "2s" },
];
/* decorative circuit traces */
const TRACES = [
  "M0 120 H240 V210 H420", "M1560 90 H1290 V190 H1140", "M120 660 H520 V590",
  "M1560 640 H1180 V560 H980", "M780 0 V70 H900", "M240 720 V640 H360",
];

export default function HeroCanvas() {
  return (
    <svg className="hero-graph" viewBox="0 0 1560 720" preserveAspectRatio="xMidYMid slice" role="img"
      aria-label="Animated NodeMind circuit: a brief request feeds live weather, currency and Wikipedia nodes, which fuse into a prompt, a keyless LLM and a signal brief output.">
      <defs>
        <pattern id="hg" width="34" height="34" patternUnits="userSpaceOnUse">
          <path d="M34 0H0V34" fill="none" stroke="rgba(61,245,168,.07)" strokeWidth="1" />
        </pattern>
        <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="1560" height="720" fill="url(#hg)" />
      {TRACES.map((d, i) => (
        <g key={i} opacity="0.5">
          <path d={d} fill="none" stroke="rgba(61,245,168,.28)" strokeWidth="1.6" />
          <circle r="3.5" fill="#0B0E11" stroke="rgba(61,245,168,.6)" strokeWidth="1.6">
            <animateMotion dur={`${7 + i}s`} begin={`${i * 0.9}s`} repeatCount="indefinite" path={d} />
          </circle>
        </g>
      ))}
      {EDGES.map((e, i) => (
        <g key={i}>
          <path d={e.d} fill="none" stroke="rgba(61,245,168,.4)" strokeWidth="2" />
          <circle r="5" fill="#3DF5A8" filter="url(#glow)">
            <animateMotion dur={e.dur} begin={e.delay} repeatCount="indefinite" path={e.d} />
          </circle>
        </g>
      ))}
      {NODES.map((n) => (
        <g key={n.title}>
          <rect x={n.x} y={n.y} width={n.w} height={H} rx="10" fill="#10161C" stroke="rgba(232,228,216,.28)" strokeWidth="1.4" />
          <rect x={n.x} y={n.y} width={n.w} height="4" rx="2" fill={n.color} opacity="0.9" />
          <circle cx={n.x + 20} cy={n.y + 30} r="6" fill="none" stroke={n.color} strokeWidth="2.4" />
          <text x={n.x + 36} y={n.y + 36} fontFamily="var(--sans)" fontWeight="650" fontSize="17" fill="#EDEAE0">{n.title}</text>
          <text x={n.x + 16} y={n.y + 60} fontFamily="var(--mono)" fontSize="10.5" letterSpacing="1.6" fill="#8A94A3">{n.code}</text>
          <circle cx={n.x} cy={n.y + H / 2} r="5" fill="#0B0E11" stroke="#EDEAE0" strokeWidth="2" />
          <circle cx={n.x + n.w} cy={n.y + H / 2} r="5" fill="#0B0E11" stroke="#3DF5A8" strokeWidth="2" />
        </g>
      ))}
      <text x="60" y="676" fontFamily="var(--mono)" fontSize="12" letterSpacing="3" fill="rgba(138,148,163,.9)">
        CH-01 · LIVE SIGNAL BRIEF · 7 NODES · 3 FREE APIS · 0 KEYS
      </text>
      <circle cx="1486" cy="668" r="5" fill="#3DF5A8" filter="url(#glow)">
        <animate attributeName="opacity" values="1;.25;1" dur="1.6s" repeatCount="indefinite" />
      </circle>
      <text x="1500" y="673" fontFamily="var(--mono)" fontSize="12" letterSpacing="2" fill="#3DF5A8">LIVE</text>
    </svg>
  );
}
