import { LoaderCircle } from 'lucide-react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import AiAssistantPage from '../pages/AiAssistantPage';
import BudgetsPage from '../pages/BudgetsPage';
import DashboardPage from '../pages/DashboardPage';
import ExpensesPage from '../pages/ExpensesPage';
import FinancialGoalsPage from '../pages/FinancialGoalsPage';
import IncomePage from '../pages/IncomePage';
import LoginPage from '../pages/LoginPage';
import PlansPage from '../pages/PlansPage';
import ProfilePage from '../pages/ProfilePage';
import ReportsPage from '../pages/ReportsPage';
import SettingsPage from '../pages/SettingsPage';
import SignupPage from '../pages/SignupPage';
import TransactionsPage from '../pages/TransactionsPage';

function RouteLoading() {
  return (
    <div
      role="status"
      className="flex min-h-screen items-center justify-center gap-2 bg-[#FFF8EC] text-sm font-semibold text-[#54152B]"
    >
      <LoaderCircle className="h-5 w-5 animate-spin" />
      Checking your session…
    </div>
  );
}

function ProtectedRoutes() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <RouteLoading />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Outlet />;
}

function GuestRoutes() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <RouteLoading />;
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoutes />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
      <Route element={<ProtectedRoutes />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/income" element={<IncomePage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/goals" element={<FinancialGoalsPage />} />
          <Route path="/ai-assistant" element={<AiAssistantPage />} />
          <Route
            path="/ai-advisor"
            element={<Navigate to="/ai-assistant" replace />}
          />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
