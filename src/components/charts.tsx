import { useEffect, useRef, useState } from "react";
import { moneyK } from "../lib/core";

type Pt = { label: string; value: number };

function smoothPath(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

// ─── Sparkline ───
export function Spark({ data, color = "#2F80B7", w = 96, h = 30 }: { data: number[]; color?: string; w?: number; h?: number }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * (w - 4) + 2,
    y: h - 3 - ((v - min) / (max - min || 1)) * (h - 6),
  }));
  const [drawn, setDrawn] = useState(false);
  const ref = useRef<SVGPathElement>(null);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  const len = ref.current?.getTotalLength() ?? 300;
  return (
    <svg width={w} height={h} className="overflow-visible">
      <path
        ref={ref}
        d={smoothPath(pts)}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={drawn ? 0 : len}
        style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,0.8,0.36,1)" }}
      />
      <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={2.6} fill={color} />
    </svg>
  );
}

// ─── Area chart with hover ───
export function AreaChart({ data, height = 220, color = "#2F80B7", money = true }: { data: Pt[]; height?: number; color?: string; money?: boolean }) {
  const W = 640;
  const H = 220;
  const padL = 8;
  const padR = 8;
  const padT = 14;
  const padB = 26;
  const max = Math.max(...data.map((d) => d.value)) * 1.15;
  const pts = data.map((d, i) => ({
    x: padL + (i / (data.length - 1)) * (W - padL - padR),
    y: padT + (1 - d.value / max) * (H - padT - padB),
  }));
  const path = smoothPath(pts);
  const area = `${path} L ${pts[pts.length - 1].x} ${H - padB} L ${pts[0].x} ${H - padB} Z`;
  const [hover, setHover] = useState<number | null>(null);
  const [drawn, setDrawn] = useState(false);
  const ref = useRef<SVGPathElement>(null);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  const len = ref.current?.getTotalLength() ?? 1200;
  const fmt = (v: number) => (money ? moneyK(v) : String(v));

  return (
    <div className="relative w-full" style={{ height }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full"
        preserveAspectRatio="none"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          const idx = Math.round(((x - padL) / (W - padL - padR)) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, idx)));
        }}
        onMouseLeave={() => setHover(null)}
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={padL} x2={W - padR} y1={padT + f * (H - padT - padB)} y2={padT + f * (H - padT - padB)} stroke="#E2E9F2" strokeDasharray="3 5" />
        ))}
        <defs>
          <linearGradient id={`grad-${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.26" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#grad-${color.slice(1)})`} opacity={drawn ? 1 : 0} style={{ transition: "opacity 0.9s ease 0.4s" }} />
        <path
          ref={ref}
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={drawn ? 0 : len}
          style={{ transition: "stroke-dashoffset 1.3s cubic-bezier(0.22,0.8,0.36,1)" }}
        />
        {hover !== null && (
          <g>
            <line x1={pts[hover].x} x2={pts[hover].x} y1={padT} y2={H - padB} stroke="#2F80B7" strokeOpacity="0.35" strokeDasharray="3 4" />
            <circle cx={pts[hover].x} cy={pts[hover].y} r={5} fill="white" stroke={color} strokeWidth={2.5} />
          </g>
        )}
      </svg>
      <div className="absolute bottom-0 left-0 right-0 flex justify-between px-1 text-[10.5px] font-bold text-faint">
        {data.map((d, i) => (
          <span key={i} className={hover === i ? "text-navy" : ""}>{d.label}</span>
        ))}
      </div>
      {hover !== null && (
        <div
          className="absolute -top-1 pointer-events-none anim-pop"
          style={{ left: `${(pts[hover].x / W) * 100}%`, transform: "translateX(-50%)" }}
        >
          <div className="bg-navy text-white text-[11.5px] font-bold px-2.5 py-1.5 rounded-[9px] shadow-lg whitespace-nowrap">
            {data[hover].label} · {fmt(data[hover].value)}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Vertical bars ───
export function BarChart({ data, height = 200, color = "#123B63", money = true }: { data: Pt[]; height?: number; color?: string; money?: boolean }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const [hover, setHover] = useState<number | null>(null);
  const fmt = (v: number) => (money ? moneyK(v) : String(v));
  return (
    <div style={{ height }} className="flex items-end gap-[6%] px-1 relative">
      {data.map((d, i) => (
        <div
          key={i}
          className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer relative"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(null)}
        >
          {hover === i && (
            <div className="absolute -top-7 z-10 bg-navy text-white text-[11px] font-bold px-2 py-1 rounded-[8px] shadow whitespace-nowrap anim-pop">
              {fmt(d.value)}
            </div>
          )}
          <div
            className="chart-bar w-full rounded-t-[7px] transition-all duration-200"
            style={{
              height: `${Math.max(4, (d.value / max) * 82)}%`,
              background: hover === i ? "#2F80B7" : color,
              animationDelay: `${i * 60}ms`,
            }}
          />
          <span className={`text-[10px] font-bold ${hover === i ? "text-navy" : "text-faint"}`}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Horizontal bars ───
export function HBars({ items, color = "#123B63", money = true }: { items: { label: string; value: number; sub?: string }[]; color?: string; money?: boolean }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const fmt = (v: number) => (money ? moneyK(v) : String(v));
  return (
    <div className="space-y-3.5">
      {items.map((it, i) => (
        <div key={i} className="group">
          <div className="flex items-baseline justify-between gap-3 mb-1">
            <span className="text-[12.5px] font-bold text-navy truncate">{it.label}</span>
            <span className="text-[12px] font-mono font-semibold text-body shrink-0">{fmt(it.value)}{it.sub ? ` · ${it.sub}` : ""}</span>
          </div>
          <div className="h-[9px] rounded-full bg-mist overflow-hidden">
            <div
              className="chart-bar-x h-full rounded-full group-hover:opacity-80 transition-opacity"
              style={{ width: `${(it.value / max) * 100}%`, background: color, animationDelay: `${i * 90}ms` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Donut (single %) ───
export function Donut({ value, size = 116, stroke = 11, color = "#22A06B", label, sub }: {
  value: number; size?: number; stroke?: number; color?: string; label: string; sub?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 120);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF3F9" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={on ? c * (1 - value / 100) : c}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,0.8,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-extrabold text-[19px] text-navy leading-none">{label}</span>
        {sub && <span className="text-[10px] font-bold text-faint mt-1">{sub}</span>}
      </div>
    </div>
  );
}

// ─── Funnel ───
export function Funnel({ stages }: { stages: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  return (
    <div className="space-y-2.5">
      {stages.map((s, i) => {
        const prev = i > 0 ? stages[i - 1].value : null;
        const conv = prev ? Math.round((s.value / prev) * 100) : null;
        return (
          <div key={i}>
            {conv !== null && (
              <div className="flex justify-center -my-0.5 mb-2">
                <span className="text-[10px] font-extrabold text-faint bg-mist rounded-full px-2 py-0.5">↓ {conv}%</span>
              </div>
            )}
            <div className="flex items-center gap-3">
              <span className="text-[11.5px] font-bold text-body w-28 shrink-0 text-right">{s.label}</span>
              <div className="flex-1 h-[26px] rounded-[8px] bg-mist/70 overflow-hidden">
                <div
                  className="chart-bar-x h-full rounded-[8px] flex items-center justify-end pr-2"
                  style={{ width: `${(s.value / max) * 100}%`, background: s.color, animationDelay: `${i * 110}ms` }}
                >
                  <span className="text-[11px] font-extrabold text-white drop-shadow-sm">{s.value}</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Stacked bars (IA vs humano) ───
export function StackedBars({ data }: { data: { label: string; a: number; b: number }[] }) {
  const max = Math.max(...data.map((d) => d.a + d.b), 1);
  return (
    <div className="space-y-3">
      {data.map((d, i) => (
        <div key={i}>
          <div className="flex justify-between text-[11px] font-bold text-body mb-1">
            <span>{d.label}</span>
            <span className="text-faint">{d.a + d.b} mensajes</span>
          </div>
          <div className="flex h-[14px] rounded-full overflow-hidden bg-mist">
            <div className="chart-bar-x h-full bg-navy2" style={{ width: `${(d.a / max) * 100}%`, animationDelay: `${i * 70}ms` }} title={`IA: ${d.a}`} />
            <div className="chart-bar-x h-full bg-navy" style={{ width: `${(d.b / max) * 100}%`, animationDelay: `${i * 70 + 80}ms` }} title={`Humanos: ${d.b}`} />
          </div>
        </div>
      ))}
      <div className="flex items-center gap-4 pt-1 text-[11px] font-bold text-body">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-navy2" /> IA ética</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-navy" /> Agentes</span>
      </div>
    </div>
  );
}
