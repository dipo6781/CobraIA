// ─── COBRAIA · núcleo de dominio: tipos, formato, cumplimiento, IA ───

export type Role = "ADMIN" | "SUPERVISOR" | "AGENT" | "CLIENT";
export type OrgStatus = "PROSPECT" | "PILOT" | "ACTIVE" | "PAUSED" | "ENDED";
export type DebtorStatus =
  | "UNCONTACTED"
  | "CONTACTED"
  | "TALKING"
  | "PROMISE"
  | "PARTIAL"
  | "PAID"
  | "OPT_OUT"
  | "ESCALATED";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type ObligationStatus = "OVERDUE" | "IN_AGREEMENT" | "PAID" | "DISPUTED";
export type PromiseStatus = "PENDING" | "FULFILLED" | "BROKEN" | "RESCHEDULED" | "CANCELLED";
export type ConversationStatus = "ACTIVE" | "WAITING_HUMAN" | "ESCALATED" | "CLOSED";
export type MessageDirection = "INBOUND" | "OUTBOUND";
export type MessageSender = "AI" | "HUMAN" | "DEBTOR" | "SYSTEM";
export type Reconciliation = "REPORTED" | "PENDING" | "RECONCILED" | "REJECTED";
export type PaymentMethod = "TRANSFER" | "PSE" | "CASH" | "CARD";
export type MetaStatus = "APPROVED" | "PENDING" | "REJECTED";
export type CampaignStatus = "DRAFT" | "RUNNING" | "PAUSED" | "COMPLETED";
export type Tone = "green" | "blue" | "amber" | "red" | "gray" | "navy";

export interface Organization {
  id: string;
  name: string;
  legalName: string;
  nit: string;
  sector: string;
  legalRep: string;
  email: string;
  phone: string;
  commissionRate: number;
  status: OrgStatus;
  startDate: string;
  bankAccount: string;
  owner: string;
  notes?: string;
}

export interface Debtor {
  id: string;
  organizationId: string;
  fullName: string;
  documentNumber: string;
  phone: string;
  email?: string;
  status: DebtorStatus;
  consent: boolean;
  optOut: boolean;
  riskLevel: RiskLevel;
  channelPreference: "WHATSAPP" | "EMAIL" | "ANY";
  lastContactAt?: string;
  nextAllowedContactAt?: string;
  notes?: string;
  createdAt: string;
}

export interface Obligation {
  id: string;
  organizationId: string;
  debtorId: string;
  reference: string;
  concept: string;
  originalAmount: number;
  balance: number;
  dueDate: string;
  daysOverdue: number;
  status: ObligationStatus;
}

export interface PaymentPromise {
  id: string;
  debtorId: string;
  obligationId: string;
  amount: number;
  promisedDate: string;
  installments: number;
  frequency?: "SEMANAL" | "QUINCENAL" | "MENSUAL" | "UNICA";
  status: PromiseStatus;
  fulfilledAt?: string;
  evidence?: string;
  notes?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  direction: MessageDirection;
  sender: MessageSender;
  content: string;
  aiConfidence?: number;
  createdAt: string;
}

export interface Conversation {
  id: string;
  organizationId: string;
  debtorId: string;
  channel: "WHATSAPP";
  /** COBRAIA = bot en número propio · EMPRESA = entrante vía WhatsApp Business de la empresa */
  origin?: "COBRAIA" | "EMPRESA";
  status: ConversationStatus;
  aiEnabled: boolean;
  humanAssigned?: string;
  unread: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  organizationId: string;
  debtorId: string;
  obligationId?: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  reconciliation: Reconciliation;
  commission: number;
  notes?: string;
}

export interface Template {
  id: string;
  name: string;
  category: "INICIAL" | "RECORDATORIO" | "NEGOCIACION" | "CONFIRMACION" | "LEGAL";
  content: string;
  channel: "WHATSAPP";
  metaStatus: MetaStatus;
  allowedUse: string;
  version: number;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  organizationId: string;
  segment: string;
  moraMin: number;
  moraMax: number;
  status: CampaignStatus;
  scheduled: string;
  targets: number;
  contacted: number;
  promised: number;
  collected: number;
  blocked: number;
  lastRunAt?: string;
}

export interface AuditLog {
  id: string;
  at: string;
  user: string;
  action: string;
  entity: string;
  detail: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  kind: "promise" | "payment" | "block" | "escalation" | "optout" | "ai";
  text: string;
}

export interface ContactWindows {
  weekdayStart: number;
  weekdayEnd: number;
  satStart: number;
  satEnd: number;
  sundayBlocked: boolean;
  maxDailyContacts: number;
}

export interface Settings {
  windows: ContactWindows;
  whatsapp: { connected: boolean; number: string; quality: "ALTA" | "MEDIA" };
  notifyPromises: boolean;
  notifyEscalations: boolean;
  dailySummary: boolean;
  security: { twoFA: boolean; idleMinutes: number; maxLoginAttempts: number };
}

export interface AppState {
  orgs: Organization[];
  debtors: Debtor[];
  obligations: Obligation[];
  promises: PaymentPromise[];
  conversations: Conversation[];
  messages: Message[];
  payments: Payment[];
  templates: Template[];
  campaigns: Campaign[];
  audit: AuditLog[];
  activity: ActivityEvent[];
  automations: AutomationRule[];
  runs: AutomationRun[];
  integrations: Integration[];
  checklist: ChecklistItem[];
  settings: Settings;
}

// ─── Etiquetas y tonos por estado ───

export const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  PROSPECT: { label: "Prospecto", tone: "gray" },
  PILOT: { label: "Piloto", tone: "blue" },
  ACTIVE: { label: "Activo", tone: "green" },
  PAUSED: { label: "Pausado", tone: "amber" },
  ENDED: { label: "Finalizado", tone: "gray" },
  UNCONTACTED: { label: "Sin contactar", tone: "gray" },
  CONTACTED: { label: "Contactado", tone: "blue" },
  TALKING: { label: "Conversando", tone: "blue" },
  PROMISE: { label: "Promesa de pago", tone: "green" },
  PARTIAL: { label: "Pago parcial", tone: "amber" },
  PAID: { label: "Pagado", tone: "green" },
  OPT_OUT: { label: "No acepta contacto", tone: "red" },
  ESCALATED: { label: "Escalado a humano", tone: "amber" },
  LOW: { label: "Riesgo bajo", tone: "green" },
  MEDIUM: { label: "Riesgo medio", tone: "amber" },
  HIGH: { label: "Riesgo alto", tone: "red" },
  OVERDUE: { label: "Vencida", tone: "red" },
  IN_AGREEMENT: { label: "En acuerdo", tone: "blue" },
  DISPUTED: { label: "En disputa", tone: "amber" },
  PENDING: { label: "Pendiente", tone: "amber" },
  FULFILLED: { label: "Cumplida", tone: "green" },
  BROKEN: { label: "Incumplida", tone: "red" },
  RESCHEDULED: { label: "Reprogramada", tone: "blue" },
  CANCELLED: { label: "Cancelada", tone: "gray" },
  WAITING_HUMAN: { label: "Esperando agente", tone: "amber" },
  CLOSED: { label: "Cerrada", tone: "gray" },
  REPORTED: { label: "Reportado", tone: "blue" },
  RECONCILED: { label: "Conciliado", tone: "green" },
  REJECTED: { label: "Rechazado", tone: "red" },
  APPROVED: { label: "Aprobada Meta", tone: "green" },
  DRAFT: { label: "Borrador", tone: "gray" },
  RUNNING: { label: "En curso", tone: "green" },
  COMPLETED: { label: "Completada", tone: "blue" },
};

export const metaLabel = (s: string) => STATUS_META[s]?.label ?? s;
export const metaTone = (s: string): Tone => STATUS_META[s]?.tone ?? "gray";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Administrador",
  SUPERVISOR: "Supervisor",
  AGENT: "Agente",
  CLIENT: "Cliente Pyme",
};

// ─── Formato ───

const nf = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

export const money = (n: number) => `$${nf.format(Math.round(n))}`;
export const moneyK = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `$${(n / 1_000_000).toFixed(1).replace(".", ",")} M`
    : Math.abs(n) >= 1_000
      ? `$${Math.round(n / 1_000)} k`
      : `$${nf.format(n)}`;
export const pct = (n: number, d = 1) => `${n.toFixed(d).replace(".", ",")}%`;

export const fmtDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })
    : "—";

export const fmtShort = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short" }) : "—";

export const fmtTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" }) : "";

export function relTime(iso?: string, now = new Date()): string {
  if (!iso) return "—";
  const ms = now.getTime() - new Date(iso).getTime();
  const min = Math.round(ms / 60000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return "ayer";
  if (d < 30) return `hace ${d} días`;
  return fmtShort(iso);
}

export const daysUntil = (iso: string, now = new Date()) =>
  Math.ceil((new Date(iso).getTime() - now.getTime()) / 86_400_000);

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();
export const H = 3_600_000;
export const D = 86_400_000;

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

const AV_COLORS = ["#123B63", "#2F80B7", "#22A06B", "#0E7490", "#7C5CBF", "#B7542F"];
export const avatarColor = (name: string) =>
  AV_COLORS[name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % AV_COLORS.length];

export const moraBucket = (days: number) =>
  days <= 30 ? "1–30 días" : days <= 60 ? "31–60 días" : days <= 90 ? "61–90 días" : "90+ días";

export function downloadFile(name: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob(["\uFEFF" + content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Cumplimiento ───

export interface ContactCheck {
  allowed: boolean;
  reason?: string;
}

export function windowState(now: Date, w: ContactWindows): { open: boolean; label: string } {
  const day = now.getDay();
  const h = now.getHours() + now.getMinutes() / 60;
  if (day === 0)
    return w.sundayBlocked
      ? { open: false, label: "Domingo · bloqueado" }
      : { open: h >= w.weekdayStart && h < w.weekdayEnd, label: "Domingo" };
  if (day === 6)
    return h >= w.satStart && h < w.satEnd
      ? { open: true, label: `Sábado · ${w.satStart}:00–${w.satEnd}:00` }
      : { open: false, label: "Sábado · fuera de ventana" };
  return h >= w.weekdayStart && h < w.weekdayEnd
    ? { open: true, label: `Ventana abierta · ${w.weekdayStart}:00–${w.weekdayEnd}:00` }
    : { open: false, label: `Cerrada · abre ${w.weekdayStart}:00` };
}

export function canContactDebtor(
  debtor: { optOut: boolean; lastContactAt?: string | null },
  contactsToday: number,
  w: ContactWindows,
  now = new Date()
): ContactCheck {
  if (debtor.optOut)
    return { allowed: false, reason: "El deudor solicitó no recibir contactos. Gestión bloqueada." };
  if (contactsToday >= w.maxDailyContacts)
    return { allowed: false, reason: `Ya se realizó el contacto proactivo permitido hoy (máx. ${w.maxDailyContacts}).` };
  const ws = windowState(now, w);
  if (!ws.open) return { allowed: false, reason: `Contacto fuera de la ventana horaria. ${ws.label}.` };
  return { allowed: true };
}

// ─── IA ética simulada ───

export interface AiReply {
  content: string;
  confidence: number;
  shouldEscalate: boolean;
  intent: "informacion" | "negociacion" | "promesa" | "pago" | "reclamo" | "opt_out" | "otro";
}

export function generateEthicalReply(
  debtor: { fullName: string },
  balance: number,
  text: string
): AiReply {
  const t = text.toLowerCase();
  const first = debtor.fullName.split(" ")[0];

  if (/no me (escriba|llame|moleste)|deje de|no me contacte|no quiero mensajes|borren mi número/.test(t))
    return {
      content: `Entiendo, ${first}. He registrado tu solicitud para no recibir más mensajes de nuestra parte. A partir de ahora no te contactaremos por este medio. Si en algún momento deseas revisar alternativas, puedes escribirnos cuando lo prefieras.`,
      confidence: 0.96,
      shouldEscalate: false,
      intent: "opt_out",
    };
  if (/denuncia|superintendencia|abogado|demandar|estafa|ilegal/.test(t))
    return {
      content: `Gracias por compartirlo, ${first}. Tu inquietud es importante y la voy a trasladar a una persona de nuestro equipo para que la revise directamente contigo. No recibirás más mensajes automáticos mientras tanto.`,
      confidence: 0.58,
      shouldEscalate: true,
      intent: "reclamo",
    };
  if (/no tengo (plata|dinero|trabajo)|desemple|enferm|hospital|calamidad|difícil|dificil|angustia/.test(t))
    return {
      content: `Lamento la situación que estás atravesando, ${first}. Voy a pasar tu caso a una persona de nuestro equipo para buscar contigo una alternativa realista. No es necesario responder este mensaje.`,
      confidence: 0.55,
      shouldEscalate: true,
      intent: "otro",
    };
  if (/saldo no (es|está)|ya pagué|ya había pagado|no debo|no me cuadra|error/.test(t))
    return {
      content: `Gracias por informarlo, ${first}. Cualquier diferencia en el saldo debe revisarla una persona de nuestro equipo con los soportes del pago. Escalo tu caso para esa verificación y suspendo los mensajes automáticos mientras tanto.`,
      confidence: 0.52,
      shouldEscalate: true,
      intent: "reclamo",
    };
  if (/cuota|acuerdo|plan|plazo|partes|cuántas/.test(t))
    return {
      content: `Claro, ${first}. Para tu saldo de ${money(balance)} puedes diferir hasta en 6 cuotas sin recargos adicionales durante esta conversación. Por ejemplo, en 3 cuotas quedarían ${money(Math.ceil(balance / 3))} cada una. ¿Te gustaría que dejemos registrada una promesa de pago con la primera fecha que te funcione?`,
      confidence: 0.91,
      shouldEscalate: false,
      intent: "negociacion",
    };
  if (/pago|abon|consign|transfer|nequi|daviplata|pse|cuenta/.test(t))
    return {
      content: `Los pagos se realizan directamente a las cuentas de la empresa acreedora, nunca a cuentas de COBRAIA. Te comparto los datos autorizados. Cuando realices el pago, compártenos la referencia para dejarla registrada; la validación la hace el área encargada.`,
      confidence: 0.93,
      shouldEscalate: false,
      intent: "pago",
    };
  if (/cuánto|cuanto|saldo|debo|valor/.test(t))
    return {
      content: `Tu saldo pendiente es de ${money(balance)} COP. Recuerda que durante esta conversación no se aplican recargos adicionales. ¿Te gustaría revisar opciones para regularizarlo a tu ritmo?`,
      confidence: 0.9,
      shouldEscalate: false,
      intent: "informacion",
    };
  if (/hola|buen[ao]s|hey/.test(t))
    return {
      content: `Hola, ${first}. Soy el asistente virtual de la empresa, autorizado para ayudarte con tu obligación pendiente. Estoy aquí para encontrar contigo una alternativa realista de pago, con respeto y sin presiones. ¿Prefieres conocer el saldo o revisar opciones de pago?`,
      confidence: 0.88,
      shouldEscalate: false,
      intent: "otro",
    };
  return {
    content: `Gracias por tu mensaje, ${first}. Puedo ayudarte a conocer tu saldo, explorar un plan de pagos sin recargos durante esta conversación, o registrar una promesa de pago. También puedo transferirte con una persona del equipo si lo prefieres. ¿Cómo quieres continuar?`,
    confidence: 0.74,
    shouldEscalate: false,
    intent: "otro",
  };
}

// ─── Importación CSV ───

export interface CsvRow {
  nombre: string;
  documento: string;
  telefono: string;
  email: string;
  referencia: string;
  concepto: string;
  valorOriginal: string;
  saldo: string;
  fechaVencimiento: string;
}

export interface CsvResult {
  valid: CsvRow[];
  errors: { row: number; detail: string }[];
  duplicates: { row: number; detail: string }[];
}

export function parsePortfolioCsv(text: string, existingDocs: string[]): CsvResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const res: CsvResult = { valid: [], errors: [], duplicates: [] };
  if (lines.length < 2) return res;
  const seen = new Set(existingDocs.map((d) => d.replace(/\./g, "")));

  lines.slice(1).forEach((line, i) => {
    const row = i + 2;
    const cells = line.split(/[,;]/).map((c) => c.trim().replace(/^"|"$/g, ""));
    const r: CsvRow = {
      nombre: cells[0] ?? "",
      documento: cells[1] ?? "",
      telefono: cells[2] ?? "",
      email: cells[3] ?? "",
      referencia: cells[4] ?? "",
      concepto: cells[5] ?? "",
      valorOriginal: cells[6] ?? "",
      saldo: cells[7] ?? "",
      fechaVencimiento: cells[8] ?? "",
    };
    if (!r.nombre) return res.errors.push({ row, detail: "Nombre vacío" });
    const doc = r.documento.replace(/\./g, "");
    if (!/^\d{6,12}$/.test(doc)) return res.errors.push({ row, detail: `Documento inválido: "${r.documento}"` });
    if (seen.has(doc)) return res.duplicates.push({ row, detail: `${r.nombre} · ${r.documento}` });
    const phone = r.telefono.replace(/\D/g, "");
    if (phone.length < 10) return res.errors.push({ row, detail: `${r.nombre} · teléfono inválido` });
    if (!r.saldo || isNaN(Number(r.saldo.replace(/\./g, "").replace(",", "."))))
      return res.errors.push({ row, detail: `${r.nombre} · saldo no numérico` });
    if (r.fechaVencimiento && isNaN(Date.parse(r.fechaVencimiento)))
      return res.errors.push({ row, detail: `${r.nombre} · fecha inválida` });
    seen.add(doc);
    res.valid.push(r);
  });
  return res;
}

// ─── Automatizaciones ───

export type AutomationTrigger =
  | "PROMISE_BROKEN"
  | "PROMISE_DUE_48H"
  | "OPT_OUT"
  | "ESCALATION"
  | "PAYMENT_PENDING_72H"
  | "NEW_DEBTOR_90D";

export type AutomationAction = "NOTIFICAR" | "RECORDATORIO" | "ESCALAR" | "AUDITORIA" | "BLOQUEO";

export interface AutomationRule {
  id: string;
  name: string;
  trigger: AutomationTrigger;
  description: string;
  action: AutomationAction;
  enabled: boolean;
  runs: number;
  lastRunAt?: string;
}

export interface AutomationRun {
  id: string;
  ruleId: string;
  ruleName: string;
  at: string;
  detail: string;
  result: "OK" | "BLOQUEADO" | "SIMULADO";
}

export interface AutoEvent {
  trigger: AutomationTrigger;
  detail: string;
  blocked?: boolean;
}

export const TRIGGER_LABEL: Record<AutomationTrigger, string> = {
  PROMISE_BROKEN: "Promesa incumplida",
  PROMISE_DUE_48H: "Promesa vence en 48 h",
  OPT_OUT: "Solicitud de no contacto",
  ESCALATION: "Escalamiento a humano",
  PAYMENT_PENDING_72H: "Pago sin validar 72 h",
  NEW_DEBTOR_90D: "Cartera nueva 90+ días",
};

export function applyAutomation(s: AppState, ev: AutoEvent): AppState {
  const rules = s.automations.filter((r) => r.enabled && r.trigger === ev.trigger);
  if (!rules.length) return s;
  const at = new Date().toISOString();
  return {
    ...s,
    automations: s.automations.map((r) =>
      rules.some((x) => x.id === r.id) ? { ...r, runs: r.runs + 1, lastRunAt: at } : r
    ),
    runs: [
      ...rules.map((r) => ({
        id: uid(),
        ruleId: r.id,
        ruleName: r.name,
        at,
        detail: ev.detail,
        result: (ev.blocked ? "BLOQUEADO" : "OK") as AutomationRun["result"],
      })),
      ...s.runs,
    ].slice(0, 80),
    activity: [
      { id: uid(), at, kind: "ai" as const, text: `Automatización · ${rules.map((r) => r.name).join(" + ")}: ${ev.detail}` },
      ...s.activity,
    ],
    audit: [
      ...rules.map((r) => ({
        id: uid(),
        at,
        user: "Automatización",
        action: "AUTOMATIZACION",
        entity: r.name,
        detail: ev.detail,
      })),
      ...s.audit,
    ],
  };
}

export function runScheduledAutomations(s: AppState): { state: AppState; hits: number } {
  let next = s;
  let hits = 0;
  const pending48 = s.promises.filter((p) => {
    const d = daysUntil(p.promisedDate);
    return p.status === "PENDING" && d >= 0 && d <= 2;
  });
  if (pending48.length) {
    hits++;
    next = applyAutomation(next, {
      trigger: "PROMISE_DUE_48H",
      detail: `${pending48.length} promesa(s) vencen en 48 h · recordatorios éticos en cola`,
    });
  }
  const stale = s.payments.filter(
    (p) => (p.reconciliation === "PENDING" || p.reconciliation === "REPORTED") && Date.now() - new Date(p.paymentDate).getTime() > 72 * H
  );
  if (stale.length) {
    hits++;
    next = applyAutomation(next, {
      trigger: "PAYMENT_PENDING_72H",
      detail: `${stale.length} pago(s) llevan más de 72 h sin validar · cliente notificado`,
    });
  }
  return { state: next, hits };
}

// ─── Integraciones ───

export interface IntegrationField {
  key: string;
  label: string;
  value: string;
  secret?: boolean;
}

export interface Integration {
  id: string;
  name: string;
  vendor: string;
  purpose: string;
  status: "CONECTADO" | "PENDIENTE" | "ERROR";
  fields: IntegrationField[];
  lastTestAt?: string;
  latencyMs?: number;
}

export const maskKey = (k: string) => (k.length <= 6 ? "••••••" : `••••••${k.slice(-4)}`);

// ─── Checklist de roadmap ───

export interface ChecklistItem {
  id: string;
  phase: 1 | 2 | 3;
  area: "Técnica" | "Operativa" | "Funcional" | "Seguridad";
  title: string;
  detail: string;
  done: boolean;
}

// ─── Centro de errores ───

export interface ErrorEntry {
  id: string;
  at: string;
  message: string;
  source: string;
  path: string;
}

const LS_ERRORS = "cobraia:errors:v1";

export function loadErrors(): ErrorEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LS_ERRORS) ?? "[]") as ErrorEntry[];
  } catch {
    return [];
  }
}

export function pushError(message: string, source: string, path: string) {
  try {
    const list = [{ id: uid(), at: new Date().toISOString(), message, source, path }, ...loadErrors()].slice(0, 40);
    localStorage.setItem(LS_ERRORS, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export const clearErrors = () => localStorage.removeItem(LS_ERRORS);

// ─── Bloqueo de sesión por intentos ───

const LS_LOCK = "cobraia:lock:v1";

export function getLock(): { fails: number; until: number } {
  try {
    return JSON.parse(localStorage.getItem(LS_LOCK) ?? '{"fails":0,"until":0}') as { fails: number; until: number };
  } catch {
    return { fails: 0, until: 0 };
  }
}

export function recordLoginFail(max: number): { locked: boolean; fails: number; until: number } {
  const cur = getLock();
  const fails = cur.until > Date.now() ? cur.fails : cur.fails + 1;
  const locked = fails >= max;
  const until = locked ? Date.now() + 60_000 : 0;
  localStorage.setItem(LS_LOCK, JSON.stringify({ fails: locked ? 0 : fails, until }));
  return { locked, fails, until };
}

export const clearLock = () => localStorage.removeItem(LS_LOCK);

// ─── Diagnóstico de integridad ───

export interface IntegrityCheck {
  name: string;
  status: "OK" | "WARN" | "FAIL";
  detail: string;
}

export function integrityReport(s: AppState): { checks: IntegrityCheck[]; score: number } {
  const checks: IntegrityCheck[] = [];
  const debtorIds = new Set(s.debtors.map((d) => d.id));
  const orgIds = new Set(s.orgs.map((o) => o.id));
  const obIds = new Set(s.obligations.map((o) => o.id));
  const convIds = new Set(s.conversations.map((c) => c.id));

  const orphanOb = s.obligations.filter((o) => !debtorIds.has(o.debtorId) || !orgIds.has(o.organizationId)).length;
  checks.push({
    name: "Obligaciones huérfanas",
    status: orphanOb ? "FAIL" : "OK",
    detail: orphanOb ? `${orphanOb} obligación(es) sin deudor o cliente válido` : "Todas referencian deudor y cliente existentes",
  });

  const orphanPr = s.promises.filter((p) => !debtorIds.has(p.debtorId) || !obIds.has(p.obligationId)).length;
  checks.push({
    name: "Promesas huérfanas",
    status: orphanPr ? "FAIL" : "OK",
    detail: orphanPr ? `${orphanPr} promesa(s) sin deudor u obligación válida` : "Integridad referencial correcta",
  });

  const orphanMsg = s.messages.filter((m) => !convIds.has(m.conversationId)).length;
  const orphanConv = s.conversations.filter((c) => !debtorIds.has(c.debtorId)).length;
  const orphanTotal = orphanMsg + orphanConv;
  checks.push({
    name: "Conversaciones y mensajes",
    status: orphanTotal ? "FAIL" : "OK",
    detail: orphanTotal ? `${orphanTotal} registro(s) de mensajería huérfanos` : "Hilos de mensajería íntegros",
  });

  const neg = s.obligations.filter((o) => o.balance < 0).length;
  checks.push({
    name: "Saldos negativos",
    status: neg ? "FAIL" : "OK",
    detail: neg ? `${neg} obligación(es) con saldo negativo` : "Sin saldos inconsistentes",
  });

  const docs = s.debtors.map((d) => d.documentNumber.replace(/\./g, "")).filter(Boolean);
  const dupDocs = docs.length - new Set(docs).size;
  checks.push({
    name: "Documentos duplicados",
    status: dupDocs ? "WARN" : "OK",
    detail: dupDocs ? `${dupDocs} documento(s) repetidos en la cartera` : "Sin duplicados por documento",
  });

  const optOutActive = s.conversations.filter((c) => {
    const d = s.debtors.find((x) => x.id === c.debtorId);
    return d?.optOut && c.status !== "CLOSED";
  }).length;
  checks.push({
    name: "Opt-out con conversaciones abiertas",
    status: optOutActive ? "WARN" : "OK",
    detail: optOutActive ? `${optOutActive} conversación(es) siguen abiertas pese al opt-out` : "Bloqueos de no contacto aplicados",
  });

  const overduePromises = s.promises.filter((p) => p.status === "PENDING" && daysUntil(p.promisedDate) < 0).length;
  checks.push({
    name: "Promesas vencidas sin revisar",
    status: overduePromises ? "WARN" : "OK",
    detail: overduePromises ? `${overduePromises} promesa(s) PEP vencida(s) pendiente(s) de gestión` : "Promesas al día",
  });

  const w = s.settings.windows;
  const badWindow = w.weekdayStart >= w.weekdayEnd || w.satStart >= w.satEnd;
  checks.push({
    name: "Ventanas horarias coherentes",
    status: badWindow ? "FAIL" : "OK",
    detail: badWindow ? "La hora de inicio es posterior a la de cierre" : `L–V ${w.weekdayStart}:00–${w.weekdayEnd}:00 · Sáb ${w.satStart}:00–${w.satEnd}:00`,
  });

  const fails = checks.filter((c) => c.status === "FAIL").length;
  const warns = checks.filter((c) => c.status === "WARN").length;
  return { checks, score: Math.max(0, 100 - fails * 18 - warns * 6) };
}

// ─── Respaldos ───

export const REQUIRED_KEYS: (keyof AppState)[] = [
  "orgs", "debtors", "obligations", "promises", "conversations", "messages",
  "payments", "templates", "campaigns", "audit", "activity", "automations",
  "integrations", "checklist", "settings",
];

export function validateBackup(raw: string): { ok: true; state: AppState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "El archivo no es un JSON válido." };
  }
  const p = parsed as Partial<AppState>;
  const missing = REQUIRED_KEYS.filter((k) => !Array.isArray(p[k]) && k !== "settings");
  if (missing.length) return { ok: false, error: `Faltan colecciones requeridas: ${missing.join(", ")}` };
  if (!p.settings || typeof p.settings !== "object") return { ok: false, error: "La sección de configuración es inválida." };
  const base = p as AppState;
  return {
    ok: true,
    state: {
      ...base,
      settings: { ...base.settings, security: base.settings.security ?? { twoFA: false, idleMinutes: 30, maxLoginAttempts: 5 } },
    },
  };
}

export function backupFilename() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `cobraia-respaldo-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
}

// ─── Priorización de contactabilidad ───

export function contactScore(balance: number, daysOverdue: number, risk: RiskLevel): number {
  const b = Math.min(55, Math.round(balance / 60_000));
  const m = Math.min(30, Math.round(daysOverdue / 8));
  const r = risk === "HIGH" ? 15 : risk === "MEDIUM" ? 8 : 0;
  return Math.min(100, b + m + r);
}

export function nextWindowLabel(now: Date, w: ContactWindows): string {
  const day = now.getDay();
  const h = now.getHours();
  if (day === 6 && h < w.satStart) return `hoy · ${w.satStart}:00`;
  if (day === 0) return `lunes · ${w.weekdayStart}:00`;
  if (day === 6 || h >= w.weekdayEnd) {
    if (day === 5 || day === 6) return `lunes · ${w.weekdayStart}:00`;
    return `mañana · ${day === 5 ? w.weekdayStart : day + 1 === 6 ? w.satStart : w.weekdayStart}:00`;
  }
  return `hoy · ${w.weekdayStart}:00`;
}
