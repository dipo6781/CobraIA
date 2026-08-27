import { useMemo, useState } from "react";
import { Plus, Building2, Pencil, Trash2, Landmark, CalendarDays, UserRound } from "lucide-react";
import { useApp } from "../lib/store";
import type { Organization, OrgStatus } from "../lib/core";
import { money, moneyK, pct, fmtDate, uid, STATUS_META } from "../lib/core";
import { PageHead, Badge, StatusBadge, Modal, Drawer, Confirm, Field, TextInput, Select, Textarea, SearchInput, EmptyState, Avatar, TableSkeleton, Reveal, Progress } from "../components/ui";

const ORG_STATUSES = Object.keys(STATUS_META).filter((k) => ["PROSPECT", "PILOT", "ACTIVE", "PAUSED", "ENDED"].includes(k)) as OrgStatus[];

const emptyOrg = (): Organization => ({
  id: uid(), name: "", legalName: "", nit: "", sector: "", legalRep: "", email: "", phone: "",
  commissionRate: 20, status: "PROSPECT", startDate: new Date().toISOString(), bankAccount: "", owner: "", notes: "",
});

export default function Clients() {
  const { booting, data, upsertOrg, removeOrg, toast } = useApp();
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("ALL");
  const [editing, setEditing] = useState<Organization | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<Organization | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      data.orgs.filter(
        (o) =>
          (statusF === "ALL" || o.status === statusF) &&
          (o.name.toLowerCase().includes(q.toLowerCase()) || o.nit.includes(q) || o.sector.toLowerCase().includes(q.toLowerCase()))
      ),
    [data.orgs, q, statusF]
  );

  const stats = (id: string) => {
    const debtors = data.debtors.filter((d) => d.organizationId === id);
    const saldo = data.obligations.filter((o) => o.organizationId === id).reduce((a, o) => a + o.balance, 0);
    const rec = data.payments.filter((p) => p.organizationId === id && p.reconciliation !== "REJECTED").reduce((a, p) => a + p.amount, 0);
    return { debtors: debtors.length, saldo, rec };
  };

  const save = () => {
    if (!editing) return;
    if (editing.name.trim().length < 3) return setErr("El nombre comercial es obligatorio.");
    if (!editing.nit.trim()) return setErr("El NIT es obligatorio.");
    upsertOrg(editing);
    toast(isNew ? `Cliente “${editing.name}” creado` : "Cliente actualizado");
    setEditing(null);
    setErr(null);
  };

  const detail = detailId ? data.orgs.find((o) => o.id === detailId) : null;

  if (booting) return <div className="space-y-4"><PageHead title="Clientes" subtitle="Empresas Pyme que confían su cartera a COBRAIA." /><TableSkeleton rows={6} /></div>;

  return (
    <div>
      <PageHead
        title="Clientes"
        subtitle="Empresas Pyme que confían su cartera a la recuperación responsable."
        actions={
          <button className="btn-primary" onClick={() => { setIsNew(true); setEditing(emptyOrg()); setErr(null); }}>
            <Plus size={15} /> Nuevo cliente
          </button>
        }
      />

      <Reveal>
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
            <SearchInput value={q} onChange={setQ} placeholder="Buscar por nombre, NIT o sector…" />
            <Select value={statusF} onChange={(e) => setStatusF(e.target.value)} className="!w-auto">
              <option value="ALL">Todos los estados</option>
              {ORG_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
            </Select>
            <span className="ml-auto text-[12px] font-bold text-faint">{filtered.length} de {data.orgs.length} clientes</span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Building2 size={26} />}
                title="Aún no tienes clientes"
                body={"Registra tu primera empresa Pyme para comenzar\na gestionar su cartera con COBRAIA."}
                actions={<button className="btn-primary btn-sm" onClick={() => { setIsNew(true); setEditing(emptyOrg()); }}><Plus size={14} /> Agregar cliente</button>}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px]">
                <thead>
                  <tr>
                    <th className="th">Cliente</th>
                    <th className="th">Sector</th>
                    <th className="th">Cartera</th>
                    <th className="th">Recuperado</th>
                    <th className="th">Comisión</th>
                    <th className="th">Estado</th>
                    <th className="th text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => {
                    const s = stats(o.id);
                    return (
                      <tr key={o.id} className="hover:bg-sky/40 transition cursor-pointer group" onClick={() => setDetailId(o.id)}>
                        <td className="td">
                          <div className="flex items-center gap-3">
                            <Avatar name={o.name} />
                            <div>
                              <p className="font-extrabold text-navy group-hover:text-navy2 transition">{o.name}</p>
                              <p className="text-[11px] font-semibold text-faint">NIT {o.nit} · {o.legalRep}</p>
                            </div>
                          </div>
                        </td>
                        <td className="td"><Badge tone="gray" dot={false}>{o.sector || "—"}</Badge></td>
                        <td className="td font-mono font-bold text-navy">{moneyK(s.saldo)}</td>
                        <td className="td font-mono font-bold text-ethic">{s.rec > 0 ? moneyK(s.rec) : "—"}</td>
                        <td className="td font-bold text-body">{o.commissionRate}%</td>
                        <td className="td"><StatusBadge status={o.status} /></td>
                        <td className="td text-right" onClick={(e) => e.stopPropagation()}>
                          <button className="p-2 rounded-lg text-faint hover:text-navy hover:bg-mist transition cursor-pointer" title="Editar" onClick={() => { setIsNew(false); setEditing({ ...o }); setErr(null); }}>
                            <Pencil size={15} />
                          </button>
                          <button className="p-2 rounded-lg text-faint hover:text-risk hover:bg-risk-soft transition cursor-pointer" title="Eliminar" onClick={() => setConfirmDel(o)}>
                            <Trash2 size={15} />
                          </button>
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

      {/* Modal edición */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={isNew ? "Nuevo cliente Pyme" : "Editar cliente"}
        subtitle="Datos del contrato de gestión de cartera"
        width="max-w-2xl"
        footer={
          <>
            <button className="btn-outline btn-sm" onClick={() => setEditing(null)}>Cancelar</button>
            <button className="btn-primary btn-sm" onClick={save}>{isNew ? "Crear cliente" : "Guardar cambios"}</button>
          </>
        }
      >
        {editing && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nombre comercial *"><TextInput value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Ej. Colegio Nuevo Horizonte" /></Field>
            <Field label="Razón social"><TextInput value={editing.legalName} onChange={(e) => setEditing({ ...editing, legalName: e.target.value })} /></Field>
            <Field label="NIT *"><TextInput value={editing.nit} onChange={(e) => setEditing({ ...editing, nit: e.target.value })} placeholder="900.123.456-7" /></Field>
            <Field label="Sector"><TextInput value={editing.sector} onChange={(e) => setEditing({ ...editing, sector: e.target.value })} placeholder="Educación, Salud…" /></Field>
            <Field label="Representante legal"><TextInput value={editing.legalRep} onChange={(e) => setEditing({ ...editing, legalRep: e.target.value })} /></Field>
            <Field label="Estado del contrato">
              <Select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as OrgStatus })}>
                {ORG_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
              </Select>
            </Field>
            <Field label="Email"><TextInput type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></Field>
            <Field label="Teléfono"><TextInput value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></Field>
            <Field label="Comisión acordada (%)" hint="Se aplica sobre cada pago conciliado.">
              <TextInput type="number" min={0} max={100} value={editing.commissionRate} onChange={(e) => setEditing({ ...editing, commissionRate: Number(e.target.value) })} />
            </Field>
            <Field label="Fecha de inicio"><TextInput type="date" value={editing.startDate.slice(0, 10)} onChange={(e) => setEditing({ ...editing, startDate: new Date(e.target.value).toISOString() })} /></Field>
            <Field label="Cuenta bancaria para recaudos" hint="Los pagos de los deudores llegan directamente a esta cuenta."><TextInput value={editing.bankAccount} onChange={(e) => setEditing({ ...editing, bankAccount: e.target.value })} placeholder="Banco · tipo · número" /></Field>
            <Field label="Responsable interno"><TextInput value={editing.owner} onChange={(e) => setEditing({ ...editing, owner: e.target.value })} /></Field>
            <div className="sm:col-span-2">
              <Field label="Notas"><Textarea rows={3} value={editing.notes ?? ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></Field>
            </div>
            {err && <p className="sm:col-span-2 anim-pop text-[12.5px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5">{err}</p>}
          </div>
        )}
      </Modal>

      {/* Detalle */}
      <Drawer open={!!detail} onClose={() => setDetailId(null)} title={detail?.name ?? ""} subtitle={`NIT ${detail?.nit} · ${detail?.sector}`}>
        {detail && (
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <StatusBadge status={detail.status} />
              <Badge tone="navy" dot={false}>Comisión {detail.commissionRate}%</Badge>
              <span className="text-[12px] font-bold text-faint ml-auto">Desde {fmtDate(detail.startDate)}</span>
            </div>
            {(() => {
              const s = stats(detail.id);
              const rate = s.saldo + s.rec > 0 ? (s.rec / (s.saldo + s.rec)) * 100 : 0;
              return (
                <div className="grid grid-cols-3 gap-3">
                  <div className="card p-4"><p className="label !mb-1">Deudores</p><p className="font-display font-extrabold text-[22px] text-navy">{s.debtors}</p></div>
                  <div className="card p-4"><p className="label !mb-1">Saldo</p><p className="font-display font-extrabold text-[22px] text-navy">{moneyK(s.saldo)}</p></div>
                  <div className="card p-4"><p className="label !mb-1">Recuperado</p><p className="font-display font-extrabold text-[22px] text-ethic">{moneyK(s.rec)}</p></div>
                  <div className="card p-4 col-span-3">
                    <div className="flex justify-between text-[12px] font-bold text-body mb-2"><span>Tasa de recuperación</span><span>{pct(rate)}</span></div>
                    <Progress value={rate} tone="green" />
                  </div>
                </div>
              );
            })()}
            <div className="space-y-3 text-[13px]">
              <p className="flex items-center gap-2.5 font-semibold text-body"><UserRound size={15} className="text-navy2" /> {detail.legalRep} · {detail.email || "sin email"}</p>
              <p className="flex items-center gap-2.5 font-semibold text-body"><Landmark size={15} className="text-navy2" /> {detail.bankAccount}</p>
              <p className="flex items-center gap-2.5 font-semibold text-body"><CalendarDays size={15} className="text-navy2" /> Responsable: {detail.owner || "por asignar"}</p>
            </div>
            {detail.notes && <p className="text-[12.5px] leading-relaxed text-body bg-mist rounded-[12px] p-4">{detail.notes}</p>}
            <div className="card p-4">
              <p className="label">Deudores de este cliente</p>
              <div className="space-y-2 mt-1">
                {data.debtors.filter((d) => d.organizationId === detail.id).slice(0, 6).map((d) => (
                  <div key={d.id} className="flex items-center gap-3 py-1">
                    <Avatar name={d.fullName} size={30} />
                    <span className="text-[12.5px] font-bold text-navy flex-1 truncate">{d.fullName}</span>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
                {data.debtors.filter((d) => d.organizationId === detail.id).length === 0 && <p className="text-[12.5px] text-faint font-semibold">Sin deudores registrados.</p>}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button className="btn-outline btn-sm flex-1" onClick={() => { setIsNew(false); setEditing({ ...detail }); setErr(null); }}><Pencil size={14} /> Editar</button>
              <button className="btn-danger btn-sm" onClick={() => { if (removeOrg(detail.id)) setDetailId(null); }}><Trash2 size={14} /> Eliminar</button>
            </div>
          </div>
        )}
      </Drawer>

      <Confirm
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        onConfirm={() => confirmDel && removeOrg(confirmDel.id)}
        title="¿Eliminar cliente?"
        body={`Se eliminará “${confirmDel?.name}” de forma permanente. Si tiene deudores asociados, la eliminación se bloqueará para proteger la trazabilidad.`}
      />
    </div>
  );
}
