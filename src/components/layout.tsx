import { useMemo, useRef, useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Building2, Users, FileText, CalendarCheck, MessageCircle, Wallet,
  Megaphone, Sparkles, BarChart3, ShieldCheck, Settings, LogOut, Menu, X,
  Search, RotateCcw, ChevronRight, GraduationCap, Radar, FileBarChart2, Wrench, DollarSign,
} from "lucide-react";
import { useApp } from "../lib/store";
import { useTour } from "./tutorial";
import { pushError } from "../lib/core";
import type { Session } from "../lib/store";
import { ROLE_LABEL, windowState, daysUntil, money } from "../lib/core";
import { Avatar, Badge, ToastHost } from "./ui";

const ALL = ["ADMIN", "SUPERVISOR", "AGENT", "CLIENT"] as const;

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number | string }>;
  group: string;
  roles: readonly string[];
  tour?: string;
}

const NAV: NavItem[] = [
  { to: "/", label: "Inicio", icon: LayoutDashboard, group: "", roles: ALL },
  { to: "/clientes", label: "Clientes", icon: Building2, group: "Cartera", roles: ["ADMIN", "SUPERVISOR"] },
  { to: "/deudores", label: "Deudores", icon: Users, group: "Cartera", roles: ["ADMIN", "SUPERVISOR", "AGENT", "CLIENT"], tour: "nav-deudores" },
  { to: "/obligaciones", label: "Obligaciones", icon: FileText, group: "Cartera", roles: ["ADMIN", "SUPERVISOR", "AGENT"] },
  { to: "/promesas", label: "Promesas de pago", icon: CalendarCheck, group: "Recuperación", roles: ["ADMIN", "SUPERVISOR", "AGENT"] },
  { to: "/conversaciones", label: "Conversaciones", icon: MessageCircle, group: "Recuperación", roles: ["ADMIN", "SUPERVISOR", "AGENT", "CLIENT"], tour: "nav-conversaciones" },
  { to: "/escenario", label: "Escenario de pago", icon: DollarSign, group: "Recuperación", roles: ALL },
  { to: "/pagos", label: "Pagos y recaudos", icon: Wallet, group: "Recuperación", roles: ["ADMIN", "SUPERVISOR", "AGENT", "CLIENT"] },
  { to: "/operaciones", label: "Operaciones", icon: Radar, group: "Recuperación", roles: ["ADMIN", "SUPERVISOR", "AGENT"] },
  { to: "/campanas", label: "Campañas", icon: Megaphone, group: "Crecimiento", roles: ["ADMIN"] },
  { to: "/plantillas", label: "Plantillas IA", icon: Sparkles, group: "Crecimiento", roles: ["ADMIN", "SUPERVISOR"] },
  { to: "/reportes", label: "Reportes", icon: BarChart3, group: "Análisis", roles: ["ADMIN", "SUPERVISOR", "CLIENT"], tour: "nav-reportes" },
  { to: "/informes", label: "Centro de informes", icon: FileBarChart2, group: "Análisis", roles: ["ADMIN", "SUPERVISOR", "CLIENT"] },
  { to: "/cumplimiento", label: "Cumplimiento", icon: ShieldCheck, group: "Gobierno", roles: ["ADMIN", "SUPERVISOR", "AGENT"], tour: "nav-cumplimiento" },
  { to: "/sistema", label: "Sistema", icon: Wrench, group: "Gobierno", roles: ["ADMIN"] },
  { to: "/configuracion", label: "Configuración", icon: Settings, group: "Gobierno", roles: ["ADMIN"] },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative h-9 w-9 rounded-[11px] bg-ethic flex items-center justify-center shadow-[0_4px_14px_-4px_rgba(34,160,107,0.7)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M5 13c0-4 3-7 7-7s7 3 7 7" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M8 13v3.5M12 13v6M16 13v2" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-warn border-2 border-deep" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-display font-extrabold text-[17px] tracking-tight text-white">COBRAIA</span>
          <span className="block text-[9.5px] font-bold tracking-[0.16em] text-[#7fa3c6] mt-1">COBRANZA ÉTICA</span>
        </span>
      )}
    </div>
  );
}

function WindowChip({ light = false }: { light?: boolean }) {
  const { now, data } = useApp();
  const ws = windowState(now, data.settings.windows);
  return (
    <NavLink
      to="/cumplimiento"
      className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[11.5px] font-bold border transition cursor-pointer ${
        light
          ? "bg-white/[0.08] border-white/10 text-[#cfe1f2] hover:bg-white/[0.14]"
          : ws.open
            ? "bg-ethic-soft border-ethic/20 text-[#177a50]"
            : "bg-warn-soft border-warn/25 text-[#9a6c10]"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ws.open ? "bg-ethic pulse-dot" : "bg-warn"}`} />
      {ws.label}
    </NavLink>
  );
}

function GlobalSearch() {
  const { data, session } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const r: { kind: string; title: string; sub: string; to: string }[] = [];
    data.debtors.filter((d) => d.fullName.toLowerCase().includes(s) || d.documentNumber.replace(/\./g, "").includes(s.replace(/\./g, ""))).slice(0, 4)
      .forEach((d) => r.push({ kind: "Deudor", title: d.fullName, sub: d.phone, to: "/deudores" }));
    if (session?.role !== "CLIENT")
      data.orgs.filter((o) => o.name.toLowerCase().includes(s) || o.nit.includes(s)).slice(0, 3)
        .forEach((o) => r.push({ kind: "Cliente", title: o.name, sub: o.nit, to: "/clientes" }));
    data.obligations.filter((o) => o.reference.toLowerCase().includes(s)).slice(0, 3)
      .forEach((o) => r.push({ kind: "Obligación", title: o.reference, sub: money(o.balance), to: "/obligaciones" }));
    return r.slice(0, 7);
  }, [q, data, session]);

  return (
    <div ref={ref} className="relative hidden md:block w-72">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Buscar deudor, cliente, referencia…"
        className="input pl-9 bg-white/70"
      />
      {open && q.trim().length >= 2 && (
        <div className="anim-pop absolute z-40 mt-1.5 w-full card p-1.5 shadow-xl">
          {results.length === 0 && <p className="text-[12.5px] text-faint px-3 py-2.5">Sin resultados para “{q}”</p>}
          {results.map((r, i) => (
            <button
              key={i}
              onClick={() => { nav(r.to); setQ(""); setOpen(false); }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[9px] hover:bg-mist text-left transition cursor-pointer"
            >
              <span className="min-w-0">
                <span className="block text-[12.5px] font-bold text-navy truncate">{r.title}</span>
                <span className="block text-[11px] text-faint">{r.sub}</span>
              </span>
              <span className="flex items-center gap-1 shrink-0">
                <Badge tone="gray" dot={false}>{r.kind}</Badge>
                <ChevronRight size={13} className="text-faint" />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NavList({ session, waiting, alerts, onNavigate }: { session: Session; waiting: number; alerts: number; onNavigate?: () => void }) {
  const items = NAV.filter((n) => n.roles.includes(session.role));
  let lastGroup: string | null = null;
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
      {items.map((n) => {
        const showGroup = n.group !== lastGroup;
        lastGroup = n.group;
        const badge = n.to === "/conversaciones" ? waiting : n.to === "/cumplimiento" ? alerts : 0;
        return (
          <div key={n.to}>
            {showGroup && n.group && (
              <p className="px-3 pt-4 pb-1.5 text-[9.5px] font-extrabold tracking-[0.18em] text-[#5d7f9f]">{n.group.toUpperCase()}</p>
            )}
            <NavLink to={n.to} end={n.to === "/"} onClick={onNavigate} data-tour={n.tour} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <n.icon size={17} />
              <span className="flex-1">{n.label}</span>
              {badge > 0 && (
                <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10.5px] font-extrabold flex items-center justify-center ${
                  n.to === "/cumplimiento" ? "bg-warn text-deep" : "bg-ethic text-white"
                }`}>{badge}</span>
              )}
            </NavLink>
          </div>
        );
      })}
    </nav>
  );
}

export default function AppShell() {
  const { session, data, logout, resetDemo } = useApp();
  const { start: startTour } = useTour();
  const nav = useNavigate();
  const loc = useLocation();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    setDrawer(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  // Centro de errores: captura fallos globales
  useEffect(() => {
    const onErr = (e: ErrorEvent) => pushError(e.message || "Error desconocido en la interfaz", "window", window.location.hash);
    const onRej = (e: PromiseRejectionEvent) =>
      pushError(String((e.reason as Error)?.message ?? e.reason ?? "Promesa rechazada"), "promise", window.location.hash);
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    return () => {
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onRej);
    };
  }, []);

  // Cierre de sesión por inactividad
  const idleMinutes = data.settings.security?.idleMinutes ?? 0;
  useEffect(() => {
    if (!idleMinutes || !session) return;
    let t: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(t);
      t = setTimeout(() => logout(), idleMinutes * 60_000);
    };
    reset();
    const evs = ["mousemove", "keydown", "click", "scroll"];
    evs.forEach((ev) => window.addEventListener(ev, reset));
    return () => {
      clearTimeout(t);
      evs.forEach((ev) => window.removeEventListener(ev, reset));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idleMinutes, session]);

  if (!session) return null;

  const waiting = data.conversations.filter((c) => c.status === "WAITING_HUMAN" || c.status === "ESCALATED").length;
  const alerts =
    data.conversations.filter((c) => c.status === "ESCALATED").length +
    data.promises.filter((p) => p.status === "PENDING" && daysUntil(p.promisedDate) <= 2 && daysUntil(p.promisedDate) >= 0).length;

  const sidebarInner = (
    <>
      <div className="px-5 pt-5 pb-4 border-b border-white/[0.07]">
        <Logo />
      </div>
      <NavList session={session} waiting={waiting} alerts={alerts} onNavigate={() => setDrawer(false)} />
      <div className="p-4 border-t border-white/[0.07] space-y-3">
        <WindowChip light />
        <div className="flex items-center gap-2.5">
          <Avatar name={session.name} size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-bold text-white truncate">{session.name}</p>
            <p className="text-[10.5px] font-semibold text-[#7fa3c6]">{ROLE_LABEL[session.role]}</p>
          </div>
          <button onClick={() => { logout(); nav("/login"); }} className="p-2 rounded-lg text-[#7fa3c6] hover:text-white hover:bg-white/10 transition cursor-pointer" title="Cerrar sesión">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-canvas">
      {/* Sidebar escritorio */}
      <aside data-tour="sidebar" className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] flex-col bg-deep z-40 shadow-[6px_0_30px_-18px_rgba(8,30,51,0.6)]">
        {sidebarInner}
      </aside>

      {/* Drawer móvil */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-abyss/60" onClick={() => setDrawer(false)} />
          <div className="absolute left-0 top-0 h-full w-[270px] bg-deep flex flex-col anim-fade-up">
            <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-white/[0.07]">
              <Logo />
              <button onClick={() => setDrawer(false)} className="p-1.5 text-[#7fa3c6] hover:text-white cursor-pointer" aria-label="Cerrar menú">
                <X size={19} />
              </button>
            </div>
            <NavList session={session} waiting={waiting} alerts={alerts} onNavigate={() => setDrawer(false)} />
            <div className="p-4 border-t border-white/[0.07] space-y-3">
              <WindowChip light />
              <button onClick={() => { setDrawer(false); logout(); nav("/login"); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[12.5px] font-bold text-[#a8c0d8] hover:text-white hover:bg-white/[0.08] transition cursor-pointer">
                <LogOut size={15} /> Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="lg:pl-[248px] flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 bg-canvas/85 backdrop-blur-md border-b border-line">
          <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8 h-[62px] max-w-[1280px] w-full mx-auto">
            <button onClick={() => setDrawer(true)} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-mist text-navy cursor-pointer" aria-label="Abrir menú">
              <Menu size={20} />
            </button>
            <span className="lg:hidden"><Logo compact /></span>
            <GlobalSearch />
            <div className="ml-auto flex items-center gap-2.5">
              <WindowChip />
              <span className="hidden sm:flex items-center gap-2 text-[11.5px] font-bold text-faint">
                <span className="h-1.5 w-1.5 rounded-full bg-ethic pulse-dot" /> IA ética activa
              </span>
              <button
                onClick={() => startTour()}
                className="p-2 rounded-lg text-faint hover:text-navy hover:bg-mist transition cursor-pointer"
                title="Guía interactiva"
                aria-label="Abrir guía interactiva"
              >
                <GraduationCap size={16} />
              </button>
              <button
                onClick={() => { if (confirm("¿Restablecer todos los datos demo?")) resetDemo(); }}
                className="p-2 rounded-lg text-faint hover:text-navy hover:bg-mist transition cursor-pointer"
                title="Restablecer datos demo"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 w-full max-w-[1280px] mx-auto dot-grid">
          <Outlet />
        </main>

        <footer className="px-6 pb-6 text-center">
          <p className="text-[11px] text-faint font-semibold">
            COBRAIA · Recuperación responsable — el cumplimiento técnico no constituye asesoría legal. Reglas revisadas con asesoría jurídica colombiana.
          </p>
        </footer>
      </div>

      <ToastHost />
    </div>
  );
}
