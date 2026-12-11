import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useLanguage } from '../lib/i18n';
import { ensureSeedData } from '../lib/seed';
import {
  getAdminPassword,
  isAdminEmail,
  setAdminSession,
} from '../lib/storage';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    ensureSeedData();

    if (isAdminEmail(email) && password === getAdminPassword()) {
      setAdminSession();
      navigate('/admin');
      return;
    }
    setError(
      t(
        'Invalid Admin email or password.',
        'एडमिन ईमेल या पासवर्ड गलत है।'
      )
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-700 via-purple-700 to-indigo-900 flex flex-col py-6 px-4 sm:px-6">
      <div className="w-full max-w-md mx-auto flex items-center justify-between mb-6">
        <BackButton fallbackTo="/" variant="dark" />
        <LanguageSwitcher variant="dark" />
      </div>

      <div className="flex-1 flex flex-col justify-center w-full max-w-md mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-white/20">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {t('Admin Login', 'एडमिन लॉगिन')}
              </h1>
              <p className="text-xs text-slate-500">
                {t('MessPredict AI Control Panel', 'MessPredict AI नियंत्रण पैनल')}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700 mb-1">
                {t('Email', 'ईमेल')}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1">
                {t('Password', 'पासवर्ड')}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-indigo-700 text-white font-semibold text-sm hover:bg-indigo-800 transition-colors cursor-pointer"
            >
              {t('Login', 'लॉगिन करें')}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-sm text-indigo-100">
          <Link to="/login" className="hover:text-white underline underline-offset-4">
            {t('User Login →', 'यूज़र लॉगिन →')}
          </Link>
        </p>
      </div>
    </div>
  );
}
