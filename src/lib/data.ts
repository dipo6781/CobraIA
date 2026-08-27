import type { AppState } from "./core";
import { H, D } from "./core";

// Fechas relativas para que la demo siempre se sienta viva
const now = Date.now();
const t = (ms: number) => new Date(now + ms).toISOString();

export function seedState(): AppState {
  return {
    orgs: [
      {
        id: "o1",
        name: "Colegio Nuevo Horizonte",
        legalName: "Colegio Nuevo Horizonte SAS",
        nit: "900.123.456-7",
        sector: "Educación",
        legalRep: "Álvaro Peña",
        email: "rectoria@nuevohorizonte.edu.co",
        phone: "601 745 2210",
        commissionRate: 20,
        status: "ACTIVE",
        startDate: t(-210 * D),
        bankAccount: "Bancolombia · Cta. Cte. 031-456789-01",
        owner: "Valeria Ortiz",
        notes: "Cartera de pensiones y transporte escolar. Priorizar acuerdos de largo plazo con familias.",
      },
      {
        id: "o2",
        name: "Clínica Dental Sonrisa",
        legalName: "Sonrisa IPS SAS",
        nit: "901.554.321-1",
        sector: "Salud",
        legalRep: "Marta Elvira Duque",
        email: "gerencia@clinisonrisa.co",
        phone: "601 610 8834",
        commissionRate: 18,
        status: "ACTIVE",
        startDate: t(-150 * D),
        bankAccount: "Davivienda · Cta. Ahorros 4587-1234-56",
        owner: "Juan Pablo Ruiz",
        notes: "Tratamientos de ortodoncia e implantes. Muchos pacientes con pagos parciales.",
      },
      {
        id: "o3",
        name: "Distribuciones La 14",
        legalName: "Distribuciones La 14 Ltda",
        nit: "890.776.102-3",
        sector: "Consumo masivo",
        legalRep: "Héctor Fabio Cardona",
        email: "cartera@la14dist.co",
        phone: "602 485 7741",
        commissionRate: 22,
        status: "PILOT",
        startDate: t(-45 * D),
        bankAccount: "Banco de Bogotá · Cta. Cte. 081-334455-2",
        owner: "Valeria Ortiz",
        notes: "Piloto de 45 días con cartera de tiendas de barrio. Revisión quincenal con gerencia.",
      },
      {
        id: "o4",
        name: "Inmobiliaria Camino Real",
        legalName: "Camino Real Inmobiliaria SAS",
        nit: "900.987.220-9",
        sector: "Inmobiliario",
        legalRep: "Lucía Fernanda Bravo",
        email: "administracion@caminoreal.co",
        phone: "601 340 9958",
        commissionRate: 20,
        status: "PAUSED",
        startDate: t(-320 * D),
        bankAccount: "BBVA · Cta. Cte. 310-009876-4",
        owner: "Juan Pablo Ruiz",
        notes: "Contrato pausado por cambio de gerencia. Retomar contacto en dos semanas.",
      },
      {
        id: "o5",
        name: "Ferretería El Tornillo",
        legalName: "El Tornillo SAS",
        nit: "901.220.518-0",
        sector: "Comercio",
        legalRep: "Ramón Ignacio Salas",
        email: "admin@eltornillo.co",
        phone: "604 261 3370",
        commissionRate: 20,
        status: "PROSPECT",
        startDate: t(-6 * D),
        bankAccount: "Por definir",
        owner: "Valeria Ortiz",
        notes: "Interesados tras demo. Enviar propuesta de piloto por $18M de cartera.",
      },
    ],

    debtors: [
      {
        id: "d1", organizationId: "o1", fullName: "Laura Martínez", documentNumber: "1.023.456.789",
        phone: "300 412 8856", email: "laura.martinez@gmail.com", status: "TALKING", consent: true, optOut: false,
        riskLevel: "MEDIUM", channelPreference: "WHATSAPP", lastContactAt: t(-3 * H), nextAllowedContactAt: t(1 * D),
        notes: "Madre de dos estudiantes. Dispuesta a acuerdos mensuales.", createdAt: t(-94 * D),
      },
      {
        id: "d2", organizationId: "o3", fullName: "Andrés Rojas", documentNumber: "79.654.321",
        phone: "311 220 9034", email: "arojas@tiendalaesquina.co", status: "PROMISE", consent: true, optOut: false,
        riskLevel: "HIGH", channelPreference: "WHATSAPP", lastContactAt: t(-1 * D), nextAllowedContactAt: t(0.2 * D),
        notes: "Tienda de barrio. Incumplió la última promesa; revisar capacidad real de pago.", createdAt: t(-127 * D),
      },
      {
        id: "d3", organizationId: "o2", fullName: "Camila Torres", documentNumber: "52.987.114",
        phone: "312 774 5510", email: "camitorres92@hotmail.com", status: "TALKING", consent: true, optOut: false,
        riskLevel: "LOW", channelPreference: "WHATSAPP", lastContactAt: t(-2 * H),
        notes: "Tratamiento de ortodoncia en curso. Buena disposición.", createdAt: t(-63 * D),
      },
      {
        id: "d4", organizationId: "o1", fullName: "Felipe Gómez", documentNumber: "1.015.334.207",
        phone: "301 556 7712", status: "ESCALATED", consent: true, optOut: false,
        riskLevel: "HIGH", channelPreference: "WHATSAPP", lastContactAt: t(-6 * H),
        notes: "Reclama diferencia de saldo: afirma haber abonado $300.000 en efectivo en secretaría.", createdAt: t(-211 * D),
      },
      {
        id: "d5", organizationId: "o4", fullName: "Natalia Pérez", documentNumber: "39.771.865",
        phone: "313 902 4471", email: "natyperez@gmail.com", status: "PROMISE", consent: true, optOut: false,
        riskLevel: "LOW", channelPreference: "WHATSAPP", lastContactAt: t(-5 * H),
        notes: "Arrendataria, canon de administración. Prometió pagar el viernes.", createdAt: t(-46 * D),
      },
      {
        id: "d6", organizationId: "o2", fullName: "Jorge Enrique Díaz", documentNumber: "80.442.190",
        phone: "310 118 6643", status: "OPT_OUT", consent: true, optOut: true,
        riskLevel: "HIGH", channelPreference: "ANY", lastContactAt: t(-2 * D),
        notes: "Solicitó expresamente no ser contactado el " + fmt(new Date(now - 2 * D)) + ". Respetar opt-out.", createdAt: t(-158 * D),
      },
      {
        id: "d7", organizationId: "o3", fullName: "Paola Rincón", documentNumber: "1.130.982.456",
        phone: "320 441 0912", email: "paola.rincon@gmail.com", status: "UNCONTACTED", consent: false, optOut: false,
        riskLevel: "LOW", channelPreference: "WHATSAPP", nextAllowedContactAt: t(0.5 * D),
        notes: "Primera gestión pendiente. Verificar consentimiento antes de contactar.", createdAt: t(-31 * D),
      },
      {
        id: "d8", organizationId: "o1", fullName: "Miguel Ángel Vega", documentNumber: "1.098.765.123",
        phone: "302 337 8145", email: "mavega@yahoo.com", status: "PARTIAL", consent: true, optOut: false,
        riskLevel: "MEDIUM", channelPreference: "WHATSAPP", lastContactAt: t(-1 * D),
        notes: "Abonó $300.000 el mes pasado. Saldo restante en una cuota.", createdAt: t(-78 * D),
      },
      {
        id: "d9", organizationId: "o2", fullName: "Sandra Milena López", documentNumber: "43.882.917",
        phone: "314 660 2258", email: "sandramilopez@gmail.com", status: "UNCONTACTED", consent: true, optOut: false,
        riskLevel: "LOW", channelPreference: "WHATSAPP", nextAllowedContactAt: t(1 * D),
        notes: "Mora temprana (12 días). Contacto preventivo de recordatorio.", createdAt: t(-12 * D),
      },
      {
        id: "d10", organizationId: "o3", fullName: "Carlos Gómez", documentNumber: "16.554.873",
        phone: "315 807 3396", status: "ESCALATED", consent: true, optOut: false,
        riskLevel: "HIGH", channelPreference: "WHATSAPP", lastContactAt: t(-4 * H),
        notes: "Solicitó hablar con una persona. Sensible al tono: evitar cualquier mención de consecuencias legales.", createdAt: t(-95 * D),
      },
      {
        id: "d11", organizationId: "o1", fullName: "Hernando Salazar", documentNumber: "17.220.348",
        phone: "300 981 2245", status: "PROMISE", consent: true, optOut: false,
        riskLevel: "MEDIUM", channelPreference: "WHATSAPP", lastContactAt: t(-26 * H),
        notes: "Pensiones atrasadas de dos periodos. Promesa de $1.200.000 vence mañana.", createdAt: t(-132 * D),
      },
      {
        id: "d12", organizationId: "o1", fullName: "Lucía Ferrer", documentNumber: "51.665.902",
        phone: "311 402 7789", status: "CONTACTED", consent: true, optOut: false,
        riskLevel: "MEDIUM", channelPreference: "EMAIL", lastContactAt: t(-2 * D),
        notes: "Prefiere correo electrónico. Responde lento pero cumple.", createdAt: t(-71 * D),
      },
      {
        id: "d13", organizationId: "o3", fullName: "Omar Castillo", documentNumber: "94.331.087",
        phone: "312 019 5523", status: "PARTIAL", consent: true, optOut: false,
        riskLevel: "MEDIUM", channelPreference: "WHATSAPP", lastContactAt: t(-3 * D),
        notes: "Abono grande conciliado. Saldo restante pequeño.", createdAt: t(-104 * D),
      },
      {
        id: "d14", organizationId: "o4", fullName: "Beatriz Luna", documentNumber: "35.448.761",
        phone: "318 224 9067", status: "UNCONTACTED", consent: true, optOut: false,
        riskLevel: "LOW", channelPreference: "ANY", nextAllowedContactAt: t(2 * D),
        notes: "Contrato pausado: no contactar hasta reactivación del cliente.", createdAt: t(-58 * D),
      },
      {
        id: "d15", organizationId: "o2", fullName: "Rodrigo Paredes", documentNumber: "1.020.441.568",
        phone: "310 665 1178", status: "PARTIAL", consent: true, optOut: false,
        riskLevel: "MEDIUM", channelPreference: "WHATSAPP", lastContactAt: t(-8 * H),
        notes: "Implante dental. Dos pagos conciliados este mes.", createdAt: t(-87 * D),
      },
      {
        id: "d16", organizationId: "o1", fullName: "Teresa Navas", documentNumber: "20.873.445",
        phone: "301 774 0321", status: "CONTACTED", consent: true, optOut: false,
        riskLevel: "HIGH", channelPreference: "WHATSAPP", lastContactAt: t(-30 * H),
        notes: "Mora larga. Se logró un abono importante; falta el saldo final.", createdAt: t(-149 * D),
      },
      {
        id: "d17", organizationId: "o2", fullName: "Ricardo Salazar", documentNumber: "80.412.663",
        phone: "315 448 2210", email: "ricardosalazar@gmail.com", status: "TALKING", consent: true, optOut: false,
        riskLevel: "LOW", channelPreference: "WHATSAPP", lastContactAt: t(-26 * H),
        notes: "Escribió por iniciativa propia al WhatsApp Business de la clínica para pagar. Conversación entrante vía número de la empresa.", createdAt: t(-58 * D),
      },
    ],

    obligations: [
      { id: "ob1", organizationId: "o1", debtorId: "d1", reference: "PEN-2024-118", concept: "Pensión escolar 2024", originalAmount: 880000, balance: 880000, dueDate: t(-94 * D), daysOverdue: 94, status: "IN_AGREEMENT" },
      { id: "ob2", organizationId: "o1", debtorId: "d1", reference: "TRA-2024-045", concept: "Transporte escolar", originalAmount: 400000, balance: 400000, dueDate: t(-94 * D), daysOverdue: 94, status: "IN_AGREEMENT" },
      { id: "ob18", organizationId: "o2", debtorId: "d17", reference: "ORT-2201", concept: "Ortodoncia · tratamiento completo", originalAmount: 1450000, balance: 1450000, dueDate: t(-58 * D), daysOverdue: 58, status: "OVERDUE" },
      { id: "ob3", organizationId: "o3", debtorId: "d2", reference: "PED-4521", concept: "Pedido mayorista #4521", originalAmount: 760000, balance: 510000, dueDate: t(-127 * D), daysOverdue: 127, status: "IN_AGREEMENT" },
      { id: "ob4", organizationId: "o2", debtorId: "d3", reference: "ORT-0912", concept: "Ortodoncia integral", originalAmount: 2450000, balance: 1700000, dueDate: t(-63 * D), daysOverdue: 63, status: "IN_AGREEMENT" },
      { id: "ob5", organizationId: "o1", debtorId: "d4", reference: "PEN-2023-201", concept: "Pensión escolar 2023", originalAmount: 980000, balance: 680000, dueDate: t(-211 * D), daysOverdue: 211, status: "DISPUTED" },
      { id: "ob6", organizationId: "o4", debtorId: "d5", reference: "ADM-2025-14", concept: "Canon de administración", originalAmount: 540000, balance: 540000, dueDate: t(-46 * D), daysOverdue: 46, status: "IN_AGREEMENT" },
      { id: "ob7", organizationId: "o2", debtorId: "d6", reference: "IMP-0347", concept: "Implante dental", originalAmount: 1890000, balance: 1890000, dueDate: t(-158 * D), daysOverdue: 158, status: "OVERDUE" },
      { id: "ob8", organizationId: "o3", debtorId: "d7", reference: "PED-4602", concept: "Pedido #4602", originalAmount: 340000, balance: 340000, dueDate: t(-31 * D), daysOverdue: 31, status: "OVERDUE" },
      { id: "ob9", organizationId: "o1", debtorId: "d8", reference: "GRA-2024-77", concept: "Derechos de grado", originalAmount: 610000, balance: 310000, dueDate: t(-78 * D), daysOverdue: 78, status: "IN_AGREEMENT" },
      { id: "ob10", organizationId: "o2", debtorId: "d9", reference: "BLQ-1120", concept: "Blanqueamiento + consulta", originalAmount: 1150000, balance: 300000, dueDate: t(-12 * D), daysOverdue: 12, status: "OVERDUE" },
      { id: "ob11", organizationId: "o3", debtorId: "d10", reference: "SUM-0871", concept: "Suministro mensual", originalAmount: 2780000, balance: 2780000, dueDate: t(-95 * D), daysOverdue: 95, status: "OVERDUE" },
      { id: "ob12", organizationId: "o1", debtorId: "d11", reference: "PEN-2024-150", concept: "Pensiones 2 periodos", originalAmount: 9400000, balance: 8200000, dueDate: t(-132 * D), daysOverdue: 132, status: "IN_AGREEMENT" },
      { id: "ob13", organizationId: "o1", debtorId: "d12", reference: "PEN-2024-166", concept: "Pensión escolar", originalAmount: 6240000, balance: 6240000, dueDate: t(-71 * D), daysOverdue: 71, status: "OVERDUE" },
      { id: "ob14", organizationId: "o3", debtorId: "d13", reference: "PED-4310", concept: "Pedido mayorista #4310", originalAmount: 7150000, balance: 2970000, dueDate: t(-104 * D), daysOverdue: 104, status: "IN_AGREEMENT" },
      { id: "ob15", organizationId: "o4", debtorId: "d14", reference: "ARR-2025-08", concept: "Arriendo local comercial", originalAmount: 4000000, balance: 4000000, dueDate: t(-58 * D), daysOverdue: 58, status: "OVERDUE" },
      { id: "ob16", organizationId: "o2", debtorId: "d15", reference: "IMP-0522", concept: "Implante + corona", originalAmount: 5050000, balance: 450000, dueDate: t(-87 * D), daysOverdue: 87, status: "IN_AGREEMENT" },
      { id: "ob17", organizationId: "o1", debtorId: "d16", reference: "PEN-2023-118", concept: "Pensión 2023", originalAmount: 4000000, balance: 450000, dueDate: t(-149 * D), daysOverdue: 149, status: "IN_AGREEMENT" },
    ],

    promises: [
      { id: "p1", debtorId: "d1", obligationId: "ob1", amount: 320000, promisedDate: t(2 * D), installments: 1, frequency: "UNICA", status: "PENDING", notes: "Acordada por WhatsApp. Confirmó que recibe quincena el día anterior.", createdAt: t(-3 * H) },
      { id: "p2", debtorId: "d3", obligationId: "ob4", amount: 750000, promisedDate: t(9 * D), installments: 3, frequency: "SEMANAL", status: "PENDING", notes: "Tres cuotas semanales de $250.000. Primera cuota este viernes.", createdAt: t(-2 * H) },
      { id: "p3", debtorId: "d5", obligationId: "ob6", amount: 540000, promisedDate: t(4 * D), installments: 1, frequency: "UNICA", status: "PENDING", notes: "Pago total del canon el próximo viernes.", createdAt: t(-5 * H) },
      { id: "p4", debtorId: "d2", obligationId: "ob3", amount: 250000, promisedDate: t(-3 * D), installments: 1, frequency: "UNICA", status: "BROKEN", notes: "No pagó ni respondió el día acordado. Reprogramar con cuota más baja.", createdAt: t(-9 * D) },
      { id: "p5", debtorId: "d8", obligationId: "ob9", amount: 300000, promisedDate: t(-6 * D), installments: 1, frequency: "UNICA", status: "FULFILLED", fulfilledAt: t(-6 * D), evidence: "Ref. TX-77231", notes: "Pagó por PSE. Conciliado con el colegio.", createdAt: t(-12 * D) },
      { id: "p6", debtorId: "d6", obligationId: "ob7", amount: 600000, promisedDate: t(7 * D), installments: 2, frequency: "QUINCENAL", status: "RESCHEDULED", notes: "Antes del opt-out había acordado dos cuotas. Caso en revisión jurídica.", createdAt: t(-20 * D) },
      { id: "p7", debtorId: "d11", obligationId: "ob12", amount: 1200000, promisedDate: t(1 * D), installments: 1, frequency: "UNICA", status: "PENDING", notes: "Abono grande comprometido. Hacer recordatorio amable la mañana del vencimiento.", createdAt: t(-26 * H) },
    ],

    conversations: [
      { id: "c1", organizationId: "o2", debtorId: "d3", channel: "WHATSAPP", status: "ACTIVE", aiEnabled: true, unread: 1, createdAt: t(-6 * D) },
      { id: "c2", organizationId: "o3", debtorId: "d2", channel: "WHATSAPP", status: "WAITING_HUMAN", aiEnabled: false, humanAssigned: "Diana Cárdenas", unread: 2, createdAt: t(-12 * D) },
      { id: "c3", organizationId: "o1", debtorId: "d4", channel: "WHATSAPP", status: "ESCALATED", aiEnabled: false, humanAssigned: "Juan Pablo Ruiz", unread: 1, createdAt: t(-2 * D) },
      { id: "c4", organizationId: "o2", debtorId: "d6", channel: "WHATSAPP", status: "CLOSED", aiEnabled: false, unread: 0, createdAt: t(-30 * D) },
      { id: "c5", organizationId: "o4", debtorId: "d5", channel: "WHATSAPP", status: "ACTIVE", aiEnabled: true, unread: 1, createdAt: t(-4 * D) },
      { id: "c6", organizationId: "o3", debtorId: "d10", channel: "WHATSAPP", status: "WAITING_HUMAN", aiEnabled: false, humanAssigned: "Diana Cárdenas", unread: 3, createdAt: t(-8 * D) },
      { id: "c8", organizationId: "o2", debtorId: "d17", channel: "WHATSAPP", origin: "EMPRESA", status: "WAITING_HUMAN", aiEnabled: true, humanAssigned: "Diana Cárdenas", unread: 1, createdAt: t(-0.3 * H) },
    ],

    messages: [
      // c1 · Camila · IA activa, negociando cuotas
      { id: "m1", conversationId: "c1", direction: "OUTBOUND", sender: "AI", content: "Hola, Camila. Soy el asistente virtual de Clínica Dental Sonrisa, autorizado para ayudarte con tu tratamiento de ortodoncia. Queremos encontrar contigo una alternativa cómoda para el saldo pendiente de $1.700.000, sin recargos durante esta conversación. ¿Te gustaría revisar opciones de pago?", aiConfidence: 0.92, createdAt: t(-5 * H) },
      { id: "m2", conversationId: "c1", direction: "INBOUND", sender: "DEBTOR", content: "Hola, sí, la verdad quiero ponerme al día pero el tratamiento se me encareció. ¿Qué opciones hay?", createdAt: t(-4.6 * H) },
      { id: "m3", conversationId: "c1", direction: "OUTBOUND", sender: "AI", content: "Te entiendo, Camila. Puedes diferir el saldo hasta en 6 cuotas sin recargos. Por ejemplo, en 3 cuotas quedarían $567.000 cada una, o en 6 de $284.000. Los pagos los haces directamente a las cuentas de la clínica, nunca a terceros.", aiConfidence: 0.9, createdAt: t(-4.4 * H) },
      { id: "m4", conversationId: "c1", direction: "INBOUND", sender: "DEBTOR", content: "¿Me puedes mostrar cómo quedarían las cuotas? Y si pago la primera esta semana, ¿queda registrado?", createdAt: t(-2 * H) },
      // c2 · Andrés · esperando agente
      { id: "m5", conversationId: "c2", direction: "OUTBOUND", sender: "AI", content: "Hola, Andrés. Soy el asistente virtual de Distribuciones La 14. Vimos que la promesa de $250.000 del pedido #4521 no se cumplió en la fecha acordada. Queremos ayudarte a reprogramarla con una cuota que sí puedas cumplir. ¿Qué valor te quedaría cómodo cada quince días?", aiConfidence: 0.85, createdAt: t(-30 * H) },
      { id: "m6", conversationId: "c2", direction: "INBOUND", sender: "DEBTOR", content: "La tienda estuvo cerrada dos semanas por obras en la calle. Puedo pagar 120.000 quincenales pero necesito que alguien me confirme que no me van a suspender los despachos.", createdAt: t(-26 * H) },
      { id: "m7", conversationId: "c2", direction: "INBOUND", sender: "DEBTOR", content: "¿Alguien me puede responder eso? Es importante para mí.", createdAt: t(-25.5 * H) },
      { id: "m8", conversationId: "c2", direction: "OUTBOUND", sender: "SYSTEM", content: "La IA pausó la respuesta: la consulta sobre política de despachos requiere una persona. Conversación asignada a Diana Cárdenas.", createdAt: t(-25.4 * H) },
      // c3 · Felipe · reclamo de saldo
      { id: "m9", conversationId: "c3", direction: "OUTBOUND", sender: "AI", content: "Hola, Felipe. Soy el asistente virtual de Colegio Nuevo Horizonte. Queremos ayudarte a revisar el saldo de tu obligación PEN-2023-201 por $680.000 y encontrar una alternativa cómoda para regularizarla.", aiConfidence: 0.88, createdAt: t(-8 * H) },
      { id: "m10", conversationId: "c3", direction: "INBOUND", sender: "DEBTOR", content: "Ese saldo no me cuadra. Yo ya había pagado una parte, $300.000 en efectivo en la secretaría del colegio en noviembre. Eso no aparece.", createdAt: t(-6.5 * H) },
      { id: "m11", conversationId: "c3", direction: "OUTBOUND", sender: "SYSTEM", content: "La IA detectó una posible diferencia de saldo y escaló el caso a Juan Pablo Ruiz. Se suspendieron los mensajes automáticos.", createdAt: t(-6.4 * H) },
      // c4 · Jorge · opt-out
      { id: "m12", conversationId: "c4", direction: "OUTBOUND", sender: "AI", content: "Hola, Jorge. Soy el asistente virtual de Clínica Dental Sonrisa. Te escribo para ayudarte a revisar alternativas sobre el saldo de tu tratamiento, sin recargos durante esta conversación.", aiConfidence: 0.9, createdAt: t(-2.2 * D) },
      { id: "m13", conversationId: "c4", direction: "INBOUND", sender: "DEBTOR", content: "No me vuelvan a escribir. No quiero más mensajes de ustedes.", createdAt: t(-2.05 * D) },
      { id: "m14", conversationId: "c4", direction: "OUTBOUND", sender: "AI", content: "Entiendo, Jorge. He registrado tu solicitud para no recibir más mensajes de nuestra parte. A partir de ahora no te contactaremos por este medio.", aiConfidence: 0.97, createdAt: t(-2.04 * D) },
      { id: "m15", conversationId: "c4", direction: "OUTBOUND", sender: "SYSTEM", content: "Se registró la solicitud de no contacto (opt-out) y se bloquearon los mensajes proactivos. Conversación cerrada.", createdAt: t(-2.03 * D) },
      // c5 · Natalia · pregunta por medios de pago
      { id: "m16", conversationId: "c5", direction: "INBOUND", sender: "DEBTOR", content: "Buenas tardes, quiero pagar el canon el viernes como quedamos. ¿Por dónde puedo consignar?", createdAt: t(-5.2 * H) },
      { id: "m17", conversationId: "c5", direction: "OUTBOUND", sender: "AI", content: "¡Buenas tardes, Natalia! Los pagos se hacen directamente a las cuentas de Inmobiliaria Camino Real: BBVA, cuenta corriente 310-009876-4, o por PSE desde su portal. Nunca a cuentas de COBRAIA ni de terceros. Cuando hagas el pago, compártenos la referencia para dejarla registrada.", aiConfidence: 0.94, createdAt: t(-5 * H) },
      { id: "m18", conversationId: "c5", direction: "INBOUND", sender: "DEBTOR", content: "Listo, entonces el viernes hago el PSE y les mando el comprobante. ¿Eso basta?", createdAt: t(-1.2 * H) },
      // c6 · Carlos · pidió humano
      { id: "m19", conversationId: "c6", direction: "OUTBOUND", sender: "AI", content: "Hola, Carlos. Soy el asistente virtual de Distribuciones La 14. Estoy aquí para ayudarte a revisar tu obligación por $2.780.000 y encontrar una alternativa realista de pago, con respeto y sin presiones.", aiConfidence: 0.89, createdAt: t(-7 * H) },
      { id: "m20", conversationId: "c6", direction: "INBOUND", sender: "DEBTOR", content: "Con todo respeto, prefiero hablar con una persona. Esto es delicado para mí.", createdAt: t(-4.5 * H) },
      { id: "m21", conversationId: "c6", direction: "INBOUND", sender: "DEBTOR", content: "Quedo atento, gracias.", createdAt: t(-4.4 * H) },
      { id: "m22", conversationId: "c6", direction: "OUTBOUND", sender: "SYSTEM", content: "Se pausó la IA por solicitud de atención humana. Conversación asignada a Diana Cárdenas.", createdAt: t(-4.3 * H) },
      // c8 · Ricardo · entrante vía WhatsApp Business de la clínica (quiere pagar)
      { id: "m80", conversationId: "c8", direction: "INBOUND", sender: "DEBTOR", content: "Hola, quiero ponerme al día con el tratamiento de ortodoncia. ¿A qué cuenta puedo consignar?", createdAt: t(-0.3 * H) },
    ],

    payments: [
      { id: "pay1", organizationId: "o2", debtorId: "d9", obligationId: "ob10", amount: 850000, paymentDate: t(-2 * D), method: "PSE", reference: "TX-88412", reconciliation: "RECONCILED", commission: 153000, notes: "Reportado por Clínica Sonrisa y verificado en extracto." },
      { id: "pay2", organizationId: "o1", debtorId: "d1", obligationId: "ob2", amount: 320000, paymentDate: t(-1 * D), method: "TRANSFER", reference: "TX-90177", reconciliation: "PENDING", commission: 64000, notes: "Comprobante recibido por WhatsApp. Pendiente verificar en cuenta del colegio." },
      { id: "pay3", organizationId: "o4", debtorId: "d5", obligationId: "ob6", amount: 540000, paymentDate: t(-0.4 * D), method: "PSE", reference: "PSE-44102", reconciliation: "REPORTED", commission: 108000, notes: "Reportado por el cliente. Falta conciliación bancaria." },
      { id: "pay4", organizationId: "o1", debtorId: "d11", obligationId: "ob12", amount: 2400000, paymentDate: t(-6 * D), method: "TRANSFER", reference: "TX-85530", reconciliation: "RECONCILED", commission: 480000, notes: "Primer abono grande del acuerdo de pensiones." },
      { id: "pay5", organizationId: "o3", debtorId: "d13", obligationId: "ob14", amount: 4180000, paymentDate: t(-9 * D), method: "TRANSFER", reference: "TX-81204", reconciliation: "RECONCILED", commission: 919600, notes: "Abono principal del pedido #4310." },
      { id: "pay6", organizationId: "o1", debtorId: "d16", obligationId: "ob17", amount: 4550000, paymentDate: t(-12 * D), method: "TRANSFER", reference: "CH-1092", reconciliation: "RECONCILED", commission: 910000, notes: "Cheque de gerencia, efectivo a los 5 días." },
      { id: "pay7", organizationId: "o2", debtorId: "d6", obligationId: "ob7", amount: 600000, paymentDate: t(-4 * D), method: "CASH", reference: "—", reconciliation: "REJECTED", commission: 0, notes: "Referencia no coincide con extractos de la clínica. Devuelto para verificación." },
    ],

    templates: [
      {
        id: "tp1", name: "Primer contacto respetuoso", category: "INICIAL", channel: "WHATSAPP",
        content: "Hola {{nombre}}, te escribimos de parte de {{empresa}}.\n\nQueremos ayudarte a encontrar una alternativa para regularizar tu obligación por {{saldo}} COP, sin recargos adicionales durante esta conversación.\n\n¿Te gustaría revisar opciones de pago?",
        metaStatus: "APPROVED", allowedUse: "Solo dentro de ventana horaria · 1 contacto/día", version: 3, updatedAt: t(-15 * D),
      },
      {
        id: "tp2", name: "Recordatorio de promesa (48 h)", category: "RECORDATORIO", channel: "WHATSAPP",
        content: "Hola {{nombre}}, soy el asistente virtual de {{empresa}}.\n\nTe recordamos amablemente tu promesa de pago por {{saldo}} COP programada para {{fecha}}. Si necesitas reprogramarla, estamos aquí para ayudarte sin ningún costo adicional.",
        metaStatus: "APPROVED", allowedUse: "Máx. 1 recordatorio por promesa", version: 2, updatedAt: t(-9 * D),
      },
      {
        id: "tp3", name: "Presentación de opciones", category: "NEGOCIACION", channel: "WHATSAPP",
        content: "{{nombre}}, para tu saldo de {{saldo}} COP puedes elegir:\n\n• Pago total sin recargos\n• Hasta 6 cuotas sin intereses adicionales\n• Reprogramación de fechas según tu flujo\n\nLos pagos se realizan directamente a las cuentas de {{empresa}}. ¿Cuál opción te funciona mejor?",
        metaStatus: "APPROVED", allowedUse: "Solo tras consentimiento explícito", version: 4, updatedAt: t(-4 * D),
      },
      {
        id: "tp4", name: "Confirmación de promesa", category: "CONFIRMACION", channel: "WHATSAPP",
        content: "Gracias, {{nombre}}. Dejamos registrada tu promesa de pago por {{saldo}} COP para el {{fecha}}.\n\nCuando realices el pago a las cuentas de {{empresa}}, compártenos la referencia para registrarla. Si algo cambia, avísanos y la reprogramamos juntos.",
        metaStatus: "APPROVED", allowedUse: "Requiere registro previo de promesa", version: 1, updatedAt: t(-3 * D),
      },
      {
        id: "tp5", name: "Confirmación de opt-out", category: "LEGAL", channel: "WHATSAPP",
        content: "Entiendo, {{nombre}}. He registrado tu solicitud para no recibir más mensajes de parte de {{empresa}}.\n\nA partir de ahora no te contactaremos por este medio. Si deseas retomar la conversación, puedes escribirnos cuando lo prefieras.",
        metaStatus: "PENDING", allowedUse: "Respuesta obligatoria ante solicitud de no contacto", version: 1, updatedAt: t(-1 * D),
      },
    ],

    campaigns: [
      { id: "cp1", name: "Cartera educativa · mora 60–150 días", organizationId: "o1", segment: "Familias con pensiones vencidas", moraMin: 60, moraMax: 150, status: "RUNNING", scheduled: t(1 * D), targets: 6, contacted: 4, promised: 2, collected: 3070000, blocked: 1, lastRunAt: t(-3 * H) },
      { id: "cp2", name: "Recuperación salud · Q1", organizationId: "o2", segment: "Ortodoncia e implantes", moraMin: 30, moraMax: 180, status: "PAUSED", scheduled: t(3 * D), targets: 5, contacted: 3, promised: 1, collected: 850000, blocked: 2, lastRunAt: t(-2 * D) },
      { id: "cp3", name: "Piloto consumo masivo", organizationId: "o3", segment: "Tiendas de barrio", moraMin: 90, moraMax: 240, status: "DRAFT", scheduled: t(5 * D), targets: 4, contacted: 0, promised: 0, collected: 0, blocked: 0 },
    ],

    audit: [
      { id: "a1", at: t(-0.5 * H), user: "Sistema", action: "BLOQUEO_HORARIO", entity: "Campaña cp1", detail: "3 contactos fuera de ventana bloqueados automáticamente" },
      { id: "a2", at: t(-1.2 * H), user: "Diana Cárdenas", action: "ASIGNACION", entity: "Conversación c2", detail: "Conversación de Andrés Rojas tomada por agente" },
      { id: "a3", at: t(-2.1 * H), user: "IA", action: "ESCALAMIENTO", entity: "Conversación c3", detail: "Felipe Gómez: posible diferencia de saldo → escalado a J. P. Ruiz" },
      { id: "a4", at: t(-5 * H), user: "Valeria Ortiz", action: "ACTUALIZACION", entity: "Cliente o1", detail: "Actualizó cuenta bancaria de Colegio Nuevo Horizonte" },
      { id: "a5", at: t(-2.03 * D), user: "Sistema", action: "OPT_OUT", entity: "Deudor d6", detail: "Jorge Enrique Díaz solicitó no contacto · mensajes bloqueados" },
      { id: "a6", at: t(-2 * D), user: "Sistema", action: "CONCILIACION", entity: "Pago pay1", detail: "$850.000 conciliado con extracto de Clínica Sonrisa" },
      { id: "a7", at: t(-3 * D), user: "Juan Pablo Ruiz", action: "CREACION", entity: "Plantilla tp4", detail: "Nueva plantilla de confirmación de promesa v1" },
      { id: "a8", at: t(-4 * D), user: "Valeria Ortiz", action: "IMPORTACION", entity: "Cartera o3", detail: "118 registros importados · 4 duplicados omitidos" },
      { id: "a9", at: t(-6 * D), user: "Sistema", action: "ACCESO", entity: "Organización o2", detail: "Revisión de accesos: 0 accesos cruzados entre empresas" },
      { id: "a10", at: t(-8 * D), user: "Diana Cárdenas", action: "PROMESA", entity: "Promesa p5", detail: "Marcada como cumplida · evidencia TX-77231" },
    ],

    activity: [
      { id: "ev1", at: t(-1.5 * H), kind: "promise", text: "Camila Torres aceptó una promesa de pago por $750.000 en 3 cuotas" },
      { id: "ev2", at: t(-2 * D), kind: "payment", text: "Clínica Sonrisa reportó un pago de $850.000 · ya conciliado" },
      { id: "ev3", at: t(-3 * H), kind: "block", text: "Se bloquearon 3 contactos fuera de la ventana horaria" },
      { id: "ev4", at: t(-4.3 * H), kind: "escalation", text: "Carlos Gómez solicitó atención humana · asignado a Diana" },
      { id: "ev5", at: t(-6.4 * H), kind: "escalation", text: "Felipe Gómez escalado por posible diferencia de saldo" },
      { id: "ev6", at: t(-2.03 * D), kind: "optout", text: "Jorge Enrique Díaz solicitó no recibir más mensajes" },
      { id: "ev7", at: t(-5 * H), kind: "ai", text: "IA compartió medios de pago oficiales con Natalia Pérez" },
    ],

    automations: [
      {
        id: "auto1", name: "Alerta de promesa incumplida", trigger: "PROMISE_BROKEN", action: "NOTIFICAR",
        description: "Notifica al supervisor, agrega el caso a la cola de seguimiento y deja traza en auditoría.",
        enabled: true, runs: 3, lastRunAt: t(-1.4 * D),
      },
      {
        id: "auto2", name: "Recordatorio ético 48 h antes", trigger: "PROMISE_DUE_48H", action: "RECORDATORIO",
        description: "Encola un recordatorio por WhatsApp respetando la ventana horaria y el límite diario de contacto.",
        enabled: true, runs: 11, lastRunAt: t(-6 * H),
      },
      {
        id: "auto3", name: "Bloqueo inmediato por opt-out", trigger: "OPT_OUT", action: "BLOQUEO",
        description: "Suspende todos los mensajes hacia la persona, cierra sus conversaciones y audita el bloqueo.",
        enabled: true, runs: 2, lastRunAt: t(-2.03 * D),
      },
      {
        id: "auto4", name: "Cola humana con SLA", trigger: "ESCALATION", action: "ESCALAR",
        description: "Asigna la conversación a la cola de agentes y alerta si no hay respuesta humana en 4 horas.",
        enabled: true, runs: 5, lastRunAt: t(-2.1 * H),
      },
      {
        id: "auto5", name: "Pago sin validar > 72 h", trigger: "PAYMENT_PENDING_72H", action: "NOTIFICAR",
        description: "Recuerda al cliente empresarial validar el pago reportado y lo marca en el panel de conciliación.",
        enabled: true, runs: 1, lastRunAt: t(-3.2 * D),
      },
      {
        id: "auto6", name: "Cartera nueva de alto riesgo", trigger: "NEW_DEBTOR_90D", action: "AUDITORIA",
        description: "Obligaciones importadas con 90+ días de mora pasan primero por revisión humana antes de contactarse.",
        enabled: false, runs: 0,
      },
    ],

    runs: [
      { id: "run1", ruleId: "auto2", ruleName: "Recordatorio ético 48 h antes", at: t(-6 * H), detail: "2 promesas por vencer → recordatorios encolados dentro de ventana", result: "OK" },
      { id: "run2", ruleId: "auto4", ruleName: "Cola humana con SLA", at: t(-2.1 * H), detail: "Felipe Gómez escalado → asignado a cola con SLA de 4 h", result: "OK" },
      { id: "run3", ruleId: "auto3", ruleName: "Bloqueo inmediato por opt-out", at: t(-2.03 * D), detail: "Jorge Enrique Díaz → 2 conversaciones cerradas y bloqueadas", result: "OK" },
      { id: "run4", ruleId: "auto2", ruleName: "Recordatorio ético 48 h antes", at: t(-26 * H), detail: "1 recordatorio bloqueado por límite diario de contacto", result: "BLOQUEADO" },
      { id: "run5", ruleId: "auto1", ruleName: "Alerta de promesa incumplida", at: t(-1.4 * D), detail: "Andrés Rojas incumplió promesa de $250.000 → supervisor notificado", result: "OK" },
    ],

    integrations: [
      {
        id: "int-wa", name: "WhatsApp Cloud API", vendor: "Meta for Developers", purpose: "Envío y recepción de mensajes vía webhook verificado",
        status: "CONECTADO", lastTestAt: t(-2 * H), latencyMs: 212,
        fields: [
          { key: "phoneId", label: "Phone Number ID", value: "106540352347229" },
          { key: "verifyToken", label: "Verify token (webhook)", value: "CBR-verify-7f3a", secret: true },
          { key: "token", label: "Token de acceso permanente", value: "EAAG7xZA9kJ4BO4ZBwXtK2mQpL7hD", secret: true },
        ],
      },
      {
        id: "int-ai", name: "Motor de IA ética", vendor: "OpenAI", purpose: "Respuestas sugeridas con salida estructurada y escalamiento",
        status: "CONECTADO", lastTestAt: t(-4 * H), latencyMs: 640,
        fields: [
          { key: "apiKey", label: "API key", value: "sk-proj-cobraia-demo-9Kd2mXt", secret: true },
          { key: "model", label: "Modelo", value: "gpt-4o-mini" },
          { key: "temperature", label: "Temperatura", value: "0.2" },
        ],
      },
      {
        id: "int-smtp", name: "Correo transaccional", vendor: "SendGrid", purpose: "Resúmenes diarios, alertas de promesas y reportes programados",
        status: "PENDIENTE",
        fields: [
          { key: "host", label: "Servidor SMTP", value: "smtp.sendgrid.net:587" },
          { key: "apiKey", label: "API key", value: "SG.pendiente-de-configurar", secret: true },
        ],
      },
      {
        id: "int-pse", name: "Pasarela de pagos", vendor: "ACH Colombia · PSE", purpose: "Validación de referencias de pago reportadas por deudores",
        status: "PENDIENTE",
        fields: [
          { key: "merchant", label: "Código de comercio", value: "Por asignar" },
          { key: "apiKey", label: "Clave de integración", value: "pendiente", secret: true },
        ],
      },
      {
        id: "int-db", name: "Base de datos", vendor: "Supabase · PostgreSQL", purpose: "Persistencia con aislamiento por organización (RLS)",
        status: "CONECTADO", lastTestAt: t(-0.4 * H), latencyMs: 38,
        fields: [
          { key: "url", label: "URL del proyecto", value: "https://cobraia-demo.supabase.co" },
          { key: "anonKey", label: "Anon key", value: "eyJhbGciOiJIUzI1NiJ9.demo", secret: true },
        ],
      },
    ],

    checklist: [
      // ── Fase 1 · MVP demo (este build) ──
      { id: "ck01", phase: 1, area: "Funcional", title: "Modelo de datos multiempresa", detail: "Organizaciones, deudores, obligaciones, promesas, conversaciones, pagos y auditoría con separación por empresa.", done: true },
      { id: "ck02", phase: 1, area: "Funcional", title: "CRUD completo + importación CSV", detail: "Altas, ediciones y bajas con validación, previsualización, duplicados y resumen de importación.", done: true },
      { id: "ck03", phase: 1, area: "Funcional", title: "Inbox WhatsApp con IA ética", detail: "Respuestas sugeridas con confianza e intención, toma/devolución humana y acciones rápidas.", done: true },
      { id: "ck04", phase: 1, area: "Operativa", title: "Motor de cumplimiento en la interfaz", detail: "Ventana horaria, un contacto diario, opt-out y escalamientos verificados antes de cada envío.", done: true },
      { id: "ck05", phase: 1, area: "Funcional", title: "Informes en PDF, HTML, MD y CSV", detail: "Centro de informes con vista previa, gráficos embebidos y exportación multiformato.", done: true },
      { id: "ck06", phase: 1, area: "Operativa", title: "Automatizaciones basadas en eventos", detail: "Reglas por promesas, opt-out, escalamientos y pagos, con bitácora de ejecuciones.", done: true },
      { id: "ck07", phase: 1, area: "Técnica", title: "Respaldo y restauración de datos", detail: "Exportación JSON validada, autoguardado diario y restablecimiento de la demo.", done: true },
      { id: "ck08", phase: 1, area: "Técnica", title: "Diagnóstico de integridad y centro de errores", detail: "Chequeos referenciales, puntaje de salud y captura de errores con bitácora local.", done: true },
      { id: "ck09", phase: 1, area: "Seguridad", title: "Controles de acceso en la demo", detail: "Roles, bloqueo por intentos fallidos, 2FA simulada y cierre de sesión por inactividad.", done: true },
      // ── Fase 2 · Producción ──
      { id: "ck10", phase: 2, area: "Técnica", title: "Migrar a Next.js 15 + Server Actions", detail: "Reemplazar el store local por acciones de servidor con validación Zod en cada mutación.", done: false },
      { id: "ck11", phase: 2, area: "Técnica", title: "PostgreSQL en Supabase con Prisma", detail: "Esquema relacional del modelo de datos con migraciones versionadas y ambientes dev/stage/prod.", done: false },
      { id: "ck12", phase: 2, area: "Seguridad", title: "Row Level Security por organización", detail: "Políticas RLS que filtren toda consulta por organizationId desde la base, nunca desde el cliente.", done: false },
      { id: "ck13", phase: 2, area: "Seguridad", title: "Supabase Auth + JWT con roles", detail: "Autenticación real, sesión con expiración, claims de rol y revocación por dispositivo.", done: false },
      { id: "ck14", phase: 2, area: "Técnica", title: "Webhook de Meta verificado y firmado", detail: "Validación de hub.verify_token y firma X-Hub-Signature-256 antes de procesar mensajes.", done: false },
      { id: "ck15", phase: 2, area: "Funcional", title: "OpenAI con salida estructurada", detail: "JSON schema estricto, moderación de salida y registro de tokens/costos por organización.", done: false },
      { id: "ck16", phase: 2, area: "Operativa", title: "Jobs programados (Vercel Cron)", detail: "Recordatorios 48 h, promesas vencidas nocturnas y resumen diario por correo.", done: false },
      { id: "ck17", phase: 2, area: "Operativa", title: "Revisión jurídica de reglas", detail: "Abogado colombiano valida ventanas horarias, scripts y políticas de escalamiento por cliente.", done: false },
      { id: "ck18", phase: 2, area: "Seguridad", title: "Cumplimiento Ley 1581 de 2012", detail: "Registro de bases de datos ante la SIC, política de tratamiento y procedimientos ARCO.", done: false },
      { id: "ck19", phase: 2, area: "Seguridad", title: "DPA con cada cliente Pyme", detail: "Contrato de transmisión de datos y responsabilidades como procesador (Ley 1581, Decreto 1377).", done: false },
      { id: "ck20", phase: 2, area: "Técnica", title: "Observabilidad y alertas", detail: "Sentry para errores, healthchecks del webhook y alertas de cola de mensajes caídos.", done: false },
      { id: "ck21", phase: 2, area: "Seguridad", title: "Rate limiting y WAF", detail: "Límites por IP/organización en endpoints públicos y protección contra abuso del webhook.", done: false },
      { id: "ck22", phase: 2, area: "Funcional", title: "Validación de pagos con pasarela/PSE", detail: "Confirmación de referencias con ACH antes de marcar conciliado; nunca confiar solo en el texto.", done: false },
      // ── Fase 3 · Escala ──
      { id: "ck23", phase: 3, area: "Funcional", title: "Scoring ML de contactabilidad", detail: "Modelo que prioriza horario, canal y probabilidad de promesa cumplida por deudor.", done: false },
      { id: "ck24", phase: 3, area: "Funcional", title: "Canal de voz con consentimiento", detail: "Llamadas salientes solo con opt-in explícito, grabación cifrada y transcripción.", done: false },
      { id: "ck25", phase: 3, area: "Operativa", title: "Notificaciones judiciales electrónicas", detail: "Integración con servicios de notificación para procesos que lo requieran, con cadena de custodia.", done: false },
      { id: "ck26", phase: 3, area: "Técnica", title: "BI embebido (Metabase/Superset)", detail: "Tableros self-service por cliente con aislamiento de datos y caché programada.", done: false },
      { id: "ck27", phase: 3, area: "Seguridad", title: "Auditoría inmutable (WORM)", detail: "Bitácora de accesos y mutaciones con sellado de tiempo y retención legal configurable.", done: false },
      { id: "ck28", phase: 3, area: "Seguridad", title: "SSO / SAML para clientes empresa", detail: "Federación de identidad para clientes con directorio corporativo.", done: false },
      { id: "ck29", phase: 3, area: "Técnica", title: "DR multi-región y backups cifrados", detail: "Réplica de lectura en otra región, backups diarios cifrados con verificación de restauración.", done: false },
      { id: "ck30", phase: 3, area: "Operativa", title: "App móvil para agentes en campo", detail: "Cola de tareas offline-first con sincronización y verificación de cumplimiento local.", done: false },
      { id: "ck31", phase: 3, area: "Técnica", title: "Pruebas de carga y chaos", detail: "Escenarios de pico en webhook (10x) y caída de proveedor de IA con degradación elegante.", done: false },
      { id: "ck32", phase: 3, area: "Seguridad", title: "Pentest anual + programa de disclosure", detail: "Pruebas de intrusión externas y canal responsable de reporte de vulnerabilidades.", done: false },
    ],

    settings: {
      windows: { weekdayStart: 7, weekdayEnd: 19, satStart: 8, satEnd: 15, sundayBlocked: true, maxDailyContacts: 1 },
      whatsapp: { connected: true, number: "+57 310 555 0123", quality: "ALTA" },
      notifyPromises: true,
      notifyEscalations: true,
      dailySummary: false,
      security: { twoFA: false, idleMinutes: 30, maxLoginAttempts: 5 },
    },
  };
}

function fmt(d: Date) {
  return d.toLocaleDateString("es-CO", { day: "numeric", month: "long" });
}

export const WEEKLY_RECOVERY = [
  { label: "S-7", value: 720000 },
  { label: "S-6", value: 940000 },
  { label: "S-5", value: 1150000 },
  { label: "S-4", value: 890000 },
  { label: "S-3", value: 1620000 },
  { label: "S-2", value: 1480000 },
  { label: "S-1", value: 1980000 },
  { label: "Esta sem.", value: 2310000 },
];

export const DAILY_MESSAGES = [
  { label: "L", value: 46 }, { label: "M", value: 62 }, { label: "X", value: 55 },
  { label: "J", value: 71 }, { label: "V", value: 64 }, { label: "S", value: 28 },
  { label: "L", value: 58 }, { label: "M", value: 66 }, { label: "X", value: 49 },
  { label: "J", value: 74 }, { label: "V", value: 69 }, { label: "S", value: 31 },
  { label: "L", value: 61 }, { label: "M", value: 52 },
];

export const SAMPLE_CSV = `nombre,documento,telefono,email,referencia_obligacion,concepto,valor_original,saldo,fecha_vencimiento
Esteban Quintero,1.045.221.873,3001112233,estebanq@gmail.com,PEN-2024-190,Pensión escolar,720000,720000,2025-06-12
Rosa Elvira Pineda,39.114.507,3119876540,rosapineda@hotmail.com,ORT-1101,Ortodoncia,1500000,1500000,2025-05-30
Camilo Andrés Duarte,1.018.442.905,3207765409,caduarte@gmail.com,PED-4702,Pedido mayorista,890000,640000,2025-04-18
Mónica Ferrer de Rueda,52.331.908,telefono-invalido,moniferrer@gmail.com,ARR-2025-09,Arriendo,900000,900000,2025-07-01
Laura Martínez,1.023.456.789,3004128856,laura.martinez@gmail.com,PEN-2024-118,Pensión escolar,880000,880000,2025-03-10
Iván Darío Ospina,71.220.934,3145567789,,PED-4710,Pedido,450000,450000,fecha-mala`;
