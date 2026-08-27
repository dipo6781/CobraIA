import { useMemo, useState } from "react";
import {
  Download, ShieldCheck, ShieldAlert, Scale, Ban, PhoneOff, Clock3, History,
  Landmark, Bell, Smartphone, Plug, Unplug, Trash2, Gavel, HeartPulse, EyeOff, UserX,
  GraduationCap, Play,
} from "lucide-react";
import { useTour } from "../components/tutorial";
import { useApp, DEMO_USERS } from "../lib/store";
import { money, moneyK, pct, fmtDate, fmtTime, windowState, canContactDebtor, downloadFile, moraBucket, ROLE_LABEL, uid } from "../lib/core";
import { DAILY_MESSAGES } from "../lib/data";
import { AreaChart, BarChart, Donut, HBars, StackedBars } from "../components/charts";
import { PageHead, Badge, Reveal, Field, TextInput, Toggle, Select, Avatar } from "../components/ui";

// ═══════════ REPORTES ═══════════
export function ReportsPage() {
  const { booting, data, toast } = useApp();
  const [range, setRange] = useState(14);

  const m = useMemo(() => {
    const byOrg = data.orgs
      .map((o) => ({ label: o.name, value: data.payments.filter((p) => p.organizationId === o.id && p.reconciliation !== "REJECTED").reduce((a, p) => a + p.amount, 0) }))
      .filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
    const buckets = ["1–30 días", "31–60 días", "61–90 días", "90+ días"].map((b) => ({
      label: b.split(" ")[0],
      value: data.obligations.filter((o) => moraBucket(o.daysOverdue) === b).reduce((a, o) => a + o.balance, 0),
    }));
    const blocked = data.campaigns.reduce((a, c) => a + c.blocked, 0);
    const optOuts = data.debtors.filter((d) => d.optOut).length;
    const msgSlice = DAILY_MESSAGES.slice(-range);
    const aiVsHuman = data.orgs.slice(0, 4).map((o, i) => ({ label: o.name.split(" ").slice(0, 2).join(" "), a: 34 - i * 6, b: 12 + i * 3 }));
    return { byOrg, buckets, blocked, optOuts, msgSlice, aiVsHuman };
  }, [data, range]);

  const exportCsv = () => {
    const rows = [
      "fecha,deudor,cliente,valor,medio,referencia,conciliacion,comision",
      ...data.payments.map((p) => [
        p.paymentDate.slice(0, 10),
        data.debtors.find((d) => d.id === p.debtorId)?.fullName ?? "",
        data.orgs.find((o) => o.id === p.organizationId)?.name ?? "",
        p.amount, p.method, p.reference ?? "", p.reconciliation, p.commission,
      ].join(",")),
    ].join("\n");
    downloadFile(`cobraia-recaudo-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    toast("Reporte CSV descargado");
  };

  if (booting) return <div className="space-y-4"><PageHead title="Reportes" /><div className="grid md:grid-cols-3 gap-4">{[0, 1, 2].map((i) => <div key={i} className="skel h-44" />)}</div><div className="skel h-64" /></div>;

  return (
    <div className="space-y-4">
      <PageHead
        title="Reportes"
        subtitle="Resultados de recuperación y salud del cumplimiento, listos para el comité."
        actions={
          <>
            <div className="flex items-center gap-1 p-1 bg-mist rounded-[11px]">
              {[7, 14].map((r) => (
                <button key={r} onClick={() => setRange(r)} className={`px-3 py-1.5 rounded-[8px] text-[12px] font-extrabold transition cursor-pointer ${range === r ? "bg-white text-navy shadow-sm" : "text-body"}`}>{r} días</button>
              ))}
            </div>
            <button className="btn-primary" onClick={exportCsv}><Download size={15} /> Exportar CSV</button>
          </>
        }
      />

      <div data-tour="reports-grid" className="grid sm:grid-cols-3 gap-4">
        {[
          { v: 42, label: "Tasa de respuesta", color: "#2F80B7", sub: "responden al primer mensaje" },
          { v: 61, label: "Contacto efectivo", color: "#123B63", sub: "conversaciones con diálogo real" },
          { v: 28, label: "Conversión a promesa", color: "#22A06B", sub: "de las conversaciones efectivas" },
        ].map((d, i) => (
          <Reveal key={i} delay={i * 70}>
            <div className="card p-5 flex items-center gap-5">
              <Donut value={d.v} color={d.color} label={pct(d.v, 0)} sub="este mes" />
              <div>
                <p className="font-display font-bold text-[15px] text-navy">{d.label}</p>
                <p className="text-[11.5px] font-semibold text-faint mt-1">{d.sub}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Reveal><div className="card p-5"><h2 className="font-display font-bold text-[15.5px] text-navy mb-1">Mensajes enviados por día</h2><p className="text-[11.5px] font-semibold text-faint mb-4">IA + agentes · últimos {range} días</p><AreaChart data={m.msgSlice} height={210} money={false} /></div></Reveal>
        <Reveal delay={70}><div className="card p-5"><h2 className="font-display font-bold text-[15.5px] text-navy mb-1">Recuperación por rango de mora</h2><p className="text-[11.5px] font-semibold text-faint mb-4">Saldo gestionado por antigüedad del vencimiento</p><BarChart data={m.buckets} height={210} /></div></Reveal>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Reveal><div className="card p-5 h-full"><h2 className="font-display font-bold text-[15.5px] text-navy mb-4">Recaudo por cliente</h2><HBars items={m.byOrg} /></div></Reveal>
        <Reveal delay={70}><div className="card p-5 h-full"><h2 className="font-display font-bold text-[15.5px] text-navy mb-4">Actividad IA vs. agentes</h2><StackedBars data={m.aiVsHuman} /></div></Reveal>
        <Reveal delay={140}>
          <div className="card p-5 h-full">
            <h2 className="font-display font-bold text-[15.5px] text-navy mb-4">Cumplimiento en cifras</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-warn-soft/60 rounded-[12px] border border-warn/20">
                <Ban size={17} className="text-warn" />
                <div><p className="font-display font-extrabold text-[19px] text-navy leading-none">{m.blocked}</p><p className="text-[11px] font-bold text-faint mt-1">contactos fuera de horario bloqueados</p></div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-risk-soft/60 rounded-[12px] border border-risk/20">
                <PhoneOff size={17} className="text-risk" />
                <div><p className="font-display font-extrabold text-[19px] text-navy leading-none">{m.optOuts}</p><p className="text-[11px] font-bold text-faint mt-1">solicitudes de no contacto respetadas</p></div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-ethic-soft/60 rounded-[12px] border border-ethic/20">
                <ShieldCheck size={17} className="text-ethic" />
                <div><p className="font-display font-extrabold text-[19px] text-navy leading-none">0</p><p className="text-[11px] font-bold text-faint mt-1">accesos cruzados entre empresas</p></div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

// ═══════════ CUMPLIMIENTO ═══════════
const SIEMPRE = [
  { icon: ShieldCheck, text: "El bot se identifica como asistente virtual de la empresa autorizada" },
  { icon: Clock3, text: "Contactos solo dentro de la ventana horaria configurada" },
  { icon: Ban, text: "Máximo un contacto proactivo por deudor al día" },
  { icon: UserX, text: "Opt-out inmediato: la solicitud de no contacto bloquea todo envío" },
  { icon: Landmark, text: "Los pagos van directo a las cuentas del cliente, nunca a COBRAIA" },
  { icon: History, text: "Cada acción queda registrada en la auditoría con usuario y hora" },
];
const NUNCA = [
  { icon: Gavel, text: "Amenazas ni consecuencias legales inventadas" },
  { icon: EyeOff, text: "Revelar la deuda a familiares, vecinos o compañeros" },
  { icon: ShieldAlert, text: "Vergüenza pública, presión indebida o lenguaje agresivo" },
  { icon: Scale, text: "Modificar saldos o confirmar pagos sin validación" },
  { icon: Ban, text: "Pedir claves, códigos OTP o datos bancarios sensibles" },
  { icon: HeartPulse, text: "Ignorar vulnerabilidad: se escala a una persona siempre" },
];

export function CompliancePage() {
  const { booting, data, updateSettings, toast, now } = useApp();
  const w = data.settings.windows;
  const ws = windowState(now, w);
  const [simDebtor, setSimDebtor] = useState(data.debtors[0]?.id ?? "");
  const [simResult, setSimResult] = useState<{ allowed: boolean; reason?: string } | null>(null);

  const setWin = (patch: Partial<typeof w>) => {
    updateSettings({ windows: { ...w, ...patch } });
    toast("Regla de cumplimiento actualizada");
  };

  const runSim = () => {
    const d = data.debtors.find((x) => x.id === simDebtor);
    if (!d) return;
    const contactsToday = data.messages.filter((m) => m.direction === "OUTBOUND" && m.sender !== "SYSTEM" && data.conversations.some((c) => c.id === m.conversationId && c.debtorId === d.id) && new Date(m.createdAt).toDateString() === now.toDateString()).length;
    setSimResult(canContactDebtor(d, contactsToday, w, now));
  };

  const sim = data.debtors.find((x) => x.id === simDebtor);

  if (booting) return <div className="space-y-4"><PageHead title="Cumplimiento" /><div className="grid lg:grid-cols-2 gap-4"><div className="skel h-64" /><div className="skel h-64" /></div></div>;

  return (
    <div className="space-y-4">
      <PageHead title="Cumplimiento" subtitle="Reglas éticas configurables, verificadas en la interfaz y antes de cada envío a Meta." />

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Estado en vivo */}
        <Reveal>
          <div className={`card p-5 h-full border ${ws.open ? "border-ethic/30 bg-ethic-soft/40" : "border-warn/30 bg-warn-soft/40"}`}>
            <p className="label">Estado actual</p>
            <div className="flex items-center gap-3 mt-1">
              <span className={`h-11 w-11 rounded-[13px] flex items-center justify-center ${ws.open ? "bg-ethic text-white" : "bg-warn text-white"}`}>
                <Clock3 size={20} />
              </span>
              <div>
                <p className="font-display font-extrabold text-[19px] text-navy leading-tight">{ws.open ? "Ventana abierta" : "Ventana cerrada"}</p>
                <p className="text-[11.5px] font-bold text-body">{ws.label}</p>
              </div>
            </div>
            <div className="mt-4 space-y-1.5 text-[12px] font-semibold text-body">
              <p>Lunes a viernes · {w.weekdayStart}:00 – {w.weekdayEnd}:00</p>
              <p>Sábados · {w.satStart}:00 – {w.satEnd}:00</p>
              <p>Domingos y festivos · {w.sundayBlocked ? "bloqueado" : "habilitado"}</p>
              <p>Máx. {w.maxDailyContacts} contacto proactivo por deudor/día</p>
            </div>
          </div>
        </Reveal>

        {/* Configuración */}
        <Reveal delay={70}>
          <div className="card p-5 h-full">
            <p className="label">Configurar reglas</p>
            <div className="grid grid-cols-2 gap-3 mt-1">
              <Field label="Lun–vie inicio"><TextInput type="number" min={5} max={12} value={w.weekdayStart} onChange={(e) => setWin({ weekdayStart: Number(e.target.value) })} /></Field>
              <Field label="Lun–vie fin"><TextInput type="number" min={13} max={21} value={w.weekdayEnd} onChange={(e) => setWin({ weekdayEnd: Number(e.target.value) })} /></Field>
              <Field label="Sábado inicio"><TextInput type="number" min={6} max={12} value={w.satStart} onChange={(e) => setWin({ satStart: Number(e.target.value) })} /></Field>
              <Field label="Sábado fin"><TextInput type="number" min={12} max={18} value={w.satEnd} onChange={(e) => setWin({ satEnd: Number(e.target.value) })} /></Field>
              <Field label="Máx. contactos/día"><TextInput type="number" min={1} max={3} value={w.maxDailyContacts} onChange={(e) => setWin({ maxDailyContacts: Math.max(1, Number(e.target.value)) })} /></Field>
              <div className="flex items-end pb-2"><Toggle on={w.sundayBlocked} onChange={(v) => setWin({ sundayBlocked: v })} label="Bloquear domingos" /></div>
            </div>
            <p className="text-[11px] font-semibold text-faint mt-3 leading-relaxed">Las reglas deben ser revisadas por tu asesoría jurídica colombiana. COBRAIA aplica controles técnicos, no asesoría legal.</p>
          </div>
        </Reveal>

        {/* Simulador */}
        <Reveal delay={140}>
          <div data-tour="simulator" className="card p-5 h-full">
            <p className="label flex items-center gap-1.5"><Scale size={12} /> Simulador de contacto</p>
            <p className="text-[12px] font-semibold text-body mt-1 mb-3">Verifica si el sistema permitiría contactar a una persona ahora mismo.</p>
            <Select value={simDebtor} onChange={(e) => { setSimDebtor(e.target.value); setSimResult(null); }}>
              {data.debtors.map((d) => <option key={d.id} value={d.id}>{d.fullName}{d.optOut ? " · opt-out" : ""}</option>)}
            </Select>
            <button className="btn-primary btn-sm w-full mt-3" onClick={runSim}>Ejecutar verificación</button>
            {simResult && (
              <div className={`anim-pop mt-3 rounded-[12px] border p-3.5 ${simResult.allowed ? "bg-ethic-soft/60 border-ethic/25" : "bg-risk-soft/60 border-risk/25"}`}>
                <p className={`flex items-center gap-2 text-[13px] font-extrabold ${simResult.allowed ? "text-[#177a50]" : "text-risk"}`}>
                  {simResult.allowed ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}
                  {simResult.allowed ? "Contacto permitido" : "Contacto bloqueado"}
                </p>
                <p className="text-[11.5px] font-semibold text-body mt-1">{simResult.allowed ? `${sim?.fullName} puede ser contactado dentro de las reglas actuales.` : simResult.reason}</p>
              </div>
            )}
          </div>
        </Reveal>
      </div>

      {/* Reglas */}
      <div className="grid md:grid-cols-2 gap-4">
        <Reveal>
          <div className="card p-5 h-full">
            <h2 className="font-display font-bold text-[15.5px] text-navy mb-4 flex items-center gap-2"><span className="h-7 w-7 rounded-[9px] bg-ethic-soft text-ethic flex items-center justify-center"><ShieldCheck size={15} /></span> Siempre</h2>
            <div className="space-y-2.5">
              {SIEMPRE.map((r, i) => (
                <p key={i} className="flex items-start gap-2.5 text-[12.5px] font-semibold text-body leading-snug">
                  <r.icon size={15} className="text-ethic shrink-0 mt-0.5" /> {r.text}
                </p>
              ))}
            </div>
          </div>
        </Reveal>
        <Reveal delay={70}>
          <div className="card p-5 h-full">
            <h2 className="font-display font-bold text-[15.5px] text-navy mb-4 flex items-center gap-2"><span className="h-7 w-7 rounded-[9px] bg-risk-soft text-risk flex items-center justify-center"><Ban size={15} /></span> Nunca</h2>
            <div className="space-y-2.5">
              {NUNCA.map((r, i) => (
                <p key={i} className="flex items-start gap-2.5 text-[12.5px] font-semibold text-body leading-snug">
                  <r.icon size={15} className="text-risk shrink-0 mt-0.5" /> {r.text}
                </p>
              ))}
            </div>
          </div>
        </Reveal>
      </div>

      {/* Auditoría */}
      <Reveal>
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-line">
            <History size={17} className="text-navy2" />
            <div>
              <h2 className="font-display font-bold text-[15.5px] text-navy">Auditoría de accesos y acciones</h2>
              <p className="text-[11.5px] font-semibold text-faint">Separación estricta por organización · cada evento con usuario y hora</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead><tr><th className="th">Fecha</th><th className="th">Usuario</th><th className="th">Acción</th><th className="th">Entidad</th><th className="th">Detalle</th></tr></thead>
              <tbody>
                {data.audit.slice(0, 12).map((a) => (
                  <tr key={a.id} className="hover:bg-sky/40 transition">
                    <td className="td whitespace-nowrap text-[12px] font-bold text-faint">{fmtDate(a.at)} · {fmtTime(a.at)}</td>
                    <td className="td font-bold text-navy whitespace-nowrap">{a.user}</td>
                    <td className="td"><Badge tone={a.action === "OPT_OUT" || a.action === "BLOQUEO_HORARIO" ? "amber" : a.action === "ESCALAMIENTO" ? "red" : a.action === "CONCILIACION" ? "green" : "blue"} dot={false}>{a.action}</Badge></td>
                    <td className="td font-mono text-[11.5px] font-bold text-body whitespace-nowrap">{a.entity}</td>
                    <td className="td text-[12px] font-semibold text-body">{a.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>
    </div>
  );
}

// ═══════════ CONFIGURACIÓN ═══════════
export function SettingsPage() {
  const { booting, data, session, updateSettings, resetDemo, logout, toast } = useApp();
  const { start: startTour } = useTour();
  const s = data.settings;

  if (booting) return <div className="space-y-4"><PageHead title="Configuración" /><div className="grid lg:grid-cols-2 gap-4"><div className="skel h-52" /><div className="skel h-52" /></div></div>;

  return (
    <div className="space-y-4">
      <PageHead title="Configuración" subtitle="Conexiones, equipo y preferencias de tu espacio COBRAIA." />

      <Reveal>
        <div className="card p-4 flex flex-wrap items-center gap-3.5 !border-dashed">
          <span className="h-10 w-10 rounded-[12px] bg-sky text-navy2 flex items-center justify-center"><GraduationCap size={18} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-extrabold text-navy">Guía interactiva de COBRAIA</p>
            <p className="text-[11.5px] font-semibold text-faint">Recorrido de 2 minutos: dashboard, semáforo ético, importación CSV, inbox con IA y simulador de cumplimiento.</p>
          </div>
          <button className="btn-primary btn-sm" onClick={() => startTour()}><Play size={13} /> Repetir tutorial</button>
        </div>
      </Reveal>

      <div className="grid lg:grid-cols-2 gap-4">
        <Reveal>
          <div className="card p-5">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-10 w-10 rounded-[12px] bg-ethic-soft text-ethic flex items-center justify-center"><Smartphone size={18} /></span>
              <div className="flex-1">
                <h2 className="font-display font-bold text-[15.5px] text-navy">WhatsApp Cloud API</h2>
                <p className="text-[11.5px] font-semibold text-faint">Meta · webhook verificado · calidad {s.whatsapp.quality}</p>
              </div>
              <Badge tone={s.whatsapp.connected ? "green" : "red"} dot pulse={s.whatsapp.connected}>{s.whatsapp.connected ? "Conectado" : "Desconectado"}</Badge>
            </div>
            <div className="space-y-2.5 text-[12.5px] font-semibold text-body">
              <p className="flex justify-between"><span>Número</span><span className="font-mono font-bold text-navy">{s.whatsapp.number}</span></p>
              <p className="flex justify-between"><span>Webhook</span><span className="font-mono font-bold text-navy">/api/webhooks/whatsapp</span></p>
              <p className="flex justify-between"><span>Verificación de contacto</span><span className="font-bold text-ethic">antes de cada envío</span></p>
            </div>
            <button
              className={`mt-4 w-full ${s.whatsapp.connected ? "btn-danger" : "btn-ethic"}`}
              onClick={() => { updateSettings({ whatsapp: { ...s.whatsapp, connected: !s.whatsapp.connected } }); toast(s.whatsapp.connected ? "WhatsApp desconectado (demo)" : "WhatsApp conectado de nuevo"); }}
            >
              {s.whatsapp.connected ? <><Unplug size={15} /> Desconectar</> : <><Plug size={15} /> Conectar</>}
            </button>
          </div>
        </Reveal>

        <Reveal delay={70}>
          <div className="card p-5">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-10 w-10 rounded-[12px] bg-sky text-navy2 flex items-center justify-center"><Bell size={18} /></span>
              <h2 className="font-display font-bold text-[15.5px] text-navy">Notificaciones</h2>
            </div>
            <div className="space-y-4">
              <Toggle on={s.notifyPromises} onChange={(v) => { updateSettings({ notifyPromises: v }); toast("Preferencia guardada"); }} label="Avisar promesas que vencen en 48 horas" />
              <Toggle on={s.notifyEscalations} onChange={(v) => { updateSettings({ notifyEscalations: v }); toast("Preferencia guardada"); }} label="Avisar conversaciones escaladas a humano" />
              <Toggle on={s.dailySummary} onChange={(v) => { updateSettings({ dailySummary: v }); toast("Preferencia guardada"); }} label="Resumen diario de recaudo por correo" />
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal>
        <div className="card p-5">
          <h2 className="font-display font-bold text-[15.5px] text-navy mb-4">Equipo y roles</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DEMO_USERS.map((u) => (
              <div key={u.userId} className={`border rounded-[14px] p-4 transition ${session?.userId === u.userId ? "border-navy2/50 bg-sky/50" : "border-line"}`}>
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} size={38} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-extrabold text-navy truncate">{u.name}</p>
                    <p className="text-[11px] font-semibold text-faint truncate">{u.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <Badge tone={u.role === "ADMIN" ? "navy" : u.role === "CLIENT" ? "green" : "blue"} dot={false}>{ROLE_LABEL[u.role]}</Badge>
                  {session?.userId === u.userId && <span className="text-[10.5px] font-extrabold text-navy2">tú</span>}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11.5px] font-semibold text-faint mt-3">Cada consulta se filtra por organización en el servidor. Un cliente Pyme nunca ve datos de otra empresa.</p>
        </div>
      </Reveal>

      <Reveal>
        <div className="card p-5 border-risk/25">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-10 w-10 rounded-[12px] bg-risk-soft text-risk flex items-center justify-center"><Trash2 size={18} /></span>
            <div className="flex-1 min-w-[220px]">
              <h2 className="font-display font-bold text-[15.5px] text-navy">Zona de riesgo</h2>
              <p className="text-[12px] font-semibold text-faint">Restablece todos los datos demo a su estado inicial. La sesión se mantiene.</p>
            </div>
            <button className="btn-danger" onClick={() => { if (confirm("¿Restablecer todos los datos demo?")) resetDemo(); }}><Trash2 size={15} /> Restablecer datos demo</button>
            <button className="btn-outline" onClick={() => { logout(); window.location.hash = "#/login"; }}>Cerrar sesión</button>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
