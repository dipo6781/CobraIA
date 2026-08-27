import { Component } from "react";
import type { ReactNode } from "react";
import { HashRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { AppProvider, useApp } from "./lib/store";
import { TutorialProvider } from "./components/tutorial";
import { pushError } from "./lib/core";
import AppShell from "./components/layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Debtors from "./pages/Debtors";
import { ObligationsPage, PromisesPage, PaymentsPage } from "./pages/Collections";
import Conversations from "./pages/Conversations";
import ScenarioPago from "./pages/ScenarioPago";
import { CampaignsPage, TemplatesPage } from "./pages/Growth";
import { ReportsPage, CompliancePage, SettingsPage } from "./pages/Governance";
import Operations from "./pages/Operations";
import ReportCenter from "./pages/ReportCenter";
import System from "./pages/System";

function Protected() {
  const { session } = useApp();
  if (!session) return <Navigate to="/login" replace />;
  return <AppShell />;
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { session } = useApp();
  if (session) return <Navigate to="/" replace />;
  return <>{children}</>;
}

interface EBProps { children: ReactNode }
interface EBState { error: Error | null }

class ErrorBoundary extends Component<EBProps, EBState> {
  state: EBState = { error: null };

  static getDerivedStateFromError(error: Error): EBState {
    return { error };
  }

  componentDidCatch(error: Error) {
    pushError(error.message, "ErrorBoundary", window.location.hash);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center px-5">
        <div className="card p-8 max-w-md w-full text-center anim-pop">
          <span className="mx-auto h-14 w-14 rounded-[16px] bg-risk-soft text-risk flex items-center justify-center mb-4">
            <AlertTriangle size={26} />
          </span>
          <h1 className="font-display font-extrabold text-[22px] text-navy">Algo salió mal</h1>
          <p className="text-[13px] text-body mt-2 leading-relaxed">
            Capturamos el error en la bitácora local. Puedes recargar la vista o volver al inicio; tus datos están a salvo.
          </p>
          <p className="mt-3 text-[11px] font-bold text-faint bg-mist rounded-[10px] px-3 py-2 truncate">{this.state.error.message}</p>
          <div className="flex gap-2 mt-5">
            <button
              className="btn-primary flex-1"
              onClick={() => { this.setState({ error: null }); window.location.hash = "#/"; }}
            >
              <Home size={14} /> Ir al inicio
            </button>
            <button className="btn-outline flex-1" onClick={() => { this.setState({ error: null }); }}>
              <RefreshCw size={14} /> Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default function App() {
  return (
    <AppProvider>
      <TutorialProvider>
        <HashRouter>
          <ErrorBoundary>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnly>
                    <Login />
                  </PublicOnly>
                }
              />
              <Route element={<Protected />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/clientes" element={<Clients />} />
                <Route path="/deudores" element={<Debtors />} />
                <Route path="/obligaciones" element={<ObligationsPage />} />
                <Route path="/promesas" element={<PromisesPage />} />
            <Route path="/conversaciones" element={<Conversations />} />
            <Route path="/escenario" element={<ScenarioPago />} />
            <Route path="/pagos" element={<PaymentsPage />} />                <Route path="/operaciones" element={<Operations />} />
                <Route path="/informes" element={<ReportCenter />} />
                <Route path="/campanas" element={<CampaignsPage />} />
                <Route path="/plantillas" element={<TemplatesPage />} />
                <Route path="/reportes" element={<ReportsPage />} />
                <Route path="/cumplimiento" element={<CompliancePage />} />
                <Route path="/sistema" element={<System />} />
                <Route path="/configuracion" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </ErrorBoundary>
        </HashRouter>
      </TutorialProvider>
    </AppProvider>
  );
}
