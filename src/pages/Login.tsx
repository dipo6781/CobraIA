import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Clock3, Ban, Bot, CheckCheck, ArrowRight, Sparkles } from "lucide-react";
import { useApp, DEMO_USERS } from "../lib/store";
import { ROLE_LABEL, fmtTime, iso } from "../lib/core";
import { Spin, ToastHost, Badge } from "../components/ui";

const SCRIPT: { from: "ai" | "debtor" | "sys"; text: string }[] = [
  { from: "ai", text: "Hola, Laura. Soy el asistente virtual de Colegio Nuevo Horizonte, autorizado para ayudarte. ¿Podemos revisar juntos tu saldo pendiente?" },
  { from: "debtor", text: "Hola… sí, quiero ponerme al día, pero este mes se me complicó." },
  { from: "ai", text: "Te entiendo. Puedes diferir el saldo hasta en 6 cuotas, sin recargos durante esta conversación. Los pagos van directo a las cuentas del colegio, nunca a terceros." },
  { from: "sys", text: "Ventana horaria verificada · 1er contacto del día" },
  { from: "debtor", text: "¿Y si prometo $320.000 para el viernes?" },
  { from: "ai", text: "Listo, dejo registrada tu promesa de pago por $320.000 para el viernes. Cuando pagues, compártenos la referencia. Si algo cambia, la reprogramamos juntos." },
];

function DemoChat() {
  const [visible, setVisible] = useState(0);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      while (!cancelled) {
        for (let i = 1; i <= SCRIPT.length; i++) {
          if (cancelled) return;
          if (SCRIPT[i - 1].from !== "sys") {
            setTyping(true);
            await new Promise((r) => setTimeout(r, 950));
            if (cancelled) return;
            setTyping(false);
          }
          setVisible(i);
          await new Promise((r) => setTimeout(r, SCRIPT[i - 1].from === "sys" ? 700 : 1350));
        }
        await new Promise((r) => setTimeout(r, 3200));
        if (!cancelled) setVisible(0);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="w-full max-w-[340px] mx-auto">
      <div className="rounded-[22px] bg-abyss/60 border border-white/10 shadow-2xl overflow-hidden backdrop-blur-sm">
        {/* header */}
        <div className="flex items-center gap-3 px-4 py-3 bg-[#0e3050]/80 border-b border-white/10">
          <span className="h-9 w-9 rounded-full bg-ethic flex items-center justify-center">
            <Bot size={17} className="text-white" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-white leading-tight">Asistente COBRAIA</p>
            <p className="text-[10.5px] font-semibold text-ethic flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-ethic pulse-dot" /> en línea · IA ética
            </p>
          </div>
          <Badge tone="green" dot={false}>vía WhatsApp</Badge>
        </div>
        {/* messages */}
        <div className="h-[318px] px-3 py-4 space-y-2.5 overflow-hidden dot-grid" style={{ background: "#eef2f7" }}>
          {SCRIPT.slice(0, visible).map((m, i) =>
            m.from === "sys" ? (
              <div key={i} className="flex justify-center anim-fade-up">
                <span className="text-[10px] font-bold text-[#5d7491] bg-white border border-line rounded-full px-2.5 py-1 shadow-sm">{m.text}</span>
              </div>
            ) : (
              <div key={i} className={`flex anim-fade-up ${m.from === "ai" ? "justify-start" : "justify-end"}`}>
                <div className={m.from === "ai" ? "bubble-in" : "bubble-out"}>
                  {m.text}
                  <span className="flex items-center justify-end gap-1 text-[9.5px] font-bold text-faint mt-1">
                    {fmtTime(iso(0))}
                    {m.from === "ai" && <CheckCheck size={12} className="text-navy2" />}
                  </span>
                </div>
              </div>
            )
          )}
          {typing && (
            <div className="flex justify-end anim-fade-up">
              <div className="bubble-out flex items-center gap-1 py-3">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 rounded-full bg-navy/50" style={{ animation: `typingDot 1.1s ${d * 0.15}s infinite` }} />
                ))}
              </div>
            </div>
          )}
        </div>
        {/* compliance chips */}
        <div className="px-4 py-3 bg-[#0e3050]/80 flex flex-wrap gap-1.5">
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#bfe3d2] bg-ethic/15 border border-ethic/25 rounded-full px-2.5 py-1"><ShieldCheck size={11} /> Sin amenazas ni presión</span>
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#cfe1f2] bg-white/[0.06] border border-white/10 rounded-full px-2.5 py-1"><Clock3 size={11} /> Ventana 7:00–19:00</span>
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#cfe1f2] bg-white/[0.06] border border-white/10 rounded-full px-2.5 py-1"><Ban size={11} /> Opt-out respetado</span>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { login, register, session, verifyCode, demoCode } = useApp();
  const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "register" | "code">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (session) nav("/", { replace: true });
  }, [session, nav]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "register") {
      if (name.trim().length < 3) return setError("Escribe tu nombre completo.");
      if (!/.+@.+\..+/.test(email)) return setError("Escribe un correo válido.");
      setLoading(true);
      setTimeout(() => { register(name.trim(), email.trim()); nav("/"); }, 700);
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const err = login(email, password);
      if (err === "2FA") { setMode("code"); setCode(""); setError(null); setLoading(false); }
      else if (err) { setError(err); setLoading(false); }
      else nav("/");
    }, 650);
  };

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const err = verifyCode(code);
    if (err) setError(err);
    else nav("/");
  };

  const quick = (em: string) => {
    setEmail(em);
    setPassword("cobra123");
    setError(null);
    setLoading(true);
    setTimeout(() => {
      const err = login(em, "cobra123");
      if (err === "2FA") { setMode("code"); setCode(""); setError(null); setLoading(false); }
      else if (!err) nav("/");
      else { setError(err); setLoading(false); }
    }, 500);
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr] bg-canvas">
      {/* Panel narrativo */}
      <div className="relative hidden lg:flex flex-col justify-between bg-deep overflow-hidden px-12 py-10">
        <div className="absolute inset-0 dot-grid opacity-[0.35]" />
        <div className="absolute -top-40 -left-40 h-[480px] w-[480px] rounded-full bg-navy2/[0.14] blur-3xl" />
        <div className="absolute bottom-[-180px] right-[-120px] h-[420px] w-[420px] rounded-full bg-ethic/[0.1] blur-3xl" />

        <div className="relative flex items-center gap-3">
          <span className="h-10 w-10 rounded-[12px] bg-ethic flex items-center justify-center shadow-[0_4px_18px_-4px_rgba(34,160,107,0.8)]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M5 13c0-4 3-7 7-7s7 3 7 7" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M8 13v3.5M12 13v6M16 13v2" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <p className="font-display font-extrabold text-[19px] text-white tracking-tight leading-none">COBRAIA</p>
            <p className="text-[9.5px] font-bold tracking-[0.2em] text-[#7fa3c6] mt-1">COBRANZA ÉTICA CON IA</p>
          </div>
        </div>

        <div className="relative grid grid-cols-[1fr_auto] items-center gap-10">
          <div className="max-w-md">
            <p className="font-display font-extrabold text-[38px] leading-[1.08] text-white tracking-tight">
              Recuperar cartera
              <span className="text-ethic"> sin presionar</span> a la persona.
            </p>
            <p className="text-[14px] leading-relaxed text-[#a8c0d8] mt-5">
              IA que negocia con respeto por WhatsApp, reglas de cumplimiento que bloquean lo que la ley prohíbe,
              y humanos cuando el caso lo necesita. Así cobra una Pyme que cuida su reputación.
            </p>
            <div className="flex items-center gap-5 mt-7 text-[12px] font-bold text-[#cfe1f2]">
              <span className="flex items-center gap-2"><Sparkles size={14} className="text-ethic" /> IA con escalamiento humano</span>
              <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-ethic" /> Trazabilidad total</span>
            </div>
          </div>
          <DemoChat />
        </div>

        <p className="relative text-[11px] font-semibold text-[#5d7f9f]">
          Demo interactiva · Los datos son ficticios · El cumplimiento técnico no reemplaza la asesoría legal.
        </p>
      </div>

      {/* Formulario */}
      <div className="flex items-center justify-center px-5 py-10 lg:py-0 dot-grid">
        <div className="w-full max-w-[400px] anim-fade-up">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <span className="h-9 w-9 rounded-[11px] bg-ethic flex items-center justify-center">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <path d="M5 13c0-4 3-7 7-7s7 3 7 7" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M8 13v3.5M12 13v6M16 13v2" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </span>
            <p className="font-display font-extrabold text-[17px] text-navy">COBRAIA</p>
          </div>

          <h1 className="font-display font-extrabold text-[27px] text-navy tracking-tight">
            {mode === "code" ? "Verificación en dos pasos" : mode === "login" ? "Entra a tu panel" : "Crea tu cuenta de prueba"}
          </h1>
          <p className="text-[13.5px] text-body mt-1.5">
            {mode === "code" ? "Ingresa el código para completar tu ingreso." : mode === "login" ? "Gestiona tu cartera con recuperación responsable." : "Explora COBRAIA con datos demo en segundos."}
          </p>

          <form onSubmit={mode === "code" ? submitCode : submit} className="card p-5 mt-6 space-y-4 shadow-[0_18px_44px_-24px_rgba(18,59,99,0.35)]">
            {mode === "code" && (
              <>
                <div className="rounded-[12px] border border-navy2/30 bg-sky/60 px-4 py-3.5">
                  <p className="text-[10px] font-extrabold text-navy2 uppercase tracking-[0.14em]">Código de verificación · demo</p>
                  <p className="font-display font-extrabold text-[26px] text-navy tracking-[0.3em] mt-1">{demoCode ?? "••••••"}</p>
                  <p className="text-[10.5px] font-semibold text-faint mt-1">En producción llegaría por SMS o app autenticadora, nunca en pantalla.</p>
                </div>
                <div>
                  <label className="label">Código de 6 dígitos</label>
                  <input
                    className="input !text-center !text-[18px] !tracking-[0.4em] font-extrabold"
                    value={code}
                    maxLength={6}
                    autoFocus
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••••"
                  />
                </div>
              </>
            )}
            {mode === "register" && (
              <div>
                <label className="label">Nombre completo</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Mariana Rodríguez" />
              </div>
            )}
            {mode !== "code" && (
              <>
                <div>
                  <label className="label">Correo</label>
                  <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@empresa.co" />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="label">Contraseña</label>
                    {mode === "login" && <span className="text-[11px] font-bold text-navy2">demo: cobra123</span>}
                  </div>
                  <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </div>
              </>
            )}
            {error && (
              <p className="anim-pop text-[12.5px] font-bold text-risk bg-risk-soft border border-risk/20 rounded-[10px] px-3.5 py-2.5">{error}</p>
            )}
            <button className="btn-primary w-full !py-3 text-[13.5px]" disabled={loading}>
              {loading ? <Spin /> : <>{mode === "login" ? "Iniciar sesión" : mode === "code" ? "Verificar código" : "Crear cuenta"} <ArrowRight size={15} /></>}
            </button>
            <p className="text-center text-[12.5px] font-semibold text-body">
              {mode === "code" ? (
                <>
                  ¿No era tu cuenta?{" "}
                  <button type="button" onClick={() => { setMode("login"); setError(null); }} className="text-navy2 font-extrabold hover:underline cursor-pointer">
                    Volver al inicio de sesión
                  </button>
                </>
              ) : (
                <>
                  {mode === "login" ? "¿Nueva en COBRAIA?" : "¿Ya tienes cuenta?"}{" "}
                  <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); }} className="text-navy2 font-extrabold hover:underline cursor-pointer">
                    {mode === "login" ? "Regístrate gratis" : "Inicia sesión"}
                  </button>
                </>
              )}
            </p>
          </form>

          <div className="mt-6">
            <p className="text-[10.5px] font-extrabold tracking-[0.14em] text-faint mb-2.5">ENTRA CON UN PERFIL DEMO</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.userId}
                  onClick={() => quick(u.email)}
                  disabled={loading}
                  className="card card-hover p-3 text-left cursor-pointer disabled:opacity-50"
                >
                  <p className="text-[12.5px] font-extrabold text-navy leading-tight">{u.name}</p>
                  <p className="text-[10.5px] font-bold text-faint mt-0.5">{ROLE_LABEL[u.role]}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <ToastHost />
    </div>
  );
}
