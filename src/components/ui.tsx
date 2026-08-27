import { useEffect, useRef, useState } from "react";
import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { X, Loader2, Inbox, Check, AlertTriangle, Info, Search } from "lucide-react";
import { metaLabel, metaTone, initials, avatarColor } from "../lib/core";
import type { Tone } from "../lib/core";
import { useApp } from "../lib/store";

// ─── Reveal on scroll ───
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${inView ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

// ─── CountUp ───
export function useCountUp(target: number, duration = 900) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setVal(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

// ─── Badge ───
const TONE_CLS: Record<Tone, string> = {
  green: "bg-ethic-soft text-[#177a50]",
  blue: "bg-sky text-[#20628f]",
  amber: "bg-warn-soft text-[#9a6c10]",
  red: "bg-risk-soft text-risk",
  gray: "bg-mist text-body",
  navy: "bg-navy text-white",
};
const TONE_DOT: Record<Tone, string> = {
  green: "bg-ethic",
  blue: "bg-navy2",
  amber: "bg-warn",
  red: "bg-risk",
  gray: "bg-faint",
  navy: "bg-white",
};

export function Badge({ tone = "gray", children, dot = true, pulse = false }: { tone?: Tone; children: ReactNode; dot?: boolean; pulse?: boolean }) {
  return (
    <span className={`badge ${TONE_CLS[tone]}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${TONE_DOT[tone]} ${pulse ? "pulse-dot" : ""}`} />}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={metaTone(status)}>{metaLabel(status)}</Badge>;
}

export function Avatar({ name, size = 38 }: { name: string; size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-extrabold text-white shrink-0"
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.34 }}
    >
      {initials(name)}
    </span>
  );
}

// ─── Modal / Drawer / Confirm ───
export function Modal({ open, onClose, title, subtitle, children, footer, width = "max-w-lg", tour }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string;
  children: ReactNode; footer?: ReactNode; width?: string; tour?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div data-tour={tour} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-abyss/55 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`anim-pop relative w-full ${width} bg-white rounded-t-[20px] sm:rounded-[18px] border border-line shadow-2xl max-h-[92vh] flex flex-col`}>
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-line">
          <div>
            <h3 className="font-display font-bold text-[17px] text-navy">{title}</h3>
            {subtitle && <p className="text-[12.5px] text-faint mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-mist text-faint hover:text-navy transition cursor-pointer" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-line bg-mist/40 rounded-b-[18px] flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, subtitle, children, width = "max-w-xl" }: {
  open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode; width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-abyss/45" onClick={onClose} />
      <div className={`anim-slide-right absolute right-0 top-0 h-full w-full ${width} bg-white border-l border-line shadow-2xl flex flex-col`}>
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-line shrink-0">
          <div className="min-w-0">
            <div className="font-display font-bold text-[17px] text-navy truncate">{title}</div>
            {subtitle && <div className="text-[12.5px] text-faint mt-0.5">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-mist text-faint hover:text-navy transition cursor-pointer" aria-label="Cerrar panel">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function Confirm({ open, onClose, onConfirm, title, body, confirmLabel = "Eliminar", danger = true }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: string; confirmLabel?: string; danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-md"
      footer={
        <>
          <button className="btn-outline btn-sm" onClick={onClose}>Cancelar</button>
          <button className={`${danger ? "bg-risk" : "bg-navy"} text-white btn btn-sm`} onClick={() => { onConfirm(); onClose(); }}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-[13.5px] text-body leading-relaxed">{body}</p>
    </Modal>
  );
}

// ─── Empty / Skeleton ───
export function EmptyState({ icon, title, body, actions }: { icon?: ReactNode; title: string; body: string; actions?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center text-center px-8 py-14 anim-fade-up">
      <div className="h-14 w-14 rounded-[16px] bg-sky text-navy2 flex items-center justify-center mb-4 floaty">
        {icon ?? <Inbox size={26} />}
      </div>
      <h3 className="font-display font-bold text-[17px] text-navy">{title}</h3>
      <p className="text-[13px] text-body max-w-sm mt-2 leading-relaxed whitespace-pre-line">{body}</p>
      {actions && <div className="flex flex-wrap justify-center gap-2 mt-5">{actions}</div>}
    </div>
  );
}

export function Skel({ className = "" }: { className?: string }) {
  return <div className={`skel ${className}`} />;
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="card p-4 space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skel className="h-9 w-9 rounded-full" />
          <Skel className="h-4 flex-1" />
          <Skel className="h-4 w-24 hidden sm:block" />
          <Skel className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

// ─── Form ───
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-faint mt-1">{hint}</p>}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input ${props.className ?? ""}`} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`input cursor-pointer ${props.className ?? ""}`} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`input resize-none ${props.className ?? ""}`} />;
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className="inline-flex items-center gap-2.5 cursor-pointer group"
      aria-pressed={on}
    >
      <span className={`relative h-[22px] w-[40px] rounded-full transition-colors duration-200 ${on ? "bg-ethic" : "bg-line group-hover:bg-faint/50"}`}>
        <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all duration-200 ${on ? "left-[21px]" : "left-[3px]"}`} />
      </span>
      {label && <span className="text-[13px] font-semibold text-body">{label}</span>}
    </button>
  );
}

export function SearchInput({ value, onChange, placeholder = "Buscar…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-9 w-full sm:w-64" />
    </div>
  );
}

// ─── Tabs ───
export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex items-center gap-1 p-1 bg-mist rounded-[12px] w-fit max-w-full overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`px-3.5 py-1.5 rounded-[9px] text-[12.5px] font-bold whitespace-nowrap transition-all duration-150 cursor-pointer ${
            value === t.id ? "bg-white text-navy shadow-sm" : "text-body hover:text-navy"
          }`}
        >
          {t.label}
          {typeof t.count === "number" && (
            <span className={`ml-1.5 text-[11px] ${value === t.id ? "text-navy2" : "text-faint"}`}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

// ─── Progress ───
export function Progress({ value, tone = "blue", className = "" }: { value: number; tone?: Tone; className?: string }) {
  const bg = { green: "bg-ethic", blue: "bg-navy2", amber: "bg-warn", red: "bg-risk", gray: "bg-faint", navy: "bg-navy" }[tone];
  return (
    <div className={`h-1.5 w-full rounded-full bg-mist overflow-hidden ${className}`}>
      <div className={`h-full rounded-full ${bg} transition-all duration-700`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

// ─── Dropdown menu ───
export function Menu({ button, items, align = "right" }: {
  button: ReactNode;
  items: { label: string; icon?: ReactNode; danger?: boolean; onClick: () => void }[];
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{button}</div>
      {open && (
        <div className={`anim-pop absolute z-30 mt-1.5 ${align === "right" ? "right-0" : "left-0"} min-w-[190px] card p-1.5 shadow-xl`}>
          {items.map((it, i) => (
            <button
              key={i}
              onClick={() => { setOpen(false); it.onClick(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[12.5px] font-semibold text-left transition cursor-pointer ${
                it.danger ? "text-risk hover:bg-risk-soft" : "text-body hover:bg-mist hover:text-navy"
              }`}
            >
              {it.icon}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Page header ───
export function PageHead({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6 anim-fade-up">
      <div>
        <h1 className="font-display font-extrabold text-[26px] sm:text-[30px] leading-tight text-navy tracking-tight">{title}</h1>
        {subtitle && <p className="text-[13.5px] text-body mt-1 max-w-xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

// ─── Spinner ───
export function Spin({ size = 15 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin" />;
}

// ─── Toast host ───
export function ToastHost() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="fixed bottom-5 right-5 z-[80] flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`anim-toast pointer-events-auto flex items-center gap-3 pl-3.5 pr-2 py-2.5 rounded-[13px] border shadow-xl max-w-sm cursor-pointer ${
            t.kind === "error" ? "bg-risk text-white border-risk" : t.kind === "info" ? "bg-navy text-white border-navy" : "bg-white text-navy border-line"
          }`}
          onClick={() => dismissToast(t.id)}
        >
          <span className={`shrink-0 h-6 w-6 rounded-full flex items-center justify-center ${t.kind === "error" ? "bg-white/20" : t.kind === "info" ? "bg-white/15" : "bg-ethic-soft text-ethic"}`}>
            {t.kind === "error" ? <AlertTriangle size={13} /> : t.kind === "info" ? <Info size={13} /> : <Check size={13} />}
          </span>
          <p className="text-[12.5px] font-bold leading-snug">{t.msg}</p>
        </div>
      ))}
    </div>
  );
}
