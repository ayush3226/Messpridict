import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  Bell,
  Check,
  Clock,
  Eye,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BackButton } from '../components/BackButton';
import { KPICard } from '../components/KPICard';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useToast } from '../components/Toast';
import {
  approveUser,
  EffectiveStatus,
  getEffectiveStatus,
  getUserDaysLeft,
  rejectUser,
  renewSubscription,
  revokeUser,
  sendReminder,
  updateUserPlan,
} from '../lib/admin';
import { average } from '../lib/analysis';
import { useLanguage } from '../lib/i18n';
import { ensureSeedData, seedAccountEntries } from '../lib/seed';
import {
  clearAdminSession,
  getAdminSession,
  getEntries,
  getUsers,
  setAdminPassword,
} from '../lib/storage';
import { User, UserPlan } from '../lib/types';
import { formatDisplayDate, formatINR, PLAN_PRICES } from '../lib/utils';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { lang, t } = useLanguage();
  const [users, setUsers] = useState<User[]>([]);
  const [authorized, setAuthorized] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EffectiveStatus>('all');
  const [renewTarget, setRenewTarget] = useState<User | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<User | null>(null);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [newAdminPwd, setNewAdminPwd] = useState('');
  const [approvalPlans, setApprovalPlans] = useState<Record<string, UserPlan>>({});

  function loadUsers() {
    ensureSeedData();
    setUsers(getUsers());
  }

  useEffect(() => {
    const session = getAdminSession();
    if (!session?.logged_in) {
      navigate('/admin/login', { replace: true });
      return;
    }
    setAuthorized(true);
    loadUsers();
  }, [navigate]);

  const metrics = useMemo(() => {
    const total = users.length;
    const pending = users.filter((u) => getEffectiveStatus(u) === 'pending');
    const active = users.filter((u) => {
      const s = getEffectiveStatus(u);
      return s === 'active' || s === 'expiring';
    });
    const expiringSoon = users.filter((u) => getEffectiveStatus(u) === 'expiring');

    const mrr = active.reduce((sum, u) => sum + (PLAN_PRICES[u.plan] || 0), 0);

    const planRevenue = [
      {
        plan: t('Basic', 'बेसिक'),
        revenue: active
          .filter((u) => u.plan === 'basic')
          .reduce((s, u) => s + PLAN_PRICES[u.plan], 0),
        count: active.filter((u) => u.plan === 'basic').length,
      },
      {
        plan: t('Pro', 'प्रो'),
        revenue: active
          .filter((u) => u.plan === 'pro')
          .reduce((s, u) => s + PLAN_PRICES[u.plan], 0),
        count: active.filter((u) => u.plan === 'pro').length,
      },
    ];

    return { total, pending, active, expiringSoon, mrr, planRevenue };
  }, [users, t]);

  const filteredManagers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const st = getEffectiveStatus(u);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.mess_name.toLowerCase().includes(q) ||
        u.mess_id.includes(q)
      );
    });
  }, [users, search, statusFilter]);

  function handleApprove(userId: string) {
    const selected = approvalPlans[userId];
    const chosenPlan: UserPlan = selected === 'pro' ? 'pro' : 'basic';
    approveUser(userId, chosenPlan);
    loadUsers();
    showToast(
      t(
        `User approved (${chosenPlan.toUpperCase()} package)`,
        `यूज़र स्वीकृत (${chosenPlan.toUpperCase()} पैकेज)`
      ),
      'success'
    );
  }

  function handleReject(userId: string) {
    rejectUser(userId);
    loadUsers();
    showToast(t('User request declined', 'यूज़र अनुरोध अस्वीकृत किया गया'), 'info');
  }

  function handleRenew(userId: string, days: number) {
    renewSubscription(userId, days);
    loadUsers();
    setRenewTarget(null);
    showToast(
      t(`Subscription extended by +${days} days`, `सदस्यता +${days} दिन बढ़ा दी गई`),
      'success'
    );
  }

  function handleSendReminder(userId: string) {
    sendReminder(userId);
    loadUsers();
    showToast(
      t('Reminder notification sent to user', 'यूज़र को रिमाइंडर सूचना भेज दी गई'),
      'info'
    );
  }

  function handleRevoke(userId: string) {
    revokeUser(userId);
    loadUsers();
    showToast(t('Account access revoked', 'खाता एक्सेस रद्द कर दिया गया'), 'error');
  }

  function handleSaveAdminPassword() {
    if (newAdminPwd.trim().length < 4) {
      showToast(
        t('Password must be at least 4 characters', 'पासवर्ड कम से कम 4 अक्षरों का होना चाहिए'),
        'error'
      );
      return;
    }
    setAdminPassword(newAdminPwd.trim());
    setNewAdminPwd('');
    setPwdModalOpen(false);
    showToast(t('Admin password updated', 'एडमिन पासवर्ड अपडेट हो गया'), 'success');
  }

  function handleLogout() {
    clearAdminSession();
    navigate('/login', { replace: true });
  }

  if (!authorized) return null;

  function renderStatusBadge(status: EffectiveStatus) {
    const map: Record<EffectiveStatus, { label: string; cls: string }> = {
      pending: {
        label: t('Pending', 'लंबित'),
        cls: 'bg-amber-100 text-amber-800 border-amber-200',
      },
      active: {
        label: t('Active', 'सक्रिय'),
        cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      },
      expiring: {
        label: t('Expiring', 'समाप्त होने वाला'),
        cls: 'bg-orange-100 text-orange-800 border-orange-200',
      },
      expired: {
        label: t('Expired', 'समाप्त'),
        cls: 'bg-red-100 text-red-800 border-red-200',
      },
      revoked: {
        label: t('Revoked', 'रद्द'),
        cls: 'bg-slate-200 text-slate-700 border-slate-300',
      },
    };
    const item = map[status];
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-semibold ${item.cls}`}
      >
        {item.label}
      </span>
    );
  }

  const detailsStats = detailsTarget
    ? (() => {
        const entries = getEntries(detailsTarget.mess_id);
        return {
          totalEntries: entries.length,
          avgAttendance: entries.length
            ? Math.round(average(entries.map((e) => e.actual)))
            : 0,
        };
      })()
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <BackButton fallbackTo="/" />
            <ShieldCheck className="w-5 h-5 text-indigo-700 shrink-0 hidden sm:block" />
            <h1 className="text-sm sm:text-lg font-bold tracking-tight truncate">
              {t('Admin Control Panel', 'एडमिन नियंत्रण पैनल')}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => setPwdModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span className="hidden md:inline">{t('Password', 'पासवर्ड')}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t('Logout', 'लॉगआउट')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* TOP KPI CARDS */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <KPICard label={t('Total Accounts', 'कुल खाते')} value={metrics.total} />
          <KPICard
            label={t('Pending Approvals', 'लंबित अनुरोध')}
            value={metrics.pending.length}
            tone={metrics.pending.length > 0 ? 'amber' : 'default'}
          />
          <KPICard
            label={t('Active Subscriptions', 'सक्रिय सदस्यता')}
            value={metrics.active.length}
            tone="green"
          />
          <KPICard
            label={t('Expiring in 7 days', '7 दिन में समाप्त')}
            value={metrics.expiringSoon.length}
            tone={metrics.expiringSoon.length > 0 ? 'red' : 'default'}
          />
          <div className="col-span-2 lg:col-span-1">
            <KPICard
              label={t('Monthly Revenue (₹)', 'मासिक आय (₹)')}
              value={formatINR(metrics.mrr)}
              tone="indigo"
            />
          </div>
        </section>

        {/* SECTION A: PENDING APPROVAL REQUESTS */}
        <section className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="text-base sm:text-lg font-bold text-amber-950">
              {t('Pending Approval Requests', 'लंबित स्वीकृति अनुरोध')} ({metrics.pending.length})
            </h2>
            <span className="text-xs font-medium text-amber-900 bg-amber-100/80 border border-amber-200 px-2.5 py-1 rounded-lg self-start sm:self-auto">
              {t('Paid Packages Only (Basic / Pro)', 'केवल पेड पैकेज के लिए (बेसिक / प्रो)')}
            </span>
          </div>

          {metrics.pending.length === 0 ? (
            <p className="text-sm text-amber-900/80">
              {t('No pending approval requests right now.', 'अभी कोई लंबित स्वीकृति अनुरोध नहीं है।')}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {metrics.pending.map((u) => (
                <div
                  key={u.id}
                  className="rounded-xl bg-white border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-sm min-w-0">
                    <p className="font-bold text-slate-900 truncate">{u.name}</p>
                    <p className="text-slate-600 truncate">{u.mess_name}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span>{u.email}</span>
                      {u.phone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{u.phone}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-amber-700">
                        {t('Package Pending', 'पैकेज लंबित')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDisplayDate(u.created_at.slice(0, 10), lang)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={t(`Select package for ${u.name}`, `${u.name} के लिए पैकेज चुनें`)}
                      value={approvalPlans[u.id] === 'pro' ? 'pro' : 'basic'}
                      onChange={(e) =>
                        setApprovalPlans((prev) => ({
                          ...prev,
                          [u.id]: e.target.value as UserPlan,
                        }))
                      }
                      className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    >
                      <option value="basic">{t('Basic (₹999/mo)', 'बेसिक (₹999/माह)')}</option>
                      <option value="pro">{t('Pro (₹2,999/mo)', 'प्रो (₹2,999/माह)')}</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleApprove(u.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t('Approve', 'स्वीकृत करें')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(u.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      {t('Reject', 'अस्वीकार करें')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION B: ALL ACCOUNTS TABLE */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {t('All Canteen Accounts', 'सभी कैंटीन खाते')} ({filteredManagers.length})
            </h2>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('Search name, email, mess...', 'नाम, ईमेल, कैंटीन खोजें...')}
                  className="w-full sm:w-56 min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | EffectiveStatus)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="all">{t('All Statuses', 'सभी स्थितियां')}</option>
                <option value="active">{t('Active', 'सक्रिय')}</option>
                <option value="expiring">{t('Expiring', 'समाप्त होने वाले')}</option>
                <option value="pending">{t('Pending', 'लंबित')}</option>
                <option value="expired">{t('Expired', 'समाप्त')}</option>
                <option value="revoked">{t('Revoked', 'रद्द')}</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">{t('Name', 'नाम')}</th>
                  <th className="py-3 px-4">{t('Email', 'ईमेल')}</th>
                  <th className="py-3 px-4">{t('Mess', 'कैंटीन')}</th>
                  <th className="py-3 px-4">{t('Plan', 'प्लान')}</th>
                  <th className="py-3 px-4">{t('Sub End', 'समाप्ति तिथि')}</th>
                  <th className="py-3 px-4 text-right">{t('Days Left', 'शेष दिन')}</th>
                  <th className="py-3 px-4">{t('Status', 'स्थिति')}</th>
                  <th className="py-3 px-4 text-right">{t('Actions', 'विकल्प')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredManagers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      {t('No matching accounts found.', 'कोई खाता नहीं मिला।')}
                    </td>
                  </tr>
                ) : (
                  filteredManagers.map((u) => {
                    const st = getEffectiveStatus(u);
                    const daysLeft = getUserDaysLeft(u);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {u.name}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{u.email}</td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {u.mess_name}{' '}
                          <span className="text-xs font-mono-num text-slate-400">
                            #{u.mess_id}
                          </span>
                        </td>
                        <td className="py-3 px-4 uppercase text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {st === 'pending' ? '—' : u.plan}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                          {u.subscription_end ? formatDisplayDate(u.subscription_end, lang) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-xs whitespace-nowrap">
                          {daysLeft === null ? '—' : `${daysLeft}${t('d', ' दिन')}`}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{renderStatusBadge(st)}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setRenewTarget(u)}
                              title={t('Renew / Extend', 'नवीनीकरण / बढ़ाएं')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-colors cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              {t('Renew', 'नवीनीकरण')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSendReminder(u.id)}
                              title={t('Send Reminder', 'रिमाइंडर भेजें')}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 transition-colors cursor-pointer"
                            >
                              <Bell className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailsTarget(u)}
                              title={t('View Details', 'विवरण देखें')}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {st !== 'revoked' && (
                              <button
                                type="button"
                                onClick={() => handleRevoke(u.id)}
                                title={t('Revoke', 'रद्द करें')}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION C & D: EXPIRING SOON + REVENUE BREAKDOWN */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SECTION C: EXPIRING SOON */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {t('Expiring Soon (Next 7 days)', 'जल्द समाप्त होने वाले (अगले 7 दिन)')}
              </h2>
            </div>

            {metrics.expiringSoon.length === 0 ? (
              <p className="text-sm text-slate-500">
                {t(
                  'No subscriptions expiring in the next 7 days.',
                  'अगले 7 दिनों में कोई सदस्यता समाप्त नहीं हो रही है।'
                )}
              </p>
            ) : (
              <div className="space-y-3">
                {metrics.expiringSoon.map((u) => {
                  const left = getUserDaysLeft(u) ?? 0;
                  return (
                    <div
                      key={u.id}
                      className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {u.name} · {u.mess_name}
                        </p>
                        <p className="text-xs text-amber-800 font-mono-num mt-0.5 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {left} {t('days left', 'दिन शेष')} ({t('Ends', 'समाप्ति')}{' '}
                          {u.subscription_end ? formatDisplayDate(u.subscription_end, lang) : ''})
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSendReminder(u.id)}
                          className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-50 cursor-pointer"
                        >
                          {t('Send Reminder', 'रिमाइंडर भेजें')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRenew(u.id, 30)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800 cursor-pointer"
                        >
                          {t('Extend +30 days', '+30 दिन बढ़ाएं')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION D: REVENUE BREAKDOWN */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
              {t('Revenue Breakdown', 'आय का विवरण')}
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.planRevenue} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="plan" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip
                    formatter={(value: unknown) => [formatINR(Number(value || 0)), t('Revenue', 'आय')]}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                    {metrics.planRevenue.map((entry, idx) => (
                      <Cell
                        key={entry.plan}
                        fill={idx === 1 ? '#4338ca' : '#6366f1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-1 text-sm">
              <p className="font-bold text-slate-900 font-mono-num">
                {t('Total MRR', 'कुल मासिक आय')}: {formatINR(metrics.mrr)}/{t('month', 'माह')}
              </p>
              <p className="text-xs text-slate-500 font-mono-num">
                {t('If you have 100 canteens (Basic avg)', '100 कैंटीन होने पर (बेसिक औसत)')}:{' '}
                {formatINR(99900)}/{t('month', 'माह')}
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between text-xs text-slate-500">
          <span>
            {t('Logged in as Super Admin', 'सुपर एडमिन के रूप में लॉगिन')}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="font-semibold text-slate-700 hover:text-indigo-700 cursor-pointer"
          >
            {t('Logout', 'लॉगआउट')}
          </button>
        </div>
      </footer>

      {/* Renew/Extend Modal */}
      {renewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">
                {t('Renew / Extend Package', 'पैकेज नवीनीकरण / विस्तार')}
              </h3>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 mb-3">
              {t(
                `Select package and duration for ${renewTarget.name} (${renewTarget.mess_name}):`,
                `${renewTarget.name} (${renewTarget.mess_name}) के लिए पैकेज और अवधि चुनें:`
              )}
            </p>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                {t('Paid Package (Required)', 'पेड पैकेज (अनिवार्य)')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['basic', 'pro'] as UserPlan[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      const updated = updateUserPlan(renewTarget.id, p);
                      if (updated) {
                        setRenewTarget(updated);
                        loadUsers();
                        showToast(
                          t(
                            `Package updated to ${p.toUpperCase()}`,
                            `पैकेज ${p.toUpperCase()} में अपडेट हो गया`
                          ),
                          'info'
                        );
                      }
                    }}
                    className={`min-h-[42px] px-3 rounded-lg border text-xs font-semibold uppercase cursor-pointer transition-colors ${
                      renewTarget.plan === p
                        ? 'bg-indigo-700 border-indigo-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {p === 'basic'
                      ? t('Basic (₹999/mo)', 'बेसिक (₹999/माह)')
                      : t('Pro (₹2,999/mo)', 'प्रो (₹2,999/माह)')}
                  </button>
                ))}
              </div>
            </div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              {t('Extend Duration', 'अवधि बढ़ाएं')}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[7, 15, 30, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleRenew(renewTarget.id, d)}
                  className="min-h-[44px] rounded-xl border border-indigo-200 bg-indigo-50/70 text-indigo-800 font-semibold text-sm font-mono-num hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  +{d} {t('Days', 'दिन')}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {detailsTarget && detailsStats && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {t('Account Details', 'खाते का विवरण')}
              </h3>
              <button
                type="button"
                onClick={() => setDetailsTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">{t('Name', 'नाम')}</dt>
                <dd className="font-semibold text-slate-900">{detailsTarget.name}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">{t('Email', 'ईमेल')}</dt>
                <dd className="text-slate-800">{detailsTarget.email}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">{t('Phone', 'फोन')}</dt>
                <dd className="font-mono-num text-slate-800">{detailsTarget.phone || '—'}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">{t('Mess Name', 'मेस / कैंटीन नाम')}</dt>
                <dd className="font-semibold text-slate-900">
                  {detailsTarget.mess_name} (#{detailsTarget.mess_id})
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">{t('Package & Status', 'पैकेज और स्थिति')}</dt>
                <dd className="uppercase font-semibold text-indigo-700">
                  {detailsTarget.plan} · {getEffectiveStatus(detailsTarget)}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">{t('Subscription End', 'समाप्ति तिथि')}</dt>
                <dd className="font-mono-num text-slate-800">
                  {detailsTarget.subscription_end
                    ? formatDisplayDate(detailsTarget.subscription_end, lang)
                    : '—'}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">{t('Total Entries', 'कुल एंट्री')}</dt>
                <dd className="font-mono-num font-bold text-slate-900">
                  {detailsStats.totalEntries} {t('days', 'दिन')}
                </dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-slate-500">{t('Avg Attendance', 'औसत लोग')}</dt>
                <dd className="font-mono-num font-bold text-slate-900">
                  {detailsStats.avgAttendance} {t('people', 'लोग')}
                </dd>
              </div>
            </dl>
            <div className="mt-5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  seedAccountEntries(detailsTarget.mess_id, 35, 340);
                  loadUsers();
                  setDetailsTarget({ ...detailsTarget });
                  showToast(
                    t(
                      '35 days of realistic canteen data loaded!',
                      '35 दिनों का डेटा सफलतापूर्वक लोड हो गया!'
                    ),
                    'success'
                  );
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                {t('Load 35-Day Sample Data', '35 दिनों का सैंपल डेटा लोड करें')}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Change Admin Password Modal */}
      {pwdModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">
                {t('Change Admin Password', 'एडमिन पासवर्ड बदलें')}
              </h3>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              {t('Set a new password for Admin access:', 'एडमिन एक्सेस के लिए नया पासवर्ड सेट करें:')}
            </p>
            <input
              type="password"
              value={newAdminPwd}
              onChange={(e) => setNewAdminPwd(e.target.value)}
              placeholder={t('New password (min 4 chars)', 'नया पासवर्ड (कम से कम 4 अक्षर)')}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('Cancel', 'रद्द करें')}
              </button>
              <button
                type="button"
                onClick={handleSaveAdminPassword}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800 cursor-pointer"
              >
                {t('Save Password', 'पासवर्ड सेव करें')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
