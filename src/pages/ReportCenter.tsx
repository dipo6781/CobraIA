import { useMemo, useState } from "react";
import {
  Printer, FileCode, FileText, FileSpreadsheet, Wallet, Coins, CalendarCheck,
  ShieldCheck, Activity, Download, Eye, PackageOpen, CheckCircle2,
} from "lucide-react";
import { useApp } from "../lib/store";
import type { ReportType, ReportFormat } from "../lib/reports";
import { REPORT_META, buildReport, htmlReport, exportReport } from "../lib/reports";
import { fmtTime, uid } from "../lib/core";
import { PageHead, Badge, Reveal } from "../components/ui";

const TYPE_ICONS: Record<ReportType, React.ComponentType<{ size?: number | string }>> = {
  cartera: Wallet,
  recaudo: Coins,
  promesas: CalendarCheck,
  cumplimiento: ShieldCheck,
  actividad: Activity,
};

const FORMATS: { id: ReportFormat; label: string; desc: string; icon: React.ComponentType<{ size?: number | string }> }[] = [
  { id: "PDF", label: "PDF", desc: "Imprime o guarda desde el diálogo del navegador", icon: Printer },
  { id: "HTML", label: "HTML", desc: "Documento autónomo con gráficos embebidos", icon: FileCode },
  { id: "MD", label: "Markdown", desc: "Tablas y métricas para wikis o correo", icon: FileText },
  { id: "CSV", label: "CSV", desc: "Tablas principales para Excel / Sheets", icon: FileSpreadsheet },
];

const RANGES = [
  { days: 7, label: "7 días" },
  { days: 14, label: "14 días" },
  { days: 30, label: "30 días" },
  { days: 0, label: "Histórico" },
];

interface ExportLog { id: string; at: string; format: ReportFormat; title: string }

export default function ReportCenter() {
  const { booting, data, mutate, toast } = useApp();
  const [type, setType] = useState<ReportType>("recaudo");
  const [range, setRange] = useState(14);
  const [format, setFormat] = useState<ReportFormat>("PDF");
  const [log, setLog] = useState<ExportLog[]>([]);

  const doc = useMemo(() => buildReport(data, type, range), [data, type, range]);
  const html = useMemo(() => htmlReport(doc), [doc]);

  if (booting)
    return (
      <div className="space-y-4">
        <PageHead title="Centro de informes" />
        <div className="grid lg:grid-cols-[380px_1fr] gap-4">
          <div className="skel h-96" />
          <div className="skel h-96" />
        </div>
      </div>
    );

  const pushLog = (fmt: ReportFormat, title: string) => {
    const entry: ExportLog = { id: uid(), at: new Date().toISOString(), format: fmt, title };
    setLog((l) => [entry, ...l].slice(0, 12));
  };

  const run = (fmt: ReportFormat) => {
    exportReport(doc, fmt);
    pushLog(fmt, doc.title);
    mutate((s) => s, {
      action: "REPORTE",
      entity: doc.title,
      detail: `Exportado en ${fmt} · período: ${doc.period}`,
    });
    toast(fmt === "PDF" ? "Diálogo de impresión abierto · elige «Guardar como PDF»" : `Informe ${doc.title} exportado en ${fmt}`);
  };

  const pack = () => {
    exportReport(doc, "HTML");
    setTimeout(() => exportReport(doc, "MD"), 400);
    setTimeout(() => exportReport(doc, "CSV"), 800);
    pushLog("HTML", `${doc.title} · paquete completo`);
    mutate((s) => s, { action: "REPORTE", entity: doc.title, detail: "Paquete completo exportado (HTML + MD + CSV)" });
    toast("Paquete completo: HTML, Markdown y CSV descargados");
  };

  const openTab = () => {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    window.open(URL.createObjectURL(blob), "_blank");
  };

  return (
    <div className="space-y-5">
      <PageHead
        title="Centro de informes"
        subtitle="Presentación ejecutiva de la gestión: gráficos embebidos y exportación en PDF, HTML, Markdown y CSV."
      />

      <div className="grid lg:grid-cols-[380px_1fr] gap-5 items-start">
        {/* Composer */}
        <Reveal className="space-y-4">
          <div className="card p-5 space-y-5">
            <div>
              <p className="label mb-2.5">Tipo de informe</p>
              <div className="space-y-1.5">
                {(Object.keys(REPORT_META) as ReportType[]).map((t) => {
                  const Icon = TYPE_ICONS[t];
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      onClick={() => setType(t)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] border text-left transition cursor-pointer ${
                        active ? "border-navy2/50 bg-sky/70 shadow-sm" : "border-line hover:border-navy2/30 hover:bg-mist/60"
                      }`}
                    >
                      <span className={`h-8 w-8 rounded-[9px] flex items-center justify-center shrink-0 ${active ? "bg-navy text-white" : "bg-mist text-navy2"}`}>
                        <Icon size={15} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12.5px] font-extrabold text-navy leading-tight">{REPORT_META[t].label}</span>
                        <span className="block text-[10.5px] font-semibold text-faint truncate">{REPORT_META[t].desc}</span>
                      </span>
                      {active && <CheckCircle2 size={15} className="text-navy2 ml-auto shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="label mb-2">Período</p>
              <div className="flex gap-1.5">
                {RANGES.map((r) => (
                  <button
                    key={r.days}
                    onClick={() => setRange(r.days)}
                    className={`flex-1 py-2 rounded-[10px] text-[11.5px] font-extrabold border transition cursor-pointer ${
                      range === r.days ? "bg-navy text-white border-navy" : "border-line text-body hover:bg-mist"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="label mb-2">Formato de salida</p>
              <div className="grid grid-cols-2 gap-1.5">
                {FORMATS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFormat(f.id)}
                    className={`px-3 py-2.5 rounded-[11px] border text-left transition cursor-pointer ${
                      format === f.id ? "border-ethic/60 bg-ethic-soft/70" : "border-line hover:bg-mist"
                    }`}
                  >
                    <span className={`flex items-center gap-1.5 text-[12px] font-extrabold ${format === f.id ? "text-[#177a50]" : "text-navy"}`}>
                      <f.icon size={13} /> {f.label}
                    </span>
                    <span className="block text-[9.5px] font-semibold text-faint mt-1 leading-snug">{f.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <button className="btn-primary w-full !py-3" onClick={() => run(format)}>
                <Download size={15} /> Exportar en {format}
              </button>
              <div className="flex gap-2">
                <button className="btn-outline flex-1" onClick={openTab}>
                  <Eye size={14} /> Abrir en pestaña
                </button>
                <button className="btn-outline flex-1" onClick={pack}>
                  <PackageOpen size={14} /> Paquete completo
                </button>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <p className="label mb-2">Últimas exportaciones</p>
            {log.length === 0 ? (
              <p className="text-[11.5px] font-semibold text-faint">Aún no has exportado informes en esta sesión.</p>
            ) : (
              <div className="space-y-1.5">
                {log.map((l) => (
                  <div key={l.id} className="flex items-center gap-2.5 text-[11.5px] anim-fade-up">
                    <Badge tone="green" dot={false}>{l.format}</Badge>
                    <span className="min-w-0 flex-1 truncate font-bold text-body">{l.title}</span>
                    <span className="font-bold text-faint shrink-0">{fmtTime(l.at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Reveal>

        {/* Preview */}
        <Reveal delay={100}>
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line flex items-center justify-between bg-mist/50">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-risk/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-warn/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-ethic/70" />
                <span className="ml-2 text-[11px] font-extrabold text-faint">VISTA PREVIA · {doc.title} · {doc.period}</span>
              </div>
              <Badge tone="navy" dot={false}>{doc.kpis.length} KPIs · {doc.charts.length} gráficos · {doc.tables.length} tablas</Badge>
            </div>
            <iframe
              title="Vista previa del informe"
              srcDoc={html}
              sandbox=""
              className="w-full bg-white"
              style={{ height: 720, border: 0 }}
            />
          </div>
        </Reveal>
      </div>
    </div>
  );
}
