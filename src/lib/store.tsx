import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import type { ReactNode } from "react";
import type {
  AppState, Role, Organization, Debtor, Obligation, PaymentPromise,
  Payment, Message, Template, Campaign, Settings, Reconciliation, PromiseStatus,
  Integration,
} from "./core";
import {
  uid, canContactDebtor, applyAutomation, runScheduledAutomations,
  getLock, recordLoginFail, clearLock,
} from "./core";
import { seedState } from "./data";

export interface Session {
  userId: string;
  name: string;
  email: string;
  role: Role;
  orgId?: string;
}

export const DEMO_USERS: (Session & { password: string })[] = [
  { userId: "u1", name: "Valeria Ortiz", email: "admin@cobraia.co", role: "ADMIN", password: "cobra123" },
  { userId: "u2", name: "Juan Pablo Ruiz", email: "supervisor@cobraia.co", role: "SUPERVISOR", password: "cobra123" },
  { userId: "u3", name: "Diana Cárdenas", email: "agente@cobraia.co", role: "AGENT", password: "cobra123" },
  { userId: "u4", name: "Álvaro Peña", email: "colegio@cobraia.co", role: "CLIENT", orgId: "o1", password: "cobra123" },
];

export interface Toast {
  id: string;
  msg: string;
  kind: "success" | "error" | "info";
}

const LS_STATE = "cobraia:state:v1";
const LS_SESSION = "cobraia:session:v1";

interface StoreValue {
  booting: boolean;
  now: Date;
  session: Session | null;
  data: AppState;
  toasts: Toast[];
  login: (email: string, password: string) => string | null;
  pendingTwoFA: boolean;
  demoCode: string | null;
  verifyCode: (code: string) => string | null;
  register: (name: string, email: string) => void;
  logout: () => void;
  toast: (msg: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: string) => void;
  mutate: (fn: (s: AppState) => AppState, log?: { action: string; entity: string; detail: string }) => void;
  upsertOrg: (o: Organization) => void;
  removeOrg: (id: string) => boolean;
  upsertDebtor: (d: Debtor) => void;
  removeDebtor: (id: string) => boolean;
  upsertObligation: (o: Obligation) => void;
  removeObligation: (id: string) => void;
  savePromise: (p: PaymentPromise) => void;
  setPromiseStatus: (id: string, status: PromiseStatus, extra?: Partial<PaymentPromise>) => void;
  savePayment: (p: Payment) => void;
  setReconciliation: (id: string, r: Reconciliation) => void;
  addMessage: (convId: string, m: Omit<Message, "id" | "createdAt" | "conversationId">) => void;
  takeOver: (convId: string) => void;
  returnToAI: (convId: string) => void;
  archiveConversation: (convId: string) => void;
  registerOptOut: (debtorId: string, convId?: string) => void;
  saveTemplate: (t: Template) => void;
  removeTemplate: (id: string) => void;
  saveCampaign: (c: Campaign) => void;
  runCampaign: (id: string) => { contacted: number; blocked: number; promised: number };
  updateSettings: (p: Partial<Settings> | { windows?: Settings["windows"] }) => void;
  resetDemo: () => void;
  toggleAutomation: (id: string) => void;
  simulateAutomation: (id: string) => void;
  runScheduledNow: () => number;
  saveIntegration: (i: Integration) => void;
  testIntegration: (id: string) => void;
  toggleChecklist: (id: string) => void;
  restoreState: (next: AppState) => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp fuera de AppProvider");
  return v;
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(LS_STATE);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed && Array.isArray(parsed.debtors) && parsed.settings) {
        const base = seedState();
        return {
          ...base,
          ...parsed,
          settings: {
            ...base.settings,
            ...parsed.settings,
            security: { ...base.settings.security, ...(parsed.settings.security ?? {}) },
          },
        } as AppState;
      }
    }
  } catch {
    /* ignore */
  }
  return seedState();
}

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(LS_SESSION);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [session, setSession] = useState<Session | null>(loadSession);
  const [booting, setBooting] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 850);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(iv);
  }, []);

  const [pendingSession, setPendingSession] = useState<Session | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      localStorage.setItem(LS_STATE, JSON.stringify(state));
      const today = new Date().toDateString();
      if (localStorage.getItem("cobraia:autosave:date") !== today) {
        localStorage.setItem("cobraia:autosave:state", JSON.stringify(state));
        localStorage.setItem("cobraia:autosave:date", today);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [state]);

  useEffect(() => {
    if (session) localStorage.setItem(LS_SESSION, JSON.stringify(session));
    else localStorage.removeItem(LS_SESSION);
  }, [session]);

  const toast = useCallback((msg: string, kind: Toast["kind"] = "success") => {
    const id = uid();
    setToasts((ts) => [...ts.slice(-3), { id, msg, kind }]);
    setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 4200);
  }, []);

  const dismissToast = (id: string) => setToasts((ts) => ts.filter((t) => t.id !== id));

  const actor = session?.name ?? "Sistema";

  const mutate: StoreValue["mutate"] = useCallback(
    (fn, log) => {
      setState((s) => {
        const next = fn(s);
        if (log) {
          next.audit = [
            { id: uid(), at: new Date().toISOString(), user: actor, action: log.action, entity: log.entity, detail: log.detail },
            ...next.audit,
          ];
        }
        return next;
      });
    },
    [actor]
  );

  // Datos con alcance por rol (Cliente Pyme solo ve su empresa)
  const data = useMemo<AppState>(() => {
    if (!session || session.role !== "CLIENT" || !session.orgId) return state;
    const oid = session.orgId;
    const conversations = state.conversations.filter((c) => c.organizationId === oid);
    const convIds = new Set(conversations.map((c) => c.id));
    const debtors = state.debtors.filter((d) => d.organizationId === oid);
    const debtorIds = new Set(debtors.map((d) => d.id));
    return {
      ...state,
      orgs: state.orgs.filter((o) => o.id === oid),
      debtors,
      obligations: state.obligations.filter((o) => o.organizationId === oid),
      promises: state.promises.filter((p) => debtorIds.has(p.debtorId)),
      conversations,
      messages: state.messages.filter((m) => convIds.has(m.conversationId)),
      payments: state.payments.filter((p) => p.organizationId === oid),
      campaigns: state.campaigns.filter((c) => c.organizationId === oid),
    };
  }, [state, session]);

  const login: StoreValue["login"] = (email, password) => {
    const max = state.settings.security?.maxLoginAttempts ?? 5;
    const lock = getLock();
    if (lock.until > Date.now()) {
      const secs = Math.ceil((lock.until - Date.now()) / 1000);
      return `Demasiados intentos fallidos. Cuenta bloqueada por ${secs} s.`;
    }
    const u = DEMO_USERS.find((d) => d.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || password !== u.password) {
      const res = recordLoginFail(max);
      if (res.locked) return "Demasiados intentos fallidos. Cuenta bloqueada por 60 s.";
      const left = max - res.fails;
      return `Credenciales incorrectas. ${left} intento${left === 1 ? "" : "s"} restante${left === 1 ? "" : "s"} antes del bloqueo.`;
    }
    clearLock();
    const { password: _pw, ...sess } = u;
    if (state.settings.security?.twoFA) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setPendingSession(sess);
      setDemoCode(code);
      return "2FA";
    }
    setSession(sess);
    toast(`Bienvenida de nuevo, ${sess.name.split(" ")[0]}`);
    return null;
  };

  const verifyCode: StoreValue["verifyCode"] = (code) => {
    if (!pendingSession) return "No hay una verificación en curso.";
    if (code.trim() !== demoCode) return "Código incorrecto. Revisa el código de la demo e inténtalo de nuevo.";
    setSession(pendingSession);
    setPendingSession(null);
    setDemoCode(null);
    toast(`Verificación completa. Bienvenida, ${pendingSession.name.split(" ")[0]}`);
    return null;
  };

  const register: StoreValue["register"] = (name, email) => {
    setSession({ userId: uid(), name, email, role: "ADMIN" });
    toast("Cuenta de prueba creada. ¡Bienvenida a COBRAIA!");
  };

  const logout = () => {
    setSession(null);
    toast("Sesión cerrada", "info");
  };

  const value: StoreValue = {
    booting,
    now,
    session,
    data,
    toasts,
    login,
    register,
    logout,
    toast,
    dismissToast,
    mutate,

    upsertOrg: (o) =>
      mutate(
        (s) => ({ ...s, orgs: s.orgs.some((x) => x.id === o.id) ? s.orgs.map((x) => (x.id === o.id ? o : x)) : [o, ...s.orgs] }),
        { action: "ACTUALIZACION", entity: `Cliente ${o.id}`, detail: `${o.name} guardado` }
      ),
    removeOrg: (id) => {
      if (state.debtors.some((d) => d.organizationId === id)) {
        toast("No se puede eliminar: el cliente tiene deudores asociados.", "error");
        return false;
      }
      mutate((s) => ({ ...s, orgs: s.orgs.filter((o) => o.id !== id) }), { action: "ELIMINACION", entity: `Cliente ${id}`, detail: "Cliente eliminado" });
      return true;
    },

    upsertDebtor: (d) =>
      mutate(
        (s) => ({ ...s, debtors: s.debtors.some((x) => x.id === d.id) ? s.debtors.map((x) => (x.id === d.id ? d : x)) : [d, ...s.debtors] }),
        { action: "ACTUALIZACION", entity: `Deudor ${d.id}`, detail: `${d.fullName} guardado` }
      ),
    removeDebtor: (id) => {
      mutate(
        (s) => ({
          ...s,
          debtors: s.debtors.filter((d) => d.id !== id),
          obligations: s.obligations.filter((o) => o.debtorId !== id),
          promises: s.promises.filter((p) => p.debtorId !== id),
          payments: s.payments.filter((p) => p.debtorId !== id),
        }),
        { action: "ELIMINACION", entity: `Deudor ${id}`, detail: "Deudor y registros asociados eliminados" }
      );
      return true;
    },

    upsertObligation: (o) =>
      mutate(
        (s) => ({
          ...s,
          obligations: s.obligations.some((x) => x.id === o.id) ? s.obligations.map((x) => (x.id === o.id ? o : x)) : [o, ...s.obligations],
        }),
        { action: "ACTUALIZACION", entity: `Obligación ${o.reference}`, detail: `${o.concept} · ${o.debtorId}` }
      ),
    removeObligation: (id) =>
      mutate((s) => ({ ...s, obligations: s.obligations.filter((o) => o.id !== id) }), {
        action: "ELIMINACION",
        entity: `Obligación ${id}`,
        detail: "Obligación eliminada",
      }),

    savePromise: (p) =>
      mutate(
        (s) => ({
          ...s,
          promises: s.promises.some((x) => x.id === p.id) ? s.promises.map((x) => (x.id === p.id ? p : x)) : [p, ...s.promises],
          debtors: s.debtors.map((d) => (d.id === p.debtorId && d.status !== "PAID" ? { ...d, status: "PROMISE" as const } : d)),
        }),
        { action: "PROMESA", entity: `Promesa ${p.id}`, detail: `Registrada por $${p.amount}` }
      ),
    setPromiseStatus: (id, status, extra) =>
      mutate(
        (s) => {
          let next: AppState = { ...s, promises: s.promises.map((p) => (p.id === id ? { ...p, status, ...extra } : p)) };
          if (status === "BROKEN") {
            const pr = s.promises.find((x) => x.id === id);
            const d = pr ? s.debtors.find((x) => x.id === pr.debtorId) : undefined;
            next = applyAutomation(next, {
              trigger: "PROMISE_BROKEN",
              detail: `Promesa ${id}${d ? ` de ${d.fullName}` : ""} incumplida → supervisor notificado`,
            });
          }
          return next;
        },
        { action: "PROMESA", entity: `Promesa ${id}`, detail: `Estado → ${status}` }
      ),

    savePayment: (p) =>
      mutate(
        (s) => ({ ...s, payments: [p, ...s.payments] }),
        { action: "PAGO", entity: `Pago ${p.id}`, detail: `Registrado por $${p.amount}` }
      ),
    setReconciliation: (id, r) =>
      mutate((s) => ({ ...s, payments: s.payments.map((p) => (p.id === id ? { ...p, reconciliation: r } : p)) }), {
        action: "CONCILIACION",
        entity: `Pago ${id}`,
        detail: `Estado → ${r}`,
      }),

    addMessage: (convId, m) =>
      mutate((s) => ({
        ...s,
        messages: [...s.messages, { ...m, id: uid(), conversationId: convId, createdAt: new Date().toISOString() }],
        conversations: s.conversations.map((c) =>
          c.id === convId
            ? { ...c, unread: m.direction === "INBOUND" && m.sender === "DEBTOR" ? c.unread + 1 : c.unread }
            : c
        ),
        debtors: s.debtors.map((d) => {
          const conv = s.conversations.find((c) => c.id === convId);
          if (!conv || conv.debtorId !== d.id) return d;
          if (m.direction === "OUTBOUND" && m.sender !== "SYSTEM")
            return { ...d, lastContactAt: new Date().toISOString(), status: d.status === "UNCONTACTED" ? ("CONTACTED" as const) : d.status };
          if (m.direction === "INBOUND") return { ...d, status: d.status === "UNCONTACTED" || d.status === "CONTACTED" ? ("TALKING" as const) : d.status };
          return d;
        }),
      })),

    takeOver: (convId) =>
      mutate(
        (s) => {
          const d = s.debtors.find((x) => x.id === s.conversations.find((c) => c.id === convId)?.debtorId);
          const next: AppState = {
            ...s,
            conversations: s.conversations.map((c) =>
              c.id === convId ? { ...c, aiEnabled: false, status: "WAITING_HUMAN" as const, humanAssigned: actor } : c
            ),
          };
          return applyAutomation(next, {
            trigger: "ESCALATION",
            detail: `Conversación ${convId}${d ? ` (${d.fullName})` : ""} tomada por ${actor} → cola humana con SLA`,
          });
        },
        { action: "ASIGNACION", entity: `Conversación ${convId}`, detail: `Tomada por ${actor}` }
      ),
    returnToAI: (convId) =>
      mutate(
        (s) => ({
          ...s,
          conversations: s.conversations.map((c) =>
            c.id === convId ? { ...c, aiEnabled: true, status: "ACTIVE" as const, humanAssigned: undefined } : c
          ),
        }),
        { action: "ASIGNACION", entity: `Conversación ${convId}`, detail: "Devuelta a la IA" }
      ),
    archiveConversation: (convId) =>
      mutate((s) => ({
        ...s,
        conversations: s.conversations.map((c) => (c.id === convId ? { ...c, status: "CLOSED" as const } : c)),
      })),

    registerOptOut: (debtorId, convId) =>
      mutate(
        (s) => {
          const d = s.debtors.find((x) => x.id === debtorId);
          const next: AppState = {
            ...s,
            debtors: s.debtors.map((x) => (x.id === debtorId ? { ...x, optOut: true, status: "OPT_OUT" as const } : x)),
            conversations: convId
              ? s.conversations.map((c) => (c.id === convId ? { ...c, status: "CLOSED" as const, aiEnabled: false } : c))
              : s.conversations,
            activity: [
              { id: uid(), at: new Date().toISOString(), kind: "optout" as const, text: "Se registró una solicitud de no contacto y se bloquearon los mensajes" },
              ...s.activity,
            ],
          };
          return applyAutomation(next, {
            trigger: "OPT_OUT",
            detail: `${d?.fullName ?? debtorId} solicitó no contacto → gestión bloqueada y auditada`,
          });
        },
        { action: "OPT_OUT", entity: `Deudor ${debtorId}`, detail: "Solicitud de no contacto registrada · bloqueado" }
      ),

    saveTemplate: (t) =>
      mutate(
        (s) => ({
          ...s,
          templates: s.templates.some((x) => x.id === t.id) ? s.templates.map((x) => (x.id === t.id ? t : x)) : [t, ...s.templates],
        }),
        { action: "ACTUALIZACION", entity: `Plantilla ${t.id}`, detail: `${t.name} v${t.version}` }
      ),
    removeTemplate: (id) =>
      mutate((s) => ({ ...s, templates: s.templates.filter((t) => t.id !== id) }), {
        action: "ELIMINACION",
        entity: `Plantilla ${id}`,
        detail: "Plantilla eliminada",
      }),

    saveCampaign: (c) =>
      mutate(
        (s) => ({
          ...s,
          campaigns: s.campaigns.some((x) => x.id === c.id) ? s.campaigns.map((x) => (x.id === c.id ? c : x)) : [c, ...s.campaigns],
        }),
        { action: "CAMPAÑA", entity: `Campaña ${c.id}`, detail: c.name }
      ),
    runCampaign: (id) => {
      const camp = state.campaigns.find((c) => c.id === id);
      let contacted = 0;
      let blocked = 0;
      if (camp) {
        const targets = state.debtors.filter((d) => d.organizationId === camp.organizationId && !d.optOut);
        targets.forEach((d) => {
          const check = canContactDebtor(d, 0, state.settings.windows, new Date());
          if (check.allowed) contacted++;
          else blocked++;
        });
      }
      const promised = Math.max(0, Math.floor(contacted / 3));
      mutate(
        (s) => ({
          ...s,
          campaigns: s.campaigns.map((c) =>
            c.id === id
              ? {
                  ...c,
                  status: "RUNNING" as const,
                  contacted: c.contacted + contacted,
                  blocked: c.blocked + blocked,
                  promised: c.promised + promised,
                  lastRunAt: new Date().toISOString(),
                }
              : c
          ),
          activity: [
            { id: uid(), at: new Date().toISOString(), kind: "ai" as const, text: `Campaña ejecutó un lote: ${contacted} contactados · ${blocked} bloqueados por cumplimiento` },
            ...s.activity,
          ],
        }),
        { action: "CAMPAÑA", entity: `Campaña ${id}`, detail: `Lote: ${contacted} enviados · ${blocked} bloqueados` }
      );
      return { contacted, blocked, promised };
    },

    updateSettings: (p) =>
      mutate((s) => ({ ...s, settings: { ...s.settings, ...p } as Settings }), {
        action: "CONFIGURACION",
        entity: "Ajustes",
        detail: "Configuración actualizada",
      }),

    resetDemo: () => {
      localStorage.removeItem(LS_STATE);
      setState(seedState());
      toast("Datos demo restablecidos", "info");
    },

    toggleAutomation: (id) =>
      mutate(
        (s) => ({
          ...s,
          automations: s.automations.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
        }),
        {
          action: "AUTOMATIZACION",
          entity: `Regla ${id}`,
          detail: `${state.automations.find((a) => a.id === id)?.name ?? id} ${state.automations.find((a) => a.id === id)?.enabled ? "pausada" : "activada"}`,
        }
      ),

    simulateAutomation: (id) => {
      const rule = state.automations.find((a) => a.id === id);
      if (!rule) return;
      mutate(
        (s) => ({
          ...s,
          automations: s.automations.map((a) => (a.id === id ? { ...a, runs: a.runs + 1, lastRunAt: new Date().toISOString() } : a)),
          runs: [
            { id: uid(), ruleId: id, ruleName: rule.name, at: new Date().toISOString(), detail: "Ejecución simulada desde el panel (entorno demo)", result: "SIMULADO" as const },
            ...s.runs,
          ].slice(0, 80),
        }),
        { action: "AUTOMATIZACION", entity: rule.name, detail: "Simulación de ejecución" }
      );
      toast(`Simulación ejecutada: ${rule.name}`, "info");
    },

    runScheduledNow: () => {
      let hits = 0;
      setState((s) => {
        const res = runScheduledAutomations(s);
        hits = res.hits;
        return res.state;
      });
      if (hits) mutate((s) => s, { action: "AUTOMATIZACION", entity: "Programador", detail: "Barrido manual de reglas programadas" });
      return hits;
    },

    saveIntegration: (i) =>
      mutate(
        (s) => ({ ...s, integrations: s.integrations.map((x) => (x.id === i.id ? i : x)) }),
        { action: "CONFIGURACION", entity: `Integración ${i.name}`, detail: "Parámetros actualizados" }
      ),

    testIntegration: (id) => {
      const integ = state.integrations.find((x) => x.id === id);
      if (!integ) return;
      setTimeout(() => {
        mutate(
          (s) => ({
            ...s,
            integrations: s.integrations.map((x) =>
              x.id === id
                ? { ...x, status: "CONECTADO" as const, lastTestAt: new Date().toISOString(), latencyMs: 30 + Math.floor(Math.random() * 420) }
                : x
            ),
          }),
          { action: "INTEGRACION", entity: integ.name, detail: "Prueba de conexión exitosa (simulada)" }
        );
        toast(`${integ.name}: conexión verificada`, "success");
      }, 900);
    },

    toggleChecklist: (id) =>
      mutate((s) => ({
        ...s,
        checklist: s.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
      })),

    restoreState: (next) => {
      setState(next);
      toast("Respaldo restaurado correctamente");
    },

    pendingTwoFA: pendingSession !== null,
    demoCode,
    verifyCode,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
