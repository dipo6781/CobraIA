import { useMemo, useState } from "react";
import {
  Plus, Pencil, Trash2, FileText, Landmark, CheckCircle2, XCircle, CalendarPlus,
  BadgeCheck, AlertCircle,
} from "lucide-react";
import { useApp } from "../lib/store";
import type { Obligation, PaymentPromise, Payment, PromiseStatus, Reconciliation, PaymentMethod, ObligationStatus } from "../lib/core";
import { money, moneyK, fmtDate, fmtShort, uid, STATUS_META, moraBucket, daysUntil } from "../lib/core";
import { PageHead, Badge, StatusBadge, Modal, Confirm, Field, TextInput, Select, Textarea, SearchInput, EmptyState, TableSkeleton, Reveal, Progress } from "../components/ui";

// ═══════════ OBLIGACIONES ═══════════
export function ObligationsPage() {
  const { booting, data, upsertObligation, removeObligation, toast, session } = useApp();
  const [q, setQ] = useState("");
  const [bucketF, setBucketF] = useState("ALL");
  const [orgF, setOrgF] = useState("ALL");
  const [editing, setEditing] = useState<Obligation | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Obligation | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const nameOf = (id: string) => data.debtors.find((d) => d.id === id)?.fullName ?? "—";
  const orgOf = (id: string) => data.orgs.find((o) => o.id === id)?.name ?? "—";

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.obligations
      .filter(
        (o) =>
          (orgF === "ALL" || o.organizationId === orgF) &&
          (bucketF === "ALL" || moraBucket(o.daysOverdue) === bucketF) &&
          (!s || o.reference.toLowerCase().includes(s) || o.concept.toLowerCase().includes(s) || nameOf(o.debtorId).toLowerCase().includes(s))
      )
      .sort((a, b) => b.balance - a.balance);
  }, [data.obligations, q, bucketF, orgF]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = useMemo(() => {
    const saldo = filtered.reduce((a, o) => a + o.balance, 0);
    const avg = filtered.length ? filtered.reduce((a, o) => a + o.daysOverdue, 0) / filtered.length : 0;
    const deep = filtered.filter((o) => o.daysOverdue > 90).length;
    return { saldo, avg, deep };
  }, [filtered]);

  const save = () => {
    if (!editing) return;
    if (!editing.reference.trim() || !editing.concept.trim()) return setErr("Referencia y concepto son obligatorios.");
    if (editing.balance <= 0) return setErr("El saldo debe ser mayor que cero.");
    const due = new Date(editing.dueDate);
    upsertObligation({ ...editing, daysOverdue: Math.max(0, Math.floor((Date.now() - due.getTime()) / 86_400_000)) });
    toast(isNew ? "Obligación creada" : "Obligación actualizada");
    setEditing(null); setErr(null);
  };

  if (booting) return <div className="space-y-4"><PageHead title="Obligaciones" /><TableSkeleton rows={7} /></div>;

  return (
    <div>
      <PageHead
        title="Obligaciones"
        subtitle="Cada deuda con su referencia, saldo y estado de conciliación."
        actions={<button className="btn-primary" onClick={() => { setIsNew(true); setErr(null); setEditing({ id: uid(), organizationId: session?.orgId ?? data.orgs[0]?.id ?? "", debtorId: data.debtors[0]?.id ?? "", reference: "", concept: "", originalAmount: 0, balance: 0, dueDate: new Date().toISOString(), daysOverdue: 0, status: "OVERDUE" }); }}><Plus size={15} /> Nueva obligación</button>}
      />

      <div className="grid grid-cols-3 gap-3 mb-4">
        <Reveal><div className="card p-4"><p className="label !mb-1">Saldo filtrado</p><p className="font-display font-extrabold text-[22px] text-navy">{moneyK(totals.saldo)}</p></div></Reveal>
        <Reveal delay={60}><div className="card p-4"><p className="label !mb-1">Mora promedio</p><p className="font-display font-extrabold text-[22px] text-navy">{Math.round(totals.avg)} días</p></div></Reveal>
        <Reveal delay={120}><div className="card p-4"><p className="label !mb-1">Mora 90+ días</p><p className="font-display font-extrabold text-[22px] text-risk">{totals.deep}</p></div></Reveal>
      </div>

      <Reveal>
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2.5 p-4 border-b border-line">
            <SearchInput value={q} onChange={setQ} placeholder="Referencia, concepto o deudor…" />
            <Select value={bucketF} onChange={(e) => setBucketF(e.target.value)} className="!w-auto">
              <option value="ALL">Toda la mora</option>
              {["1–30 días", "31–60 días", "61–90 días", "90+ días"].map((b) => <option key={b} value={b}>{b}</option>)}
            </Select>
            {session?.role !== "CLIENT" && (
              <Select value={orgF} onChange={(e) => setOrgF(e.target.value)} className="!w-auto">
                <option value="ALL">Todos los clientes</option>
                {data.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </Select>
            )}
          </div>
          {filtered.length === 0 ? (
            <div className="p-6"><EmptyState icon={<FileText size={26} />} title="Sin obligaciones" body={"Registra la primera obligación de tu cartera\npara comenzar la gestión."} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead><tr><th className="th">Obligación</th><th className="th">Deudor</th><th className="th">Cliente</th><th className="th">Saldo</th><th className="th">Mora</th><th className="th">Estado</th><th className="th text-right">Acciones</th></tr></thead>
                <tbody>
                  {filtered.map((o) => (
                    <tr key={o.id} className="hover:bg-sky/40 transition">
                      <td className="td">
                        <p className="font-extrabold text-navy">{o.concept}</p>
                        <p className="text-[11px] font-mono font-bold text-faint">{o.reference} · venció {fmtShort(o.dueDate)}</p>
                      </td>
                      <td className="td font-bold text-body">{nameOf(o.debtorId)}</td>
                      <td className="td text-[12px] font-semibold text-faint">{orgOf(o.organizationId)}</td>
                      <td className="td min-w-[150px]">
                        <p className="font-mono font-bold text-navy">{moneyK(o.balance)}</p>
                        <Progress value={(o.balance / o.originalAmount) * 100} tone={o.balance / o.originalAmount > 0.7 ? "red" : "green"} className="mt-1.5" />
                      </td>
                      <td className="td"><Badge tone={o.daysOverdue > 90 ? "red" : o.daysOverdue > 60 ? "amber" : "blue"} dot={false}>{moraBucket(o.daysOverdue)}</Badge></td>
                      <td className="td"><StatusBadge status={o.status} /></td>
                      <td className="td text-right">
                        <button className="p-2 rounded-lg text-faint hover:text-navy hover:bg-mist transition cursor-pointer" onClick={() => { setIsNew(false); setErr(null); setEditing({ ...o }); }}><Pencil size={15} /></button>
                        <button className="p-2 rounded-lg text-faint hover:text-risk hover:bg-risk-soft transition cursor-pointer" onClick={() => setConfirmDel(o)}><Trash2 size={15} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Reveal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={isNew ? "Nueva obligación" : "Editar obligación"} subtitle="El saldo y la mora alimentan la IA y los reportes"
        footer={<><button className="btn-outline btn-sm" onClick={() => setEditing(null)}>Cancelar</button><button className="btn-primary btn-sm" onClick={save}>{isNew ? "Crear" : "Guardar"}</button></>}>
        {editing && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Deudor *">
              <Select value={editing.debtorId} onChange={(e) => { const d = data.debtors.find((x) => x.id === e.target.value); setEditing({ ...editing, debtorId: e.target.value, organizationId: d?.organizationId ?? editing.organizationId }); }}>
                {data.debtors.map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as ObligationStatus })}>
                {(["OVERDUE", "IN_AGREEMENT", "PAID", "DISPUTED"] as ObligationStatus[]).map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
              </Select>
            </Field>
            <Field label="Referencia *"><TextInput value={editing.reference} onChange={(e) => setEditing({ ...editing, reference: e.target.value })} placeholder="PEN-2024-118" className="font-mono" /></Field>
            <Field label="Concepto *"><TextInput value={editing.concept} onChange={(e) => setEditing({ ...editing, concept: e.target.value })} placeholder="Pensión escolar" /></Field>
            <Field label="Valor inicial (COP)"><TextInput type="number" value={editing.originalAmount || ""} onChange={(e) => setEditing({ ...editing, originalAmount: Number(e.target.value) })} /></Field>
            <Field label="Saldo pendiente (COP)"><TextInput type="number" value={editing.balance || ""} onChange={(e) => setEditing({ ...editing, balance: Number(e.target.value) })} /></Field>
            <Field label="Fecha de vencimiento"><TextInput type="date" value={editing.dueDate.slice(0, 10)} onChange={(e) => setEditing({ ...editing, dueDate: new Date(e.target.value).toISOString() })} /></Field>
            {err && <p className="sm:col-span-2 anim-pop text-[12.5px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5">{err}</p>}
          </div>
        )}
      </Modal>

      <Confirm open={!!confirmDel} onClose={() => setConfirmDel(null)} onConfirm={() => { if (confirmDel) { removeObligation(confirmDel.id); toast("Obligación eliminada", "info"); } }} title="¿Eliminar obligación?" body={`Se eliminará ${confirmDel?.reference} de ${confirmDel ? nameOf(confirmDel.debtorId) : ""}.`} />
    </div>
  );
}

// ═══════════ PROMESAS ═══════════
export function PromisesPage() {
  const { booting, data, savePromise, setPromiseStatus, toast, now } = useApp();
  const [filter, setFilter] = useState("ALL");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ debtorId: "", obligationId: "", amount: 0, date: new Date(Date.now() + 5 * 86_400_000).toISOString(), installments: 1, frequency: "UNICA" as PaymentPromise["frequency"], notes: "" });
  const [err, setErr] = useState<string | null>(null);

  const nameOf = (id: string) => data.debtors.find((d) => d.id === id)?.fullName ?? "—";
  const refOf = (id: string) => data.obligations.find((o) => o.id === id)?.reference ?? "—";

  const list = useMemo(
    () => data.promises.filter((p) => filter === "ALL" || p.status === filter).sort((a, b) => new Date(a.promisedDate).getTime() - new Date(b.promisedDate).getTime()),
    [data.promises, filter]
  );

  const counts = useMemo(() => {
    const by = (s: PromiseStatus) => data.promises.filter((p) => p.status === s).length;
    const pendingValue = data.promises.filter((p) => p.status === "PENDING").reduce((a, p) => a + p.amount, 0);
    return { pending: by("PENDING"), fulfilled: by("FULFILLED"), broken: by("BROKEN"), rescheduled: by("RESCHEDULED"), pendingValue };
  }, [data.promises]);

  const create = () => {
    if (!form.debtorId || !form.obligationId) return setErr("Selecciona deudor y obligación.");
    if (form.amount <= 0) return setErr("El valor prometido debe ser mayor que cero.");
    savePromise({ id: uid(), debtorId: form.debtorId, obligationId: form.obligationId, amount: form.amount, promisedDate: form.date, installments: form.installments, frequency: form.frequency, status: "PENDING", notes: form.notes || undefined, createdAt: new Date().toISOString() });
    toast(`Promesa de ${money(form.amount)} registrada para ${nameOf(form.debtorId).split(" ")[0]}`);
    setModal(false); setErr(null);
  };

  const mark = (p: PaymentPromise, status: PromiseStatus) => {
    const extra = status === "FULFILLED" ? { fulfilledAt: new Date().toISOString(), evidence: p.evidence ?? "Registro manual" } : {};
    setPromiseStatus(p.id, status, extra);
    toast(`Promesa de ${nameOf(p.debtorId).split(" ")[0]} → ${STATUS_META[status].label}`, status === "BROKEN" ? "info" : "success");
  };

  const debtorObligations = data.obligations.filter((o) => o.debtorId === form.debtorId);

  if (booting) return <div className="space-y-4"><PageHead title="Promesas de pago" /><TableSkeleton rows={6} /></div>;

  return (
    <div>
      <PageHead
        title="Promesas de pago"
        subtitle="Compromisos reales, con fechas verificables y seguimiento humano."
        actions={<button className="btn-primary" onClick={() => { setForm({ ...form, debtorId: data.debtors[0]?.id ?? "", obligationId: "" }); setErr(null); setModal(true); }}><Plus size={15} /> Nueva promesa</button>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Reveal><div className="card p-4"><p className="label !mb-1">Pendientes</p><p className="font-display font-extrabold text-[22px] text-warn">{counts.pending}</p><p className="text-[11px] font-bold text-faint mt-0.5">{moneyK(counts.pendingValue)} por recaudar</p></div></Reveal>
        <Reveal delay={50}><div className="card p-4"><p className="label !mb-1">Cumplidas</p><p className="font-display font-extrabold text-[22px] text-ethic">{counts.fulfilled}</p></div></Reveal>
        <Reveal delay={100}><div className="card p-4"><p className="label !mb-1">Incumplidas</p><p className="font-display font-extrabold text-[22px] text-risk">{counts.broken}</p></div></Reveal>
        <Reveal delay={150}><div className="card p-4"><p className="label !mb-1">Reprogramadas</p><p className="font-display font-extrabold text-[22px] text-navy2">{counts.rescheduled}</p></div></Reveal>
      </div>

      <Reveal>
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-1.5 p-3.5 border-b border-line">
            {(["ALL", "PENDING", "FULFILLED", "BROKEN", "RESCHEDULED", "CANCELLED"] as const).map((s) => (
              <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold transition cursor-pointer ${filter === s ? "bg-navy text-white" : "bg-mist text-body hover:bg-line"}`}>
                {s === "ALL" ? "Todas" : STATUS_META[s].label}
              </button>
            ))}
          </div>
          {list.length === 0 ? (
            <div className="p-6"><EmptyState title="Sin promesas en este estado" body={"Cuando un deudor acepte un acuerdo de pago,\naparecerá aquí con su fecha de cumplimiento."} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px]">
                <thead><tr><th className="th">Deudor</th><th className="th">Obligación</th><th className="th">Valor</th><th className="th">Fecha prometida</th><th className="th">Cuotas</th><th className="th">Estado</th><th className="th text-right">Acciones rápidas</th></tr></thead>
                <tbody>
                  {list.map((p) => {
                    const days = daysUntil(p.promisedDate, now);
                    const soon = p.status === "PENDING" && days <= 2;
                    return (
                      <tr key={p.id} className={`transition hover:bg-sky/40 ${soon ? "bg-warn-soft/40" : ""}`}>
                        <td className="td font-extrabold text-navy">{nameOf(p.debtorId)}</td>
                        <td className="td font-mono text-[12px] font-bold text-faint">{refOf(p.obligationId)}</td>
                        <td className="td font-mono font-bold text-navy">{money(p.amount)}</td>
                        <td className="td">
                          <p className="font-bold text-body whitespace-nowrap">{fmtDate(p.promisedDate)}</p>
                          {soon && <p className="text-[10.5px] font-extrabold text-warn flex items-center gap-1 mt-0.5"><AlertCircle size={11} /> {days <= 0 ? "vence hoy" : days === 1 ? "vence mañana" : `en ${days} días`}</p>}
                        </td>
                        <td className="td font-bold text-body">{p.installments}{p.frequency && p.installments > 1 ? ` · ${p.frequency.toLowerCase()}` : ""}</td>
                        <td className="td"><StatusBadge status={p.status} /></td>
                        <td className="td text-right whitespace-nowrap">
                          {p.status === "PENDING" && (
                            <>
                              <button className="btn-ethic btn-sm !px-2.5" title="Marcar cumplida" onClick={() => mark(p, "FULFILLED")}><CheckCircle2 size={14} /></button>{" "}
                              <button className="btn-danger btn-sm !px-2.5" title="Marcar incumplida" onClick={() => mark(p, "BROKEN")}><XCircle size={14} /></button>{" "}
                              <button className="btn-outline btn-sm !px-2.5" title="Reprogramar +7 días" onClick={() => { setPromiseStatus(p.id, "RESCHEDULED", { promisedDate: new Date(Date.now() + 7 * 86_400_000).toISOString() }); toast("Promesa reprogramada 7 días", "info"); }}><CalendarPlus size={14} /></button>
                            </>
                          )}
                          {p.status === "BROKEN" && <button className="btn-outline btn-sm" onClick={() => { setPromiseStatus(p.id, "RESCHEDULED", { promisedDate: new Date(Date.now() + 7 * 86_400_000).toISOString() }); toast("Promesa reprogramada", "info"); }}>Reprogramar</button>}
                          {p.status === "FULFILLED" && <span className="text-[11.5px] font-bold text-ethic flex items-center gap-1 justify-end"><BadgeCheck size={13} /> {p.evidence ?? "verificada"}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Reveal>

      <Modal open={modal} onClose={() => setModal(false)} title="Nueva promesa de pago" subtitle="Registra el compromiso exactamente como lo acordó la persona"
        footer={<><button className="btn-outline btn-sm" onClick={() => setModal(false)}>Cancelar</button><button className="btn-primary btn-sm" onClick={create}>Registrar promesa</button></>}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Deudor *">
            <Select value={form.debtorId} onChange={(e) => setForm({ ...form, debtorId: e.target.value, obligationId: "" })}>
              <option value="">Selecciona…</option>
              {data.debtors.map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
            </Select>
          </Field>
          <Field label="Obligación *">
            <Select value={form.obligationId} onChange={(e) => setForm({ ...form, obligationId: e.target.value })}>
              <option value="">Selecciona…</option>
              {debtorObligations.map((o) => <option key={o.id} value={o.id}>{o.reference} · {moneyK(o.balance)}</option>)}
            </Select>
          </Field>
          <Field label="Valor prometido (COP) *"><TextInput type="number" value={form.amount || ""} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></Field>
          <Field label="Fecha prometida *"><TextInput type="date" value={form.date.slice(0, 10)} onChange={(e) => setForm({ ...form, date: new Date(e.target.value + "T12:00:00").toISOString() })} /></Field>
          <Field label="Número de cuotas"><TextInput type="number" min={1} max={12} value={form.installments} onChange={(e) => setForm({ ...form, installments: Math.max(1, Number(e.target.value)) })} /></Field>
          <Field label="Frecuencia">
            <Select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value as PaymentPromise["frequency"] })}>
              <option value="UNICA">Única</option><option value="SEMANAL">Semanal</option><option value="QUINCENAL">Quincenal</option><option value="MENSUAL">Mensual</option>
            </Select>
          </Field>
          <div className="sm:col-span-2"><Field label="Notas del agente"><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Contexto del acuerdo…" /></Field></div>
          {err && <p className="sm:col-span-2 anim-pop text-[12.5px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5">{err}</p>}
        </div>
      </Modal>
    </div>
  );
}

// ═══════════ PAGOS ═══════════
export function PaymentsPage() {
  const { booting, data, savePayment, setReconciliation, toast, session } = useApp();
  const [filter, setFilter] = useState("ALL");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ debtorId: "", obligationId: "", amount: 0, date: new Date().toISOString(), method: "PSE" as PaymentMethod, reference: "", notes: "" });
  const [err, setErr] = useState<string | null>(null);

  const nameOf = (id: string) => data.debtors.find((d) => d.id === id)?.fullName ?? "—";
  const orgOf = (id: string) => data.orgs.find((o) => o.id === id);
  const refOf = (id?: string) => (id ? data.obligations.find((o) => o.id === id)?.reference ?? "—" : "—");

  const list = useMemo(() => data.payments.filter((p) => filter === "ALL" || p.reconciliation === filter).sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime()), [data.payments, filter]);

  const totals = useMemo(() => {
    const ok = data.payments.filter((p) => p.reconciliation !== "REJECTED");
    return {
      recovered: ok.reduce((a, p) => a + p.amount, 0),
      pending: data.payments.filter((p) => p.reconciliation === "PENDING" || p.reconciliation === "REPORTED").reduce((a, p) => a + p.amount, 0),
      commission: ok.reduce((a, p) => a + p.commission, 0),
    };
  }, [data.payments]);

  const create = () => {
    if (!form.debtorId) return setErr("Selecciona el deudor.");
    if (form.amount <= 0) return setErr("El valor debe ser mayor que cero.");
    const d = data.debtors.find((x) => x.id === form.debtorId);
    const org = d ? orgOf(d.organizationId) : undefined;
    savePayment({
      id: uid(), organizationId: d?.organizationId ?? "", debtorId: form.debtorId, obligationId: form.obligationId || undefined,
      amount: form.amount, paymentDate: form.date, method: form.method, reference: form.reference || undefined,
      reconciliation: "REPORTED", commission: Math.round((form.amount * (org?.commissionRate ?? 20)) / 100), notes: form.notes || undefined,
    });
    toast("Pago reportado · pendiente de conciliación");
    setModal(false); setErr(null);
  };

  if (booting) return <div className="space-y-4"><PageHead title="Pagos y recaudos" /><TableSkeleton rows={6} /></div>;

  return (
    <div>
      <PageHead
        title="Pagos y recaudos"
        subtitle="Cada peso llega a la cuenta del cliente acreedor. COBRAIA nunca recauda."
        actions={session?.role !== "CLIENT" ? <button className="btn-primary" onClick={() => { setForm({ ...form, debtorId: data.debtors[0]?.id ?? "", obligationId: "" }); setErr(null); setModal(true); }}><Plus size={15} /> Registrar pago</button> : undefined}
      />

      <Reveal>
        <div className="rounded-[16px] border border-navy2/25 bg-sky/60 px-5 py-4 mb-4 flex items-start gap-3">
          <Landmark size={18} className="text-navy2 shrink-0 mt-0.5" />
          <p className="text-[12.5px] font-semibold text-body leading-relaxed">
            <strong className="text-navy">Regla ética:</strong> los pagos se realizan directamente a las cuentas de cada empresa acreedora.
            COBRAIA registra, concilia y calcula su comisión, pero nunca recibe dinero de los deudores.
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <Reveal><div className="card p-4"><p className="label !mb-1">Recaudo válido</p><p className="font-display font-extrabold text-[22px] text-ethic">{moneyK(totals.recovered)}</p></div></Reveal>
        <Reveal delay={60}><div className="card p-4"><p className="label !mb-1">Por conciliar</p><p className="font-display font-extrabold text-[22px] text-warn">{moneyK(totals.pending)}</p></div></Reveal>
        <Reveal delay={120}><div className="card p-4"><p className="label !mb-1">Comisión COBRAIA</p><p className="font-display font-extrabold text-[22px] text-navy">{moneyK(totals.commission)}</p></div></Reveal>
      </div>

      <Reveal>
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-1.5 p-3.5 border-b border-line">
            {(["ALL", "REPORTED", "PENDING", "RECONCILED", "REJECTED"] as const).map((s) => (
              <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold transition cursor-pointer ${filter === s ? "bg-navy text-white" : "bg-mist text-body hover:bg-line"}`}>
                {s === "ALL" ? "Todos" : STATUS_META[s].label}
              </button>
            ))}
          </div>
          {list.length === 0 ? (
            <div className="p-6"><EmptyState title="Sin pagos en este estado" body={"Cuando un deudor o un cliente reporte un pago,\naparecerá aquí para su conciliación."} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px]">
                <thead><tr><th className="th">Fecha</th><th className="th">Deudor</th><th className="th">Cliente</th><th className="th">Valor</th><th className="th">Medio</th><th className="th">Comisión</th><th className="th">Conciliación</th><th className="th text-right">Acciones</th></tr></thead>
                <tbody>
                  {list.map((p) => (
                    <tr key={p.id} className="hover:bg-sky/40 transition">
                      <td className="td font-bold text-body whitespace-nowrap">{fmtShort(p.paymentDate)}</td>
                      <td className="td">
                        <p className="font-extrabold text-navy">{nameOf(p.debtorId)}</p>
                        <p className="text-[11px] font-mono font-bold text-faint">{refOf(p.obligationId)} {p.reference ? `· ${p.reference}` : ""}</p>
                      </td>
                      <td className="td text-[12px] font-semibold text-faint">{orgOf(p.organizationId)?.name ?? "—"}</td>
                      <td className="td font-mono font-bold text-navy">{money(p.amount)}</td>
                      <td className="td"><Badge tone="gray" dot={false}>{p.method === "PSE" ? "PSE" : p.method === "TRANSFER" ? "Transferencia" : p.method === "CASH" ? "Efectivo" : "Tarjeta"}</Badge></td>
                      <td className="td font-mono font-bold text-navy2">{moneyK(p.commission)}</td>
                      <td className="td"><StatusBadge status={p.reconciliation} /></td>
                      <td className="td text-right whitespace-nowrap">
                        {(p.reconciliation === "REPORTED" || p.reconciliation === "PENDING") && (
                          <>
                            <button className="btn-ethic btn-sm !px-2.5" title="Conciliar" onClick={() => { setReconciliation(p.id, "RECONCILED"); toast(`Pago de ${moneyK(p.amount)} conciliado`); }}><CheckCircle2 size={14} /></button>{" "}
                            <button className="btn-danger btn-sm !px-2.5" title="Rechazar" onClick={() => { setReconciliation(p.id, "REJECTED"); toast("Pago rechazado · requiere verificación", "info"); }}><XCircle size={14} /></button>
                          </>
                        )}
                        {p.reconciliation === "RECONCILED" && <span className="text-[11.5px] font-bold text-ethic inline-flex items-center gap-1"><BadgeCheck size={13} /> verificado</span>}
                        {p.reconciliation === "REJECTED" && <span className="text-[11.5px] font-bold text-risk inline-flex items-center gap-1"><XCircle size={13} /> no verificado</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Reveal>

      <Modal open={modal} onClose={() => setModal(false)} title="Registrar pago" subtitle="El pago se abona a la cuenta del cliente acreedor"
        footer={<><button className="btn-outline btn-sm" onClick={() => setModal(false)}>Cancelar</button><button className="btn-primary btn-sm" onClick={create}>Registrar pago</button></>}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Deudor *">
            <Select value={form.debtorId} onChange={(e) => setForm({ ...form, debtorId: e.target.value, obligationId: "" })}>
              <option value="">Selecciona…</option>
              {data.debtors.map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
            </Select>
          </Field>
          <Field label="Obligación">
            <Select value={form.obligationId} onChange={(e) => setForm({ ...form, obligationId: e.target.value })}>
              <option value="">General</option>
              {data.obligations.filter((o) => o.debtorId === form.debtorId).map((o) => <option key={o.id} value={o.id}>{o.reference} · {moneyK(o.balance)}</option>)}
            </Select>
          </Field>
          <Field label="Valor (COP) *"><TextInput type="number" value={form.amount || ""} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></Field>
          <Field label="Fecha del pago"><TextInput type="date" value={form.date.slice(0, 10)} onChange={(e) => setForm({ ...form, date: new Date(e.target.value + "T12:00:00").toISOString() })} /></Field>
          <Field label="Medio de pago">
            <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}>
              <option value="PSE">PSE</option><option value="TRANSFER">Transferencia</option><option value="CASH">Efectivo</option><option value="CARD">Tarjeta</option>
            </Select>
          </Field>
          <Field label="Referencia bancaria"><TextInput value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="TX-00000" className="font-mono" /></Field>
          <div className="sm:col-span-2"><Field label="Notas"><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div>
          {err && <p className="sm:col-span-2 anim-pop text-[12.5px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5">{err}</p>}
        </div>
      </Modal>
    </div>
  );
}
