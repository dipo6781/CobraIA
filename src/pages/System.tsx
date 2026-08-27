import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plug, KeyRound, Database, Wrench, ListChecks, Eye, EyeOff, Zap, RefreshCw, Copy,
  Download, UploadCloud, ShieldCheck, ShieldAlert, TimerReset, Fingerprint, Lock,
  AlertTriangle, CheckCircle2, XCircle, Trash2, Bug, Server, HardDriveDownload,
  HardDriveUpload, CheckCheck, Gauge,
} from "lucide-react";
import { useApp } from "../lib/store";
import type { Integration, ChecklistItem } from "../lib/core";
import {
  maskKey, loadErrors, clearErrors, getLock, clearLock, integrityReport,
  validateBackup, backupFilename, downloadFile, fmtDate, fmtTime, relTime,
} from "../lib/core";
import { mdTable } from "../lib/reports";
import type { AppState } from "../lib/core";
import { PageHead, Badge, Reveal, Toggle, Select, Confirm, EmptyState } from "../components/ui";

type Tab = "integraciones" | "seguridad" | "almacenamiento" | "mantenimiento" | "checklist";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ size?: number | string }> }[] = [
  { id: "integraciones", label: "Integraciones", icon: Plug },
  { id: "seguridad", label: "Seguridad", icon: KeyRound },
  { id: "almacenamiento", label: "Almacenamiento", icon: Database },
  { id: "mantenimiento", label: "Mantenimiento", icon: Wrench },
  { id: "checklist", label: "Checklist y roadmap", icon: ListChecks },
];

export default function System() {
  const { booting } = useApp();
  const [tab, setTab] = useState<Tab>("integraciones");

  if (booting)
    return (
      <div className="space-y-4">
        <PageHead title="Sistema" />
        <div className="skel h-11 w-[520px] max-w-full" />
        <div className="skel h-80" />
      </div>
    );

  return (
    <div className="space-y-5">
      <PageHead
        title="Sistema"
        subtitle="Integraciones, seguridad, respaldo de datos, salud operativa y el plan de mejoras por fases."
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

      {tab === "integraciones" && <Integrations />}
      {tab === "seguridad" && <Security />}
      {tab === "almacenamiento" && <Storage />}
      {tab === "mantenimiento" && <Maintenance />}
      {tab === "checklist" && <Checklist />}
    </div>
  );
}

// ═══════════ INTEGRACIONES ═══════════

function Integrations() {
  const { data, saveIntegration, testIntegration, toast } = useApp();
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Integration | null>(null);

  const webhookUrl = `${window.location.origin}/api/webhooks/whatsapp`;

  const startEdit = (i: Integration) => {
    setEditing(i.id);
    setDraft(JSON.parse(JSON.stringify(i)) as Integration);
  };

  return (
    <>
      <Reveal>
        <div className="card p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-11 w-11 rounded-[13px] bg-ethic-soft text-ethic flex items-center justify-center"><Server size={19} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-[16px] text-navy">Webhook de entrada · Meta WhatsApp</h2>
              <p className="text-[11.5px] font-semibold text-faint mt-0.5">Endpoint que recibe los mensajes de los deudores y dispara la respuesta ética.</p>
            </div>
            <Badge tone="green" dot>Verificado</Badge>
            <button
              className="btn-outline btn-sm"
              onClick={() => {
                navigator.clipboard?.writeText(webhookUrl).then(
                  () => toast("URL del webhook copiada"),
                  () => toast("No se pudo copiar en este navegador", "error")
                );
              }}
            >
              <Copy size={13} /> Copiar URL
            </button>
          </div>
          <code className="block mt-3.5 text-[11.5px] font-bold bg-abyss text-[#8fd3b4] rounded-[10px] px-4 py-3 overflow-x-auto">{webhookUrl}</code>
        </div>
      </Reveal>

      <div className="grid md:grid-cols-2 gap-4 items-start">
        {data.integrations.map((i, idx) => (
          <Reveal key={i.id} delay={idx * 50}>
            <div className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className={`h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 ${i.status === "CONECTADO" ? "bg-ethic-soft text-ethic" : i.status === "ERROR" ? "bg-risk-soft text-risk" : "bg-warn-soft text-warn"}`}>
                    <Plug size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-navy leading-tight">{i.name}</p>
                    <p className="text-[10.5px] font-bold text-faint mt-0.5">{i.vendor}</p>
                    <p className="text-[11px] font-semibold text-body mt-1.5 leading-relaxed">{i.purpose}</p>
                  </div>
                </div>
                <Badge tone={i.status === "CONECTADO" ? "green" : i.status === "ERROR" ? "red" : "amber"} dot>
                  {i.status === "CONECTADO" ? "Conectado" : i.status === "ERROR" ? "Error" : "Pendiente"}
                </Badge>
              </div>

              <div className="mt-4 space-y-2">
                {i.fields.map((f) => {
                  const masked = f.secret && !visible[`${i.id}:${f.key}`];
                  const editingThis = editing === i.id;
                  return (
                    <div key={f.key} className="flex items-center gap-2">
                      <span className="w-40 shrink-0 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-faint">{f.label}</span>
                      {editingThis && draft ? (
                        <input
                          className="input !py-1.5 !text-[11.5px] flex-1"
                          value={draft.fields.find((x) => x.key === f.key)?.value ?? ""}
                          onChange={(e) => setDraft({ ...draft, fields: draft.fields.map((x) => (x.key === f.key ? { ...x, value: e.target.value } : x)) })}
                        />
                      ) : (
                        <code className="flex-1 min-w-0 truncate text-[11.5px] font-bold text-navy bg-mist/70 rounded-[8px] px-2.5 py-1.5">
                          {masked ? maskKey(f.value) : f.value}
                        </code>
                      )}
                      {f.secret && !editingThis && (
                        <button
                          className="p-1.5 rounded-md text-faint hover:text-navy hover:bg-mist cursor-pointer"
                          onClick={() => setVisible((v) => ({ ...v, [`${i.id}:${f.key}`]: !v[`${i.id}:${f.key}`] }))}
                          title={masked ? "Mostrar" : "Ocultar"}
                        >
                          {masked ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 mt-4 pt-3.5 border-t border-line">
                {editing === i.id && draft ? (
                  <>
                    <button className="btn-primary btn-sm" onClick={() => { saveIntegration(draft); setEditing(null); setDraft(null); toast(`${i.name}: parámetros guardados`); }}>
                      <CheckCheck size={13} /> Guardar
                    </button>
                    <button className="btn-outline btn-sm" onClick={() => { setEditing(null); setDraft(null); }}>Cancelar</button>
                  </>
                ) : (
                  <>
                    <button
                      className="btn-outline btn-sm"
                      onClick={() => {
                        setTesting(i.id);
                        setTimeout(() => { testIntegration(i.id); setTesting(null); }, 950);
                      }}
                      disabled={testing === i.id}
                    >
                      {testing === i.id ? <RefreshCw size={13} className="animate-spin" /> : <Zap size={13} />}
                      {testing === i.id ? "Probando…" : "Probar conexión"}
                    </button>
                    <button className="btn-outline btn-sm" onClick={() => startEdit(i)}>Editar</button>
                  </>
                )}
                <span className="ml-auto text-[10px] font-bold text-faint text-right">
                  {i.lastTestAt ? `Última prueba ${relTime(i.lastTestAt)}${i.latencyMs ? ` · ${i.latencyMs} ms` : ""}` : "Sin pruebas aún"}
                </span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={120}>
        <p className="text-[11px] font-semibold text-faint leading-relaxed max-w-3xl">
          En producción, las claves viven en variables de entorno del servidor (Vercel/Supabase) y nunca viajan al navegador.
          Esta demo las muestra enmascaradas para ilustrar el flujo de configuración y prueba.
        </p>
      </Reveal>
    </>
  );
}

// ═══════════ SEGURIDAD ═══════════

const MATRIX: { module: string; roles: [boolean, boolean, boolean, boolean] }[] = [
  { module: "Clientes y contratos", roles: [true, true, false, false] },
  { module: "Deudores y obligaciones", roles: [true, true, true, "own" as unknown as boolean] },
  { module: "Conversaciones e inbox", roles: [true, true, true, "own" as unknown as boolean] },
  { module: "Pagos y conciliación", roles: [true, true, true, "own" as unknown as boolean] },
  { module: "Reportes e informes", roles: [true, true, false, "own" as unknown as boolean] },
  { module: "Operaciones y automatizaciones", roles: [true, true, true, false] },
  { module: "Cumplimiento y reglas", roles: [true, true, true, false] },
  { module: "Sistema e integraciones", roles: [true, false, false, false] },
];

function Security() {
  const { data, updateSettings, toast, session } = useApp();
  const sec = data.settings.security ?? { twoFA: false, idleMinutes: 30, maxLoginAttempts: 5 };
  const lock = getLock();
  const locked = lock.until > Date.now();
  const roles = ["Administrador", "Supervisor", "Agente", "Cliente Pyme"];

  return (
    <>
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <Reveal>
          <div className="card p-5 space-y-5">
            <h2 className="font-display font-bold text-[15.5px] text-navy flex items-center gap-2">
              <span className="h-8 w-8 rounded-[10px] bg-navy text-white flex items-center justify-center"><Fingerprint size={15} /></span>
              Controles de acceso
            </h2>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-extrabold text-navy">Verificación en dos pasos (2FA)</p>
                <p className="text-[11px] font-semibold text-faint mt-0.5">Pide un código de 6 dígitos tras la contraseña. En la demo, el código se muestra en pantalla.</p>
              </div>
              <Toggle on={sec.twoFA} onChange={(v) => { updateSettings({ security: { ...sec, twoFA: v } }); toast(v ? "2FA activada para el próximo inicio de sesión" : "2FA desactivada", "info"); }} />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-extrabold text-navy">Cierre por inactividad</p>
                <p className="text-[11px] font-semibold text-faint mt-0.5">Cierra la sesión automáticamente si no hay actividad.</p>
              </div>
              <div className="w-32">
                <Select value={String(sec.idleMinutes)} onChange={(e) => updateSettings({ security: { ...sec, idleMinutes: Number(e.target.value) } })}>
                  <option value="0">Desactivado</option>
                  <option value="15">15 minutos</option>
                  <option value="30">30 minutos</option>
                  <option value="60">60 minutos</option>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-extrabold text-navy">Intentos antes de bloqueo</p>
                <p className="text-[11px] font-semibold text-faint mt-0.5">Tras excederlos, la cuenta se bloquea 60 segundos.</p>
              </div>
              <div className="w-32">
                <Select value={String(sec.maxLoginAttempts)} onChange={(e) => updateSettings({ security: { ...sec, maxLoginAttempts: Number(e.target.value) } })}>
                  <option value="3">3 intentos</option>
                  <option value="5">5 intentos</option>
                  <option value="10">10 intentos</option>
                </Select>
              </div>
            </div>

            <div className={`rounded-[12px] border p-4 flex items-center gap-3 ${locked ? "border-risk/30 bg-risk-soft/60" : "border-line bg-mist/50"}`}>
              <span className={`h-9 w-9 rounded-[10px] flex items-center justify-center shrink-0 ${locked ? "bg-risk text-white" : "bg-ethic-soft text-ethic"}`}>
                <Lock size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-extrabold text-navy">
                  {locked ? `Cuenta bloqueada · quedan ${Math.ceil((lock.until - Date.now()) / 1000)} s` : `Estado: sin bloqueo activo · ${lock.fails} intento(s) fallido(s) acumulados`}
                </p>
                <p className="text-[10.5px] font-semibold text-faint mt-0.5">El bloqueo se almacena localmente y se audita cada intento.</p>
              </div>
              {lock.fails > 0 && (
                <button className="btn-outline btn-sm" onClick={() => { clearLock(); toast("Contador de intentos restablecido", "info"); }}>Desbloquear</button>
              )}
            </div>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="card p-5">
            <h2 className="font-display font-bold text-[15.5px] text-navy flex items-center gap-2 mb-4">
              <span className="h-8 w-8 rounded-[10px] bg-sky text-navy2 flex items-center justify-center"><ShieldCheck size={15} /></span>
              Matriz de permisos por rol
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead>
                  <tr>
                    <th className="th">Módulo</th>
                    {roles.map((r) => <th key={r} className="th text-center">{r}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {MATRIX.map((row) => (
                    <tr key={row.module} className="tr">
                      <td className="td text-[12px] font-extrabold text-navy">{row.module}</td>
                      {row.roles.map((v, i) => (
                        <td key={i} className="td text-center">
                          {v === true ? <CheckCircle2 size={15} className="inline text-ethic" /> : v === false ? <XCircle size={15} className="inline text-faint/50" /> : <Badge tone="blue" dot={false}>Solo suyos</Badge>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[10.5px] font-semibold text-faint mt-3 leading-relaxed">
              Sesión actual: <span className="text-navy font-extrabold">{session?.name}</span>. En producción cada consulta se filtra por
              organización en el servidor (RLS); el Cliente Pyme nunca puede leer datos de otras empresas.
            </p>
          </div>
        </Reveal>
      </div>
    </>
  );
}

// ═══════════ ALMACENAMIENTO ═══════════

function Storage() {
  const { data, restoreState, resetDemo, mutate, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<AppState | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const bytes = useMemo(() => JSON.stringify(data).length, [data]);
  const kb = (bytes / 1024).toFixed(1);
  const autosaveDate = localStorage.getItem("cobraia:autosave:date");

  const onFile = async (f: File) => {
    try {
      const text = await f.text();
      const res = validateBackup(text);
      if (res.ok) { setRestoreError(null); setPendingRestore(res.state); }
      else setRestoreError(res.error);
    } catch {
      setRestoreError("No se pudo leer el archivo seleccionado.");
    }
  };

  return (
    <>
      <div className="grid sm:grid-cols-3 gap-3">
        {[
          { label: "Espacio usado (demo)", value: `${kb} KB`, icon: Database, cls: "bg-sky text-navy2" },
          { label: "Registros totales", value: String(data.debtors.length + data.obligations.length + data.payments.length + data.messages.length + data.promises.length), icon: HardDriveUpload, cls: "bg-ethic-soft text-ethic" },
          { label: "Autoguardado diario", value: autosaveDate ?? "Hoy al primer cambio", icon: HardDriveDownload, cls: "bg-warn-soft text-warn" },
        ].map((k, i) => (
          <Reveal key={k.label} delay={i * 60}>
            <div className="card p-4 flex items-center gap-3">
              <span className={`h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 ${k.cls}`}><k.icon size={17} /></span>
              <div>
                <p className="font-display font-extrabold text-[20px] text-navy leading-none">{k.value}</p>
                <p className="text-[10.5px] font-bold text-faint mt-1.5">{k.label}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <Reveal delay={80}>
          <div className="card p-5">
            <h2 className="font-display font-bold text-[15.5px] text-navy mb-1">Respaldo y restauración</h2>
            <p className="text-[11.5px] font-semibold text-faint mb-4 leading-relaxed">
              Exporta todo el espacio de trabajo en un JSON validado. Al restaurar, el archivo se verifica colección por colección
              antes de reemplazar los datos actuales.
            </p>
            <div className="space-y-2">
              <button
                className="btn-primary w-full"
                onClick={() => {
                  downloadFile(backupFilename(), JSON.stringify(data, null, 2), "application/json");
                  mutate((s) => s, { action: "RESPALDO", entity: "Espacio de trabajo", detail: `Respaldo manual descargado (${kb} KB)` });
                  toast("Respaldo descargado correctamente");
                }}
              >
                <Download size={15} /> Descargar respaldo JSON
              </button>
              <button className="btn-outline w-full" onClick={() => fileRef.current?.click()}>
                <UploadCloud size={15} /> Restaurar desde archivo
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }}
              />
              {restoreError && (
                <p className="anim-pop text-[12px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5 flex items-center gap-2">
                  <AlertTriangle size={13} /> {restoreError}
                </p>
              )}
              <button className="btn-ghost w-full !text-risk" onClick={() => setConfirmReset(true)}>
                <Trash2 size={14} /> Restablecer datos demo
              </button>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="card p-5">
            <h2 className="font-display font-bold text-[15.5px] text-navy mb-1">Política de retención</h2>
            <p className="text-[11.5px] font-semibold text-faint mb-4 leading-relaxed">
              Reglas configurables para cumplimiento de la Ley 1581 de 2012 y políticas internas de cada cliente.
            </p>
            <div className="space-y-2.5">
              {[
                { k: "Mensajes de WhatsApp", v: "24 meses desde el último contacto" },
                { k: "Auditoría de accesos", v: "5 años (retención legal sugerida)" },
                { k: "Datos de personas con obligación extinguida", v: "Eliminación a solicitud (derecho ARCO)" },
                { k: "Respaldos cifrados", v: "Diarios · retención 90 días" },
              ].map((r) => (
                <div key={r.k} className="flex items-center justify-between gap-3 rounded-[11px] border border-line px-3.5 py-2.5">
                  <span className="text-[12px] font-extrabold text-navy">{r.k}</span>
                  <span className="text-[11px] font-bold text-faint text-right">{r.v}</span>
                </div>
              ))}
            </div>
            <p className="text-[10.5px] font-semibold text-faint mt-4 leading-relaxed">
              En producción la eliminación bajo solicitud autorizada se ejecuta con doble aprobación y queda sellada en la bitácora.
            </p>
          </div>
        </Reveal>
      </div>

      <Confirm
        open={!!pendingRestore}
        onClose={() => setPendingRestore(null)}
        onConfirm={() => {
          if (pendingRestore) {
            restoreState(pendingRestore);
            mutate((s) => s, { action: "RESPALDO", entity: "Espacio de trabajo", detail: "Datos restaurados desde archivo de respaldo" });
          }
        }}
        title="¿Restaurar este respaldo?"
        body={`Se reemplazarán los datos actuales por los del archivo (${pendingRestore ? pendingRestore.debtors.length : 0} deudores, ${pendingRestore ? pendingRestore.payments.length : 0} pagos). La acción queda auditada.`}
        confirmLabel="Sí, restaurar"
      />
      <Confirm
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => { resetDemo(); setConfirmReset(false); }}
        title="¿Restablecer la demo?"
        body="Se descartarán todos los cambios locales y se recargará el conjunto de datos de demostración."
        confirmLabel="Restablecer"
      />
    </>
  );
}

// ═══════════ MANTENIMIENTO ═══════════

function Maintenance() {
  const { data, mutate, toast } = useApp();
  const [report, setReport] = useState(() => integrityReport(data));
  const [errors, setErrors] = useState(() => loadErrors());
  const [checking, setChecking] = useState(false);

  useEffect(() => setReport(integrityReport(data)), [data]);

  const runDiag = () => {
    setChecking(true);
    setTimeout(() => {
      const r = integrityReport(data);
      setReport(r);
      setChecking(false);
      mutate((s) => s, { action: "MANTENIMIENTO", entity: "Diagnóstico", detail: `Integridad verificada · puntaje ${r.score}/100` });
      toast(`Diagnóstico completado · salud ${r.score}/100`, r.score >= 85 ? "success" : "info");
    }, 800);
  };

  const simulateError = () => {
    setTimeout(() => {
      Promise.reject(new Error("Fallo simulado de pasarela de pagos (demo de captura)"));
      setTimeout(() => { setErrors(loadErrors()); toast("Error capturado por el centro de errores", "info"); }, 150);
    }, 100);
  };

  const scoreColor = report.score >= 85 ? "#22A06B" : report.score >= 60 ? "#D99B22" : "#C94A4A";

  return (
    <>
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <Reveal>
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-[15.5px] text-navy flex items-center gap-2">
                <span className="h-8 w-8 rounded-[10px] bg-navy text-white flex items-center justify-center"><Gauge size={15} /></span>
                Salud de los datos
              </h2>
              <button className="btn-outline btn-sm" onClick={runDiag} disabled={checking}>
                <RefreshCw size={13} className={checking ? "animate-spin" : ""} /> {checking ? "Verificando…" : "Ejecutar diagnóstico"}
              </button>
            </div>

            <div className="flex items-center gap-5">
              <svg width="92" height="92" viewBox="0 0 92 92">
                <circle cx="46" cy="46" r="38" fill="none" stroke="#E6EDF4" strokeWidth="10" />
                <circle
                  cx="46" cy="46" r="38" fill="none" stroke={scoreColor} strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={`${(report.score / 100) * 2 * Math.PI * 38} ${2 * Math.PI * 38}`}
                  transform="rotate(-90 46 46)"
                  style={{ transition: "stroke-dasharray 0.8s ease" }}
                />
                <text x="46" y="44" textAnchor="middle" fontSize="21" fontWeight="800" fill="#123B63">{report.score}</text>
                <text x="46" y="58" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#8CA3B8">/ 100</text>
              </svg>
              <div className="flex-1 space-y-1.5">
                {report.checks.map((c) => (
                  <div key={c.name} className="flex items-center gap-2">
                    {c.status === "OK" ? <CheckCircle2 size={13} className="text-ethic shrink-0" /> : c.status === "WARN" ? <AlertTriangle size={13} className="text-warn shrink-0" /> : <XCircle size={13} className="text-risk shrink-0" />}
                    <span className="text-[11.5px] font-extrabold text-navy">{c.name}</span>
                    <span className="text-[10px] font-semibold text-faint truncate hidden sm:block">· {c.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-[15.5px] text-navy flex items-center gap-2">
                <span className="h-8 w-8 rounded-[10px] bg-risk-soft text-risk flex items-center justify-center"><Bug size={15} /></span>
                Centro de errores
              </h2>
              <div className="flex gap-2">
                <button className="btn-outline btn-sm" onClick={simulateError}><Zap size={12} /> Simular</button>
                <button className="btn-outline btn-sm" onClick={() => { clearErrors(); setErrors([]); toast("Bitácora de errores limpiada", "info"); }}><Trash2 size={12} /> Limpiar</button>
              </div>
            </div>
            {errors.length === 0 ? (
              <EmptyState icon={<CheckCircle2 size={22} />} title="Sin errores capturados" body="Los fallos de la interfaz y las promesas rechazadas se registran aquí automáticamente." />
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {errors.map((e) => (
                  <div key={e.id} className="rounded-[11px] border border-risk/25 bg-risk-soft/50 px-3.5 py-2.5">
                    <p className="text-[12px] font-extrabold text-risk leading-snug">{e.message}</p>
                    <p className="text-[10px] font-bold text-faint mt-1">{e.source} · {e.path || "—"} · {fmtDate(e.at)} {fmtTime(e.at)}</p>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10.5px] font-semibold text-faint mt-3.5 leading-relaxed">
              En producción estos eventos viajan a Sentry con contexto de sesión (sin datos personales) y disparan alertas al equipo.
            </p>
          </div>
        </Reveal>
      </div>

      <Reveal delay={120}>
        <div className="card p-5 flex flex-wrap items-center gap-4">
          <span className="h-11 w-11 rounded-[13px] bg-mist text-navy2 flex items-center justify-center"><Wrench size={18} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display font-bold text-[15px] text-navy">Versión y entorno</h2>
            <p className="text-[11px] font-semibold text-faint mt-0.5">
              COBRAIA v0.9.0-demo · build {new Date().getFullYear()}.02 · React + Vite + Tailwind v4 · persistencia local con migración automática de esquema
            </p>
          </div>
          <Badge tone="blue" dot={false}>Canal demo</Badge>
          <Badge tone="green" dot>Actualizado</Badge>
        </div>
      </Reveal>
    </>
  );
}

// ═══════════ CHECKLIST ═══════════

function Checklist() {
  const { data, toggleChecklist, toast } = useApp();
  const [area, setArea] = useState<"Todas" | ChecklistItem["area"]>("Todas");

  const areas = ["Todas", "Técnica", "Operativa", "Funcional", "Seguridad"] as const;
  const phases: { p: 1 | 2 | 3; name: string; desc: string }[] = [
    { p: 1, name: "Fase 1 · MVP demo", desc: "Lo que ya está funcionando en esta aplicación" },
    { p: 2, name: "Fase 2 · Producción", desc: "Backend real, Meta Cloud API, OpenAI, Supabase y obligaciones legales" },
    { p: 3, name: "Fase 3 · Escala", desc: "ML, voz, notificaciones judiciales, DR y auditoría inmutable" },
  ];

  const items = data.checklist.filter((c) => area === "Todas" || c.area === area);

  const exportMd = () => {
    const rows = data.checklist.map((c) => [
      `Fase ${c.phase}`, c.area, c.title, c.detail, c.done ? "Implementado" : "Pendiente",
    ]);
    const md = [
      "# COBRAIA · Checklist de necesidades por fases",
      "",
      `> Generado el ${fmtDate(new Date().toISOString())} · ${data.checklist.filter((c) => c.done).length}/${data.checklist.length} completadas`,
      "",
      mdTable(["Fase", "Área", "Necesidad", "Detalle", "Estado"], rows),
      "",
      "*El cumplimiento técnico no constituye asesoría legal.*",
    ].join("\n");
    downloadFile("cobraia-checklist.md", md, "text/markdown;charset=utf-8");
    toast("Checklist exportado en Markdown");
  };

  const areaTone = (a: ChecklistItem["area"]) => (a === "Técnica" ? "blue" : a === "Operativa" ? "amber" : a === "Funcional" ? "green" : "red") as "blue" | "amber" | "green" | "red";

  return (
    <>
      <Reveal>
        <div className="card p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-11 w-11 rounded-[13px] bg-ethic-soft text-ethic flex items-center justify-center"><ListChecks size={19} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-[16px] text-navy">Plan de mejoras por fases</h2>
              <p className="text-[11.5px] font-semibold text-faint mt-0.5">
                {data.checklist.filter((c) => c.done).length} de {data.checklist.length} necesidades implementadas · marca el avance real del equipo.
              </p>
            </div>
            <button className="btn-outline" onClick={exportMd}><Download size={14} /> Exportar MD</button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 mt-4">
            {phases.map((ph) => {
              const list = data.checklist.filter((c) => c.phase === ph.p);
              const done = list.filter((c) => c.done).length;
              const p = list.length ? Math.round((done / list.length) * 100) : 0;
              return (
                <div key={ph.p} className="rounded-[13px] border border-line p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-extrabold text-navy">{ph.name}</p>
                    <span className="text-[11px] font-extrabold text-navy2">{p}%</span>
                  </div>
                  <p className="text-[10px] font-semibold text-faint mt-0.5 leading-snug">{ph.desc}</p>
                  <div className="h-1.5 rounded-full bg-mist mt-2.5 overflow-hidden">
                    <div className="h-full rounded-full bg-ethic transition-all duration-700" style={{ width: `${p}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Reveal>

      <Reveal delay={60}>
        <div className="flex flex-wrap gap-1.5">
          {areas.map((a) => (
            <button
              key={a}
              onClick={() => setArea(a)}
              className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-extrabold border transition cursor-pointer ${
                area === a ? "bg-navy text-white border-navy" : "border-line text-body hover:bg-mist"
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </Reveal>

      {phases.map((ph, pi) => {
        const list = items.filter((c) => c.phase === ph.p);
        if (!list.length) return null;
        return (
          <Reveal key={ph.p} delay={pi * 60}>
            <div className="card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-line bg-mist/40 flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-[14.5px] text-navy">{ph.name}</h3>
                  <p className="text-[10.5px] font-semibold text-faint">{ph.desc}</p>
                </div>
                <Badge tone={ph.p === 1 ? "green" : ph.p === 2 ? "blue" : "gray"} dot={false}>
                  {list.filter((c) => c.done).length}/{list.length}
                </Badge>
              </div>
              <div className="divide-y divide-line">
                {list.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => toggleChecklist(c.id)}
                    className="w-full px-5 py-3.5 flex items-start gap-3.5 text-left transition hover:bg-mist/50 cursor-pointer group"
                  >
                    <span
                      className={`mt-0.5 h-5 w-5 rounded-[6px] border-2 flex items-center justify-center shrink-0 transition ${
                        c.done ? "bg-ethic border-ethic text-white" : "border-faint/40 group-hover:border-ethic"
                      }`}
                    >
                      {c.done && <CheckCheck size={12} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[13px] font-extrabold leading-tight ${c.done ? "text-faint line-through" : "text-navy"}`}>{c.title}</span>
                      <span className="block text-[11px] font-semibold text-faint mt-0.5 leading-relaxed">{c.detail}</span>
                    </span>
                    <Badge tone={areaTone(c.area)} dot={false}>{c.area}</Badge>
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
        );
      })}

      <Reveal delay={100}>
        <div className="card p-4 !border-dashed flex items-start gap-3">
          <ShieldAlert size={16} className="text-warn shrink-0 mt-0.5" />
          <p className="text-[11.5px] font-semibold text-body leading-relaxed">
            Las necesidades legales de la Fase 2 (Ley 1581, DPA, revisión de reglas por abogado colombiano) son responsabilidad del operador
            con su asesoría jurídica. COBRAIA entrega los controles técnicos y la trazabilidad para soportarlas, no las reemplaza.
          </p>
        </div>
      </Reveal>

    </>
  );
}
