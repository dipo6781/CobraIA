import { useMemo, useState } from "react";
import {
  Plus, Play, Megaphone, Sparkles, Trash2, Send, CheckCircle2, Pencil, Users, CalendarDays,
} from "lucide-react";
import { useApp } from "../lib/store";
import type { Campaign, Template } from "../lib/core";
import { money, moneyK, fmtDate, fmtShort, uid, STATUS_META } from "../lib/core";
import { PageHead, Badge, StatusBadge, Modal, Confirm, Field, TextInput, Select, Textarea, EmptyState, Reveal, Progress, Spin } from "../components/ui";

// ═══════════ CAMPAÑAS ═══════════
export function CampaignsPage() {
  const { booting, data, saveCampaign, runCampaign, mutate, toast } = useApp();
  const [modal, setModal] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<Campaign | null>(null);
  const [form, setForm] = useState({ name: "", organizationId: "", segment: "", moraMin: 30, moraMax: 120, scheduled: new Date(Date.now() + 3 * 86_400_000).toISOString() });
  const [err, setErr] = useState<string | null>(null);

  const orgOf = (id: string) => data.orgs.find((o) => o.id === id)?.name ?? "—";

  const create = () => {
    if (form.name.trim().length < 3) return setErr("Escribe un nombre para la campaña.");
    if (!form.organizationId) return setErr("Selecciona el cliente.");
    saveCampaign({ id: uid(), name: form.name, organizationId: form.organizationId, segment: form.segment || "General", moraMin: form.moraMin, moraMax: form.moraMax, status: "DRAFT", scheduled: form.scheduled, targets: data.debtors.filter((d) => d.organizationId === form.organizationId).length, contacted: 0, promised: 0, collected: 0, blocked: 0 });
    toast("Campaña creada en borrador");
    setModal(false); setErr(null); setForm({ ...form, name: "", segment: "" });
  };

  const run = (id: string) => {
    setRunningId(id);
    setTimeout(() => {
      const r = runCampaign(id);
      setRunningId(null);
      toast(`Lote ejecutado · ${r.contacted} contactados · ${r.blocked} bloqueados por cumplimiento · ${r.promised} promesas`, r.blocked > r.contacted ? "info" : "success");
    }, 1400);
  };

  if (booting) return <div className="space-y-4"><PageHead title="Campañas" /><div className="grid md:grid-cols-2 gap-4">{[0, 1].map((i) => <div key={i} className="skel h-56" />)}</div></div>;

  return (
    <div>
      <PageHead
        title="Campañas"
        subtitle="Lotes de contacto segmentados. El motor de cumplimiento filtra cada envío antes de salir."
        actions={<button className="btn-primary" onClick={() => { setErr(null); setForm({ ...form, organizationId: data.orgs[0]?.id ?? "" }); setModal(true); }}><Plus size={15} /> Nueva campaña</button>}
      />

      {data.campaigns.length === 0 ? (
        <EmptyState icon={<Megaphone size={26} />} title="Sin campañas" body={"Crea tu primera campaña para contactar un segmento\nde la cartera dentro de las reglas éticas."} actions={<button className="btn-primary btn-sm" onClick={() => setModal(true)}><Plus size={14} /> Crear campaña</button>} />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.campaigns.map((c, idx) => (
            <Reveal key={c.id} delay={idx * 70}>
              <div className="card card-hover p-5 h-full flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-[15.5px] text-navy leading-snug">{c.name}</h3>
                    <p className="text-[11.5px] font-bold text-faint mt-0.5">{orgOf(c.organizationId)} · mora {c.moraMin}–{c.moraMax} días</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-[11.5px] font-bold text-body mb-1.5">
                    <span>Contactados</span>
                    <span className="font-mono">{c.contacted}/{c.targets}</span>
                  </div>
                  <Progress value={(c.contacted / Math.max(1, c.targets)) * 100} tone={c.status === "RUNNING" ? "green" : "blue"} />
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className="bg-mist rounded-[10px] p-2.5 text-center"><p className="font-display font-extrabold text-[16px] text-navy2">{c.promised}</p><p className="text-[9.5px] font-extrabold text-faint tracking-wide">PROMESAS</p></div>
                  <div className="bg-mist rounded-[10px] p-2.5 text-center"><p className="font-display font-extrabold text-[16px] text-ethic">{moneyK(c.collected)}</p><p className="text-[9.5px] font-extrabold text-faint tracking-wide">RECAUDO</p></div>
                  <div className="bg-mist rounded-[10px] p-2.5 text-center"><p className="font-display font-extrabold text-[16px] text-warn">{c.blocked}</p><p className="text-[9.5px] font-extrabold text-faint tracking-wide">BLOQUEADOS</p></div>
                </div>

                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-line/70">
                  <span className="text-[11px] font-bold text-faint flex items-center gap-1"><CalendarDays size={12} /> {fmtShort(c.scheduled)}</span>
                  <button
                    className="btn-primary btn-sm ml-auto"
                    disabled={runningId === c.id}
                    onClick={() => run(c.id)}
                  >
                    {runningId === c.id ? <><Spin size={13} /> Ejecutando…</> : <><Play size={13} /> Ejecutar lote</>}
                  </button>
                  <button className="p-2 rounded-lg text-faint hover:text-risk hover:bg-risk-soft transition cursor-pointer" onClick={() => setConfirmDel(c)} title="Eliminar campaña">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Nueva campaña" subtitle="Segmento de cartera a contactar"
        footer={<><button className="btn-outline btn-sm" onClick={() => setModal(false)}>Cancelar</button><button className="btn-primary btn-sm" onClick={create}>Crear campaña</button></>}>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Field label="Nombre *"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Cartera educativa · mora 60–150 días" /></Field></div>
          <Field label="Cliente *">
            <Select value={form.organizationId} onChange={(e) => setForm({ ...form, organizationId: e.target.value })}>
              {data.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
          </Field>
          <Field label="Segmento"><TextInput value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} placeholder="Familias con pensiones vencidas" /></Field>
          <Field label="Mora mínima (días)"><TextInput type="number" value={form.moraMin} onChange={(e) => setForm({ ...form, moraMin: Number(e.target.value) })} /></Field>
          <Field label="Mora máxima (días)"><TextInput type="number" value={form.moraMax} onChange={(e) => setForm({ ...form, moraMax: Number(e.target.value) })} /></Field>
          <Field label="Fecha programada"><TextInput type="date" value={form.scheduled.slice(0, 10)} onChange={(e) => setForm({ ...form, scheduled: new Date(e.target.value + "T09:00:00").toISOString() })} /></Field>
          {err && <p className="sm:col-span-2 anim-pop text-[12.5px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5">{err}</p>}
        </div>
      </Modal>

      <Confirm
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) {
            mutate((s) => ({ ...s, campaigns: s.campaigns.filter((c) => c.id !== confirmDel.id) }), { action: "CAMPAÑA", entity: `Campaña ${confirmDel.id}`, detail: `${confirmDel.name} eliminada` });
            toast("Campaña eliminada", "info");
          }
        }}
        title="¿Eliminar campaña?"
        body={`Se eliminará “${confirmDel?.name}” y su historial de lotes. Los contactos ya realizados permanecen en la auditoría.`}
      />
    </div>
  );
}

// ═══════════ PLANTILLAS ═══════════
const CATS = ["INICIAL", "RECORDATORIO", "NEGOCIACION", "CONFIRMACION", "LEGAL"] as const;

export function TemplatesPage() {
  const { booting, data, saveTemplate, removeTemplate, toast } = useApp();
  const [selId, setSelId] = useState<string | null>(data.templates[0]?.id ?? null);
  const [draft, setDraft] = useState<Template | null>(null);
  const [confirmDel, setConfirmDel] = useState<Template | null>(null);
  const [approving, setApproving] = useState(false);

  const sel = data.templates.find((t) => t.id === selId) ?? null;
  const editing = draft ?? sel;

  const sample = useMemo(() => {
    const d = data.debtors.find((x) => !x.optOut);
    const org = d ? data.orgs.find((o) => o.id === d.organizationId) : null;
    const balance = d ? data.obligations.filter((o) => o.debtorId === d.id).reduce((a, o) => a + o.balance, 0) : 0;
    return { nombre: d?.fullName.split(" ")[0] ?? "Laura", empresa: org?.name ?? "la empresa", saldo: money(balance || 1280000), fecha: "viernes 21 de marzo" };
  }, [data]);

  const renderPreview = (content: string) =>
    content
      .split("{{nombre}}").join(sample.nombre)
      .split("{{empresa}}").join(sample.empresa)
      .split("{{saldo}}").join(sample.saldo)
      .split("{{fecha}}").join(sample.fecha);

  const save = (asNew = false) => {
    if (!editing) return;
    if (editing.name.trim().length < 3) return toast("La plantilla necesita un nombre", "error");
    if (!editing.content.trim()) return toast("El contenido no puede estar vacío", "error");
    const next: Template = asNew
      ? { ...editing, id: uid(), version: 1, updatedAt: new Date().toISOString(), metaStatus: "PENDING" }
      : { ...editing, version: editing.version + (draft ? 0 : 1), updatedAt: new Date().toISOString() };
    saveTemplate(next);
    setSelId(next.id);
    setDraft(null);
    toast(asNew ? "Plantilla creada" : `Plantilla actualizada · v${next.version}`);
  };

  const sendApproval = () => {
    if (!editing) return;
    setApproving(true);
    saveTemplate({ ...editing, metaStatus: "PENDING", updatedAt: new Date().toISOString() });
    setTimeout(() => {
      saveTemplate({ ...editing, metaStatus: "APPROVED", updatedAt: new Date().toISOString() });
      setApproving(false);
      toast("Meta aprobó la plantilla para WhatsApp");
    }, 1600);
  };

  if (booting) return <div className="space-y-4"><PageHead title="Plantillas IA" /><div className="grid lg:grid-cols-[340px_1fr] gap-4"><div className="skel h-72" /><div className="skel h-72" /></div></div>;

  return (
    <div>
      <PageHead
        title="Plantillas IA"
        subtitle="Mensajes aprobados que la IA adapta con variables. Nada sale sin revisión."
        actions={
          <button className="btn-primary" onClick={() => { const t: Template = { id: "", name: "Nueva plantilla", category: "INICIAL", content: "Hola {{nombre}}, te escribimos de parte de {{empresa}}…", channel: "WHATSAPP", metaStatus: "PENDING", allowedUse: "Solo dentro de ventana horaria", version: 1, updatedAt: new Date().toISOString() }; setDraft(t); }}>
            <Plus size={15} /> Nueva plantilla
          </button>
        }
      />

      <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
        {/* Lista */}
        <Reveal>
          <div className="card overflow-hidden">
            <div className="max-h-[640px] overflow-y-auto divide-y divide-line/70">
              {data.templates.map((t) => (
                <button key={t.id} onClick={() => { setSelId(t.id); setDraft(null); }} className={`w-full text-left px-4 py-3.5 transition cursor-pointer hover:bg-sky/50 ${selId === t.id && !draft ? "bg-sky/70" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-extrabold text-navy truncate">{t.name}</p>
                    <span className="text-[10px] font-mono font-bold text-faint shrink-0">v{t.version}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <Badge tone="gray" dot={false}>{t.category}</Badge>
                    <StatusBadge status={t.metaStatus} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Editor */}
        {editing && (
          <Reveal delay={80}>
            <div className="card p-5 space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2"><Field label="Nombre"><TextInput value={editing.name} onChange={(e) => (draft ? setDraft({ ...editing, name: e.target.value }) : setDraft({ ...editing, name: e.target.value }))} /></Field></div>
                <Field label="Categoría">
                  <Select value={editing.category} onChange={(e) => setDraft({ ...editing, category: e.target.value as Template["category"] })}>
                    {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label="Contenido" hint="Variables: {{nombre}} {{empresa}} {{saldo}} {{fecha}}">
                <Textarea rows={7} value={editing.content} onChange={(e) => setDraft({ ...editing, content: e.target.value })} className="font-mono !text-[12.5px] leading-relaxed" />
              </Field>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Uso permitido"><TextInput value={editing.allowedUse} onChange={(e) => setDraft({ ...editing, allowedUse: e.target.value })} /></Field>
                <div className="flex items-end gap-2 pb-1">
                  <StatusBadge status={editing.metaStatus} />
                  <span className="text-[11px] font-bold text-faint">actualizada {fmtDate(editing.updatedAt)}</span>
                </div>
              </div>

              {/* Vista previa en vivo */}
              <div>
                <p className="label flex items-center gap-1.5"><Sparkles size={12} className="text-navy2" /> Vista previa (con datos de ejemplo)</p>
                <div className="rounded-[14px] border border-line bg-[#eef2f7] dot-grid p-4">
                  <div className="bubble-in !max-w-full whitespace-pre-line">{renderPreview(editing.content)}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {!draft?.id && sel && (
                  <button className="btn-primary btn-sm" onClick={() => save(false)}><Pencil size={13} /> Guardar nueva versión (v{sel.version + 1})</button>
                )}
                {draft && (
                  <button className="btn-primary btn-sm" onClick={() => save(true)}><Plus size={13} /> Crear plantilla</button>
                )}
                <button className="btn-outline btn-sm" disabled={approving} onClick={sendApproval}>
                  {approving ? <><Spin size={13} /> Enviando a Meta…</> : <><Send size={13} /> Enviar a aprobación Meta</>}
                </button>
                {editing.metaStatus === "APPROVED" && <span className="flex items-center gap-1.5 text-[12px] font-bold text-ethic px-2"><CheckCircle2 size={14} /> Lista para enviar</span>}
                {!draft && sel && (
                  <button className="btn-danger btn-sm ml-auto" onClick={() => setConfirmDel(sel)}><Trash2 size={13} /> Eliminar</button>
                )}
              </div>
            </div>
          </Reveal>
        )}
      </div>

      <Confirm open={!!confirmDel} onClose={() => setConfirmDel(null)} onConfirm={() => { if (confirmDel) { removeTemplate(confirmDel.id); setSelId(data.templates.find((t) => t.id !== confirmDel.id)?.id ?? null); toast("Plantilla eliminada", "info"); } }} title="¿Eliminar plantilla?" body={`“${confirmDel?.name}” dejará de estar disponible para la IA y los agentes.`} />
    </div>
  );
}
