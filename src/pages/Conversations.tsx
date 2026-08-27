import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Send, Bot, UserRound, Archive, Wand2, RefreshCw, ShieldAlert, PhoneOff,
  ArrowLeft, CheckCheck, Coins, CalendarPlus, UserCheck, MessagesSquare, X,
} from "lucide-react";
import { useApp } from "../lib/store";
import type { Conversation, AiReply } from "../lib/core";
import { money, fmtTime, relTime, uid, canContactDebtor, generateEthicalReply, windowState } from "../lib/core";
import { Avatar, Badge, EmptyState, Modal, Field, TextInput, Select, Confirm, Reveal, StatusBadge } from "../components/ui";

const INTENT_LABEL: Record<string, string> = {
  informacion: "Información", negociacion: "Negociación", promesa: "Promesa",
  pago: "Pago", reclamo: "Reclamo", opt_out: "Opt-out", otro: "General",
};

const CANNED: { re: RegExp; replies: string[] }[] = [
  { re: /cuota|acuerdo|plan/i, replies: ["Me parece razonable. ¿Me confirmas de cuánto quedaría cada cuota?", "Sí, así sí puedo cumplir. Déjalo registrado por favor."] },
  { re: /promesa|registr/i, replies: ["Listo, quedo pendiente. Apenas pueda hago el primer abono.", "Gracias por dejarlo registrado, lo tendré presente."] },
  { re: /pago|cuenta|pse|referencia/i, replies: ["Perfecto, apenas haga el pago les comparto la referencia.", "Gracias, haré el pago esta semana y les aviso."] },
  { re: /horario|hora/i, replies: ["Pueden escribirme después de las 6 pm, que salgo del trabajo.", "En las mañanas estoy disponible, ideal antes de las 11."] },
];
const DEFAULT_REPLIES = [
  "Entiendo, gracias por la información.",
  "Déjame revisarlo y te confirmo hoy mismo.",
  "¿Y no hay recargos si pago esta semana?",
  "Ok, muchas gracias por la ayuda.",
];

export default function Conversations() {
  const { booting, data, now, addMessage, takeOver, returnToAI, archiveConversation, registerOptOut, savePromise, savePayment, mutate, toast } = useApp();
  const [filter, setFilter] = useState("ALL");
  const [q, setQ] = useState("");
  const [selId, setSelId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [suggestion, setSuggestion] = useState<AiReply | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [promiseModal, setPromiseModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [optoutConfirm, setOptoutConfirm] = useState(false);
  const [pForm, setPForm] = useState({ amount: 0, date: new Date(Date.now() + 7 * 86_400_000).toISOString(), installments: 1 });
  const [payForm, setPayForm] = useState({ amount: 0, method: "PSE", reference: "" });
  const threadRef = useRef<HTMLDivElement>(null);

  const sel = data.conversations.find((c) => c.id === selId) ?? null;
  const debtor = sel ? data.debtors.find((d) => d.id === sel.debtorId) : null;
  const org = debtor ? data.orgs.find((o) => o.id === debtor.organizationId) : null;
  const messages = useMemo(() => data.messages.filter((m) => m.conversationId === selId), [data.messages, selId]);
  const balance = debtor ? data.obligations.filter((o) => o.debtorId === debtor.id).reduce((a, o) => a + o.balance, 0) : 0;

  const contactsToday = useMemo(() => {
    if (!debtor) return 0;
    const today = now.toDateString();
    return data.messages.filter((m) => m.direction === "OUTBOUND" && m.sender !== "SYSTEM" &&
      data.conversations.some((c) => c.id === m.conversationId && c.debtorId === debtor.id) &&
      new Date(m.createdAt).toDateString() === today).length;
  }, [data, debtor, now]);

  const check = debtor ? canContactDebtor(debtor, contactsToday, data.settings.windows, now) : null;
  const ws = windowState(now, data.settings.windows);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.conversations
      .filter((c) => {
        const d = data.debtors.find((x) => x.id === c.debtorId);
        if (filter === "AI" && !c.aiEnabled) return false;
        if (filter === "HUMAN" && c.status !== "WAITING_HUMAN") return false;
        if (filter === "ESCALATED" && c.status !== "ESCALATED") return false;
        if (filter === "CLOSED" && c.status !== "CLOSED") return false;
        if (filter === "ALL" && c.status === "CLOSED") return false;
        if (s && !(d?.fullName.toLowerCase().includes(s) ?? false)) return false;
        return true;
      })
      .sort((a, b) => {
        const la = Math.max(...data.messages.filter((m) => m.conversationId === a.id).map((m) => new Date(m.createdAt).getTime()), 0);
        const lb = Math.max(...data.messages.filter((m) => m.conversationId === b.id).map((m) => new Date(m.createdAt).getTime()), 0);
        return lb - la;
      });
  }, [data, filter, q]);

  // deep-link desde Operaciones (?conv=id)
  const [sp] = useSearchParams();
  useEffect(() => {
    const c = sp.get("conv");
    if (c && list.some((x) => x.id === c)) setSelId(c);
  }, [sp, list]);

  // seleccionar primera conversación
  useEffect(() => {
    if (!selId && list.length > 0 && window.innerWidth >= 1024) setSelId(list[0].id);
  }, [list, selId]);

  // limpiar no leídos al abrir
  useEffect(() => {
    if (selId) mutate((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === selId ? { ...c, unread: 0 } : c)) }));
    setSuggestion(null);
  }, [selId]); // eslint-disable-line react-hooks/exhaustive-deps

  // autoscroll
  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, typing]);

  const simulateDebtorReply = (conv: Conversation, outboundText: string) => {
    const d = data.debtors.find((x) => x.id === conv.debtorId);
    if (!d || d.optOut || conv.status === "CLOSED") return;
    setTimeout(() => setTyping(true), 900);
    setTimeout(() => {
      setTyping(false);
      const rule = CANNED.find((c) => c.re.test(outboundText));
      const pool = rule?.replies ?? DEFAULT_REPLIES;
      addMessage(conv.id, { direction: "INBOUND", sender: "DEBTOR", content: pool[Math.floor(Math.random() * pool.length)] });
    }, 2400 + Math.random() * 1200);
  };

  const sendHuman = () => {
    if (!sel || !text.trim()) return;
    addMessage(sel.id, { direction: "OUTBOUND", sender: "HUMAN", content: text.trim() });
    simulateDebtorReply(sel, text);
    setText("");
  };

  const generate = () => {
    if (!debtor) return;
    setGenLoading(true);
    setSuggestion(null);
    const lastInbound = [...messages].reverse().find((m) => m.sender === "DEBTOR")?.content ?? "hola";
    setTimeout(() => {
      setSuggestion(generateEthicalReply(debtor, balance, lastInbound));
      setGenLoading(false);
    }, 900);
  };

  const sendSuggestion = () => {
    if (!sel || !suggestion) return;
    addMessage(sel.id, { direction: "OUTBOUND", sender: "AI", content: suggestion.content, aiConfidence: suggestion.confidence });
    if (suggestion.intent === "opt_out" && debtor) {
      registerOptOut(debtor.id, sel.id);
      toast("Opt-out registrado. Mensajes proactivos bloqueados.", "info");
    } else if (suggestion.shouldEscalate) {
      takeOver(sel.id);
      toast("Conversación escalada a revisión humana", "info");
    } else {
      simulateDebtorReply(sel, suggestion.content);
    }
    setSuggestion(null);
  };

  const registerPromise = () => {
    if (!sel || !debtor) return;
    const ob = data.obligations.find((o) => o.debtorId === debtor.id);
    if (!ob) return toast("El deudor no tiene obligaciones registradas", "error");
    if (pForm.amount <= 0) return;
    savePromise({ id: uid(), debtorId: debtor.id, obligationId: ob.id, amount: pForm.amount, promisedDate: pForm.date, installments: pForm.installments, frequency: pForm.installments > 1 ? "SEMANAL" : "UNICA", status: "PENDING", notes: "Acordada en conversación WhatsApp", createdAt: new Date().toISOString() });
    addMessage(sel.id, { direction: "OUTBOUND", sender: "SYSTEM", content: `Se registró una promesa de pago por ${money(pForm.amount)} en ${pForm.installments} cuota(s).` });
    toast(`Promesa de ${money(pForm.amount)} registrada`);
    setPromiseModal(false);
  };

  const registerPayment = () => {
    if (!sel || !debtor) return;
    if (payForm.amount <= 0) return;
    const ob = data.obligations.find((o) => o.debtorId === debtor.id);
    savePayment({ id: uid(), organizationId: debtor.organizationId, debtorId: debtor.id, obligationId: ob?.id, amount: payForm.amount, paymentDate: new Date().toISOString(), method: payForm.method as never, reference: payForm.reference || undefined, reconciliation: "REPORTED", commission: Math.round((payForm.amount * (org?.commissionRate ?? 20)) / 100) });
    addMessage(sel.id, { direction: "OUTBOUND", sender: "SYSTEM", content: `Se reportó un pago por ${money(payForm.amount)} · pendiente de conciliación con el cliente.` });
    toast("Pago reportado · pendiente de conciliación");
    setPaymentModal(false);
  };

  const counts = {
    AI: data.conversations.filter((c) => c.aiEnabled).length,
    HUMAN: data.conversations.filter((c) => c.status === "WAITING_HUMAN").length,
    ESCALATED: data.conversations.filter((c) => c.status === "ESCALATED").length,
    CLOSED: data.conversations.filter((c) => c.status === "CLOSED").length,
  };

  if (booting)
    return (
      <div className="grid lg:grid-cols-[340px_1fr] gap-4 h-[70vh]">
        <div className="card p-4 space-y-3">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skel h-14" />)}</div>
        <div className="card p-4 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skel h-16" />)}</div>
      </div>
    );

  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-4 h-[calc(100vh-170px)] min-h-[540px]">
      {/* Lista */}
      <div className={`card flex-col overflow-hidden ${selId ? "hidden lg:flex" : "flex"}`}>
        <div className="p-4 border-b border-line shrink-0">
          <h1 className="font-display font-extrabold text-[20px] text-navy mb-3">Conversaciones</h1>
          <div className="flex flex-wrap gap-1.5">
            {([["ALL", `Activas · ${data.conversations.filter((c) => c.status !== "CLOSED").length}`], ["AI", `IA · ${counts.AI}`], ["HUMAN", `Agente · ${counts.HUMAN}`], ["ESCALATED", `Escaladas · ${counts.ESCALATED}`], ["CLOSED", `Cerradas · ${counts.CLOSED}`]] as const).map(([id, label]) => (
              <button key={id} onClick={() => setFilter(id)} className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${filter === id ? "bg-navy text-white" : "bg-mist text-body hover:bg-line"}`}>
                {label}
              </button>
            ))}
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar persona…" className="input mt-3 !py-1.5 !text-[12.5px]" />
        </div>
        <div data-tour="conv-list" className="flex-1 overflow-y-auto">
          {list.length === 0 && (
            <div className="p-5">
              <EmptyState icon={<MessagesSquare size={24} />} title="No hay conversaciones" body={"Cuando un deudor responda por WhatsApp,\naparecerá aquí."} />
            </div>
          )}
          {list.map((c) => {
            const d = data.debtors.find((x) => x.id === c.debtorId);
            const last = [...data.messages.filter((m) => m.conversationId === c.id)].pop();
            return (
              <button
                key={c.id}
                onClick={() => setSelId(c.id)}
                className={`w-full flex items-start gap-3 px-4 py-3.5 border-b border-line/60 text-left transition cursor-pointer hover:bg-sky/50 ${selId === c.id ? "bg-sky/70" : ""}`}
              >
                <div className="relative shrink-0">
                  <Avatar name={d?.fullName ?? "?"} size={40} />
                  {c.aiEnabled && <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-ethic border-2 border-white pulse-dot" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-extrabold text-navy truncate">{d?.fullName}</p>
                    <span className="text-[10.5px] font-bold text-faint shrink-0">{relTime(last?.createdAt, now)}</span>
                  </div>
                  <p className="text-[11.5px] text-body truncate mt-0.5">
                    {last?.sender === "AI" && <span className="font-bold text-navy2">IA: </span>}
                    {last?.sender === "HUMAN" && <span className="font-bold text-navy">Agente: </span>}
                    {last?.content ?? "Sin mensajes"}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    {c.origin === "EMPRESA" && <Badge tone="navy" dot={false}>Nº empresa</Badge>}
                    {c.aiEnabled ? <Badge tone="green" dot pulse>IA activa</Badge> : c.status === "WAITING_HUMAN" ? <Badge tone="amber" dot>Espera agente</Badge> : c.status === "ESCALATED" ? <Badge tone="red" dot>Escalada</Badge> : d?.optOut ? <Badge tone="gray" dot={false}>Opt-out</Badge> : <Badge tone="gray" dot={false}>Cerrada</Badge>}
                    {c.unread > 0 && <span className="ml-auto h-5 min-w-5 px-1.5 rounded-full bg-navy2 text-white text-[10.5px] font-extrabold flex items-center justify-center">{c.unread}</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hilo */}
      <div className={`card flex-col overflow-hidden ${selId ? "flex" : "hidden lg:flex"}`}>
        {!sel || !debtor ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <EmptyState icon={<MessagesSquare size={26} />} title="Selecciona una conversación" body={"Elige un chat de la lista para ver el historial,\ngenerar respuestas éticas con IA o tomar el control."} />
          </div>
        ) : (
          <>
            {/* Header del chat */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-line bg-white shrink-0">
              <button className="lg:hidden p-1.5 -ml-1 rounded-lg hover:bg-mist cursor-pointer" onClick={() => setSelId(null)} aria-label="Volver">
                <ArrowLeft size={18} className="text-navy" />
              </button>
              <Avatar name={debtor.fullName} size={38} />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-extrabold text-navy truncate">{debtor.fullName}</p>
                <p className="text-[11px] font-bold text-faint truncate">
                  {org?.name} · saldo {money(balance)} · {debtor.phone}
                  {sel.origin === "EMPRESA" && <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-sky border border-navy2/30 px-2 py-0.5 text-[9.5px] font-extrabold text-navy2">vía WhatsApp de la empresa</span>}
                </p>
              </div>
              <span className={`hidden sm:flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold ${ws.open ? "bg-ethic-soft text-[#177a50]" : "bg-warn-soft text-[#9a6c10]"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${ws.open ? "bg-ethic pulse-dot" : "bg-warn"}`} /> {ws.open ? "Ventana abierta" : "Fuera de ventana"}
              </span>
              {sel.status !== "CLOSED" && (
                sel.aiEnabled ? (
                  <button className="btn-outline btn-sm" onClick={() => { takeOver(sel.id); toast("Tomaste la conversación · IA en pausa", "info"); }}>
                    <UserRound size={13} /> Tomar conversación
                  </button>
                ) : (
                  <button className="btn-ethic btn-sm" onClick={() => { returnToAI(sel.id); toast("Conversación devuelta a la IA"); }}>
                    <Bot size={13} /> Devolver a IA
                  </button>
                )
              )}
              <button className="p-2 rounded-lg text-faint hover:text-navy hover:bg-mist transition cursor-pointer" title="Archivar conversación" onClick={() => { archiveConversation(sel.id); toast("Conversación archivada", "info"); }}>
                <Archive size={16} />
              </button>
            </div>

            {/* Bloqueo de cumplimiento */}
            {check && !check.allowed && (
              <div className="px-4 py-2.5 bg-risk-soft border-b border-risk/20 flex items-center gap-2.5 shrink-0">
                <ShieldAlert size={15} className="text-risk shrink-0" />
                <p className="text-[12px] font-bold text-risk">{check.reason} Puedes leer el historial, pero el envío proactivo está bloqueado.</p>
              </div>
            )}

            {/* Mensajes */}
            <div ref={threadRef} className="flex-1 overflow-y-auto px-4 py-5 space-y-3 dot-grid" style={{ background: "#eef2f7" }}>
              {messages.map((m) =>
                m.sender === "SYSTEM" ? (
                  <div key={m.id} className="flex justify-center anim-fade-up">
                    <span className="text-[10.5px] font-bold text-[#5d7491] bg-white border border-line rounded-full px-3 py-1.5 shadow-sm text-center max-w-[90%]">
                      {m.content} · {fmtTime(m.createdAt)}
                    </span>
                  </div>
                ) : (
                  <div key={m.id} className={`flex anim-fade-up ${m.direction === "INBOUND" ? "justify-start" : "justify-end"}`}>
                    <div className={m.direction === "INBOUND" ? "bubble-in" : "bubble-out"}>
                      {m.direction === "OUTBOUND" && (
                        <p className={`flex items-center gap-1 text-[9.5px] font-extrabold tracking-wide mb-1 ${m.sender === "AI" ? "text-navy2" : "text-[#177a50]"}`}>
                          {m.sender === "AI" ? <><Bot size={10} /> ASISTENTE IA</> : <><UserRound size={10} /> AGENTE</>}
                        </p>
                      )}
                      {m.content}
                      <span className="flex items-center justify-end gap-1 text-[9.5px] font-bold text-faint mt-1">
                        {m.aiConfidence !== undefined && <span className="text-navy2 font-extrabold">conf. {Math.round(m.aiConfidence * 100)}%</span>}
                        {fmtTime(m.createdAt)}
                        {m.direction === "OUTBOUND" && <CheckCheck size={11} className="text-navy2" />}
                      </span>
                    </div>
                  </div>
                )
              )}
              {typing && (
                <div className="flex justify-start anim-fade-up">
                  <div className="bubble-in flex items-center gap-1 py-3">
                    {[0, 1, 2].map((d) => (
                      <span key={d} className="h-1.5 w-1.5 rounded-full bg-navy/40" style={{ animation: `typingDot 1.1s ${d * 0.15}s infinite` }} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sugerencia IA */}
            {suggestion && sel.status !== "CLOSED" && (
              <div data-tour="ai-suggest" className="px-4 pt-3 shrink-0 bg-white">
                <div className={`anim-pop rounded-[14px] border p-3.5 ${suggestion.shouldEscalate ? "border-warn/40 bg-warn-soft/50" : "border-navy2/30 bg-sky/60"}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Bot size={14} className="text-navy2" />
                    <span className="text-[11px] font-extrabold text-navy">Respuesta sugerida por la IA</span>
                    <Badge tone="gray" dot={false}>{INTENT_LABEL[suggestion.intent]}</Badge>
                    <span className="ml-auto flex items-center gap-1.5">
                      <span className="text-[10.5px] font-extrabold text-faint">confianza</span>
                      <span className="w-14 h-1.5 rounded-full bg-line overflow-hidden">
                        <span className={`block h-full rounded-full ${suggestion.confidence > 0.7 ? "bg-ethic" : "bg-warn"}`} style={{ width: `${suggestion.confidence * 100}%` }} />
                      </span>
                      <span className="text-[10.5px] font-extrabold text-navy">{Math.round(suggestion.confidence * 100)}%</span>
                    </span>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-navy">{suggestion.content}</p>
                  {suggestion.shouldEscalate && (
                    <p className="text-[11.5px] font-bold text-[#9a6c10] mt-2 flex items-center gap-1.5">
                      <ShieldAlert size={12} /> La IA recomienda escalar este caso a una persona antes de continuar.
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-3">
                    <button className="btn-primary btn-sm" onClick={sendSuggestion}>
                      {suggestion.shouldEscalate ? "Enviar y escalar" : suggestion.intent === "opt_out" ? "Enviar y registrar opt-out" : "Enviar como IA"}
                    </button>
                    <button className="btn-ghost btn-sm" onClick={generate}><RefreshCw size={13} /> Regenerar</button>
                    <button className="btn-ghost btn-sm ml-auto" onClick={() => setSuggestion(null)}><X size={13} /> Descartar</button>
                  </div>
                </div>
              </div>
            )}

            {/* Acciones rápidas + composer */}
            <div data-tour="quick-actions" className="p-3.5 border-t border-line bg-white shrink-0 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                <button className="btn-outline btn-sm !text-[11.5px]" onClick={() => { setPForm({ amount: balance > 0 ? Math.ceil(balance / 3) : 100000, date: new Date(Date.now() + 7 * 86_400_000).toISOString(), installments: 1 }); setPromiseModal(true); }}>
                  <CalendarPlus size={13} /> Proponer acuerdo
                </button>
                <button className="btn-outline btn-sm !text-[11.5px]" onClick={() => { setPayForm({ amount: 0, method: "PSE", reference: "" }); setPaymentModal(true); }}>
                  <Coins size={13} /> Marcar pago
                </button>
                <button className="btn-outline btn-sm !text-[11.5px]" onClick={() => { addMessage(sel.id, { direction: "OUTBOUND", sender: sel.aiEnabled ? "AI" : "HUMAN", content: `¿A qué hora te resulta cómodo que te escribamos? Respetamos tus horarios y solo te contactamos dentro de la ventana permitida (lun–vie 7:00–19:00, sáb 8:00–15:00).` }); simulateDebtorReply(sel, "horario"); toast("Se solicitó horario de contacto"); }}>
                  <UserCheck size={13} /> Solicitar horario
                </button>
                {sel.status !== "CLOSED" && !sel.aiEnabled && (
                  <button className="btn-outline btn-sm !text-[11.5px]" onClick={() => { takeOver(sel.id); toast("Conversación escalada a humano", "info"); }}>
                    <ShieldAlert size={13} /> Escalar a humano
                  </button>
                )}
                {!debtor.optOut && (
                  <button className="btn-danger btn-sm !text-[11.5px]" onClick={() => setOptoutConfirm(true)}>
                    <PhoneOff size={13} /> Registrar no autorización
                  </button>
                )}
              </div>

              <div className="flex items-end gap-2">
                <button
                  data-tour="btn-suggest"
                  className="p-2.5 rounded-[11px] bg-sky text-navy2 hover:bg-navy2 hover:text-white transition cursor-pointer shrink-0"
                  title="Generar respuesta ética con IA"
                  onClick={generate}
                  disabled={genLoading || sel.status === "CLOSED"}
                >
                  {genLoading ? <RefreshCw size={16} className="animate-spin" /> : <Wand2 size={16} />}
                </button>
                <textarea
                  rows={1}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendHuman(); } }}
                  placeholder={debtor.optOut ? "Envío bloqueado: la persona solicitó no ser contactada" : check && !check.allowed ? "Envío bloqueado por cumplimiento" : "Escribe como agente… (Enter para enviar)"}
                  disabled={(check !== null && !check.allowed) || sel.status === "CLOSED"}
                  className="input resize-none flex-1 !rounded-[13px] min-h-[42px] max-h-28"
                />
                <button
                  className="btn-primary !rounded-[12px] !px-3.5 !py-[11px] shrink-0"
                  onClick={sendHuman}
                  disabled={!text.trim() || (check !== null && !check.allowed) || sel.status === "CLOSED"}
                  title="Enviar mensaje"
                >
                  <Send size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal acuerdo */}
      <Modal open={promiseModal} onClose={() => setPromiseModal(false)} title="Proponer acuerdo de pago" subtitle={`Para ${debtor?.fullName ?? ""} · saldo ${money(balance)}`}
        footer={<><button className="btn-outline btn-sm" onClick={() => setPromiseModal(false)}>Cancelar</button><button className="btn-primary btn-sm" onClick={registerPromise}>Registrar promesa</button></>}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Valor (COP)"><TextInput type="number" value={pForm.amount || ""} onChange={(e) => setPForm({ ...pForm, amount: Number(e.target.value) })} /></Field>
          <Field label="Fecha"><TextInput type="date" value={pForm.date.slice(0, 10)} onChange={(e) => setPForm({ ...pForm, date: new Date(e.target.value + "T12:00:00").toISOString() })} /></Field>
          <Field label="Cuotas" hint="La IA solo ofrece hasta 6 cuotas."><TextInput type="number" min={1} max={6} value={pForm.installments} onChange={(e) => setPForm({ ...pForm, installments: Math.max(1, Number(e.target.value)) })} /></Field>
          <div className="flex items-end"><StatusBadge status="PENDING" /></div>
        </div>
      </Modal>

      {/* Modal pago */}
      <Modal open={paymentModal} onClose={() => setPaymentModal(false)} title="Marcar pago recibido" subtitle="Quedará como reportado hasta conciliar con el cliente"
        footer={<><button className="btn-outline btn-sm" onClick={() => setPaymentModal(false)}>Cancelar</button><button className="btn-primary btn-sm" onClick={registerPayment}>Registrar pago</button></>}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Valor (COP)"><TextInput type="number" value={payForm.amount || ""} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} /></Field>
          <Field label="Medio">
            <Select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
              <option value="PSE">PSE</option><option value="TRANSFER">Transferencia</option><option value="CASH">Efectivo</option><option value="CARD">Tarjeta</option>
            </Select>
          </Field>
          <div className="col-span-2"><Field label="Referencia"><TextInput value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} placeholder="TX-00000" className="font-mono" /></Field></div>
        </div>
      </Modal>

      <Confirm
        open={optoutConfirm}
        onClose={() => setOptoutConfirm(false)}
        onConfirm={() => { if (sel && debtor) { registerOptOut(debtor.id, sel.id); addMessage(sel.id, { direction: "OUTBOUND", sender: "SYSTEM", content: "Se registró la solicitud de no contacto y se bloquearon los mensajes proactivos." }); toast("Opt-out registrado. Contactos bloqueados.", "info"); } }}
        title="Registrar solicitud de no contacto"
        body={`${debtor?.fullName} dejará de recibir cualquier mensaje proactivo de forma inmediata. La conversación se cerrará y el bloqueo quedará en la auditoría de cumplimiento.`}
        confirmLabel="Bloquear contactos"
      />
    </div>
  );
}
