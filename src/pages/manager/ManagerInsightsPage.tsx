import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarRange,
  Lightbulb,
  TrendingDown,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { BottomNav } from '../../components/BottomNav';
import { Navbar } from '../../components/Navbar';
import { computeInsights, predict } from '../../lib/analysis';
import { useLanguage } from '../../lib/i18n';
import { getEntries } from '../../lib/storage';
import { Entry } from '../../lib/types';
import { useManagerAuth } from '../../lib/useManagerAuth';
import { addDaysISO, formatDayName, getTodayISO } from '../../lib/utils';

export default function ManagerInsightsPage() {
  const { user, messId, ready, handleMarkAllRead, handleLogout } = useManagerAuth();
  const { lang, t } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    if (!ready || !messId) return;
    setEntries(getEntries(messId));
  }, [ready, messId]);

  const insights = useMemo(() => computeInsights(entries), [entries]);
  const tomorrowPlan = useMemo(() => {
    if (entries.length < 2) return null;
    const tomorrow = addDaysISO(getTodayISO(), 1);
    return predict(entries, tomorrow, { holiday: false, exam: false });
  }, [entries]);

  if (!ready || !user) return null;

  const qualityStyles: Record<string, string> = {
    'Data kam hai': 'bg-amber-50 text-amber-800 border-amber-200',
    Improving: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    Good: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'Excellent confidence': 'bg-emerald-100 text-emerald-900 border-emerald-300',
  };

  const qualityLabels: Record<string, string> = {
    'Data kam hai': t('Low data', 'डेटा कम है'),
    Improving: t('Improving', 'सुधार हो रहा है'),
    Good: t('Good', 'अच्छा'),
    'Excellent confidence': t('Excellent confidence', 'उत्कृष्ट सटीकता'),
  };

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
              {t('Patterns & Insights', 'पैटर्न और सुझाव')}
            </h1>
            <p className="text-sm text-slate-500">
              {t(
                "Auto-generated patterns and tomorrow's cooking plan from your logs",
                'आपके वास्तविक डेटा से ऑटो-जेनरेटेड पैटर्न और कल के खाने के सुझाव'
              )}
            </p>
          </div>
          {insights && (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold self-start ${
                qualityStyles[insights.qualityTier]
              }`}
            >
              <Award className="w-4 h-4" />
              <span>
                {t('Data Quality', 'डेटा गुणवत्ता')}: {qualityLabels[insights.qualityTier]}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {entries.length} {t('days', 'दिन')}
              </span>
            </div>
          )}
        </div>

        {!insights ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
            <p className="text-base font-semibold text-slate-800">
              {t('Add data to view patterns', 'पैटर्न देखने के लिए डेटा जोड़ें')}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {t(
                "Sunday dips, Friday peaks, and tomorrow's cooking plan calculate automatically as you log entries.",
                'दैनिक एंट्री बढ़ने पर रविवार की कमी, शुक्रवार की भीड़ और कल का प्लान अपने आप दिखेगा।'
              )}
            </p>
            <Link
              to={`/m/${messId}/entry`}
              className="mt-5 inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800"
            >
              {t('Log Entry', 'एंट्री दर्ज करें')}
            </Link>
          </div>
        ) : (
          <>
            {/* Auto-generated insight cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{t('Sunday Pattern', 'रविवार पैटर्न')}</span>
                  <TrendingDown className="w-4 h-4 text-amber-600" />
                </div>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {t('Sunday average', 'रविवार औसत')}:{' '}
                  <span className="font-mono-num">{insights.sundayAvg}</span>{' '}
                  {t('people', 'लोग')}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  ({Math.abs(insights.sundayDiffPct)}%{' '}
                  {insights.sundayDiffPct <= 0
                    ? t('below', 'कम,')
                    : t('above', 'अधिक,')}{' '}
                  {t('normal avg', 'सामान्य औसत')} {insights.baseAvg})
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{t('Peak Rush Day', 'सबसे ज़्यादा भीड़ वाला दिन')}</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {t('Friday peak', 'शुक्रवार पीक')}:{' '}
                  <span className="font-mono-num">{insights.fridayAvg}</span>{' '}
                  {t('people', 'लोग')}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  ({Math.abs(insights.fridayDiffPct)}%{' '}
                  {insights.fridayDiffPct >= 0
                    ? t('above normal', 'सामान्य से अधिक')
                    : t('below normal', 'सामान्य से कम')}
                  )
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{t('Monday Attendance', 'सोमवार उपस्थिति')}</span>
                  <TrendingDown className="w-4 h-4 text-slate-400" />
                </div>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {t('Monday low', 'सोमवार औसत')}:{' '}
                  <span className="font-mono-num">{insights.mondayAvg}</span>{' '}
                  {t('people', 'लोग')}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {t('Lowest day overall', 'सबसे कम वाला दिन')}:{' '}
                  {formatDayName(insights.lowDay.day, lang)} ({insights.lowDay.avg}{' '}
                  {t('people', 'लोग')})
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <p className="text-xs text-slate-500">{t('Peak / Exam Week Effect', 'भीड़ / परीक्षा सप्ताह प्रभाव')}</p>
                <p className="mt-2 text-lg font-bold text-slate-900 font-mono-num">
                  {t('Peak / Exam week', 'भीड़ / परीक्षा सप्ताह')}:{' '}
                  {insights.examEffect >= 0
                    ? `+${insights.examEffect}`
                    : insights.examEffect}{' '}
                  {t('people', 'लोग')}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {t('Average change vs normal days', 'सामान्य दिनों की तुलना में बदलाव')}
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <p className="text-xs text-slate-500">{t('Holiday Effect', 'छुट्टी का प्रभाव')}</p>
                <p className="mt-2 text-lg font-bold text-slate-900 font-mono-num">
                  {t('Holiday effect', 'छुट्टी प्रभाव')}:{' '}
                  {insights.holidayEffect >= 0
                    ? `+${insights.holidayEffect}`
                    : insights.holidayEffect}{' '}
                  {t('people', 'लोग')}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {t('Attendance shift on holidays', 'छुट्टी के दिनों में उपस्थिति बदलाव')}
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{t('Weekly Range', 'साप्ताहिक अंतर')}</span>
                  <CalendarRange className="w-4 h-4 text-indigo-600" />
                </div>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {formatDayName(insights.lowDay.day, lang)} – {formatDayName(insights.peakDay.day, lang)}
                </p>
                <p className="mt-1 text-xs text-slate-600 font-mono-num">
                  {insights.lowDay.avg} → {insights.peakDay.avg} {t('people', 'लोग')}
                </p>
              </div>
            </section>

            {/* Recommendations + Tomorrow Cooking Guide */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-2xl bg-white border border-slate-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-5 h-5 text-amber-500" />
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('Prediction Recommendations', 'अनुमान आधारित सुझाव')}
                  </h2>
                </div>
                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    {t('Cook', 'रविवार को')}{' '}
                    <span className="font-bold font-mono-num text-indigo-700">
                      {Math.max(10, Math.abs(insights.sundayDiffPct))}%
                    </span>{' '}
                    {t(
                      'less on Sundays compared to your normal days.',
                      'कम खाना बनाएं क्योंकि सामान्य दिनों से भीड़ कम रहती है।'
                    )}
                  </li>
                  <li className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    {t('Prepare', 'भीड़ / परीक्षा सप्ताह में')}{' '}
                    <span className="font-bold font-mono-num text-indigo-700">
                      {Math.max(
                        8,
                        Math.round((Math.abs(insights.examEffect) / insights.baseAvg) * 100)
                      )}%
                    </span>{' '}
                    {t(
                      'more food during peak/exam weeks to prevent shortages.',
                      'अधिक खाना तैयार रखें ताकि कमी न पड़े।'
                    )}
                  </li>
                  <li className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    {formatDayName(insights.peakDay.day, lang)}{' '}
                    {t('is your busiest day (avg', 'सबसे ज़्यादा भीड़ वाला दिन है (औसत')}{' '}
                    <span className="font-mono-num font-semibold">
                      {insights.peakDay.avg} {t('people', 'लोग')}
                    </span>
                    ) — {t('keep extra prep ready.', 'अतिरिक्त तैयारी रखें।')}
                  </li>
                </ul>
              </section>

              <section className="rounded-2xl bg-gradient-to-br from-indigo-800 to-purple-900 text-white p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-indigo-200 text-xs font-semibold tracking-wider">
                    <Utensils className="w-4 h-4" />
                    <span>{t("TOMORROW'S KITCHEN PLAN", 'कल की रसोई योजना')}</span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold">
                    {tomorrowPlan
                      ? `${formatDayName(tomorrowPlan.day, lang)} · ${tomorrowPlan.predicted} ${t('people', 'लोग')}`
                      : t('Add 2+ days for prediction', 'अनुमान के लिए 2+ दिन जोड़ें')}
                  </h2>
                </div>

                {tomorrowPlan && (
                  <div className="mt-6 grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                      <p className="text-xs text-indigo-200">{t('Rice', 'चावल')}</p>
                      <p className="mt-1 text-2xl font-bold font-mono-num">
                        {tomorrowPlan.food.chawal} kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                      <p className="text-xs text-indigo-200">{t('Roti', 'रोटी')}</p>
                      <p className="mt-1 text-2xl font-bold font-mono-num">
                        {tomorrowPlan.food.roti} {t('pcs', 'नग')}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                      <p className="text-xs text-indigo-200">{t('Curry / Sabzi', 'सब्जी')}</p>
                      <p className="mt-1 text-2xl font-bold font-mono-num">
                        {tomorrowPlan.food.sabzi} kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                      <p className="text-xs text-indigo-200">{t('Dal', 'दाल')}</p>
                      <p className="mt-1 text-2xl font-bold font-mono-num">
                        {tomorrowPlan.food.dal} kg
                      </p>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      <BottomNav messId={messId} />
    </div>
  );
}
