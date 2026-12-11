import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { LanguageProvider } from './lib/i18n';
import { ensureSeedData } from './lib/seed';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminLoginPage from './pages/AdminLoginPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ManagerDashboardPage from './pages/manager/ManagerDashboardPage';
import ManagerEntryPage from './pages/manager/ManagerEntryPage';
import ManagerHistoryPage from './pages/manager/ManagerHistoryPage';
import ManagerHomePage from './pages/manager/ManagerHomePage';
import ManagerInsightsPage from './pages/manager/ManagerInsightsPage';

export default function App() {
  useEffect(() => {
    ensureSeedData();
  }, []);

  return (
    <LanguageProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />

            <Route path="/m/:id" element={<ManagerHomePage />} />
            <Route path="/m/:id/entry" element={<ManagerEntryPage />} />
            <Route path="/m/:id/dashboard" element={<ManagerDashboardPage />} />
            <Route path="/m/:id/insights" element={<ManagerInsightsPage />} />
            <Route path="/m/:id/history" element={<ManagerHistoryPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </LanguageProvider>
  );
}
