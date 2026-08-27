import { HashRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AppProvider, useApp } from "./lib/store";
import { TutorialProvider } from "./components/tutorial";
import AppShell from "./components/layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Debtors from "./pages/Debtors";
import { ObligationsPage, PromisesPage, PaymentsPage } from "./pages/Collections";
import Conversations from "./pages/Conversations";
import { CampaignsPage, TemplatesPage } from "./pages/Growth";
import { ReportsPage, CompliancePage, SettingsPage } from "./pages/Governance";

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

export default function App() {
  return (
    <AppProvider>
      <TutorialProvider>
      <HashRouter>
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
            <Route path="/pagos" element={<PaymentsPage />} />
            <Route path="/campanas" element={<CampaignsPage />} />
            <Route path="/plantillas" element={<TemplatesPage />} />
            <Route path="/reportes" element={<ReportsPage />} />
            <Route path="/cumplimiento" element={<CompliancePage />} />
            <Route path="/configuracion" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
      </TutorialProvider>
    </AppProvider>
  );
}
