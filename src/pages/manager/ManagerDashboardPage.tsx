import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BottomNav } from '../../components/BottomNav';
import { KPICard } from '../../components/KPICard';
import { Navbar } from '../../components/Navbar';
import { analyze, average } from '../../lib/analysis';
import { useLanguage } from '../../lib/i18n';
import { getEntries } from '../../lib/storage';
import { Entry } from '../../lib/types';
import { useManagerAuth } from '../../lib/useManagerAuth';
import { formatDayName, formatShortDate } from '../../lib/utils';

export default function ManagerDashboardPage() {
  const { user, messId, ready, handleMarkAllRead, handleLogout } = useManagerAuth();
  const { lang, t } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    if (!ready || !messId) return;
    setEntries(getEntries(messId));
  }, [ready, messId]);

  const dashboardData = useMemo(() => {
    const analysis = analyze(entries);
    const avgAttendance = analysis ? Math.round(analysis.baseAvg) : 0;
    const accList = entries.filter((e) => e.accuracy !== null);
    const avgAccuracy = accList.length
      ? Math.round(average(accList.map((e) => e.accuracy as number)) * 10) / 10
      : null;

    const last14 = entries.slice(-14).map((e) => ({
      date: formatShortDate(e.date, lang),
      predicted: e.predicted > 0 ? e.predicted : null,
      actual: e.actual,
    }));

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const dayWise = days.map((d) => {
      const val = analysis ? Math.round(analysis.dayAvg[d]) : 0;
      return {
        day: formatDayName(d, lang).slice(0, 3),
        avg: val,
        aboveAvg: val >= avgAttendance,
      };
    });

    const peakDayObj = [...dayWise].sort((a, b) => b.avg - a.avg)[0];

    const last10Acc = accList.slice(-10).map((e) => ({
      date: formatShortDate(e.date, lang),
      accuracy: e.accuracy as number,
    }));

    const recent7 = [...entries].slice(-7).reverse();

    return {
      avgAttendance,
      avgAccuracy,
      peakDayLabel: peakDayObj ? `${peakDayObj.day} (${peakDayObj.avg})` : '—',
      last14,
      dayWise,
      last10Acc,
      recent7,
    };
  }, [entries, lang]);

  if (!ready || !user) return null;

  function renderAccBadge(acc: number | null) {
    if (acc === null) return <span className="text-slate-400">—</span>;
    const cls =
      acc >= 85
        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
        : acc >= 70
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-red-50 text-red-800 border-red-200';
    return (
      <span
        className={`inline-flex px-2 py-0.5 rounded-md border text-xs font-mono-num font-semibold ${cls}`}
      >
        {acc}%
      </span>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-10">
      <Navbar
        user={user}
        onMarkAllRead={handleMarkAllRead}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t('Dashboard', 'डैशबोर्ड')}
            </h1>
            <p className="text-sm text-slate-500">
              {t(
                'Headcount trends and prediction accuracy',
                'उपस्थिति ट्रेंड और अनुमान की सटीकता का विश्लेषण'
              )}
            </p>
          </div>
          <Link
            to={`/m/${messId}/entry`}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800 transition-colors self-start sm:self-auto"
          >
            {t("+ Today's Entry", '+ आज का हिसाब')}
          </Link>
        </div>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <KPICard
            label={t('Total entries', 'कुल एंट्री')}
            value={`${entries.length} ${t('days', 'दिन')}`}
          />
          <KPICard
            label={t('Avg attendance', 'औसत उपस्थिति')}
            value={entries.length ? `${dashboardData.avgAttendance}` : '—'}
            subtext={t('people / day', 'लोग / दिन')}
          />
          <KPICard
            label={t('Avg accuracy', 'औसत सटीकता')}
            value={
              dashboardData.avgAccuracy !== null
                ? `${dashboardData.avgAccuracy}%`
                : '—'
            }
            tone={
              dashboardData.avgAccuracy === null
                ? 'default'
                : dashboardData.avgAccuracy >= 85
                ? 'green'
                : dashboardData.avgAccuracy >= 70
                ? 'amber'
                : 'red'
            }
          />
          <KPICard
            label={t('Peak rush day', 'सबसे ज़्यादा भीड़')}
            value={entries.length ? dashboardData.peakDayLabel : '—'}
            subtext={t('Highest avg day', 'सर्वाधिक औसत वाला दिन')}
            tone="indigo"
          />
        </section>

        {entries.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
            <p className="text-base font-semibold text-slate-800">
              {t('No entries logged yet', 'अभी कोई एंट्री दर्ज नहीं है')}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {t(
                'Add your first daily entry to view charts and trends.',
                'चार्ट और ट्रेंड देखने के लिए पहली दैनिक एंट्री भरें।'
              )}
            </p>
            <Link
              to={`/m/${messId}/entry`}
              className="mt-5 inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800"
            >
              {t('Log First Entry', 'पहली एंट्री भरें')}
            </Link>
          </div>
        ) : (
          <>
            {/* Chart 1 */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  {t('Predicted vs Actual — Last 14 days', 'अनुमान बनाम वास्तविक — पिछले 14 दिन')}
                </h2>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 h-0.5 bg-indigo-700 inline-block" /> {t('Actual', 'वास्तविक')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 border-t-2 border-dashed border-amber-500 inline-block" />{' '}
                    {t('Predicted', 'अनुमानित')}
                  </span>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={dashboardData.last14}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      name={t('Actual', 'वास्तविक')}
                      stroke="#4338ca"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#4338ca' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      name={t('Predicted', 'अनुमानित')}
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 3, fill: '#f59e0b' }}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 2 */}
              <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-900 mb-1">
                  {t('Day-wise average attendance', 'दिन-वार औसत उपस्थिति')}
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  {t(
                    `Indigo: above average · Slate: below average (${dashboardData.avgAttendance})`,
                    `नीला: औसत से अधिक · स्लेट: औसत से कम (${dashboardData.avgAttendance})`
                  )}
                </p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dashboardData.dayWise}
                      margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <ReferenceLine
                        y={dashboardData.avgAttendance}
                        stroke="#94a3b8"
                        strokeDasharray="3 3"
                      />
                      <Bar dataKey="avg" name={t('Avg People', 'औसत लोग')} radius={[6, 6, 0, 0]}>
                        {dashboardData.dayWise.map((entry) => (
                          <Cell
                            key={entry.day}
                            fill={entry.aboveAvg ? '#4338ca' : '#94a3b8'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Chart 3 */}
              <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-900 mb-1">
                  {t('Accuracy trend (last 10 days)', 'सटीकता ट्रेंड (पिछले 10 दिन)')}
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  {t('Green 85%+ · Amber 70–85% · Red <70%', 'हरा 85%+ · पीला 70–85% · लाल <70%')}
                </p>
                {dashboardData.last10Acc.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-sm text-slate-400">
                    {t(
                      'Accuracy trend appears after the 3rd entry.',
                      'सटीकता ट्रेंड तीसरी एंट्री के बाद दिखेगा।'
                    )}
                  </div>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={dashboardData.last10Acc}
                        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip
                          formatter={(val: unknown) => [`${val}%`, t('Accuracy', 'सटीकता')]}
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '12px',
                          }}
                        />
                        <ReferenceLine y={85} stroke="#16a34a" strokeDasharray="3 3" />
                        <ReferenceLine y={70} stroke="#d97706" strokeDasharray="3 3" />
                        <Line
                          type="monotone"
                          dataKey="accuracy"
                          stroke="#334155"
                          strokeWidth={2}
                          dot={(props) => {
                            const { cx, cy, payload } = props;
                            if (cx == null || cy == null) return <g key={String(payload?.date)} />;
                            const val = payload.accuracy as number;
                            const fill =
                              val >= 85 ? '#16a34a' : val >= 70 ? '#d97706' : '#dc2626';
                            return (
                              <circle
                                key={`dot-${payload.date}`}
                                cx={cx}
                                cy={cy}
                                r={5}
                                fill={fill}
                                stroke="#fff"
                                strokeWidth={1.5}
                              />
                            );
                          }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>

            {/* Table: Recent 7 entries */}
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {t('Recent 7 entries', 'पिछली 7 एंट्री')}
                </h2>
                <Link
                  to={`/m/${messId}/history`}
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                >
                  {t('View all →', 'सभी देखें →')}
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-4">{t('Date', 'तारीख')}</th>
                      <th className="py-3 px-4">{t('Day', 'दिन')}</th>
                      <th className="py-3 px-4 text-right">{t('Predicted', 'अनुमान')}</th>
                      <th className="py-3 px-4 text-right">{t('Actual', 'वास्तविक')}</th>
                      <th className="py-3 px-4 text-right">{t('Diff', 'अंतर')}</th>
                      <th className="py-3 px-4 text-right">{t('Accuracy', 'सटीकता')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {dashboardData.recent7.map((e) => {
                      const diff = e.predicted > 0 ? e.actual - e.predicted : null;
                      return (
                        <tr key={e.date} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                            {e.date}
                          </td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                            {formatDayName(e.day, lang)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                            {e.predicted > 0 ? e.predicted : '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                            {e.actual}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-600">
                            {diff === null ? '—' : diff > 0 ? `+${diff}` : `${diff}`}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {renderAccBadge(e.accuracy)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      <BottomNav messId={messId} />
    </div>
  );
}
