import { useMemo, useRef, useState } from "react";
import {
  Plus, Upload, Pencil, Trash2, ShieldCheck, ShieldAlert, PhoneOff, FileCheck2,
  FileWarning, Users, Mail, Smartphone, ChevronLeft, ArrowRight,
} from "lucide-react";
import { useApp } from "../lib/store";
import type { Debtor, DebtorStatus, RiskLevel } from "../lib/core";
import {
  money, moneyK, fmtDate, relTime, uid, STATUS_META, canContactDebtor, parsePortfolioCsv, moraBucket,
} from "../lib/core";
import { SAMPLE_CSV } from "../lib/data";
import {
  PageHead, Badge, StatusBadge, Modal, Drawer, Confirm, Field, TextInput, Select, Textarea,
  SearchInput, EmptyState, Avatar, TableSkeleton, Reveal, Progress, Toggle,
} from "../components/ui";

const DEBTOR_STATUSES = ["UNCONTACTED", "CONTACTED", "TALKING", "PROMISE", "PARTIAL", "PAID", "OPT_OUT", "ESCALATED"] as DebtorStatus[];

const emptyDebtor = (orgId: string): Debtor => ({
  id: uid(), organizationId: orgId, fullName: "", documentNumber: "", phone: "", email: "",
  status: "UNCONTACTED", consent: false, optOut: false, riskLevel: "MEDIUM",
  channelPreference: "WHATSAPP", notes: "", createdAt: new Date().toISOString(),
});

export default function Debtors() {
  const { booting, data, session, upsertDebtor, removeDebtor, upsertObligation, registerOptOut, toast, now } = useApp();
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("ALL");
  const [riskF, setRiskF] = useState("ALL");
  const [orgF, setOrgF] = useState("ALL");
  const [editing, setEditing] = useState<Debtor | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<Debtor | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const orgOf = (id: string) => data.orgs.find((o) => o.id === id);
  const balanceOf = (id: string) => data.obligations.filter((o) => o.debtorId === id).reduce((a, o) => a + o.balance, 0);
  const maxMora = (id: string) => Math.max(0, ...data.obligations.filter((o) => o.debtorId === id).map((o) => o.daysOverdue));

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.debtors.filter(
      (d) =>
        (statusF === "ALL" || d.status === statusF) &&
        (riskF === "ALL" || d.riskLevel === riskF) &&
        (orgF === "ALL" || d.organizationId === orgF) &&
        (!s || d.fullName.toLowerCase().includes(s) || d.documentNumber.replace(/\./g, "").includes(s.replace(/\./g, "")) || d.phone.replace(/\s/g, "").includes(s.replace(/\s/g, "")))
    );
  }, [data.debtors, q, statusF, riskF, orgF]);

  const changeStatus = (d: Debtor, status: DebtorStatus) => {
    upsertDebtor({ ...d, status });
    toast(`Estado de ${d.fullName.split(" ")[0]} → ${STATUS_META[status].label}`);
  };

  const save = () => {
    if (!editing) return;
    if (editing.fullName.trim().length < 3) return setErr("El nombre completo es obligatorio.");
    if (editing.phone.replace(/\D/g, "").length < 10) return setErr("Teléfono inválido (mínimo 10 dígitos).");
    upsertDebtor(editing);
    toast(isNew ? `Deudor “${editing.fullName}” creado` : "Deudor actualizado");
    setEditing(null);
    setErr(null);
  };

  const detail = detailId ? data.debtors.find((d) => d.id === detailId) : null;
  const detailOrg = detail ? orgOf(detail.organizationId) : null;
  const detailCheck = detail
    ? canContactDebtor(
        detail,
        data.messages.filter((m) => m.direction === "OUTBOUND" && m.sender !== "SYSTEM" && data.conversations.some((c) => c.id === m.conversationId && c.debtorId === detail.id) && new Date(m.createdAt).toDateString() === now.toDateString()).length,
        data.settings.windows,
        now
      )
    : null;

  if (booting)
    return <div className="space-y-4"><PageHead title="Deudores" subtitle="Personas con obligaciones pendientes, tratadas con respeto." /><TableSkeleton rows={7} /></div>;

  return (
    <div>
      <PageHead
        title="Deudores"
        subtitle="Cada persona con una obligación pendiente. Gestión humana, trazable y sin acoso."
        actions={
          <>
            <button data-tour="btn-import" className="btn-outline" onClick={() => setImportOpen(true)}><Upload size={15} /> Importar CSV</button>
            <button className="btn-primary" onClick={() => { setIsNew(true); setEditing(emptyDebtor(session?.orgId ?? data.orgs[0]?.id ?? "")); setErr(null); }}>
              <Plus size={15} /> Agregar deudor
            </button>
          </>
        }
      />

      <Reveal>
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2.5 p-4 border-b border-line">
            <SearchInput value={q} onChange={setQ} placeholder="Nombre, documento o teléfono…" />
            <Select value={statusF} onChange={(e) => setStatusF(e.target.value)} className="!w-auto">
              <option value="ALL">Todos los estados</option>
              {DEBTOR_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
            </Select>
            <Select value={riskF} onChange={(e) => setRiskF(e.target.value)} className="!w-auto">
              <option value="ALL">Todo riesgo</option>
              <option value="LOW">Riesgo bajo</option>
              <option value="MEDIUM">Riesgo medio</option>
              <option value="HIGH">Riesgo alto</option>
            </Select>
            {session?.role !== "CLIENT" && (
              <Select value={orgF} onChange={(e) => setOrgF(e.target.value)} className="!w-auto">
                <option value="ALL">Todos los clientes</option>
                {data.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </Select>
            )}
            <span className="ml-auto text-[12px] font-bold text-faint">{filtered.length} deudores</span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users size={26} />}
                title={q || statusF !== "ALL" ? "Sin resultados para tu búsqueda" : "Aún no tienes deudores registrados"}
                body={q || statusF !== "ALL" ? "Prueba con otros filtros o limpia la búsqueda." : "Carga tu primera cartera para comenzar a gestionar cobranzas de forma organizada y ética."}
                actions={
                  q || statusF !== "ALL" ? (
                    <button className="btn-outline btn-sm" onClick={() => { setQ(""); setStatusF("ALL"); setRiskF("ALL"); setOrgF("ALL"); }}>Limpiar filtros</button>
                  ) : (
                    <>
                      <button className="btn-primary btn-sm" onClick={() => { setIsNew(true); setEditing(emptyDebtor(data.orgs[0]?.id ?? "")); }}><Plus size={14} /> Agregar deudor</button>
                      <button className="btn-outline btn-sm" onClick={() => setImportOpen(true)}><Upload size={14} /> Importar CSV</button>
                    </>
                  )
                }
              />
            </div>
          ) : (
            <div data-tour="debtors-table" className="overflow-x-auto">
              <table className="w-full min-w-[920px]">
                <thead>
                  <tr>
                    <th className="th">Deudor</th>
                    <th className="th">Cliente</th>
                    <th className="th">Saldo</th>
                    <th className="th">Mora</th>
                    <th className="th">Estado</th>
                    <th className="th">Últ. contacto</th>
                    <th className="th text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((d) => (
                    <tr key={d.id} className="hover:bg-sky/40 transition cursor-pointer group" onClick={() => setDetailId(d.id)}>
                      <td className="td">
                        <div className="flex items-center gap-3">
                          <Avatar name={d.fullName} />
                          <div className="min-w-0">
                            <p className="font-extrabold text-navy group-hover:text-navy2 transition flex items-center gap-1.5">
                              <span className="truncate">{d.fullName}</span>
                              {d.optOut && <PhoneOff size={13} className="text-risk shrink-0" />}
                              {d.consent && !d.optOut && <ShieldCheck size={13} className="text-ethic shrink-0" />}
                            </p>
                            <p className="text-[11px] font-semibold text-faint">{d.documentNumber} · {d.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td text-[12px] font-bold text-body">{orgOf(d.organizationId)?.name ?? "—"}</td>
                      <td className="td font-mono font-bold text-navy">{moneyK(balanceOf(d.id))}</td>
                      <td className="td">
                        {maxMora(d.id) > 0 ? (
                          <Badge tone={maxMora(d.id) > 90 ? "red" : maxMora(d.id) > 60 ? "amber" : "blue"} dot={false}>{maxMora(d.id)} días</Badge>
                        ) : (
                          <span className="text-faint text-[12px] font-bold">—</span>
                        )}
                      </td>
                      <td className="td" onClick={(e) => e.stopPropagation()}>
                        <select
                          className="input !w-auto !py-1 !text-[11.5px] font-bold cursor-pointer"
                          value={d.status}
                          onChange={(e) => changeStatus(d, e.target.value as DebtorStatus)}
                        >
                          {DEBTOR_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
                        </select>
                      </td>
                      <td className="td text-[12px] font-semibold text-body whitespace-nowrap">{relTime(d.lastContactAt, now)}</td>
                      <td className="td text-right" onClick={(e) => e.stopPropagation()}>
                        <button className="p-2 rounded-lg text-faint hover:text-navy hover:bg-mist transition cursor-pointer" title="Editar" onClick={() => { setIsNew(false); setEditing({ ...d }); setErr(null); }}>
                          <Pencil size={15} />
                        </button>
                        <button className="p-2 rounded-lg text-faint hover:text-risk hover:bg-risk-soft transition cursor-pointer" title="Eliminar" onClick={() => setConfirmDel(d)}>
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Reveal>

      {/* Modal crear/editar */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={isNew ? "Agregar deudor" : "Editar deudor"}
        subtitle="Datos de la persona y su obligación"
        width="max-w-2xl"
        footer={
          <>
            <button className="btn-outline btn-sm" onClick={() => setEditing(null)}>Cancelar</button>
            <button className="btn-primary btn-sm" onClick={save}>{isNew ? "Crear deudor" : "Guardar cambios"}</button>
          </>
        }
      >
        {editing && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nombre completo *"><TextInput value={editing.fullName} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} placeholder="Ej. Laura Martínez" /></Field>
            <Field label="Documento"><TextInput value={editing.documentNumber} onChange={(e) => setEditing({ ...editing, documentNumber: e.target.value })} placeholder="1.023.456.789" /></Field>
            <Field label="Teléfono WhatsApp *"><TextInput value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} placeholder="300 123 4567" /></Field>
            <Field label="Email"><TextInput type="email" value={editing.email ?? ""} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></Field>
            <Field label="Cliente asociado">
              <Select value={editing.organizationId} onChange={(e) => setEditing({ ...editing, organizationId: e.target.value })} disabled={session?.role === "CLIENT"}>
                {data.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </Select>
            </Field>
            <Field label="Nivel de riesgo">
              <Select value={editing.riskLevel} onChange={(e) => setEditing({ ...editing, riskLevel: e.target.value as RiskLevel })}>
                <option value="LOW">Bajo</option><option value="MEDIUM">Medio</option><option value="HIGH">Alto</option>
              </Select>
            </Field>
            <Field label="Preferencia de canal">
              <Select value={editing.channelPreference} onChange={(e) => setEditing({ ...editing, channelPreference: e.target.value as Debtor["channelPreference"] })}>
                <option value="WHATSAPP">WhatsApp</option><option value="EMAIL">Email</option><option value="ANY">Cualquiera</option>
              </Select>
            </Field>
            <Field label="Próximo contacto permitido"><TextInput type="date" value={editing.nextAllowedContactAt?.slice(0, 10) ?? ""} onChange={(e) => setEditing({ ...editing, nextAllowedContactAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })} /></Field>
            <div className="sm:col-span-2 flex items-center gap-6">
              <Toggle on={editing.consent} onChange={(v) => setEditing({ ...editing, consent: v })} label="Consentimiento para tratamiento de datos" />
              <Toggle on={editing.optOut} onChange={(v) => setEditing({ ...editing, optOut: v, status: v ? "OPT_OUT" : editing.status })} label="Opt-out" />
            </div>
            <div className="sm:col-span-2">
              <Field label="Observaciones"><Textarea rows={3} value={editing.notes ?? ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></Field>
            </div>
            {err && <p className="sm:col-span-2 anim-pop text-[12.5px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5">{err}</p>}
          </div>
        )}
      </Modal>

      {/* Detalle */}
      <Drawer open={!!detail} onClose={() => setDetailId(null)} title={detail?.fullName ?? ""} subtitle={`${detail?.documentNumber} · ${orgOf(detail?.organizationId ?? "")?.name ?? ""}`}>
        {detail && (
          <div className="p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} />
              <StatusBadge status={detail.riskLevel} />
              {detail.optOut && <Badge tone="red"><PhoneOff size={11} /> Opt-out activo</Badge>}
              {detail.consent && !detail.optOut && <Badge tone="green"><ShieldCheck size={11} /> Consentimiento registrado</Badge>}
            </div>

            {/* Panel de cumplimiento en vivo */}
            <div className={`rounded-[14px] border p-4 ${detailCheck?.allowed ? "bg-ethic-soft/60 border-ethic/25" : "bg-risk-soft/60 border-risk/25"}`}>
              <p className={`flex items-center gap-2 text-[13px] font-extrabold ${detailCheck?.allowed ? "text-[#177a50]" : "text-risk"}`}>
                {detailCheck?.allowed ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
                {detailCheck?.allowed ? "Contacto permitido ahora" : "Contacto bloqueado"}
              </p>
              <p className="text-[12px] font-semibold text-body mt-1.5 leading-relaxed">
                {detailCheck?.allowed
                  ? `Ventana horaria abierta y dentro del límite de ${data.settings.windows.maxDailyContacts} contacto proactivo diario.`
                  : detailCheck?.reason}
              </p>
              {detail.nextAllowedContactAt && (
                <p className="text-[11.5px] font-bold text-faint mt-1.5">Próximo contacto permitido: {fmtDate(detail.nextAllowedContactAt)}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="card p-3.5"><p className="label !mb-1">WhatsApp</p><p className="font-bold text-navy flex items-center gap-1.5"><Smartphone size={13} className="text-navy2" /> {detail.phone}</p></div>
              <div className="card p-3.5"><p className="label !mb-1">Email</p><p className="font-bold text-navy flex items-center gap-1.5 truncate"><Mail size={13} className="text-navy2" /> {detail.email || "—"}</p></div>
              <div className="card p-3.5"><p className="label !mb-1">Último contacto</p><p className="font-bold text-navy">{relTime(detail.lastContactAt, now)}</p></div>
              <div className="card p-3.5"><p className="label !mb-1">Registrado</p><p className="font-bold text-navy">{fmtDate(detail.createdAt)}</p></div>
            </div>

            <div className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="font-display font-bold text-[15px] text-navy">Obligaciones</p>
                <span className="text-[12px] font-mono font-extrabold text-navy">{money(balanceOf(detail.id))}</span>
              </div>
              <div className="space-y-2.5">
                {data.obligations.filter((o) => o.debtorId === detail.id).map((o) => (
                  <div key={o.id} className="border border-line/80 rounded-[12px] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-extrabold text-navy">{o.concept}</p>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="text-[11px] font-bold text-faint mt-0.5">{o.reference} · venció {fmtDate(o.dueDate)} · {moraBucket(o.daysOverdue)}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <Progress value={(o.balance / o.originalAmount) * 100} tone={o.balance / o.originalAmount > 0.7 ? "red" : "amber"} className="flex-1" />
                      <span className="text-[11.5px] font-mono font-bold text-navy shrink-0">{moneyK(o.balance)} / {moneyK(o.originalAmount)}</span>
                    </div>
                  </div>
                ))}
                {data.obligations.filter((o) => o.debtorId === detail.id).length === 0 && <p className="text-[12.5px] text-faint font-semibold">Sin obligaciones registradas.</p>}
              </div>
            </div>

            <div className="card p-4">
              <p className="font-display font-bold text-[15px] text-navy mb-3">Promesas de pago</p>
              <div className="space-y-2">
                {data.promises.filter((p) => p.debtorId === detail.id).map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 py-1">
                    <span className="text-[12.5px] font-bold text-body">{fmtDate(p.promisedDate)} · {p.installments} {p.installments > 1 ? "cuotas" : "cuota"}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-bold text-navy">{moneyK(p.amount)}</span>
                      <StatusBadge status={p.status} />
                    </span>
                  </div>
                ))}
                {data.promises.filter((p) => p.debtorId === detail.id).length === 0 && <p className="text-[12.5px] text-faint font-semibold">Sin promesas registradas.</p>}
              </div>
            </div>

            {detail.notes && <p className="text-[12.5px] leading-relaxed text-body bg-mist rounded-[12px] p-4">{detail.notes}</p>}

            <div className="flex flex-wrap gap-2 pt-1">
              <button className="btn-outline btn-sm" onClick={() => { setIsNew(false); setEditing({ ...detail }); setErr(null); }}><Pencil size={14} /> Editar</button>
              {!detail.optOut && (
                <button className="btn-danger btn-sm" onClick={() => { registerOptOut(detail.id); toast("Opt-out registrado. Contactos bloqueados.", "info"); }}>
                  <PhoneOff size={14} /> Registrar no autorización
                </button>
              )}
              <button className="btn-danger btn-sm ml-auto" onClick={() => setConfirmDel(detail)}><Trash2 size={14} /> Eliminar</button>
            </div>
          </div>
        )}
      </Drawer>

      <Confirm
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        onConfirm={() => { if (confirmDel) { removeDebtor(confirmDel.id); setDetailId(null); toast("Deudor eliminado", "info"); } }}
        title="¿Eliminar deudor?"
        body={`Se eliminará a ${confirmDel?.fullName} junto con sus obligaciones, promesas y pagos asociados. Esta acción queda en la auditoría.`}
      />

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} onImported={(n) => { setImportOpen(false); toast(`${n} registros importados correctamente`); }} />
    </div>
  );
}

// ─── Importación CSV ───
function ImportModal({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: (n: number) => void }) {
  const { data, session, upsertDebtor, upsertObligation, mutate } = useApp();
  const [text, setText] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const result = useMemo(() => parsePortfolioCsv(text, data.debtors.map((d) => d.documentNumber)), [text, data.debtors]);

  const onFile = (f: File | null) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => { setText(String(reader.result ?? "")); setStep(2); };
    reader.readAsText(f);
  };

  const confirmImport = () => {
    const orgId = session?.orgId ?? data.orgs[0]?.id ?? "";
    result.valid.forEach((r) => {
      const due = r.fechaVencimiento ? new Date(r.fechaVencimiento) : new Date();
      const days = Math.max(0, Math.floor((Date.now() - due.getTime()) / 86_400_000));
      const d: Debtor = {
        id: uid(), organizationId: orgId, fullName: r.nombre, documentNumber: r.documento,
        phone: r.telefono, email: r.email || undefined, status: "UNCONTACTED", consent: true, optOut: false,
        riskLevel: days > 90 ? "HIGH" : days > 60 ? "MEDIUM" : "LOW", channelPreference: "WHATSAPP", createdAt: new Date().toISOString(),
      };
      upsertDebtor(d);
      upsertObligation({
        id: uid(), organizationId: orgId, debtorId: d.id, reference: r.referencia || `REF-${uid().slice(0, 5).toUpperCase()}`,
        concept: r.concepto || "Obligación importada",
        originalAmount: Number((r.valorOriginal || r.saldo).replace(/\./g, "").replace(",", ".")) || Number(r.saldo),
        balance: Number(r.saldo.replace(/\./g, "").replace(",", ".")),
        dueDate: due.toISOString(), daysOverdue: days, status: "OVERDUE",
      });
    });
    mutate((s) => ({ ...s }), { action: "IMPORTACION", entity: "Cartera", detail: `${result.valid.length} registros importados · ${result.duplicates.length} duplicados omitidos` });
    onImported(result.valid.length);
    setText("");
    setStep(1);
  };

  return (
    <Modal
      open={open}
      onClose={() => { setStep(1); setText(""); onClose(); }}
      title="Importar cartera desde CSV"
      tour="import-modal"
      subtitle="Paso 1: subir · Paso 2: previsualizar y validar"
      width="max-w-2xl"
      footer={
        step === 1 ? (
          <>
            <button className="btn-outline btn-sm" onClick={() => setText(SAMPLE_CSV)}>Usar archivo de ejemplo</button>
            <button className="btn-primary btn-sm" disabled={!text.trim()} onClick={() => setStep(2)}>
              Continuar <ArrowRight size={14} />
            </button>
          </>
        ) : (
          <>
            <button className="btn-outline btn-sm" onClick={() => setStep(1)}><ChevronLeft size={14} /> Volver</button>
            <button className="btn-ethic btn-sm" disabled={result.valid.length === 0} onClick={confirmImport}>
              Importar {result.valid.length} registros
            </button>
          </>
        )
      }
    >
      {step === 1 ? (
        <div className="space-y-4">
          <button onClick={() => fileRef.current?.click()} className="w-full border-2 border-dashed border-line hover:border-navy2/50 hover:bg-sky/40 rounded-[14px] p-8 text-center transition cursor-pointer group">
            <Upload size={26} className="mx-auto text-navy2 group-hover:scale-110 transition" />
            <p className="font-display font-bold text-[15px] text-navy mt-3">Arrastra o haz clic para subir tu CSV</p>
            <p className="text-[12px] text-faint font-semibold mt-1">Columnas: nombre, documento, telefono, email, referencia_obligacion, concepto, valor_original, saldo, fecha_vencimiento</p>
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          <div className="text-center text-[11px] font-extrabold text-faint tracking-widest">O PEGA EL CONTENIDO</div>
          <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={"nombre,documento,telefono,…\nLaura Martínez,1.023.456.789,3001234567,…"} className="font-mono !text-[12px]" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="card p-3 text-center"><p className="font-display font-extrabold text-[20px] text-navy">{result.valid.length + result.errors.length + result.duplicates.length}</p><p className="text-[10.5px] font-bold text-faint">encontrados</p></div>
            <div className="card p-3 text-center border-ethic/30"><p className="font-display font-extrabold text-[20px] text-ethic">{result.valid.length}</p><p className="text-[10.5px] font-bold text-faint">válidos</p></div>
            <div className="card p-3 text-center border-warn/30"><p className="font-display font-extrabold text-[20px] text-warn">{result.duplicates.length}</p><p className="text-[10.5px] font-bold text-faint">duplicados</p></div>
            <div className="card p-3 text-center border-risk/30"><p className="font-display font-extrabold text-[20px] text-risk">{result.errors.length}</p><p className="text-[10.5px] font-bold text-faint">con errores</p></div>
          </div>

          {result.valid.length > 0 && (
            <div className="border border-line rounded-[12px] overflow-hidden">
              <p className="px-3.5 py-2 bg-ethic-soft/60 text-[11px] font-extrabold text-[#177a50] flex items-center gap-1.5"><FileCheck2 size={13} /> Se importarán</p>
              <div className="max-h-44 overflow-y-auto divide-y divide-line/60">
                {result.valid.map((r, i) => (
                  <div key={i} className="flex items-center justify-between px-3.5 py-2 text-[12px]">
                    <span className="font-bold text-navy">{r.nombre}</span>
                    <span className="text-faint font-semibold">{r.referencia}</span>
                    <span className="font-mono font-bold text-navy">{money(Number(r.saldo.replace(/\./g, "").replace(",", ".")) || 0)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {result.duplicates.length > 0 && (
            <div className="border border-warn/30 rounded-[12px] p-3.5 bg-warn-soft/50">
              <p className="text-[11px] font-extrabold text-[#9a6c10] flex items-center gap-1.5 mb-1.5"><FileWarning size={13} /> Duplicados (se omitirán)</p>
              {result.duplicates.map((d, i) => <p key={i} className="text-[12px] font-semibold text-body">Fila {d.row}: {d.detail}</p>)}
            </div>
          )}
          {result.errors.length > 0 && (
            <div className="border border-risk/30 rounded-[12px] p-3.5 bg-risk-soft/50">
              <p className="text-[11px] font-extrabold text-risk flex items-center gap-1.5 mb-1.5"><FileWarning size={13} /> Errores (no se importarán)</p>
              {result.errors.map((d, i) => <p key={i} className="text-[12px] font-semibold text-body">Fila {d.row}: {d.detail}</p>)}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
