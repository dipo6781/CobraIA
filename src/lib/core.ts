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
