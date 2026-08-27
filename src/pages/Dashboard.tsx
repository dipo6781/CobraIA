import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Coins, MessagesSquare, Clock3, Ban, PhoneOff,
  AlertTriangle, ArrowUpRight, UserCheck, CalendarClock, ShieldAlert, CircleDollarSign,
} from "lucide-react";
import { useApp } from "../lib/store";
import { money, moneyK, pct, relTime, daysUntil, windowState } from "../lib/core";
import { WEEKLY_RECOVERY } from "../lib/data";
import { AreaChart, Funnel, HBars, Spark } from "../components/charts";
import { Badge, Reveal, Skel, useCountUp } from "../components/ui";

function StatCard({ label, value, format, spark, tone, note }: {
  label: string; value: number; format: (n: number) => string; spark: number[]; tone: string; note: string;
}) {
  const v = useCountUp(value);
  return (
    <div className="card card-hover p-5">
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-faint">{label}</p>
        <span className={`h-2.5 w-2.5 rounded-full mt-1 ${tone}`} />
      </div>
      <p className="font-display font-extrabold text-[27px] text-navy tracking-tight mt-2 leading-none tabular-nums">{format(v)}</p>
      <div className="flex items-end justify-between mt-3 gap-3">
        <p className="text-[11.5px] font-bold text-body">{note}</p>
        <Spark data={spark} color="#2F80B7" w={84} h={28} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { booting, data, session, now } = useApp();

  const m = useMemo(() => {
    const portfolio = data.obligations.reduce((a, o) => a + o.balance, 0);
    const recovered = data.payments.filter((p) => p.reconciliation !== "REJECTED").reduce((a, p) => a + p.amount, 0);
    const rate = portfolio > 0 ? (recovered / portfolio) * 100 : 0;
    const activePromises = data.promises.filter((p) => p.status === "PENDING");
    const pendingConv = data.conversations.filter((c) => c.status === "WAITING_HUMAN" || c.status === "ESCALATED").length;
    const today = new Date().toDateString();
    const contactsToday = data.messages.filter((msg) => msg.direction === "OUTBOUND" && msg.sender !== "SYSTEM" && new Date(msg.createdAt).toDateString() === today).length;
    const blocked = data.campaigns.reduce((a, c) => a + c.blocked, 0);
    const optOuts = data.debtors.filter((d) => d.optOut).length;

    const contactados = data.debtors.filter((d) => d.status !== "UNCONTACTED").length;
    const conversando = data.conversations.filter((c) => c.status !== "CLOSED").length;
    const conPromesa = data.debtors.filter((d) => ["PROMISE", "PARTIAL"].includes(d.status)).length;
    const conPago = new Set(data.payments.map((p) => p.debtorId)).size;

    const byOrg = data.orgs
      .map((o) => ({ label: o.name, value: data.payments.filter((p) => p.organizationId === o.id && p.reconciliation !== "REJECTED").reduce((a, p) => a + p.amount, 0) }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value);

    const soon = data.promises
      .filter((p) => p.status === "PENDING")
      .sort((a, b) => new Date(a.promisedDate).getTime() - new Date(b.promisedDate).getTime())
      .slice(0, 4);

    return { portfolio, recovered, rate, activePromises, pendingConv, contactsToday, blocked, optOuts, contactados, conversando, conPromesa, conPago, byOrg, soon };
  }, [data]);

  const ws = windowState(now, data.settings.windows);
  const hour = now.getHours();
  const saludo = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  if (booting)
    return (
      <div className="space-y-5">
        <Skel className="h-16 w-72" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => <Skel key={i} className="h-[126px]" />)}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <Skel className="h-[300px] lg:col-span-2" />
          <Skel className="h-[300px]" />
        </div>
        <p className="text-[12.5px] font-bold text-faint text-center">Cargando cartera…</p>
      </div>
    );

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-4 anim-fade-up">
        <div>
          <h1 className="font-display font-extrabold text-[28px] sm:text-[32px] tracking-tight text-navy leading-tight">
            {saludo}, {session?.name.split(" ")[0]}
          </h1>
          <p className="text-[13px] text-body font-semibold mt-1 capitalize">
            {now.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })} · panel de recuperación responsable
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/conversaciones" className="btn-outline btn-sm">Conversaciones <ArrowUpRight size={13} /></Link>
          <Link to="/deudores" className="btn-primary btn-sm">Gestionar cartera</Link>
        </div>
      </div>

      {/* Franja de cumplimiento en vivo */}
      <Reveal>
        <div data-tour="compliance-strip" className="card px-5 py-4 flex flex-wrap items-center gap-x-6 gap-y-2.5 bg-gradient-to-r from-white to-sky/60">
          <span className="flex items-center gap-2.5">
            <span className={`h-8 w-8 rounded-[10px] flex items-center justify-center ${ws.open ? "bg-ethic-soft text-ethic" : "bg-warn-soft text-warn"}`}>
              <Clock3 size={16} />
            </span>
            <span>
              <span className="block text-[12.5px] font-extrabold text-navy leading-tight">{ws.open ? "Ventana horaria abierta" : "Ventana horaria cerrada"}</span>
              <span className="block text-[10.5px] font-bold text-faint">{ws.label}</span>
            </span>
          </span>
          <span className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-[10px] bg-sky text-navy2 flex items-center justify-center"><UserCheck size={16} /></span>
            <span>
              <span className="block text-[12.5px] font-extrabold text-navy leading-tight">{m.contactsToday} contactos hoy</span>
              <span className="block text-[10.5px] font-bold text-faint">máx. {data.settings.windows.maxDailyContacts} proactivo por deudor/día</span>
            </span>
          </span>
          <span className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-[10px] bg-warn-soft text-warn flex items-center justify-center"><Ban size={16} /></span>
            <span>
              <span className="block text-[12.5px] font-extrabold text-navy leading-tight">{m.blocked} envíos bloqueados</span>
              <span className="block text-[10.5px] font-bold text-faint">por reglas de cumplimiento</span>
            </span>
          </span>
          <span className="flex items-center gap-2.5 ml-auto">
            <span className="h-8 w-8 rounded-[10px] bg-risk-soft text-risk flex items-center justify-center"><PhoneOff size={16} /></span>
            <span>
              <span className="block text-[12.5px] font-extrabold text-navy leading-tight">{m.optOuts} opt-out activos</span>
              <span className="block text-[10.5px] font-bold text-faint">contacto proactivo bloqueado</span>
            </span>
          </span>
        </div>
      </Reveal>

      {/* KPIs */}
      <div data-tour="kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Reveal delay={0}><StatCard label="Cartera asignada" value={m.portfolio} format={moneyK} spark={[40, 42, 41, 44, 46, 48, 48.6]} tone="bg-sky text-navy2" note="saldo pendiente total" /></Reveal>
        <Reveal delay={60}><StatCard label="Recuperado este mes" value={m.recovered} format={moneyK} spark={[2, 4, 6, 7, 9, 11, 12.8]} tone="bg-ethic-soft text-ethic" note="+18% vs. mes anterior" /></Reveal>
        <Reveal delay={120}><StatCard label="Tasa de recuperación" value={m.rate} format={(n) => pct(n)} spark={[12, 15, 14, 19, 22, 24, 26]} tone="bg-sky text-navy2" note="sobre cartera gestionada" /></Reveal>
        <Reveal delay={180}><StatCard label="Promesas activas" value={m.activePromises.length} format={(n) => String(Math.round(n))} spark={[2, 3, 5, 4, 6, 5, m.activePromises.length]} tone="bg-warn-soft text-warn" note={`${m.pendingConv} conversaciones esperan agente`} /></Reveal>
      </div>

      {/* Fila principal */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Reveal className="lg:col-span-2" delay={80}>
          <div className="card p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-bold text-[16px] text-navy">Evolución semanal del recaudo</h2>
                <p className="text-[11.5px] text-faint font-semibold">Últimas 8 semanas · todos los clientes</p>
              </div>
              <Badge tone="green">+{pct(((WEEKLY_RECOVERY[7].value - WEEKLY_RECOVERY[6].value) / WEEKLY_RECOVERY[6].value) * 100, 0)} semanal</Badge>
            </div>
            <AreaChart data={WEEKLY_RECOVERY} height={230} />
          </div>
        </Reveal>

        <Reveal delay={140}>
          <div className="card p-5 h-full">
            <h2 className="font-display font-bold text-[16px] text-navy mb-1">Embudo de cobranza</h2>
            <p className="text-[11.5px] text-faint font-semibold mb-4">Deudores → recuperación</p>
            <Funnel
              stages={[
                { label: "En cartera", value: data.debtors.length, color: "#123B63" },
                { label: "Contactados", value: m.contactados, color: "#2F80B7" },
                { label: "Conversando", value: m.conversando, color: "#4C9ACB" },
                { label: "Con promesa", value: m.conPromesa, color: "#22A06B" },
                { label: "Con pago", value: m.conPago, color: "#177a50" },
              ]}
            />
          </div>
        </Reveal>
      </div>

      {/* Segunda fila */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Reveal delay={0}>
          <div className="card p-5 h-full">
            <div className="flex items-center gap-2 mb-4">
              <CircleDollarCircle />
              <h2 className="font-display font-bold text-[16px] text-navy">Recaudo por cliente</h2>
            </div>
            <HBars items={m.byOrg} />
          </div>
        </Reveal>

        <Reveal delay={70}>
          <div className="card p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-[16px] text-navy">Promesas próximas</h2>
              <Link to="/promesas" className="text-[11.5px] font-extrabold text-navy2 hover:underline flex items-center gap-1">Ver todas <ArrowUpRight size={12} /></Link>
            </div>
            <div className="space-y-2.5">
              {m.soon.map((p) => {
                const d = data.debtors.find((x) => x.id === p.debtorId);
                const days = daysUntil(p.promisedDate, now);
                return (
                  <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-[12px] border border-line/70 hover:border-navy2/40 hover:bg-sky/40 transition group">
                    <span className={`h-9 w-9 rounded-[10px] flex items-center justify-center shrink-0 ${days <= 1 ? "bg-risk-soft text-risk" : days <= 2 ? "bg-warn-soft text-warn" : "bg-sky text-navy2"}`}>
                      <CalendarClock size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-extrabold text-navy truncate group-hover:text-navy2 transition">{d?.fullName ?? "—"}</p>
                      <p className="text-[10.5px] font-bold text-faint">{days <= 0 ? "vence hoy" : days === 1 ? "vence mañana" : `vence en ${days} días`}</p>
                    </div>
                    <span className="text-[12.5px] font-mono font-bold text-navy">{moneyK(p.amount)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>

        <Reveal delay={140} className="md:col-span-2 lg:col-span-1">
          <div data-tour="dash-activity" className="card p-5 h-full flex flex-col">
            <h2 className="font-display font-bold text-[16px] text-navy mb-4">Actividad reciente</h2>
            <div className="space-y-3 flex-1">
              {data.activity.slice(0, 6).map((ev) => (
                <div key={ev.id} className="flex gap-3">
                  <span className={`mt-0.5 h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${
                    ev.kind === "payment" ? "bg-ethic-soft text-ethic" : ev.kind === "block" || ev.kind === "optout" ? "bg-warn-soft text-warn" : ev.kind === "escalation" ? "bg-risk-soft text-risk" : "bg-sky text-navy2"
                  }`}>
                    {ev.kind === "payment" ? <Coins size={13} /> : ev.kind === "block" ? <Ban size={13} /> : ev.kind === "optout" ? <PhoneOff size={13} /> : ev.kind === "escalation" ? <ShieldAlert size={13} /> : <MessagesSquare size={13} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-navy leading-snug">{ev.text}</p>
                    <p className="text-[10.5px] font-bold text-faint mt-0.5">{relTime(ev.at, now)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-line space-y-2">
              <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-faint flex items-center gap-1.5"><AlertTriangle size={12} className="text-warn" /> ALERTAS DE CUMPLIMIENTO</p>
              <Link to="/cumplimiento" className="block text-[12px] font-bold text-body hover:text-risk transition">• {m.optOuts} deudores solicitaron no recibir más mensajes</Link>
              <Link to="/promesas" className="block text-[12px] font-bold text-body hover:text-warn transition">• {m.activePromises.filter((p) => daysUntil(p.promisedDate, now) <= 2).length} promesas vencen en las próximas 48 horas</Link>
              <Link to="/conversaciones" className="block text-[12px] font-bold text-body hover:text-navy2 transition">• {m.pendingConv} conversaciones requieren revisión humana</Link>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

function CircleDollarCircle() {
  return (
    <span className="h-7 w-7 rounded-[9px] bg-ethic-soft text-ethic flex items-center justify-center">
      <CircleDollarSign size={15} />
    </span>
  );
}
