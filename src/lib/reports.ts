import type { AppState } from "./core";
import { money, fmtDate, fmtTime, moraBucket, metaLabel, downloadFile } from "./core";
import { DAILY_MESSAGES } from "./data";

export type ReportType = "cartera" | "recaudo" | "promesas" | "cumplimiento" | "actividad";
export type ReportFormat = "PDF" | "HTML" | "MD" | "CSV";

export interface ReportKpi { label: string; value: string }
export interface ReportChart {
  kind: "hbars" | "bars" | "donut";
  title: string;
  items: { label: string; value: number }[];
  moneyValues?: boolean;
}
export interface ReportTable {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}
export interface ReportDoc {
  type: ReportType;
  title: string;
  subtitle: string;
  period: string;
  kpis: ReportKpi[];
  charts: ReportChart[];
  tables: ReportTable[];
  notes: string[];
}

export const REPORT_META: Record<ReportType, { label: string; desc: string }> = {
  cartera: { label: "Cartera y mora", desc: "Saldos, antigüedad de mora y distribución por estado" },
  recaudo: { label: "Recaudo y conciliación", desc: "Pagos recibidos, medios, comisiones y validación" },
  promesas: { label: "Promesas de pago", desc: "Cumplimiento, cronograma y valores prometidos" },
  cumplimiento: { label: "Cumplimiento ético", desc: "Bloqueos, opt-out, escalamientos y configuración" },
  actividad: { label: "Actividad IA y agentes", desc: "Mensajes, conversaciones y eventos recientes" },
};

const nf = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

export function buildReport(s: AppState, type: ReportType, rangeDays: number): ReportDoc {
  const now = Date.now();
  const inRange = (isoDate: string) => rangeDays === 0 || now - new Date(isoDate).getTime() <= rangeDays * 86_400_000;
  const period = rangeDays === 0 ? "Histórico completo" : `Últimos ${rangeDays} días`;
  const orgName = (id: string) => s.orgs.find((o) => o.id === id)?.name ?? "—";
  const debtorName = (id: string) => s.debtors.find((d) => d.id === id)?.fullName ?? "—";

  const base: ReportDoc = { type, title: "", subtitle: "", period, kpis: [], charts: [], tables: [], notes: [] };

  if (type === "cartera") {
    const balance = s.obligations.reduce((a, o) => a + o.balance, 0);
    const original = s.obligations.reduce((a, o) => a + o.originalAmount, 0);
    const avgMora = s.obligations.length ? s.obligations.reduce((a, o) => a + o.daysOverdue, 0) / s.obligations.length : 0;
    const byOrg = s.orgs
      .map((o) => ({ label: o.name, value: s.obligations.filter((x) => x.organizationId === o.id).reduce((a, x) => a + x.balance, 0) }))
      .filter((x) => x.value > 0);
    const buckets = ["1–30 días", "31–60 días", "61–90 días", "90+ días"].map((b) => ({
      label: b,
      value: s.obligations.filter((o) => moraBucket(o.daysOverdue) === b).reduce((a, o) => a + o.balance, 0),
    }));
    const statuses = ["OVERDUE", "IN_AGREEMENT", "DISPUTED", "PAID"].map((st) => ({
      label: metaLabel(st),
      value: s.obligations.filter((o) => o.status === st).length,
    }));
    return {
      ...base,
      title: "Informe de cartera y mora",
      subtitle: "Saldos pendientes, antigüedad y estados de las obligaciones gestionadas",
      kpis: [
        { label: "Cartera asignada", value: money(balance) },
        { label: "Valor original", value: money(original) },
        { label: "Obligaciones", value: nf.format(s.obligations.length) },
        { label: "Mora promedio", value: `${Math.round(avgMora)} días` },
      ],
      charts: [
        { kind: "hbars", title: "Saldo por cliente empresarial", items: byOrg, moneyValues: true },
        { kind: "bars", title: "Recuperación potencial por rango de mora", items: buckets, moneyValues: true },
        { kind: "donut", title: "Obligaciones por estado", items: statuses },
      ],
      tables: [
        {
          title: "Mayores saldos pendientes",
          headers: ["Deudor", "Cliente", "Referencia", "Saldo", "Mora", "Estado"],
          rows: [...s.obligations]
            .sort((a, b) => b.balance - a.balance)
            .slice(0, 10)
            .map((o) => [debtorName(o.debtorId), orgName(o.organizationId), o.reference, money(o.balance), `${o.daysOverdue} días`, metaLabel(o.status)]),
        },
      ],
      notes: ["Los saldos no incluyen recargos acordados fuera de plataforma.", "Estados revisados contra el modelo de datos v1."],
    };
  }

  if (type === "recaudo") {
    const pays = s.payments.filter((p) => inRange(p.paymentDate));
    const valid = pays.filter((p) => p.reconciliation !== "REJECTED");
    const total = valid.reduce((a, p) => a + p.amount, 0);
    const commission = valid.reduce((a, p) => a + p.commission, 0);
    const byOrg = s.orgs
      .map((o) => ({ label: o.name, value: valid.filter((p) => p.organizationId === o.id).reduce((a, p) => a + p.amount, 0) }))
      .filter((x) => x.value > 0);
    const recon = ["RECONCILED", "PENDING", "REPORTED", "REJECTED"].map((r) => ({
      label: metaLabel(r),
      value: pays.filter((p) => p.reconciliation === r).length,
    }));
    const methods = ["TRANSFER", "PSE", "CASH", "CARD"].map((mt) => ({
      label: mt === "TRANSFER" ? "Transferencia" : mt === "CASH" ? "Efectivo" : mt,
      value: valid.filter((p) => p.method === mt).length,
    }));
    return {
      ...base,
      title: "Informe de recaudo y conciliación",
      subtitle: "Pagos recibidos directamente por los clientes empresariales y su validación",
      kpis: [
        { label: "Recaudado", value: money(total) },
        { label: "Pagos", value: nf.format(pays.length) },
        { label: "Ticket promedio", value: pays.length ? money(total / Math.max(1, valid.length)) : "—" },
        { label: "Comisión COBRAIA", value: money(commission) },
      ],
      charts: [
        { kind: "hbars", title: "Recaudo por cliente", items: byOrg, moneyValues: true },
        { kind: "donut", title: "Estado de conciliación", items: recon },
        { kind: "bars", title: "Pagos por medio", items: methods },
      ],
      tables: [
        {
          title: "Detalle de pagos",
          headers: ["Fecha", "Deudor", "Cliente", "Valor", "Medio", "Conciliación", "Comisión"],
          rows: pays.map((p) => [
            fmtDate(p.paymentDate), debtorName(p.debtorId), orgName(p.organizationId), money(p.amount),
            p.method, metaLabel(p.reconciliation), money(p.commission),
          ]),
        },
      ],
      notes: [
        "COBRAIA no recauda fondos: todos los pagos llegan a las cuentas del cliente acreedor.",
        "Los pagos rechazados se excluyen de los totales y permanecen auditados.",
      ],
    };
  }

  if (type === "promesas") {
    const inR = s.promises.filter((p) => inRange(p.createdAt));
    const fulfilled = s.promises.filter((p) => p.status === "FULFILLED").length;
    const broken = s.promises.filter((p) => p.status === "BROKEN").length;
    const closed = fulfilled + broken;
    const byStatus = ["PENDING", "FULFILLED", "BROKEN", "RESCHEDULED", "CANCELLED"].map((st) => ({
      label: metaLabel(st),
      value: s.promises.filter((p) => p.status === st).length,
    }));
    const amountByStatus = ["PENDING", "FULFILLED", "BROKEN"].map((st) => ({
      label: metaLabel(st),
      value: s.promises.filter((p) => p.status === st).reduce((a, p) => a + p.amount, 0),
    }));
    return {
      ...base,
      title: "Informe de promesas de pago",
      subtitle: "Acuerdos registrados, cumplimiento y cronograma de vencimientos",
      kpis: [
        { label: "Promesas activas", value: nf.format(s.promises.filter((p) => p.status === "PENDING").length) },
        { label: "Cumplidas", value: nf.format(fulfilled) },
        { label: "Incumplidas", value: nf.format(broken) },
        { label: "Tasa de cumplimiento", value: closed ? `${Math.round((fulfilled / closed) * 100)}%` : "—" },
      ],
      charts: [
        { kind: "donut", title: "Promesas por estado", items: byStatus },
        { kind: "hbars", title: "Valor prometido por estado", items: amountByStatus, moneyValues: true },
      ],
      tables: [
        {
          title: "Cronograma de promesas",
          headers: ["Deudor", "Valor", "Fecha prometida", "Cuotas", "Estado", "Registrada"],
          rows: [...s.promises]
            .sort((a, b) => new Date(a.promisedDate).getTime() - new Date(b.promisedDate).getTime())
            .map((p) => [debtorName(p.debtorId), money(p.amount), fmtDate(p.promisedDate), `${p.installments}`, metaLabel(p.status), fmtDate(p.createdAt)]),
        },
      ],
      notes: ["Una promesa vencida no se marca incumplida sin gestión humana previa.", `${nf.format(inR.length)} promesas registradas en el período.`],
    };
  }

  if (type === "cumplimiento") {
    const optOuts = s.debtors.filter((d) => d.optOut);
    const escalations = s.audit.filter((a) => a.action === "ESCALAMIENTO" || a.action === "ASIGNACION").length;
    const blocks = s.audit.filter((a) => a.action.startsWith("BLOQUEO")).length;
    const aiMsgs = s.messages.filter((m) => m.sender === "AI").length;
    const humanMsgs = s.messages.filter((m) => m.sender === "HUMAN").length;
    const w = s.settings.windows;
    return {
      ...base,
      title: "Informe de cumplimiento ético",
      subtitle: "Controles aplicados, solicitudes de no contacto y escalamientos humanos",
      kpis: [
        { label: "Opt-out activos", value: nf.format(optOuts.length) },
        { label: "Escalamientos", value: nf.format(escalations) },
        { label: "Bloqueos horarios", value: nf.format(blocks) },
        { label: "Mensajes IA / humanos", value: `${aiMsgs} / ${humanMsgs}` },
      ],
      charts: [
        {
          kind: "bars",
          title: "Mensajes IA vs. agentes",
          items: [
            { label: "IA ética", value: aiMsgs },
            { label: "Agentes", value: humanMsgs },
            { label: "Sistema", value: s.messages.filter((m) => m.sender === "SYSTEM").length },
          ],
        },
        {
          kind: "donut",
          title: "Estado de conversaciones",
          items: ["ACTIVE", "WAITING_HUMAN", "ESCALATED", "CLOSED"].map((st) => ({
            label: metaLabel(st),
            value: s.conversations.filter((c) => c.status === st).length,
          })),
        },
      ],
      tables: [
        {
          title: "Configuración vigente",
          headers: ["Regla", "Valor"],
          rows: [
            ["Ventana lunes a viernes", `${w.weekdayStart}:00 – ${w.weekdayEnd}:00`],
            ["Ventana sábados", `${w.satStart}:00 – ${w.satEnd}:00`],
            ["Domingos y festivos", w.sundayBlocked ? "Bloqueado" : "Permitido"],
            ["Máx. contactos proactivos diarios", `${w.maxDailyContacts}`],
            ["Verificación doble (2FA)", s.settings.security?.twoFA ? "Activada" : "Desactivada"],
          ],
        },
        {
          title: "Personas con no contacto registrado",
          headers: ["Deudor", "Cliente", "Teléfono", "Estado"],
          rows: optOuts.map((d) => [d.fullName, orgName(d.organizationId), d.phone, "Bloqueado"]),
        },
      ],
      notes: [
        "El cumplimiento técnico no constituye asesoría legal; las reglas deben ser revisadas por abogado colombiano.",
        "Todo bloqueo y escalamiento queda registrado en la auditoría con fecha y responsable.",
      ],
    };
  }

  // actividad
  const msgs = s.messages.filter((m) => inRange(m.createdAt));
  const bySender = ["AI", "HUMAN", "DEBTOR", "SYSTEM"].map((sd) => ({
    label: sd === "AI" ? "IA ética" : sd === "HUMAN" ? "Agentes" : sd === "DEBTOR" ? "Deudores" : "Sistema",
    value: msgs.filter((m) => m.sender === sd).length,
  }));
  const conf = msgs.filter((m) => m.aiConfidence != null);
  const avgConf = conf.length ? conf.reduce((a, m) => a + Number(m.aiConfidence ?? 0), 0) / conf.length : 0;
  return {
    ...base,
    title: "Informe de actividad",
    subtitle: "Volumen de mensajería, conversaciones y eventos operativos",
    kpis: [
      { label: "Conversaciones", value: nf.format(s.conversations.length) },
      { label: "Esperando agente", value: nf.format(s.conversations.filter((c) => c.status === "WAITING_HUMAN" || c.status === "ESCALATED").length) },
      { label: "Mensajes en período", value: nf.format(msgs.length) },
      { label: "Confianza IA promedio", value: conf.length ? `${Math.round(avgConf * 100)}%` : "—" },
    ],
    charts: [
      { kind: "bars", title: "Mensajes enviados por día", items: DAILY_MESSAGES.map((d) => ({ label: d.label, value: d.value })) },
      { kind: "donut", title: "Mensajes por autor", items: bySender },
    ],
    tables: [
      {
        title: "Eventos recientes",
        headers: ["Fecha", "Tipo", "Evento"],
        rows: s.activity.slice(0, 15).map((ev) => [`${fmtDate(ev.at)} ${fmtTime(ev.at)}`, metaLabel(ev.kind.toUpperCase()) || ev.kind, ev.text]),
      },
    ],
    notes: ["Los volúmenes diarios incluyen respuestas automáticas y manuales.", "La confianza IA se registra por mensaje sugerido enviado."],
  };
}

// ─── Render HTML (también usado para PDF vía impresión) ───

const PALETTE = ["#123B63", "#2F80B7", "#22A06B", "#D99B22", "#C94A4A", "#8CA3B8", "#5B8DB8"];

function svgHBars(items: { label: string; value: number }[], moneyValues?: boolean): string {
  const max = Math.max(1, ...items.map((i) => i.value));
  const rowH = 30;
  const h = items.length * rowH + 6;
  const rows = items
    .map((it, i) => {
      const w = Math.max(2, Math.round((it.value / max) * 320));
      const c = PALETTE[i % PALETTE.length];
      return `<g transform="translate(0,${i * rowH})">
        <text x="0" y="12" font-size="10.5" fill="#33475b" font-weight="600">${escapeHtml(trunc(it.label, 26))}</text>
        <rect x="0" y="17" width="${w}" height="8" rx="4" fill="${c}"/>
        <text x="${w + 8}" y="25" font-size="10" fill="#5d7491" font-weight="700">${moneyValues ? money(it.value) : nf.format(it.value)}</text>
      </g>`;
    })
    .join("");
  return `<svg width="480" height="${h}" viewBox="0 0 480 ${h}" xmlns="http://www.w3.org/2000/svg">${rows}</svg>`;
}

function svgBars(items: { label: string; value: number }[], moneyValues?: boolean): string {
  const max = Math.max(1, ...items.map((i) => i.value));
  const bw = Math.min(56, Math.floor(440 / Math.max(1, items.length)) - 12);
  const h = 170;
  const bars = items
    .map((it, i) => {
      const bh = Math.max(3, Math.round((it.value / max) * 110));
      const x = 14 + i * (bw + 12);
      return `<g>
        <rect x="${x}" y="${132 - bh}" width="${bw}" height="${bh}" rx="5" fill="${PALETTE[i % PALETTE.length]}"/>
        <text x="${x + bw / 2}" y="${126 - bh}" font-size="9.5" fill="#33475b" font-weight="700" text-anchor="middle">${moneyValues ? money(it.value) : nf.format(it.value)}</text>
        <text x="${x + bw / 2}" y="150" font-size="9.5" fill="#5d7491" text-anchor="middle">${escapeHtml(trunc(it.label, 10))}</text>
      </g>`;
    })
    .join("");
  return `<svg width="480" height="${h}" viewBox="0 0 480 ${h}" xmlns="http://www.w3.org/2000/svg">${bars}</svg>`;
}

function svgDonut(items: { label: string; value: number }[]): string {
  const total = Math.max(1, items.reduce((a, i) => a + i.value, 0));
  const R = 52;
  const C = 2 * Math.PI * R;
  let acc = 0;
  const segs = items
    .filter((i) => i.value > 0)
    .map((it, i) => {
      const frac = it.value / total;
      const dash = `${frac * C} ${C}`;
      const off = -acc * C;
      acc += frac;
      return `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${PALETTE[i % PALETTE.length]}" stroke-width="24" stroke-dasharray="${dash}" stroke-dashoffset="${off}" transform="rotate(-90 70 70)"/>`;
    })
    .join("");
  const legend = items
    .filter((i) => i.value > 0)
    .map((it, i) => `<g transform="translate(160,${26 + i * 21})">
      <rect width="10" height="10" rx="3" fill="${PALETTE[i % PALETTE.length]}"/>
      <text x="16" y="9" font-size="10.5" fill="#33475b" font-weight="600">${escapeHtml(it.label)} · ${nf.format(it.value)} (${Math.round((it.value / total) * 100)}%)</text>
    </g>`)
    .join("");
  const h = Math.max(140, 26 + items.filter((i) => i.value > 0).length * 21 + 8);
  return `<svg width="480" height="${h}" viewBox="0 0 480 ${h}" xmlns="http://www.w3.org/2000/svg">${segs}${legend}<text x="70" y="75" font-size="15" font-weight="800" fill="#123B63" text-anchor="middle">${nf.format(items.reduce((a, i) => a + i.value, 0))}</text></svg>`;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const trunc = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

function htmlTable(t: ReportTable): string {
  const head = t.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
  const body = t.rows
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(String(c))}</td>`).join("")}</tr>`)
    .join("");
  return `<h3>${escapeHtml(t.title)}</h3><table><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${t.headers.length}">Sin registros en el período</td></tr>`}</tbody></table>`;
}

export function htmlReport(doc: ReportDoc): string {
  const charts = doc.charts
    .map((c) => {
      const svg = c.kind === "hbars" ? svgHBars(c.items, c.moneyValues) : c.kind === "bars" ? svgBars(c.items, c.moneyValues) : svgDonut(c.items);
      return `<div class="chart"><h3>${escapeHtml(c.title)}</h3>${svg}</div>`;
    })
    .join("");
  const kpis = doc.kpis
    .map((k) => `<div class="kpi"><p class="kl">${escapeHtml(k.label)}</p><p class="kv">${escapeHtml(k.value)}</p></div>`)
    .join("");
  const notes = doc.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("");
  const stamp = `${fmtDate(new Date().toISOString())} · ${fmtTime(new Date().toISOString())}`;
  return `<!doctype html><html lang="es-CO"><head><meta charset="utf-8"/>
<title>COBRAIA · ${escapeHtml(doc.title)}</title>
<style>
  *{box-sizing:border-box} body{margin:0;font-family:"Helvetica Neue",Arial,sans-serif;color:#22384d;background:#f4f7fa}
  .page{max-width:860px;margin:0 auto;padding:36px 40px 48px;background:#fff}
  header{display:flex;align-items:center;justify-content:space-between;border-bottom:4px solid #123B63;padding-bottom:16px}
  .brand{display:flex;align-items:center;gap:12px}
  .mark{width:38px;height:38px;border-radius:11px;background:#22A06B;display:flex;align-items:center;justify-content:center}
  .brand h1{margin:0;font-size:19px;letter-spacing:0.02em;color:#123B63}
  .brand p{margin:2px 0 0;font-size:9.5px;letter-spacing:0.22em;color:#8CA3B8;font-weight:700}
  .meta{text-align:right;font-size:11px;color:#5d7491;font-weight:600}
  h2{font-size:24px;color:#123B63;margin:26px 0 2px}
  .sub{color:#5d7491;font-size:12.5px;margin:0 0 18px}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:6px 0 26px}
  .kpi{border:1px solid #e3eaf1;border-radius:12px;padding:12px 14px}
  .kl{margin:0;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#8CA3B8;font-weight:800}
  .kv{margin:6px 0 0;font-size:18px;font-weight:800;color:#123B63}
  .charts{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-bottom:24px}
  .chart{border:1px solid #e3eaf1;border-radius:12px;padding:14px 16px}
  h3{font-size:13px;color:#123B63;margin:0 0 12px;letter-spacing:0.02em}
  table{width:100%;border-collapse:collapse;font-size:11.5px;margin:4px 0 22px}
  th{background:#123B63;color:#fff;text-align:left;padding:8px 10px;font-size:10.5px;letter-spacing:0.06em;text-transform:uppercase}
  td{padding:7px 10px;border-bottom:1px solid #e3eaf1;color:#33475b}
  tr:nth-child(even) td{background:#f7fafc}
  .notes{background:#f7fafc;border:1px solid #e3eaf1;border-radius:12px;padding:14px 18px;font-size:11.5px;color:#5d7491}
  .notes li{margin:4px 0}
  footer{margin-top:26px;padding-top:14px;border-top:1px solid #e3eaf1;font-size:10px;color:#8CA3B8;display:flex;justify-content:space-between}
  @media print{body{background:#fff}.page{padding:0;max-width:none}.charts{grid-template-columns:1fr 1fr}}
</style></head><body><div class="page">
<header>
  <div class="brand"><div class="mark"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 13c0-4 3-7 7-7s7 3 7 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M8 13v3.5M12 13v6M16 13v2" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg></div>
  <div><h1>COBRAIA</h1><p>RECUPERACIÓN RESPONSABLE</p></div></div>
  <div class="meta">Generado: ${stamp}<br/>Período: ${escapeHtml(doc.period)}</div>
</header>
<h2>${escapeHtml(doc.title)}</h2><p class="sub">${escapeHtml(doc.subtitle)}</p>
<div class="kpis">${kpis}</div>
<div class="charts">${charts}</div>
${doc.tables.map(htmlTable).join("")}
<ul class="notes">${notes}</ul>
<footer><span>COBRAIA · Cobranza ética con IA — documento generado automáticamente</span><span>El cumplimiento técnico no constituye asesoría legal</span></footer>
</div></body></html>`;
}

// ─── Markdown ───

export function mdTable(headers: string[], rows: (string | number)[][]): string {
  const head = `| ${headers.join(" | ")} |`;
  const sep = `| ${headers.map(() => "---").join(" | ")} |`;
  const body = rows.map((r) => `| ${r.map((c) => String(c)).join(" | ")} |`).join("\n");
  return [head, sep, body || `| ${headers.map(() => "—").join(" | ")} |`].join("\n");
}

export function mdReport(doc: ReportDoc): string {
  const stamp = `${fmtDate(new Date().toISOString())} ${fmtTime(new Date().toISOString())}`;
  const parts: string[] = [
    `# COBRAIA · ${doc.title}`,
    ``,
    `> ${doc.subtitle}`,
    ``,
    `- **Período:** ${doc.period}`,
    `- **Generado:** ${stamp}`,
    ``,
    `## Indicadores`,
    ``,
    mdTable(["Indicador", "Valor"], doc.kpis.map((k) => [k.label, k.value])),
    ``,
  ];
  doc.charts.forEach((c) => {
    parts.push(`## ${c.title}`, ``, mdTable(["Categoría", c.moneyValues ? "Valor (COP)" : "Cantidad"], c.items.map((i) => [i.label, i.value])), ``);
  });
  doc.tables.forEach((t) => {
    parts.push(`## ${t.title}`, ``, mdTable(t.headers, t.rows), ``);
  });
  parts.push(`## Notas`, ``, ...doc.notes.map((n) => `- ${n}`), ``, `---`, `*COBRAIA · Recuperación responsable — el cumplimiento técnico no constituye asesoría legal.*`);
  return parts.join("\n");
}

// ─── CSV ───

export function csvReport(doc: ReportDoc): string {
  const blocks: string[] = [`COBRAIA;${doc.title};${doc.period}`];
  doc.tables.forEach((t) => {
    blocks.push("");
    blocks.push(t.title);
    blocks.push(t.headers.join(";"));
    t.rows.forEach((r) => blocks.push(r.map((c) => String(c).replace(/;/g, ",")).join(";")));
  });
  return blocks.join("\n");
}

// ─── PDF (impresión) y descargas ───

export function printReportHtml(html: string) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(f);
  f.srcdoc = html;
  f.onload = () => {
    setTimeout(() => {
      try {
        f.contentWindow?.focus();
        f.contentWindow?.print();
      } finally {
        setTimeout(() => f.remove(), 2500);
      }
    }, 350);
  };
}

export const stamp = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
};

export function exportReport(doc: ReportDoc, format: ReportFormat): void {
  const base = `cobraia-${doc.type}-${stamp()}`;
  if (format === "HTML") downloadFile(`${base}.html`, htmlReport(doc), "text/html;charset=utf-8");
  else if (format === "MD") downloadFile(`${base}.md`, mdReport(doc), "text/markdown;charset=utf-8");
  else if (format === "CSV") downloadFile(`${base}.csv`, csvReport(doc), "text/csv;charset=utf-8");
  else printReportHtml(htmlReport(doc));
}
