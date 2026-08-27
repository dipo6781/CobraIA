import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Radar, TimerReset, Zap, PlayCircle, MessageSquarePlus, Ban, Clock3, UserCheck,
  AlertTriangle, BellRing, CheckCircle2, XCircle, PauseCircle, History, ChevronRight,
} from "lucide-react";
import { useApp } from "../lib/store";
import type { Debtor, AutomationRule } from "../lib/core";
import {
  money, moneyK, fmtDate, fmtTime, relTime, uid, canContactDebtor, windowState,
  contactScore, nextWindowLabel, metaLabel, metaTone, daysUntil, TRIGGER_LABEL, D,
} from "../lib/core";
import { PageHead, Badge, Reveal, Toggle, Avatar, StatusBadge, Confirm, EmptyState } from "../components/ui";

type Tab = "contactabilidad" | "seguimiento" | "automatizaciones";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ size?: number | string }> }[] = [
  { id: "contactabilidad", label: "Contactabilidad", icon: Radar },
  { id: "seguimiento", label: "Seguimiento", icon: TimerReset },
  { id: "automatizaciones", label: "Automatizaciones", icon: Zap },
];

export default function Operations() {
  const { booting } = useApp();
  const [tab, setTab] = useState<Tab>("contactabilidad");

  if (booting)
    return (
      <div className="space-y-4">
        <PageHead title="Operaciones" />
        <div className="skel h-11 w-[420px] max-w-full" />
        <div className="grid sm:grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="skel h-20" />)}</div>
        <div className="skel h-72" />
      </div>
    );

  return (
    <div className="space-y-5">
      <PageHead
        title="Centro de operaciones"
        subtitle="Contactabilidad en tiempo real, seguimiento con SLA y automatizaciones éticas."
      />

      <div className="flex gap-1.5 p-1.5 card !py-1.5 w-fit max-w-full overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-[10px] text-[12.5px] font-extrabold transition cursor-pointer whitespace-nowrap ${
              tab === t.id ? "bg-navy text-white shadow-sm" : "text-body hover:bg-mist"
            }`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "contactabilidad" && <Contactability />}
      {tab === "seguimiento" && <FollowUp />}
      {tab === "automatizaciones" && <Automations />}
    </div>
  );
}

// ═══════════ CONTACTABILIDAD ═══════════

function Contactability() {
  const { data, now, mutate, toast, session } = useApp();
  const nav = useNavigate();
  const w = data.settings.windows;
  const ws = windowState(now, w);

  const sameDay = (isoDate?: string) => !!isoDate && new Date(isoDate).toDateString() === now.toDateString();

  const rows = useMemo(() => {
    return data.debtors
      .filter((d) => d.status !== "PAID")
      .map((d) => {
        const balance = data.obligations.filter((o) => o.debtorId === d.id).reduce((a, o) => a + o.balance, 0);
        const mora = Math.max(0, ...data.obligations.filter((o) => o.debtorId === d.id).map((o) => o.daysOverdue), 0);
        const contactsToday = sameDay(d.lastContactAt) ? 1 : 0;
        const check = canContactDebtor(d, contactsToday, w, now);
        return { d, balance, mora, check, contactsToday, score: contactScore(balance, mora, d.riskLevel) };
      })
      .sort((a, b) => Number(b.check.allowed) - Number(a.check.allowed) || b.score - a.score);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.debtors, data.obligations, now, w]);

  const contactables = rows.filter((r) => r.check.allowed).length;
  const blockedWindow = rows.filter((r) => !r.check.allowed && !r.d.optOut && r.contactsToday === 0).length;
  const doneToday = data.debtors.filter((d) => sameDay(d.lastContactAt)).length;
  const optOuts = data.debtors.filter((d) => d.optOut).length;

  const openConversation = (d: Debtor) => {
    let conv = [...data.conversations].reverse().find((c) => c.debtorId === d.id && c.status !== "CLOSED");
    if (!conv) {
      const id = uid();
      conv = { id, organizationId: d.organizationId, debtorId: d.id, channel: "WHATSAPP", status: "ACTIVE", aiEnabled: true, unread: 0, createdAt: new Date().toISOString() };
      const created = conv;
      mutate(
        (s) => ({
          ...s,
          conversations: [created, ...s.conversations],
          messages: [
            ...s.messages,
            { id: uid(), conversationId: id, direction: "OUTBOUND" as const, sender: "SYSTEM" as const, content: `Gestión iniciada por ${session?.name ?? "agente"} desde el centro de operaciones.`, createdAt: new Date().toISOString() },
          ],
        }),
        { action: "CREACION", entity: `Conversación ${id}`, detail: `Abierta para ${d.fullName} desde Operaciones` }
      );
    }
    nav(`/conversaciones?conv=${conv.id}`);
  };

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Contactables ahora", value: contactables, icon: CheckCircle2, cls: "bg-ethic-soft text-ethic" },
          { label: "Bloqueados por ventana", value: ws.open ? 0 : blockedWindow, icon: Clock3, cls: "bg-warn-soft text-warn" },
          { label: "Contactados hoy", value: doneToday, icon: UserCheck, cls: "bg-sky text-navy2" },
          { label: "Opt-out respetados", value: optOuts, icon: Ban, cls: "bg-risk-soft text-risk" },
        ].map((k, i) => (
          <Reveal key={k.label} delay={i * 60}>
            <div className="card p-4 flex items-center gap-3">
              <span className={`h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 ${k.cls}`}><k.icon size={17} /></span>
              <div>
                <p className="font-display font-extrabold text-[22px] text-navy leading-none">{k.value}</p>
                <p className="text-[10.5px] font-bold text-faint mt-1.5">{k.label}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={120}>
        <div className={`card px-4 py-3 flex items-center gap-3 text-[12.5px] font-bold ${ws.open ? "bg-ethic-soft/60 text-[#177a50]" : "bg-warn-soft/60 text-[#9a6c10]"}`}>
          <span className={`h-2 w-2 rounded-full ${ws.open ? "bg-ethic pulse-dot" : "bg-warn"}`} />
          {ws.label} · Próxima apertura: {ws.open ? "ventana en curso" : nextWindowLabel(now, w)} · Máx. {w.maxDailyContacts} contacto proactivo por persona y día
        </div>
      </Reveal>

      <Reveal delay={160}>
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-[15.5px] text-navy">Cola de contacto priorizada</h2>
              <p className="text-[11.5px] font-semibold text-faint mt-0.5">Score = saldo × mora × riesgo. Solo se habilita el contacto si el semáforo ético lo permite.</p>
            </div>
            <Badge tone={ws.open ? "green" : "amber"} dot>{ws.open ? "Semáforo verde" : "Semáforo ámbar"}</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px]">
              <thead>
                <tr>
                  <th className="th">Persona</th>
                  <th className="th">Saldo</th>
                  <th className="th">Mora</th>
                  <th className="th">Score</th>
                  <th className="th">Semáforo</th>
                  <th className="th text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ d, balance, mora, check, score }) => (
                  <tr key={d.id} className="tr">
                    <td className="td">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={d.fullName} size={30} />
                        <span>
                          <span className="block text-[12.5px] font-extrabold text-navy leading-tight">{d.fullName}</span>
                          <span className="block text-[10.5px] font-semibold text-faint">{data.orgs.find((o) => o.id === d.organizationId)?.name}</span>
                        </span>
                      </span>
                    </td>
                    <td className="td text-[12.5px] font-extrabold text-navy">{moneyK(balance)}</td>
                    <td className="td text-[12px] font-bold text-body">{mora} días</td>
                    <td className="td">
                      <span className="flex items-center gap-2">
                        <span className="h-1.5 w-16 rounded-full bg-mist overflow-hidden">
                          <span className={`block h-full rounded-full ${score >= 70 ? "bg-risk" : score >= 45 ? "bg-warn" : "bg-ethic"}`} style={{ width: `${score}%` }} />
                        </span>
                        <span className="text-[11px] font-extrabold text-faint">{score}</span>
                      </span>
                    </td>
                    <td className="td">
                      {check.allowed ? (
                        <Badge tone="green" dot>Contacto permitido</Badge>
                      ) : d.optOut ? (
                        <Badge tone="red" dot>Opt-out</Badge>
                      ) : (
                        <span title={check.reason}><Badge tone="amber" dot>Bloqueado</Badge></span>
                      )}
                    </td>
                    <td className="td text-right">
                      <button
                        className="btn-outline btn-sm disabled:opacity-45 disabled:cursor-not-allowed"
                        disabled={!check.allowed}
                        onClick={() => {
                          if (!check.allowed) return toast(check.reason ?? "Contacto bloqueado", "error");
                          openConversation(d);
                        }}
                      >
                        <MessageSquarePlus size={13} /> Gestionar <ChevronRight size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>
    </>
  );
}

// ═══════════ SEGUIMIENTO ═══════════

function FollowUp() {
  const { data, now, mutate, addMessage, setPromiseStatus, toast } = useApp();
  const nav = useNavigate();
  const [confirmBroken, setConfirmBroken] = useState<string | null>(null);
  const w = data.settings.windows;

  const overdue = data.promises.filter((p) => p.status === "PENDING" && daysUntil(p.promisedDate) < 0);
  const soon48 = data.promises.filter((p) => p.status === "PENDING" && daysUntil(p.promisedDate) >= 0 && daysUntil(p.promisedDate) <= 2);
  const stalePays = data.payments.filter((p) => (p.reconciliation === "PENDING" || p.reconciliation === "REPORTED") && now.getTime() - new Date(p.paymentDate).getTime() > 72 * 3_600_000);

  const coldConvs = data.conversations.filter((c) => {
    if (c.status !== "ACTIVE") return false;
    const lastIn = [...data.messages].reverse().find((m) => m.conversationId === c.id && m.direction === "INBOUND");
    const ref = lastIn?.createdAt ?? c.createdAt;
    return now.getTime() - new Date(ref).getTime() > 48 * 3_600_000;
  });

  const withReply = data.conversations.filter((c) => data.messages.some((m) => m.conversationId === c.id && m.direction === "INBOUND")).length;
  const replyRate = data.conversations.length ? Math.round((withReply / data.conversations.length) * 100) : 0;
  const fulfilled = data.promises.filter((p) => p.status === "FULFILLED").length;
  const broken = data.promises.filter((p) => p.status === "BROKEN").length;
  const convRate = data.promises.length ? Math.round((data.promises.length / Math.max(1, data.debtors.length)) * 100) : 0;

  const debtorOf = (debtorId: string) => data.debtors.find((d) => d.id === debtorId);

  const sendReminder = (debtorId: string) => {
    const d = debtorOf(debtorId);
    if (!d) return;
    const contactsToday = d.lastContactAt && new Date(d.lastContactAt).toDateString() === now.toDateString() ? 1 : 0;
    const check = canContactDebtor(d, contactsToday, w, now);
    if (!check.allowed) return toast(check.reason ?? "Recordatorio bloqueado por cumplimiento", "error");
    const conv = [...data.conversations].reverse().find((c) => c.debtorId === debtorId && c.status !== "CLOSED");
    const balance = data.obligations.filter((o) => o.debtorId === debtorId).reduce((a, o) => a + o.balance, 0);
    if (conv) {
      addMessage(conv.id, {
        direction: "OUTBOUND",
        sender: "AI",
        content: `Hola, ${d.fullName.split(" ")[0]}. Te escribo para recordarte, sin ningún recargo, tu promesa de pago próxima a vencer por ${money(balance)} COP. Si necesitas reprogramarla, dime una fecha que te funcione y la dejamos registrada.`,
        aiConfidence: 0.92,
      });
      toast("Recordatorio ético enviado dentro de la ventana horaria");
    } else {
      toast("La persona no tiene una conversación abierta; créala desde Contactabilidad.", "info");
    }
  };

  const notifyClient = (payId: string) => {
    const p = data.payments.find((x) => x.id === payId);
    const org = p ? data.orgs.find((o) => o.id === p.organizationId) : null;
    mutate((s) => s, {
      action: "NOTIFICACION",
      entity: `Pago ${payId}`,
      detail: `Se solicitó a ${org?.name ?? "el cliente"} validar un pago de ${p ? money(p.amount) : ""} con más de 72 h`,
    });
    toast(`Notificación enviada a ${org?.name ?? "el cliente"}`, "info");
  };

  const Section = ({ title, count, tone, children }: { title: string; count: number; tone: "red" | "amber" | "blue"; children: React.ReactNode }) => (
    <div className="card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
        <h3 className="font-display font-bold text-[14.5px] text-navy">{title}</h3>
        <Badge tone={tone} dot={false}>{count} pendiente{count === 1 ? "" : "s"}</Badge>
      </div>
      <div className="divide-y divide-line">{children}</div>
    </div>
  );

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Tasa de respuesta", value: `${replyRate}%`, sub: "conversaciones con diálogo del deudor" },
          { label: "Cumplimiento de promesas", value: fulfilled + broken ? `${Math.round((fulfilled / (fulfilled + broken)) * 100)}%` : "—", sub: `${fulfilled} cumplidas · ${broken} incumplidas` },
          { label: "Conversión a promesa", value: `${Math.min(100, convRate)}%`, sub: "deudores con acuerdo registrado" },
        ].map((k, i) => (
          <Reveal key={k.label} delay={i * 60}>
            <div className="card p-5">
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">{k.label}</p>
              <p className="font-display font-extrabold text-[26px] text-navy mt-1.5 leading-none">{k.value}</p>
              <p className="text-[11px] font-semibold text-faint mt-2">{k.sub}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <Reveal delay={80}>
          <Section title="Promesas vencidas sin gestión" count={overdue.length} tone="red">
            {overdue.length === 0 && <EmptyState icon={<CheckCircle2 size={22} />} title="Nada vencido" body="Todas las promesas están al día o ya fueron gestionadas." />}
            {overdue.map((p) => {
              const d = debtorOf(p.debtorId);
              return (
                <div key={p.id} className="px-5 py-3.5 flex items-center gap-3">
                  <span className="h-9 w-9 rounded-[10px] bg-risk-soft text-risk flex items-center justify-center shrink-0"><AlertTriangle size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-navy leading-tight">{d?.fullName} · {money(p.amount)}</p>
                    <p className="text-[10.5px] font-semibold text-faint">Venció el {fmtDate(p.promisedDate)} · {p.installments} cuota(s)</p>
                  </div>
                  <button className="btn-outline btn-sm" onClick={() => setConfirmBroken(p.id)}>Marcar incumplida</button>
                </div>
              );
            })}
          </Section>
        </Reveal>

        <Reveal delay={120}>
          <Section title="Promesas que vencen en 48 h" count={soon48.length} tone="amber">
            {soon48.length === 0 && <EmptyState icon={<CheckCircle2 size={22} />} title="Sin vencimientos próximos" body="No hay promesas por vencer en las próximas 48 horas." />}
            {soon48.map((p) => {
              const d = debtorOf(p.debtorId);
              const days = daysUntil(p.promisedDate);
              return (
                <div key={p.id} className="px-5 py-3.5 flex items-center gap-3">
                  <span className="h-9 w-9 rounded-[10px] bg-warn-soft text-warn flex items-center justify-center shrink-0"><BellRing size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-navy leading-tight">{d?.fullName} · {money(p.amount)}</p>
                    <p className="text-[10.5px] font-semibold text-faint">{days === 0 ? "Vence hoy" : days === 1 ? "Vence mañana" : `Vence en ${days} días`} · {fmtDate(p.promisedDate)}</p>
                  </div>
                  <button className="btn-outline btn-sm" onClick={() => d && sendReminder(d.id)}><Zap size={12} /> Recordar</button>
                </div>
              );
            })}
          </Section>
        </Reveal>

        <Reveal delay={160}>
          <Section title="Pagos sin validar hace más de 72 h" count={stalePays.length} tone="amber">
            {stalePays.length === 0 && <EmptyState icon={<CheckCircle2 size={22} />} title="Conciliación al día" body="Ningún pago lleva más de 72 horas esperando validación." />}
            {stalePays.map((p) => {
              const d = debtorOf(p.debtorId);
              const org = data.orgs.find((o) => o.id === p.organizationId);
              return (
                <div key={p.id} className="px-5 py-3.5 flex items-center gap-3">
                  <span className="h-9 w-9 rounded-[10px] bg-warn-soft text-warn flex items-center justify-center shrink-0"><Clock3 size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-navy leading-tight">{d?.fullName} · {money(p.amount)}</p>
                    <p className="text-[10.5px] font-semibold text-faint">{org?.name} · reportado el {fmtDate(p.paymentDate)}</p>
                  </div>
                  <button className="btn-outline btn-sm" onClick={() => notifyClient(p.id)}>Notificar cliente</button>
                </div>
              );
            })}
          </Section>
        </Reveal>

        <Reveal delay={200}>
          <Section title="Conversaciones frías (+48 h sin respuesta)" count={coldConvs.length} tone="blue">
            {coldConvs.length === 0 && <EmptyState icon={<CheckCircle2 size={22} />} title="Todo activo" body="No hay conversaciones abiertas sin respuesta reciente." />}
            {coldConvs.map((c) => {
              const d = debtorOf(c.debtorId);
              return (
                <div key={c.id} className="px-5 py-3.5 flex items-center gap-3">
                  <span className="h-9 w-9 rounded-[10px] bg-sky text-navy2 flex items-center justify-center shrink-0"><TimerReset size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-navy leading-tight">{d?.fullName}</p>
                    <p className="text-[10.5px] font-semibold text-faint">Último movimiento {relTime([...data.messages].reverse().find((m) => m.conversationId === c.id)?.createdAt ?? c.createdAt, now)}</p>
                  </div>
                  <button className="btn-outline btn-sm" onClick={() => nav(`/conversaciones?conv=${c.id}`)}>Retomar</button>
                </div>
              );
            })}
          </Section>
        </Reveal>
      </div>

      <Confirm
        open={!!confirmBroken}
        onClose={() => setConfirmBroken(null)}
        onConfirm={() => {
          if (confirmBroken) {
            setPromiseStatus(confirmBroken, "BROKEN");
            toast("Promesa marcada como incumplida · automatización notificó al supervisor", "info");
          }
        }}
        title="¿Marcar promesa como incumplida?"
        body="La regla «Alerta de promesa incumplida» notificará al supervisor y dejará traza en la auditoría. Puedes reprogramarla después si la persona lo solicita."
      />
    </>
  );
}

// ═══════════ AUTOMATIZACIONES ═══════════

function Automations() {
  const { data, toggleAutomation, simulateAutomation, runScheduledNow, toast } = useApp();
  const [sweeping, setSweeping] = useState(false);

  const sweep = () => {
    setSweeping(true);
    setTimeout(() => {
      const hits = runScheduledNow();
      setSweeping(false);
      toast(hits ? `Barrido completado: ${hits} regla(s) programada(s) ejecutadas` : "Barrido completado: nada por ejecutar", hits ? "success" : "info");
    }, 700);
  };

  const resultTone = (r: string) => (r === "OK" ? "green" : r === "BLOQUEADO" ? "red" : "blue");
  const ResultIcon = ({ r }: { r: string }) =>
    r === "OK" ? <CheckCircle2 size={13} /> : r === "BLOQUEADO" ? <XCircle size={13} /> : <PlayCircle size={13} />;

  return (
    <>
      <Reveal>
        <div className="card p-5 flex flex-wrap items-center gap-4">
          <span className="h-11 w-11 rounded-[13px] bg-navy text-white flex items-center justify-center"><Zap size={19} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display font-bold text-[16px] text-navy">Reglas éticas automatizadas</h2>
            <p className="text-[12px] font-semibold text-faint mt-0.5">
              Cada ejecución respeta la ventana horaria, el límite diario y el opt-out. Todo queda en la bitácora.
            </p>
          </div>
          <button className="btn-primary" onClick={sweep} disabled={sweeping}>
            <PlayCircle size={15} className={sweeping ? "animate-spin" : ""} /> {sweeping ? "Ejecutando barrido…" : "Ejecutar barrido programado"}
          </button>
        </div>
      </Reveal>

      <div className="grid md:grid-cols-2 gap-4 items-start">
        {data.automations.map((a: AutomationRule, i) => (
          <Reveal key={a.id} delay={i * 50}>
            <div className={`card p-5 ${a.enabled ? "" : "opacity-75"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className={`h-9 w-9 rounded-[11px] flex items-center justify-center shrink-0 ${a.enabled ? "bg-ethic-soft text-ethic" : "bg-mist text-faint"}`}>
                    {a.action === "BLOQUEO" ? <Ban size={15} /> : a.action === "RECORDATORIO" ? <BellRing size={15} /> : a.action === "ESCALAR" ? <UserCheck size={15} /> : a.action === "AUDITORIA" ? <History size={15} /> : <BellRing size={15} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-navy leading-tight">{a.name}</p>
                    <p className="text-[11px] font-semibold text-faint mt-1 leading-relaxed">{a.description}</p>
                  </div>
                </div>
                <Toggle on={a.enabled} onChange={() => toggleAutomation(a.id)} />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-3.5">
                <Badge tone="blue" dot={false}>{TRIGGER_LABEL[a.trigger]}</Badge>
                <Badge tone="gray" dot={false}>{a.action}</Badge>
                <span className="ml-auto text-[10.5px] font-bold text-faint">
                  {a.runs} ejecuciones{a.lastRunAt ? ` · última ${relTime(a.lastRunAt)}` : ""}
                </span>
              </div>
              <div className="flex gap-2 mt-3.5">
                <button className="btn-outline btn-sm" onClick={() => simulateAutomation(a.id)}><PlayCircle size={13} /> Simular ejecución</button>
                <span className={`text-[10.5px] font-bold flex items-center gap-1 ${a.enabled ? "text-ethic" : "text-faint"}`}>
                  {a.enabled ? <PauseCircle size={12} /> : <PlayCircle size={12} />} {a.enabled ? "Activa" : "Pausada"}
                </span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={100}>
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-line">
            <h3 className="font-display font-bold text-[15px] text-navy">Bitácora de ejecuciones</h3>
            <p className="text-[11px] font-semibold text-faint mt-0.5">Resultado de cada regla disparada por eventos o por el programador.</p>
          </div>
          {data.runs.length === 0 ? (
            <EmptyState icon={<History size={22} />} title="Sin ejecuciones aún" body="Cuando una regla se dispare, aparecerá aquí con su resultado." />
          ) : (
            <div className="divide-y divide-line">
              {data.runs.slice(0, 10).map((r) => (
                <div key={r.id} className="px-5 py-3 flex items-center gap-3">
                  <span className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${r.result === "OK" ? "bg-ethic-soft text-ethic" : r.result === "BLOQUEADO" ? "bg-risk-soft text-risk" : "bg-sky text-navy2"}`}>
                    <ResultIcon r={r.result} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-navy leading-tight">{r.ruleName}</p>
                    <p className="text-[11px] font-semibold text-faint truncate">{r.detail}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge tone={resultTone(r.result)} dot={false}>{metaLabel(r.result) === r.result ? r.result : r.result === "OK" ? "Ejecutada" : r.result === "BLOQUEADO" ? "Bloqueada" : "Simulada"}</Badge>
                    <p className="text-[10px] font-bold text-faint mt-1">{fmtDate(r.at)} · {fmtTime(r.at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Reveal>
    </>
  );
}
