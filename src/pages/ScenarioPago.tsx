import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2, Webhook, Bot, UserRound, Wallet, CheckCheck, ShieldCheck,
  ArrowRight, Play, RotateCcw, Lock, Ban, Sparkles, Scale, Landmark,
  ChevronRight, BadgeCheck, AlertTriangle, FileCheck2, MessagesSquare,
} from "lucide-react";
import { useApp } from "../lib/store";
import { money, uid, metaLabel, iso } from "../lib/core";
import type { Message } from "../lib/core";
import { PageHead, Badge, Reveal, Avatar } from "../components/ui";

const CONV_ID = "c8";
const DEBTOR_ID = "d17";
const ORG_ID = "o2";
const OBL_ID = "ob18";
const REF = "TX-998213";
const AMOUNT = 1_450_000;
const COMMISSION = Math.round(AMOUNT * 0.18);

const AI_INSTRUCTIONS = `Hola, Ricardo. Soy el asistente virtual de Clínica Dental Sonrisa, autorizado para acompañarte.

Para tu tratamiento de ortodoncia (ref. ORT-2201) el saldo es de ${money(AMOUNT)} COP. Puedes consignar directamente a la cuenta oficial de la clínica:

Davivienda · Ahorros 4587-1234-56
Titular: Sonrisa IPS SAS

Importante: los pagos nunca se realizan a cuentas de COBRAIA ni de terceros. Cuando consignes, compártenos la referencia para dejarla registrada.`;

const DEBTOR_PROOF = `Listo, ya consigné ${money(AMOUNT)} a la cuenta de Davivienda. Referencia: ${REF}. ¿Me confirmas?`;

interface Phase {
  id: number;
  title: string;
  short: string;
  icon: React.ComponentType<{ size?: number | string }>;
}

const PHASES: Phase[] = [
  { id: 0, title: "El cliente escribe", short: "Mensaje al WhatsApp de la empresa", icon: UserRound },
  { id: 1, title: "Meta notifica al webhook", short: "Cloud API entrega el mensaje", icon: Webhook },
  { id: 2, title: "Emparejamiento y cumplimiento", short: "Teléfono → deudor · reglas éticas", icon: ShieldCheck },
  { id: 3, title: "La IA responde", short: "Medios de pago oficiales de la empresa", icon: Bot },
  { id: 4, title: "El cliente comparte la referencia", short: "La IA no confirma: entrega a un agente", icon: Lock },
  { id: 5, title: "El agente registra el pago", short: "Directo a la cuenta de la empresa", icon: Wallet },
  { id: 6, title: "Conciliación y cierre", short: "Extracto · obligación al día · comisión", icon: FileCheck2 },
];

const WEBHOOK_PAYLOAD = `{
  "object": "whatsapp_business_account",
  "entry": [{
    "changes": [{
      "field": "messages",
      "value": {
        "messaging_product": "whatsapp",
        "metadata": {
          "display_phone_number": "601 610 8834",
          "phone_number_id": "106440129131XXX"  ← número de la EMPRESA
        },
        "contacts": [{ "wa_id": "573154482210",
                       "profile": { "name": "Ricardo Salazar" } }],
        "messages": [{
          "from": "573154482210",
          "id": "wamid.HBgNNTczMTU0NDgyMjEwFQIAEhggNTc0Q...",
          "timestamp": "1727193812",
          "text": { "body": "Hola, quiero ponerme al día con el
                             tratamiento. ¿A qué cuenta consigno?" },
          "type": "text"
        }]
      }
    }]
  }]
}`;

const AI_JSON = `{
  "content": "Hola, Ricardo. Soy el asistente virtual de
              Clínica Dental Sonrisa… Davivienda · Ahorros
              4587-1234-56…",
  "confidence": 0.93,
  "shouldEscalate": false,
  "intent": "pago"
}`;

// ─── Preguntas del escenario ───

function QA({ n, q, verdict, tone, children }: {
  n: number; q: string; verdict: string; tone: "green" | "blue" | "amber";
  children: React.ReactNode;
}) {
  return (
    <Reveal>
      <div className="card card-hover p-5 flex gap-4">
        <span className="h-9 w-9 shrink-0 rounded-[11px] bg-deep text-white font-display font-extrabold text-[15px] flex items-center justify-center">{n}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <h3 className="font-display font-bold text-[15px] text-navy leading-tight">{q}</h3>
            <Badge tone={tone} dot={false}>{verdict}</Badge>
          </div>
          <div className="text-[12.5px] leading-relaxed text-body font-medium space-y-2">{children}</div>
        </div>
      </div>
    </Reveal>
  );
}

function FlowStrip() {
  const nodes = [
    { icon: UserRound, label: "Ricardo", sub: "quiere pagar" },
    { icon: MessagesSquare, label: "WhatsApp de la empresa", sub: "número verificado" },
    { icon: Webhook, label: "Webhook de Meta", sub: "por phone_number_id" },
    { icon: Sparkles, label: "COBRAIA", sub: "empareja · IA · reglas" },
    { icon: Landmark, label: "Pago directo", sub: "cuenta de la clínica" },
    { icon: FileCheck2, label: "Conciliación", sub: "extracto + comisión" },
  ];
  return (
    <div className="flex items-stretch gap-0 overflow-x-auto pb-1">
      {nodes.map((nd, i) => (
        <div key={i} className="flex items-center shrink-0">
          <div className="card px-4 py-3 flex items-center gap-2.5 min-w-[168px]">
            <span className="h-8 w-8 rounded-[9px] bg-sky text-navy2 flex items-center justify-center shrink-0"><nd.icon size={15} /></span>
            <span>
              <span className="block text-[11.5px] font-extrabold text-navy leading-tight">{nd.label}</span>
              <span className="block text-[9.5px] font-bold text-faint">{nd.sub}</span>
            </span>
          </div>
          {i < nodes.length - 1 && (
            <span className="mx-1 flex items-center text-navy2/60">
              <span className="h-px w-4 bg-navy2/40" />
              <ChevronRight size={13} className="-mx-1.5" />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Phone({ conv, typing, visible }: { conv: Message[]; typing: "ai" | "debtor" | null; visible: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [conv.length, typing]);
  if (!visible) return null;
  return (
    <div className="w-full max-w-[330px] mx-auto">
      <div className="rounded-[22px] bg-abyss/70 border border-white/10 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 bg-[#0e3050]/85 border-b border-white/10">
          <span className="h-9 w-9 rounded-full bg-ethic flex items-center justify-center"><Building2 size={16} className="text-white" /></span>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-white leading-tight">Clínica Dental Sonrisa</p>
            <p className="text-[10px] font-semibold text-ethic flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-ethic pulse-dot" /> WhatsApp Business · operado por COBRAIA
            </p>
          </div>
          <Badge tone="green" dot={false}>EMPRESA</Badge>
        </div>
        <div ref={ref} className="h-[340px] px-3 py-4 space-y-2.5 overflow-y-auto" style={{ background: "#eef2f7" }}>
          {conv.map((m) =>
            m.sender === "SYSTEM" ? (
              <div key={m.id} className="flex justify-center anim-fade-up">
                <span className="text-[9.5px] font-bold text-[#5d7491] bg-white border border-line rounded-full px-2.5 py-1 shadow-sm text-center max-w-[250px]">{m.content}</span>
              </div>
            ) : (
              <div key={m.id} className={`flex anim-fade-up ${m.direction === "INBOUND" ? "justify-end" : "justify-start"}`}>
                <div className={m.direction === "INBOUND" ? "bubble-out" : "bubble-in"}>
                  {m.content.split("\n").map((line, i) => (
                    <span key={i} className="block">{line === "" ? "\u00A0" : line}</span>
                  ))}
                  <span className="flex items-center justify-end gap-1 text-[9px] font-bold text-faint mt-1">
                    {new Date(m.createdAt).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })}
                    {m.direction === "OUTBOUND" && <CheckCheck size={11} className={m.sender === "AI" ? "text-navy2" : "text-ethic"} />}
                  </span>
                </div>
              </div>
            )
          )}
          {typing && (
            <div className={`flex anim-fade-up ${typing === "debtor" ? "justify-end" : "justify-start"}`}>
              <div className={`${typing === "debtor" ? "bubble-out" : "bubble-in"} flex items-center gap-1 py-3`}>
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 rounded-full bg-navy/50" style={{ animation: `typingDot 1.1s ${d * 0.15}s infinite` }} />
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="px-4 py-2.5 bg-[#0e3050]/85 flex items-center gap-2 text-[9.5px] font-bold text-[#8fb4d6]">
          <Lock size={11} /> Cifrado de extremo a extremo · IA identificada como asistente de la empresa
        </div>
      </div>
    </div>
  );
}

export default function ScenarioPago() {
  const { booting, data, session, savePayment, setReconciliation, upsertObligation, upsertDebtor, archiveConversation, mutate, toast } = useApp();
  const [phase, setPhase] = useState(0);
  const [typing, setTyping] = useState<"ai" | "debtor" | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const conv = data.conversations.find((c) => c.id === CONV_ID);
  const debtor = data.debtors.find((d) => d.id === DEBTOR_ID);
  const obligation = data.obligations.find((o) => o.id === OBL_ID);
  const messages = useMemo(
    () => data.messages.filter((m) => m.conversationId === CONV_ID).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [data.messages]
  );
  const payment = data.payments.find((p) => p.reference === REF);
  const scoped = Boolean(conv);

  const has = (id: string) => messages.some((m) => m.id === id);

  const push = (m: Partial<Message> & { id: string; direction: Message["direction"]; sender: Message["sender"]; content: string }) => {
    mutate((s) => {
      if (s.messages.some((x) => x.id === m.id)) return s;
      return {
        ...s,
        messages: [...s.messages, { ...m, conversationId: CONV_ID, createdAt: iso(0) } as Message],
        conversations: s.conversations.map((c) => (c.id === CONV_ID && m.direction === "INBOUND" && m.sender === "DEBTOR" ? { ...c, unread: c.unread + 1 } : c)),
      };
    });
  };

  const after = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const next = () => {
    const target = phase + 1;
    if (target === 2 && !has("m81")) {
      push({ id: "m81", direction: "OUTBOUND", sender: "SYSTEM", content: `Coincidencia por teléfono → Ricardo Salazar · obligación ORT-2201 · sin opt-out · mensaje entrante: siempre se recibe, incluso fuera de ventana horaria.` });
    }
    if (target === 3) {
      if (!has("m82")) {
        setTyping("ai");
        after(1000, () => { setTyping(null); push({ id: "m82", direction: "OUTBOUND", sender: "AI", content: AI_INSTRUCTIONS, aiConfidence: 0.93 }); });
      }
    }
    if (target === 4) {
      if (!has("m83")) {
        setTyping("debtor");
        after(1100, () => {
          setTyping(null);
          push({ id: "m83", direction: "INBOUND", sender: "DEBTOR", content: DEBTOR_PROOF });
          after(700, () => push({ id: "m84", direction: "OUTBOUND", sender: "SYSTEM", content: "La IA nunca confirma un pago sin validación. Caso entregado a Diana Cárdenas para verificación." }));
        });
      }
    }
    setPhase(target);
  };

  const restart = () => {
    setPhase(0);
    setTyping(null);
    toast("Escenario reiniciado · el historial real permanece auditado", "info");
  };

  const markPaid = () => {
    if (payment) return toast("Este pago ya fue registrado en Pagos y recaudos", "info");
    savePayment({
      id: uid(), organizationId: ORG_ID, debtorId: DEBTOR_ID, obligationId: OBL_ID,
      amount: AMOUNT, paymentDate: iso(0), method: "TRANSFER", reference: REF,
      reconciliation: "REPORTED", commission: COMMISSION,
      notes: "Referencia compartida por WhatsApp (escenario cliente que quiere pagar).",
    });
    toast(`Pago de ${money(AMOUNT)} registrado · comisión COBRAIA ${money(COMMISSION)}`);
  };

  const reconcile = () => {
    if (!payment || payment.reconciliation === "RECONCILED") return;
    setReconciliation(payment.id, "RECONCILED");
    if (obligation) upsertObligation({ ...obligation, balance: 0, status: "PAID" });
    if (debtor) upsertDebtor({ ...debtor, status: "PAID" });
    archiveConversation(CONV_ID);
    push({ id: "m85", direction: "OUTBOUND", sender: "SYSTEM", content: "Pago conciliado con el extracto de la clínica. Obligación ORT-2201 al día. ¡Gracias, Ricardo!" });
    toast("Pago conciliado · obligación al día · conversación cerrada");
  };

  if (booting)
    return (
      <div className="space-y-4">
        <PageHead title="Escenario · Cliente que quiere pagar" />
        <div className="grid lg:grid-cols-2 gap-4"><div className="skel h-80" /><div className="skel h-80" /></div>
      </div>
    );

  const done = payment?.reconciliation === "RECONCILED";

  return (
    <div className="space-y-6">
      <PageHead
        title="Escenario · El cliente quiere pagar"
        subtitle="Una persona escribe al WhatsApp de la empresa para pagar. Así lo orquesta COBRAIA de punta a punta — y así se responde cada pregunta del caso."
      />

      {/* Las 4 preguntas */}
      <div className="space-y-3">
        <QA n={1} q="¿Aplica para COBRAIA?" verdict="Sí · es un caso central" tone="green">
          <p>
            Un deudor que <strong className="text-navy">quiere pagar</strong> y escribe al WhatsApp de la empresa es exactamente la conversación entrante que COBRAIA orquesta:
            recibe el mensaje, identifica a la persona, responde con los <strong className="text-navy">medios de pago oficiales de la empresa</strong>, registra la referencia,
            entrega la validación a un humano y concilia. Es el mejor caso posible: recuperación sin fricción y sin contacto proactivo.
          </p>
          <p className="flex items-start gap-2 text-[11.5px] bg-warn-soft/60 border border-warn/25 rounded-[10px] px-3 py-2 font-bold text-[#9a6c10]">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
            Único límite: si la persona escribe a un canal no conectado (el número personal de un empleado, por ejemplo), el mensaje nunca llega a COBRAIA.
            Por eso la regla de oro es: <strong>todo pago se dirige a las cuentas oficiales y todo canal oficial debe estar conectado</strong>.
          </p>
        </QA>

        <QA n={2} q="¿Está la estructura técnica para resolverlo?" verdict="Sí · existe hoy" tone="green">
          <p>
            La arquitectura es la misma integración de <strong className="text-navy">Meta WhatsApp Cloud API</strong> que ya usa la plataforma, extendida al número de la empresa:
            Meta entrega cada mensaje con un <code className="bg-mist px-1 rounded text-[11px] font-bold text-navy">phone_number_id</code>; COBRAIA enruta cada número a su empresa
            (multiempresa), empareja por teléfono con el deudor, aplica las reglas de cumplimiento, genera la respuesta de la IA y deja todo en auditoría.
            En producción, la empresa conecta su WABA con COBRAIA como <strong className="text-navy">Meta Business Partner</strong> — o se reenvían los mensajes al número operado por COBRAIA.
          </p>
          <div className="mt-1"><FlowStrip /></div>
        </QA>

        <QA n={3} q="¿Pertenece al proceso de negocio?" verdict="Sí · con un límite claro" tone="blue">
          <p>
            Pertenece como <strong className="text-navy">orquestación y trazabilidad</strong>, nunca como recaudo: el dinero va directo de la persona a la cuenta de la empresa.
            COBRAIA no toca los fondos; registra, verifica con la empresa, concilia y liquida su comisión. Ese límite es, de hecho, una regla ética inamovible del sistema.
          </p>
          <div className="grid sm:grid-cols-2 gap-2">
            <div className="rounded-[12px] border border-ethic/25 bg-ethic-soft/50 p-3">
              <p className="text-[10.5px] font-extrabold tracking-wide text-[#177a50] mb-1.5">COBRAIA SÍ HACE</p>
              {["Recibir y responder en el WhatsApp de la empresa", "Compartir las cuentas oficiales de la empresa", "Registrar la referencia y entregarla a un agente", "Conciliar con el extracto y liquidar la comisión", "Cerrar la obligación y auditar todo el ciclo"].map((x) => (
                <p key={x} className="flex items-start gap-1.5 text-[11.5px] font-semibold text-body"><BadgeCheck size={13} className="text-ethic mt-0.5 shrink-0" /> {x}</p>
              ))}
            </div>
            <div className="rounded-[12px] border border-risk/25 bg-risk-soft/50 p-3">
              <p className="text-[10.5px] font-extrabold tracking-wide text-risk mb-1.5">COBRAIA NO HACE</p>
              {["Recibir dinero en cuentas propias o de terceros", "Confirmar un pago sin validación humana/extracto", "Modificar saldos o condonar sin autorización", "Revelar la deuda a terceros ni presionar"].map((x) => (
                <p key={x} className="flex items-start gap-1.5 text-[11.5px] font-semibold text-body"><Ban size={13} className="text-risk mt-0.5 shrink-0" /> {x}</p>
              ))}
            </div>
          </div>
        </QA>

        <QA n={4} q="¿Se podría implementar y cómo?" verdict="Sí · 5 pasos" tone="amber">
          <p>Se implementa sobre lo que ya existe. Estos son los pasos, con su estado en esta demo:</p>
          <div className="space-y-1.5">
            {[
              { t: "Conectar el WhatsApp Business de la empresa (WABA) con COBRAIA como Meta Partner, o reenvío al número operado", s: "Simulado", tone: "blue" as const },
              { t: "Webhook por número: enrutar cada phone_number_id a su organización y validar la firma de Meta", s: "Implementado", tone: "green" as const },
              { t: "Emparejar teléfono → deudor, verificar consentimiento y opt-out, y abrir la conversación entrante", s: "Implementado", tone: "green" as const },
              { t: "Flujo de IA con intención «pago»: instrucciones con cuentas oficiales y solicitud de referencia", s: "Implementado", tone: "green" as const },
              { t: "Validación humana, conciliación con extracto y liquidación de comisión", s: "Implementado", tone: "green" as const },
            ].map((x, i) => (
              <div key={i} className="flex items-center gap-3 rounded-[11px] border border-line bg-mist/40 px-3 py-2">
                <span className="h-6 w-6 shrink-0 rounded-full bg-deep text-white text-[10.5px] font-extrabold flex items-center justify-center">{i + 1}</span>
                <p className="flex-1 text-[11.5px] font-semibold text-body leading-snug">{x.t}</p>
                <Badge tone={x.tone} dot={false}>{x.s}</Badge>
              </div>
            ))}
          </div>
          <p className="text-[11.5px] font-bold text-faint">
            El recorrido interactivo de abajo ejecuta el ciclo completo con datos reales de la demo: lo que hagas ahí aparece en <Link className="text-navy2 hover:underline" to="/conversaciones?conv=c8">Conversaciones</Link> y en <Link className="text-navy2 hover:underline" to="/pagos">Pagos y recaudos</Link>.
          </p>
        </QA>
      </div>

      {/* Simulación */}
      <Reveal>
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex flex-wrap items-center gap-3 bg-gradient-to-r from-deep to-[#173f68]">
            <span className="h-9 w-9 rounded-[11px] bg-ethic flex items-center justify-center"><Play size={16} className="text-white" /></span>
            <div className="flex-1 min-w-0">
              <h2 className="font-display font-extrabold text-[16px] text-white leading-tight">Recorrido en vivo del caso</h2>
              <p className="text-[11px] font-bold text-[#9dbbda]">Avanza fase por fase: cada paso ocurre de verdad en los datos de la demo.</p>
            </div>
            <button onClick={restart} className="btn-ghost btn-sm !text-[#cfe1f2] hover:!bg-white/10"><RotateCcw size={13} /> Reiniciar</button>
          </div>

          {!scoped ? (
            <div className="p-8 text-center">
              <p className="font-display font-bold text-[15px] text-navy">Este escenario usa datos de Clínica Dental Sonrisa</p>
              <p className="text-[12.5px] font-semibold text-faint mt-1">Tu perfil de Cliente Pyme solo ve la cartera de su propia empresa. Entra como Administrador, Supervisor o Agente para ejecutarlo.</p>
            </div>
          ) : (
            <div className="grid lg:grid-cols-[1fr_360px] gap-0">
              {/* Stepper + bastidores */}
              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  {PHASES.map((ph) => {
                    const active = phase === ph.id;
                    const passed = phase > ph.id;
                    return (
                      <div
                        key={ph.id}
                        className={`flex items-center gap-3 rounded-[12px] border px-3.5 py-2.5 transition ${
                          active ? "border-ethic/50 bg-ethic-soft/60 shadow-sm" : passed ? "border-line bg-mist/40" : "border-line opacity-70"
                        }`}
                      >
                        <span className={`h-8 w-8 shrink-0 rounded-[9px] flex items-center justify-center ${active ? "bg-ethic text-white" : passed ? "bg-navy text-white" : "bg-mist text-navy2"}`}>
                          {passed && ph.id < 5 ? <CheckCheck size={15} /> : <ph.icon size={15} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={`text-[12.5px] font-extrabold leading-tight ${active ? "text-[#14684a]" : "text-navy"}`}>{ph.title}</p>
                          <p className="text-[10.5px] font-semibold text-faint">{ph.short}</p>
                        </div>
                        {active && ph.id < 5 && (
                          <button className="btn-primary btn-sm" onClick={next}>
                            {phase === 0 ? "Iniciar" : "Siguiente"} <ArrowRight size={13} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Acciones reales */}
                <div className={`rounded-[14px] border p-4 space-y-3 transition ${phase >= 5 ? "border-navy2/40 bg-sky/60" : "border-dashed border-line bg-mist/30"}`}>
                  <p className="label flex items-center gap-1.5"><Wallet size={12} /> Acciones reales sobre los datos</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button className={`btn-sm ${payment ? "btn-outline" : phase >= 5 ? "btn-primary" : "btn-outline opacity-50 cursor-not-allowed"}`} disabled={!payment && phase < 5} onClick={markPaid}>
                      <Wallet size={13} /> {payment ? "Pago ya registrado" : "Marcar pago (agente)"}
                    </button>
                    <button className={`btn-sm ${done ? "btn-outline" : payment ? "btn-primary" : "btn-outline opacity-50 cursor-not-allowed"}`} disabled={!payment || done} onClick={reconcile}>
                      <FileCheck2 size={13} /> {done ? "Conciliado ✓" : "Conciliar con extracto"}
                    </button>
                    <Link to="/pagos" className="btn-ghost btn-sm">Ver en Pagos <ChevronRight size={13} /></Link>
                  </div>
                  {done && (
                    <div className="anim-pop grid sm:grid-cols-3 gap-2">
                      {[
                        { l: "Recaudo para la clínica", v: money(AMOUNT), tone: "text-[#177a50]" },
                        { l: "Comisión COBRAIA (18%)", v: money(COMMISSION), tone: "text-navy2" },
                        { l: "Obligación ORT-2201", v: metaLabel("PAID"), tone: "text-ethic" },
                      ].map((k) => (
                        <div key={k.l} className="rounded-[11px] bg-white border border-line px-3 py-2.5">
                          <p className="text-[9.5px] font-extrabold tracking-wide text-faint">{k.l.toUpperCase()}</p>
                          <p className={`font-display font-extrabold text-[15px] ${k.tone}`}>{k.v}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bastidores */}
                <div className="space-y-3">
                  {phase === 1 && (
                    <Reveal>
                      <div className="rounded-[12px] bg-abyss text-[#cfe1f2] p-4 overflow-x-auto">
                        <p className="text-[10px] font-extrabold tracking-[0.16em] text-ethic mb-2">POST /api/webhooks/whatsapp · PAYLOAD DE META</p>
                        <pre className="text-[10.5px] leading-relaxed font-mono whitespace-pre">{WEBHOOK_PAYLOAD}</pre>
                        <p className="text-[10.5px] font-bold text-[#8fb4d6] mt-2">El phone_number_id identifica el número de la clínica → COBRAIA sabe a qué empresa pertenece la conversación.</p>
                      </div>
                    </Reveal>
                  )}
                  {phase === 2 && (
                    <Reveal>
                      <div className="rounded-[12px] border border-line p-4 space-y-1.5">
                        <p className="label flex items-center gap-1.5"><ShieldCheck size={12} /> Verificaciones aplicadas</p>
                        {[
                          { ok: true, t: "Teléfono 315 448 2210 coincide con Ricardo Salazar (Clínica Sonrisa)" },
                          { ok: true, t: "Consentimiento de tratamiento de datos registrado" },
                          { ok: true, t: "Sin opt-out: la persona no pidió que dejaran de escribirle" },
                          { ok: true, t: "Mensaje entrante: se recibe siempre, incluso fuera de la ventana horaria (la ventana restringe el contacto proactivo, no la atención)" },
                        ].map((c) => (
                          <p key={c.t} className="flex items-start gap-2 text-[11.5px] font-semibold text-body">
                            {c.ok ? <BadgeCheck size={14} className="text-ethic mt-0.5 shrink-0" /> : <Ban size={14} className="text-risk mt-0.5 shrink-0" />} {c.t}
                          </p>
                        ))}
                      </div>
                    </Reveal>
                  )}
                  {phase >= 3 && (
                    <Reveal>
                      <div className="rounded-[12px] bg-abyss text-[#cfe1f2] p-4 overflow-x-auto">
                        <p className="text-[10px] font-extrabold tracking-[0.16em] text-ethic mb-2">SALIDA ESTRUCTURADA DE LA IA · INTENCIÓN «PAGO»</p>
                        <pre className="text-[10.5px] leading-relaxed font-mono whitespace-pre">{AI_JSON}</pre>
                        <p className="text-[10.5px] font-bold text-[#8fb4d6] mt-2 flex items-center gap-1.5"><Scale size={12} /> Regla ética: solo se comparten las cuentas de la empresa. Nunca cuentas de COBRAIA ni de terceros.</p>
                      </div>
                    </Reveal>
                  )}
                  {phase >= 4 && (
                    <Reveal>
                      <div className="rounded-[12px] border border-warn/30 bg-warn-soft/50 p-4">
                        <p className="label !text-[#9a6c10] flex items-center gap-1.5"><Lock size={12} /> ¿Por qué la IA no confirma el pago?</p>
                        <p className="text-[11.5px] font-semibold text-body leading-relaxed mt-1">
                          El prompt ético lo prohíbe: <em>«Nunca confirmes un pago sin validación»</em>. La referencia TX-998213 se entrega a un agente,
                          que la verifica contra el extracto de la clínica. Solo entonces se concilia — exactamente como lo haría el proceso humano, pero sin perder la conversación.
                        </p>
                      </div>
                    </Reveal>
                  )}
                </div>
              </div>

              {/* Teléfono */}
              <div className="border-t lg:border-t-0 lg:border-l border-line bg-mist/40 p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Avatar name="Ricardo Salazar" size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-navy leading-tight">Ricardo Salazar</p>
                    <p className="text-[10px] font-bold text-faint">ORT-2201 · mora 58 días · {debtor ? metaLabel(debtor.status) : ""}</p>
                  </div>
                  {conv && <Badge tone={conv.status === "CLOSED" ? "gray" : "amber"} dot={false}>{metaLabel(conv.status)}</Badge>}
                </div>
                <Phone conv={messages} typing={typing} visible={phase >= 0} />
                <p className="text-[10px] font-semibold text-faint text-center">
                  Esta conversación existe de verdad en el Inbox · <Link to="/conversaciones?conv=c8" className="text-navy2 font-extrabold hover:underline">abrirla en Conversaciones</Link>
                </p>
              </div>
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
}
