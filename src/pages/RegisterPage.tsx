import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useLanguage } from '../lib/i18n';
import { ensureSeedData } from '../lib/seed';
import {
  findUserByEmail,
  getAdminPassword,
  getUsers,
  isAdminEmail,
  saveEntries,
  savePredictions,
  saveUsers,
  setAdminSession,
} from '../lib/storage';
import { User } from '../lib/types';
import { generateMessId } from '../lib/utils';

type RegStep = 'email' | 'admin_password' | 'details' | 'submitted';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();
  const initialEmail = searchParams.get('email') || '';

  const [step, setStep] = useState<RegStep>('email');
  const [email, setEmail] = useState(initialEmail);
  const [adminPwd, setAdminPwd] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [messName, setMessName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleEmailCheck(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    ensureSeedData();

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError(t('Please enter your Email ID.', 'कृपया अपनी ईमेल आईडी दर्ज करें।'));
      return;
    }

    if (isAdminEmail(trimmedEmail)) {
      setEmail(trimmedEmail);
      setStep('admin_password');
      return;
    }

    const existing = findUserByEmail(trimmedEmail);
    if (existing) {
      if (existing.status === 'pending') {
        setError(
          t(
            `A request for ${trimmedEmail} is already pending approval. You can login once Admin approves it.`,
            `इस ईमेल (${trimmedEmail}) का अनुरोध पहले से लंबित है। एडमिन द्वारा स्वीकृत होने के बाद आप लॉगिन कर पाएंगे।`
          )
        );
      } else {
        setError(
          t(
            'This email is already registered. Please log in.',
            'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें।'
          )
        );
      }
      return;
    }

    setEmail(trimmedEmail);
    setStep('details');
  }

  function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (adminPwd === getAdminPassword()) {
      setAdminSession();
      navigate('/admin');
      return;
    }
    setError(t('Incorrect Admin password.', 'एडमिन पासवर्ड गलत है।'));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    ensureSeedData();

    const trimmedEmail = email.trim().toLowerCase();
    const digitsOnly = phone.replace(/\D/g, '');

    if (!name.trim() || !messName.trim()) {
      setError(
        t('Please enter your name and canteen/mess name.', 'कृपया अपना नाम और कैंटीन/मेस का नाम भरें।')
      );
      return;
    }
    if (digitsOnly.length < 10) {
      setError(
        t('A valid 10-digit phone number is required.', 'कम से कम 10 अंकों का फोन नंबर अनिवार्य है।')
      );
      return;
    }
    if (password.length < 4) {
      setError(
        t('Password must be at least 4 characters.', 'पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।')
      );
      return;
    }
    if (findUserByEmail(trimmedEmail)) {
      setError(t('Email already registered', 'यह ईमेल पहले से पंजीकृत है'));
      return;
    }

    const users = getUsers();
    const messId = generateMessId(users.map((u) => u.mess_id));

    const newUser: User = {
      id: `user_${Date.now()}`,
      mess_id: messId,
      name: name.trim(),
      email: trimmedEmail,
      password,
      phone: digitsOnly,
      mess_name: messName.trim(),
      plan: 'trial',
      status: 'pending',
      subscription_start: null,
      subscription_end: null,
      created_at: new Date().toISOString(),
      notifications: [],
    };

    saveUsers([...users, newUser]);
    saveEntries(messId, []);
    savePredictions(messId, []);
    setStep('submitted');
  }

  if (step === 'submitted') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col py-6 px-4 sm:px-6">
        <div className="w-full max-w-md mx-auto flex items-center justify-between mb-6">
          <BackButton fallbackTo="/" />
          <LanguageSwitcher />
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              {t('Request Sent!', 'अनुरोध भेज दिया गया है!')}
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {t(
                'Approvals are exclusively for paid package holders. Once your package is approved by Admin, you can sign in.',
                'स्वीकृति केवल पेड पैकेज धारकों के लिए है। एडमिन द्वारा पैकेज स्वीकृत होने के बाद आप लॉगिन कर पाएंगे।'
              )}
            </p>
            <p className="mt-2 text-sm text-slate-800 font-medium">
              {t('Email', 'ईमेल')}:{' '}
              <span className="font-mono-num text-indigo-700">{email}</span>
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <a
                href={`https://wa.me/919343079357?text=${encodeURIComponent(
                  `Hello, I submitted a MessPredict AI request (${email}, ${messName}). Please activate my package.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4" />
                {t('Message on WhatsApp (+91 9343079357)', 'व्हाट्सएप पर संदेश भेजें (+91 9343079357)')}
              </a>
              <Link
                to="/login"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800 transition-colors"
              >
                {t('Go to Login', 'लॉगिन पेज पर जाएं')}
              </Link>
              <Link
                to="/"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('Back to Home', 'होम पर वापस जाएं')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col py-6 px-4 sm:px-6">
      {/* Top Bar with Back + Language */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between mb-6">
        <BackButton fallbackTo="/" />
        <LanguageSwitcher />
      </div>

      <div className="flex-1 flex flex-col justify-center w-full max-w-md mx-auto">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold text-indigo-700">
            <UtensilsCrossed className="w-5 h-5" />
            <span>MessPredict AI</span>
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            {t('Create Account', 'नया खाता बनाएं')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {step === 'email' && t('Enter your Email ID first', 'पहले अपनी ईमेल आईडी दर्ज करें')}
            {step === 'admin_password' &&
              t(
                'Super Admin does not need canteen or plan details',
                'सुपर एडमिन के लिए कैंटीन या प्लान विवरण आवश्यक नहीं है'
              )}
            {step === 'details' &&
              t('Enter your canteen or mess details', 'अपने मेस या कैंटीन का विवरण भरें')}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {step === 'email' && (
            <form onSubmit={handleEmailCheck} className="space-y-4">
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Email ID', 'ईमेल आईडी')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-indigo-700 text-white font-semibold text-sm hover:bg-indigo-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{t('Continue', 'आगे बढ़ें')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {step === 'admin_password' && (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-indigo-700 shrink-0" />
                  <span className="text-xs font-semibold text-indigo-900 truncate">
                    {email} (Super Admin)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setAdminPwd('');
                    setError('');
                  }}
                  className="text-xs font-semibold text-indigo-700 hover:underline shrink-0 cursor-pointer"
                >
                  {t('Change', 'बदलें')}
                </button>
              </div>

              <div>
                <label htmlFor="reg-admin-pwd" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Admin Password', 'एडमिन पासवर्ड')}
                </label>
                <input
                  id="reg-admin-pwd"
                  type="password"
                  required
                  autoFocus
                  value={adminPwd}
                  onChange={(e) => setAdminPwd(e.target.value)}
                  placeholder="••••"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-indigo-700 text-white font-semibold text-sm hover:bg-indigo-800 transition-colors cursor-pointer"
              >
                {t('Open Admin Dashboard', 'एडमिन डैशबोर्ड खोलें')}
              </button>
            </form>
          )}

          {step === 'details' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 truncate">{email}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setError('');
                  }}
                  className="text-xs font-semibold text-indigo-700 hover:underline shrink-0 cursor-pointer"
                >
                  {t('Change', 'बदलें')}
                </button>
              </div>

              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Full Name', 'पूरा नाम')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('e.g. Ramesh Sharma', 'जैसे: रमेश शर्मा')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Phone Number', 'फोन नंबर')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('10 digit mobile number', '10 अंकों का मोबाइल नंबर')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label htmlFor="reg-mess" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Mess / Canteen Name', 'मेस / कैंटीन का नाम')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-mess"
                  type="text"
                  required
                  value={messName}
                  onChange={(e) => setMessName(e.target.value)}
                  placeholder={t('e.g. Ramesh Bhojnalaya', 'जैसे: रमेश भोजनालय')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Password', 'पासवर्ड')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('Min 4 characters', 'कम से कम 4 अक्षर')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-indigo-700 text-white font-semibold text-sm hover:bg-indigo-800 transition-colors cursor-pointer"
              >
                {t('Request Access', 'एक्सेस अनुरोध भेजें')}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          {t('Already have an account?', 'पहले से खाता है?')}{' '}
          <Link to="/login" className="font-semibold text-indigo-700 hover:text-indigo-800">
            {t('Login →', 'लॉगिन →')}
          </Link>
        </p>
      </div>
    </div>
  );
}
