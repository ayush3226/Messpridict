import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  CheckCircle2,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useToast } from '../components/Toast';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { getUserDaysLeft, sendReminder } from '../lib/admin';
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
  setManagerSession,
} from '../lib/storage';
import { User } from '../lib/types';
import { generateMessId } from '../lib/utils';

type LoginStep =
  | 'email'
  | 'admin_password'
  | 'user_password'
  | 'request_access'
  | 'request_sent';

export default function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [step, setStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [matchedUser, setMatchedUser] = useState<User | null>(null);
  const [error, setError] = useState('');

  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqMessName, setReqMessName] = useState('');
  const [reqPassword, setReqPassword] = useState('');

  const [expiredUser, setExpiredUser] = useState<User | null>(null);

  function resetToEmail() {
    setStep('email');
    setPassword('');
    setMatchedUser(null);
    setError('');
  }

  function handleEmailContinue(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    ensureSeedData();

    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError(t('Please enter your email ID.', 'कृपया अपनी ईमेल आईडी दर्ज करें।'));
      return;
    }

    if (isAdminEmail(trimmed)) {
      setEmail(trimmed);
      setStep('admin_password');
      return;
    }

    const existing = findUserByEmail(trimmed);
    if (!existing) {
      setEmail(trimmed);
      setStep('request_access');
      return;
    }

    if (existing.status === 'pending') {
      setError(
        t(
          'Your request is pending approval. Once Admin approves it, you can log in.',
          'आपका अनुरोध अभी लंबित है। एडमिन द्वारा स्वीकृत होने के बाद आप लॉगिन कर पाएंगे।'
        )
      );
      return;
    }

    if (existing.status === 'revoked') {
      setError(
        t(
          'Your account access has been revoked. Please contact Admin.',
          'आपका खाता रद्द कर दिया गया है। कृपया एडमिन से संपर्क करें।'
        )
      );
      return;
    }

    setEmail(trimmed);
    setMatchedUser(existing);
    setStep('user_password');
  }

  function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password === getAdminPassword()) {
      setAdminSession();
      navigate('/admin');
      return;
    }
    setError(t('Incorrect Admin password.', 'एडमिन पासवर्ड गलत है।'));
  }

  function handleUserPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!matchedUser) return;

    if (matchedUser.password !== password) {
      setError(t('Incorrect password. Please check again.', 'पासवर्ड गलत है। कृपया दोबारा जांचें।'));
      return;
    }

    const daysLeft = getUserDaysLeft(matchedUser);
    if (matchedUser.status === 'expired' || daysLeft === null || daysLeft < 0) {
      setExpiredUser(matchedUser);
      return;
    }

    setManagerSession(matchedUser.id);
    navigate(`/m/${matchedUser.mess_id}`);
  }

  function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    ensureSeedData();

    const digitsOnly = reqPhone.replace(/\D/g, '');
    if (!reqName.trim() || !reqMessName.trim()) {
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
    if (reqPassword.length < 4) {
      setError(
        t('Password must be at least 4 characters.', 'पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।')
      );
      return;
    }

    const users = getUsers();
    const messId = generateMessId(users.map((u) => u.mess_id));

    const newUser: User = {
      id: `user_${Date.now()}`,
      mess_id: messId,
      name: reqName.trim(),
      email: email.trim().toLowerCase(),
      password: reqPassword,
      phone: digitsOnly,
      mess_name: reqMessName.trim(),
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
    setStep('request_sent');
  }

  function handleNotifyAdmin() {
    if (!expiredUser) return;
    sendReminder(
      expiredUser.id,
      'Renewal request sent — Admin will renew your package soon.',
      'नवीनीकरण अनुरोध भेजा गया है — एडमिन जल्द ही आपका पैकेज सक्रिय करेंगे।'
    );
    showToast(t('Reminder sent to Admin', 'एडमिन को रिमाइंडर भेज दिया गया'), 'info');
    setExpiredUser(null);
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
            {step === 'request_access'
              ? t('Request Access', 'एक्सेस अनुरोध भेजें')
              : t('Login', 'लॉगिन')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {step === 'email' && t('Enter your Email ID first', 'पहले अपनी ईमेल आईडी दर्ज करें')}
            {step === 'admin_password' && t('Super Admin verification', 'सुपर एडमिन सत्यापन')}
            {step === 'user_password' &&
              `${matchedUser?.name} · ${matchedUser?.mess_name}`}
            {step === 'request_access' &&
              t(
                'First time signing in with this email — fill details to request Admin approval',
                'इस ईमेल से पहली बार लॉगिन हो रहा है — एडमिन से अनुमति के लिए विवरण भरें'
              )}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* STEP 1: EMAIL FIRST */}
          {step === 'email' && (
            <form onSubmit={handleEmailContinue} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  {t('Email ID', 'ईमेल आईडी')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="login-email"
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

          {/* STEP 2A: SUPER ADMIN PASSWORD ONLY */}
          {step === 'admin_password' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-indigo-700 shrink-0" />
                  <span className="text-xs font-semibold text-indigo-900 truncate">
                    {email} (Super Admin)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetToEmail}
                  className="text-xs font-semibold text-indigo-700 hover:underline shrink-0 cursor-pointer"
                >
                  {t('Change', 'बदलें')}
                </button>
              </div>

              <div>
                <label
                  htmlFor="admin-pwd"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  {t('Admin Password', 'एडमिन पासवर्ड')}
                </label>
                <input
                  id="admin-pwd"
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

          {/* STEP 2B: EXISTING USER PASSWORD */}
          {step === 'user_password' && (
            <form onSubmit={handleUserPasswordSubmit} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 truncate">{email}</span>
                <button
                  type="button"
                  onClick={resetToEmail}
                  className="text-xs font-semibold text-indigo-700 hover:underline shrink-0 cursor-pointer"
                >
                  {t('Change', 'बदलें')}
                </button>
              </div>

              <div>
                <label
                  htmlFor="user-pwd"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  {t('Password', 'पासवर्ड')}
                </label>
                <input
                  id="user-pwd"
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••"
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
          )}

          {/* STEP 2C: NEW USER -> REQUEST ACCESS */}
          {step === 'request_access' && (
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 truncate">{email}</span>
                <button
                  type="button"
                  onClick={resetToEmail}
                  className="text-xs font-semibold text-indigo-700 hover:underline shrink-0 cursor-pointer"
                >
                  {t('Change', 'बदलें')}
                </button>
              </div>

              <div>
                <label htmlFor="req-name" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Full Name', 'पूरा नाम')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="req-name"
                  type="text"
                  required
                  autoFocus
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  placeholder={t('e.g. Ramesh Sharma', 'जैसे: रमेश शर्मा')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label htmlFor="req-phone" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Phone Number', 'फोन नंबर')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="req-phone"
                  type="tel"
                  required
                  value={reqPhone}
                  onChange={(e) => setReqPhone(e.target.value)}
                  placeholder={t('10 digit mobile number', '10 अंकों का मोबाइल नंबर')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label htmlFor="req-mess" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Mess / Canteen Name', 'मेस / कैंटीन का नाम')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="req-mess"
                  type="text"
                  required
                  value={reqMessName}
                  onChange={(e) => setReqMessName(e.target.value)}
                  placeholder={t('e.g. Ramesh Bhojnalaya', 'जैसे: रमेश भोजनालय')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label htmlFor="req-pwd" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('Set Password', 'पासवर्ड सेट करें')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="req-pwd"
                  type="password"
                  required
                  minLength={4}
                  value={reqPassword}
                  onChange={(e) => setReqPassword(e.target.value)}
                  placeholder={t('Min 4 characters', 'कम से कम 4 अक्षर')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-indigo-700 text-white font-semibold text-sm hover:bg-indigo-800 transition-colors cursor-pointer"
              >
                {t('Send Request to Admin', 'एडमिन को अनुरोध भेजें')}
              </button>
            </form>
          )}

          {/* STEP 3: REQUEST SENT */}
          {step === 'request_sent' && (
            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {t('Request Sent!', 'अनुरोध भेज दिया गया है!')}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {t(
                  'Admin approves accounts for active package holders. Once your package is approved, you can sign in with this email and password.',
                  'एडमिन केवल पैकेज धारकों के लिए ही खाते को स्वीकृति देते हैं। पैकेज स्वीकृत होने के बाद आप इसी ईमेल और पासवर्ड से लॉगिन कर पाएंगे।'
                )}
              </p>
              <a
                href={`https://wa.me/919343079357?text=${encodeURIComponent(
                  `Hello, I requested MessPredict AI access (${email}). Please activate my package.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4" />
                {t('Message on WhatsApp (+91 9343079357)', 'व्हाट्सएप पर संदेश भेजें (+91 9343079357)')}
              </a>
              <button
                type="button"
                onClick={resetToEmail}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('Back to Login', 'लॉगिन पर वापस जाएं')}
              </button>
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 text-center">
            <p>
              {t('Try demo', 'डेमो')}: <span className="font-mono-num text-slate-700">demo@messpilot.com / demo</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between text-sm text-slate-600 px-1">
          <Link to="/register" className="font-semibold text-indigo-700 hover:text-indigo-800">
            {t('New user? Request Access →', 'नए यूज़र हैं? एक्सेस मांगें →')}
          </Link>
          <Link to="/" className="text-slate-500 hover:text-slate-900">
            {t('Home →', 'होम →')}
          </Link>
        </div>
      </div>

      {/* Expired Subscription Full-Screen Modal */}
      {expiredUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center relative">
            <button
              type="button"
              onClick={() => setExpiredUser(null)}
              aria-label="Close"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              {t('Your subscription has expired.', 'आपकी सदस्यता समाप्त हो गई है।')}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {t(
                `Please contact Admin for renewal. (${expiredUser.mess_name})`,
                `नवीनीकरण के लिए एडमिन से संपर्क करें। (${expiredUser.mess_name})`
              )}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <a
                href={`https://wa.me/919343079357?text=${encodeURIComponent(
                  `Hello, my MessPredict AI package for ${expiredUser.mess_name} (${expiredUser.email}) has expired. Please renew my package.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4" />
                {t('Renew on WhatsApp (+91 9343079357)', 'व्हाट्सएप पर नवीनीकरण कराएं (+91 9343079357)')}
              </a>
              <button
                type="button"
                onClick={handleNotifyAdmin}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800 transition-colors cursor-pointer"
              >
                <BellRing className="w-4 h-4" />
                {t('Notify Admin', 'एडमिन को सूचित करें')}
              </button>
              <button
                type="button"
                onClick={() => setExpiredUser(null)}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                {t('Close', 'बंद करें')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
