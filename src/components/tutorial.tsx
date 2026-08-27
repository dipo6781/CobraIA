// ─── COBRAIA · Tutorial interactivo (product tour con spotlight) ───
import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState,
} from "react";
import { createPortal } from "react-dom";
import confetti from "canvas-confetti";
import { X, ChevronLeft, ChevronRight, GraduationCap, MousePointerClick, Sparkles } from "lucide-react";
import { useApp } from "../lib/store";

export interface TourStep {
  id: string;
  route?: string;
  target?: string;
  interactive?: string;
  waitForGone?: string;
  placement: "top" | "bottom" | "left" | "right" | "center";
  title: string;
  body: string;
  cta?: string;
}

export const COBRAIA_TOUR: TourStep[] = [
  {
    id: "bienvenida",
    route: "/",
    placement: "center",
    title: "Bienvenido a COBRAIA",
    body: "Recuperas cartera vencida con IA y WhatsApp, sin acoso: cada contacto respeta la ventana horaria, el límite diario y el opt-out — y todo queda trazado.\nEste recorrido dura ~2 minutos y puedes saltarlo cuando quieras.",
    cta: "Comenzar recorrido",
  },
  {
    id: "kpis",
    route: "/",
    target: '[data-tour="kpis"]',
    placement: "bottom",
    title: "Tu cartera, de un vistazo",
    body: "Cartera asignada, recuperado del mes, tasa de recuperación y promesas activas, calculados en vivo sobre tus datos. Las mini-gráficas muestran la tendencia de la última semana.",
  },
  {
    id: "semaforo",
    target: '[data-tour="compliance-strip"]',
    placement: "bottom",
    title: "El semáforo ético",
    body: "Esta franja te dice si la ventana horaria está abierta, si ya se usó el contacto proactivo de hoy y cuántas personas pidieron no ser contactadas. Si algo no cumple, la plataforma bloquea el envío automáticamente.",
  },
  {
    id: "actividad",
    target: '[data-tour="dash-activity"]',
    placement: "left",
    title: "Actividad y alertas",
    body: "Promesas aceptadas, pagos reportados, bloqueos y escalamientos quedan trazados aquí. Las alertas te avisan de promesas por vencer y conversaciones que requieren revisión humana.",
  },
  {
    id: "nav-deudores",
    target: '[data-tour="sidebar"]',
    interactive: '[data-tour="nav-deudores"]',
    placement: "right",
    title: "Navega tú mismo",
    body: "Doce módulos organizan todo el ciclo: cartera, recuperación, crecimiento, análisis y gobierno. Tu rol define qué módulos ves.",
  },
  {
    id: "tabla-deudores",
    route: "/deudores",
    target: '[data-tour="debtors-table"]',
    placement: "top",
    title: "La cartera de deudores",
    body: "Cada fila muestra saldo, días de mora, riesgo y estado de gestión. Cambia el estado desde la propia tabla: el cambio es optimista y queda en la auditoría. Abre una fila para ver obligaciones, promesas y el próximo contacto permitido.",
  },
  {
    id: "btn-importar",
    target: '[data-tour="btn-import"]',
    interactive: '[data-tour="btn-import"]',
    placement: "bottom",
    title: "Importa cartera en segundos",
    body: "Sube un CSV con nombre, documento, teléfono y saldos. COBRAIA valida los campos, detecta duplicados y te muestra un resumen antes de importar.",
  },
  {
    id: "modal-importar",
    target: '[data-tour="import-modal"]',
    waitForGone: '[data-tour="import-modal"]',
    placement: "right",
    title: "Flujo de importación",
    body: "1 · Sube el archivo → 2 · Previsualiza → 3 · Revisa errores y duplicados → 4 · Confirma.\nCada importación queda auditada. Cierra la ventana (×) para continuar.",
    cta: "Saltar paso",
  },
  {
    id: "nav-conversaciones",
    target: '[data-tour="sidebar"]',
    interactive: '[data-tour="nav-conversaciones"]',
    placement: "right",
    title: "El corazón de COBRAIA",
    body: "El inbox reúne todas las conversaciones de WhatsApp: quién responde (IA o humano), mensajes sin leer y casos escalados.",
  },
  {
    id: "bandeja",
    route: "/conversaciones",
    target: '[data-tour="conv-list"]',
    placement: "right",
    title: "Bandeja inteligente",
    body: "Filtra por estado y prioriza los casos que esperan agente. Cada fila muestra el último mensaje y si la IA sigue activa en esa conversación.",
  },
  {
    id: "sugerir-ia",
    target: '[data-tour="btn-suggest"]',
    interactive: '[data-tour="btn-suggest"]',
    placement: "top",
    title: "Respuestas sugeridas por la IA",
    body: "Cuando un deudor escribe, la IA redacta una respuesta siguiendo las reglas éticas: se identifica como asistente virtual, no amenaza, no revela la deuda a terceros y dirige los pagos a la empresa acreedora.",
  },
  {
    id: "confianza",
    target: '[data-tour="ai-suggest"]',
    placement: "top",
    title: "Confianza e intención",
    body: "Cada sugerencia muestra su nivel de confianza y la intención detectada: pago, negociación, reclamo, opt-out… Si detecta vulnerabilidad o una disputa de saldo, recomienda escalar. Envíala, edítala o descártala: la decisión siempre es humana.",
  },
  {
    id: "acciones",
    target: '[data-tour="quick-actions"]',
    placement: "top",
    title: "Acciones en un clic",
    body: "Proponer acuerdo, marcar pago, registrar promesa, escalar a humano o registrar un opt-out. Cada acción actualiza el estado del deudor y queda auditada.",
  },
  {
    id: "nav-cumplimiento",
    target: '[data-tour="sidebar"]',
    interactive: '[data-tour="nav-cumplimiento"]',
    placement: "right",
    title: "Cumplimiento por diseño",
    body: "Las reglas éticas no son un aviso en letra pequeña: son código que bloquea envíos fuera de horario, contactos repetidos o mensajes a personas con opt-out.",
  },
  {
    id: "simulador",
    route: "/cumplimiento",
    target: '[data-tour="simulator"]',
    placement: "left",
    title: "Pruébalo tú mismo",
    body: "Elige una persona — por ejemplo, una con opt-out — y ejecuta la verificación: verás exactamente por qué un contacto se permite o se bloquea. La misma regla corre en la interfaz y en el servidor, justo antes de enviar a Meta.",
  },
  {
    id: "nav-reportes",
    target: '[data-tour="sidebar"]',
    interactive: '[data-tour="nav-reportes"]',
    placement: "right",
    title: "Historia completa",
    body: "Todo lo gestionado se convierte en métricas auditables para tu comité, tus clientes Pyme o tu asesoría jurídica.",
  },
  {
    id: "reportes",
    route: "/reportes",
    target: '[data-tour="reports-grid"]',
    placement: "bottom",
    title: "Reportes que rinden cuentas",
    body: "Recaudo por cliente, recuperación por rango de mora, promesas cumplidas, tasa de respuesta y contactos bloqueados fuera de horario. Exporta cualquier vista a CSV con un clic.",
  },
  {
    id: "fin",
    placement: "center",
    title: "Listo para recuperar con respeto",
    body: "Completaste el recorrido. Recuerda lo que hace diferente a COBRAIA: automatización con control humano, trazabilidad completa y respeto por cada persona.\nPuedes repetir esta guía cuando quieras desde el birrete de la barra superior.",
    cta: "Explorar por mi cuenta",
  },
];

const LS_KEY = "cobraia:tour:v1";
const clamp = (n: number, a: number, b: number) => Math.min(Math.max(n, a), Math.max(a, b));

interface TourCtx {
  active: boolean;
  start: (steps?: TourStep[]) => void;
  end: (completed?: boolean) => void;
}

const Ctx = createContext<TourCtx | null>(null);

export function useTour(): TourCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTour debe usarse dentro de <TutorialProvider>");
  return ctx;
}

interface Rect { x: number; y: number; w: number; h: number }

export function TutorialProvider({ children }: { children: React.ReactNode }) {
  const { session } = useApp();
  const [run, setRun] = useState<{ steps: TourStep[]; index: number } | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [pos, setPos] = useState({ top: 40, left: 40 });
  const [cardH, setCardH] = useState(250);
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<() => void>(() => {});

  const active = !!run;
  const step = run ? run.steps[run.index] : null;
  const total = run ? run.steps.length : 0;
  const index = run ? run.index : 0;

  const end = useCallback((completed = false) => {
    setRun(null);
    setRect(null);
    try { localStorage.setItem(LS_KEY, "done"); } catch { /* noop */ }
    if (completed) {
      const colors = ["#123B63", "#2F80B7", "#22A06B", "#D99B22", "#9fd4ff"];
      confetti({ particleCount: 110, spread: 80, origin: { y: 0.65 }, colors, zIndex: 200 });
      setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors, zIndex: 200 }), 200);
      setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors, zIndex: 200 }), 340);
    }
  }, []);

  const start = useCallback((steps?: TourStep[]) => {
    setRect(null);
    setRun({ steps: steps ?? COBRAIA_TOUR, index: 0 });
  }, []);

  const next = useCallback(() => {
    setRun((r) => {
      if (!r) return r;
      if (r.index + 1 >= r.steps.length) {
        setTimeout(() => end(true), 30);
        return r;
      }
      return { ...r, index: r.index + 1 };
    });
  }, [end]);

  const prev = useCallback(() => {
    setRun((r) => (r ? { ...r, index: Math.max(0, r.index - 1) } : r));
  }, []);

  useEffect(() => { nextRef.current = next; });

  // Auto-arranque en el primer inicio de sesión
  useEffect(() => {
    if (!session) { setRun(null); return; }
    let done = false;
    try { done = localStorage.getItem(LS_KEY) === "done"; } catch { /* noop */ }
    if (done) return;
    const t = setTimeout(() => setRun({ steps: COBRAIA_TOUR, index: 0 }), 1600);
    return () => clearTimeout(t);
  }, [session]);

  const measure = useCallback(() => {
    setRun((r) => {
      if (!r) return r;
      const s = r.steps[r.index];
      if (s.target) {
        const el = document.querySelector(s.target);
        if (el) {
          const b = el.getBoundingClientRect();
          setRect((p) =>
            p && Math.abs(p.x - b.x) < 1.5 && Math.abs(p.y - b.y) < 1.5 &&
            Math.abs(p.w - b.width) < 1.5 && Math.abs(p.h - b.height) < 1.5
              ? p
              : { x: b.x, y: b.y, w: b.width, h: b.height }
          );
        }
      }
      return r;
    });
  }, []);

  // Activación de paso: navegación + búsqueda del objetivo
  useEffect(() => {
    if (!run) { setRect(null); return; }
    const s = run.steps[run.index];
    if (s.route) {
      const current = window.location.hash.replace(/^#/, "") || "/";
      if (current !== s.route) window.location.hash = s.route;
    }
    if (!s.target) { setRect(null); return; }
    let tries = 0;
    let cancelled = false;
    const find = () => {
      if (cancelled) return;
      const el = document.querySelector(s.target!);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => { if (!cancelled) measure(); }, 400);
      } else if (tries++ < 26) {
        setTimeout(find, 140);
      } else {
        nextRef.current(); // objetivo no disponible (rol o pantalla): saltar paso
      }
    };
    find();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.index]);

  // Re-medición continua (scroll, resize, cambios de layout)
  useEffect(() => {
    if (!run) return;
    const iv = setInterval(measure, 300);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearInterval(iv);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [run?.index, measure]); // eslint-disable-line react-hooks/exhaustive-deps

  // Paso interactivo: avanzar cuando el usuario hace clic en el elemento real
  useEffect(() => {
    if (!run) return;
    const s = run.steps[run.index];
    if (!s.interactive) return;
    const h = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && el.closest(s.interactive!)) setTimeout(() => nextRef.current(), 90);
    };
    document.addEventListener("click", h, true);
    return () => document.removeEventListener("click", h, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.index]);

  // Paso "hasta que desaparezca": p. ej. cerrar el modal de importación
  useEffect(() => {
    if (!run) return;
    const s = run.steps[run.index];
    if (!s.waitForGone) return;
    let seen = !!document.querySelector(s.waitForGone);
    const iv = setInterval(() => {
      const exists = !!document.querySelector(s.waitForGone!);
      if (exists) seen = true;
      if (seen && !exists) { clearInterval(iv); nextRef.current(); }
    }, 400);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.index]);

  // Teclado: Esc sale, flechas navegan
  useEffect(() => {
    if (!run) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") end(false);
      if (e.key === "ArrowRight" && !run.steps[run.index].interactive) next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [run, end, next, prev]);

  // Medir la tarjeta y calcular posición
  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [run?.index, rect]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const W = Math.min(352, vw - 24);
    const placement = step?.placement ?? "center";
    let top = Math.max(20, (vh - cardH) / 2);
    let left = (vw - W) / 2;
    if (rect && placement !== "center") {
      const pad = 16;
      if (placement === "bottom") {
        top = rect.y + rect.h + pad;
        if (top + cardH > vh - 12) top = Math.max(12, rect.y - cardH - pad);
      } else if (placement === "top") {
        top = rect.y - cardH - pad;
        if (top < 12) top = Math.min(vh - cardH - 12, rect.y + rect.h + pad);
      } else if (placement === "right") {
        left = rect.x + rect.w + pad;
        if (left + W > vw - 12) left = Math.max(12, rect.x - W - pad);
        top = clamp(rect.y + rect.h / 2 - cardH / 2, 12, Math.max(12, vh - cardH - 12));
      } else {
        left = rect.x - W - pad;
        if (left < 12) left = Math.min(vw - W - 12, rect.x + rect.w + pad);
        top = clamp(rect.y + rect.h / 2 - cardH / 2, 12, Math.max(12, vh - cardH - 12));
      }
      left = clamp(left, 12, Math.max(12, vw - W - 12));
      top = clamp(top, 12, Math.max(12, vh - cardH - 12));
    }
    setPos({ top, left });
  }, [rect, run?.index, cardH, step]);

  const PAD = 9;
  const shade = (s: React.CSSProperties, key: string) => (
    <div key={key} aria-hidden className="tour-shade fixed z-[94]" style={s} />
  );

  return (
    <Ctx.Provider value={{ active, start, end }}>
      {children}
      {run && step &&
        createPortal(
          <div className="tour-root">
            {/* Sombras perimetrales: todo bloqueado salvo el objetivo */}
            {rect ? (
              <>
                {shade({ top: 0, left: 0, right: 0, height: Math.max(0, rect.y - PAD) }, "t")}
                {shade({ top: rect.y + rect.h + PAD, left: 0, right: 0, bottom: 0 }, "b")}
                {shade({ top: Math.max(0, rect.y - PAD), left: 0, width: Math.max(0, rect.x - PAD), height: rect.h + PAD * 2 }, "l")}
                {shade({ top: Math.max(0, rect.y - PAD), left: rect.x + rect.w + PAD, right: 0, height: rect.h + PAD * 2 }, "r")}
                <div
                  aria-hidden
                  className="tour-ring fixed z-[95] pointer-events-none rounded-[16px]"
                  style={{ top: rect.y - PAD, left: rect.x - PAD, width: rect.w + PAD * 2, height: rect.h + PAD * 2 }}
                />
              </>
            ) : (
              shade({ inset: 0 }, "full")
            )}

            {/* Tarjeta del paso */}
            <div
              ref={cardRef}
              role="dialog"
              aria-label={`Paso ${index + 1} de ${total}: ${step.title}`}
              className="tour-card fixed z-[97] card !rounded-[18px] shadow-[0_24px_60px_-18px_rgba(8,30,51,0.55)] overflow-hidden"
              style={{ top: pos.top, left: pos.left, width: "min(352px, calc(100vw - 24px))" }}
            >
              <div className="flex items-center gap-2 px-4 pt-3.5">
                <span className="h-6 w-6 rounded-[8px] bg-navy flex items-center justify-center">
                  <GraduationCap size={13} className="text-white" />
                </span>
                <span className="text-[10px] font-extrabold tracking-[0.14em] text-faint uppercase">Guía interactiva</span>
                <span className="ml-auto text-[10.5px] font-extrabold text-faint">
                  {index + 1} / {total}
                </span>
                <button
                  onClick={() => end(false)}
                  className="p-1 rounded-md text-faint hover:text-navy hover:bg-mist transition cursor-pointer"
                  title="Salir del recorrido"
                  aria-label="Salir del recorrido"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="h-[3px] bg-mist mt-3">
                <div
                  className="h-full bg-ethic rounded-r-full transition-all duration-500"
                  style={{ width: `${((index + 1) / total) * 100}%` }}
                />
              </div>
              <div className="px-4 pt-3.5">
                <h3 className="font-display font-extrabold text-[16px] leading-tight text-navy flex items-start gap-2">
                  {index === 0 && <Sparkles size={16} className="text-ethic mt-0.5 shrink-0" />}
                  {step.title}
                </h3>
                <p className="text-[12.5px] font-medium text-body leading-relaxed mt-1.5 whitespace-pre-line">{step.body}</p>
                {step.interactive && (
                  <div className="mt-3 flex items-center gap-2 rounded-[10px] bg-ethic-soft/70 border border-ethic/25 px-3 py-2">
                    <MousePointerClick size={14} className="text-ethic tour-nudge shrink-0" />
                    <span className="text-[11.5px] font-extrabold text-[#177a50]">Haz clic en el elemento resaltado para continuar</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 px-4 py-3.5">
                {index > 0 && (
                  <button onClick={prev} className="btn-ghost btn-sm">
                    <ChevronLeft size={14} /> Atrás
                  </button>
                )}
                <span className="flex-1" />
                {step.interactive ? (
                  <button onClick={next} className="btn-outline btn-sm">Saltar paso</button>
                ) : (
                  <button
                    onClick={next}
                    className={`btn-sm ${index === 0 || index === total - 1 ? "btn-primary" : "btn-primary"}`}
                  >
                    {step.cta ?? (index === total - 1 ? "Finalizar" : "Siguiente")}
                    <ChevronRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </Ctx.Provider>
  );
}
