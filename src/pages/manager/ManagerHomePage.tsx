import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  History,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { BottomNav } from '../../components/BottomNav';
import { KPICard } from '../../components/KPICard';
import { Navbar } from '../../components/Navbar';
import { PredictionCard } from '../../components/PredictionCard';
import { average, predict } from '../../lib/analysis';
import { useLanguage } from '../../lib/i18n';
import { getEntries, getPredictions, savePredictions } from '../../lib/storage';
import { Entry, Prediction } from '../../lib/types';
import { useManagerAuth } from '../../lib/useManagerAuth';
import { addDaysISO, getTodayISO } from '../../lib/utils';

export default function ManagerHomePage() {
  const { user, messId, ready, handleMarkAllRead, handleLogout } = useManagerAuth();
  const { t } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [tomorrowPrediction, setTomorrowPrediction] = useState<Prediction | null>(null);

  const today = getTodayISO();
  const yesterday = addDaysISO(today, -1);
  const tomorrow = addDaysISO(today, 1);

  useEffect(() => {
    if (!ready || !messId) return;
    const loadedEntries = getEntries(messId);
    setEntries(loadedEntries);

    const loadedPreds = getPredictions(messId);
    let tPred = loadedPreds.find((p) => p.date === tomorrow) || null;

    if (!tPred && loadedEntries.length >= 2) {
      const generated = predict(loadedEntries, tomorrow, {
        holiday: false,
        exam: false,
      });
      if (generated) {
        savePredictions(messId, [...loadedPreds, generated]);
        tPred = generated;
      }
    }
    setTomorrowPrediction(tPred);
  }, [ready, messId, tomorrow]);

  const stats = useMemo(() => {
    const accEntries = entries.filter((e) => e.accuracy !== null);
    const avgAcc = accEntries.length
      ? Math.round(average(accEntries.map((e) => e.accuracy as number)) * 10) / 10
      : null;

    const last7 = entries.slice(-7);
    const last7Avg = last7.length
      ? Math.round(average(last7.map((e) => e.actual)))
      : null;

    const yesterdayMissing = !entries.some((e) => e.date === yesterday);

    return { avgAcc, last7Avg, yesterdayMissing };
  }, [entries, yesterday]);

  if (!ready || !user) return null;

  const navCards = [
    {
      title: t("Today's Entry", 'आज का हिसाब'),
      desc: t('Pick date & log people count', 'तारीख चुनें और लोगों की संख्या भरें'),
      to: `/m/${messId}/entry`,
      icon: PlusCircle,
    },
    {
      title: t('Dashboard', 'डैशबोर्ड'),
      desc: t('Charts, trends & accuracy', 'चार्ट, ट्रेंड और सटीकता देखें'),
      to: `/m/${messId}/dashboard`,
      icon: BarChart3,
    },
    {
      title: t('Patterns', 'पैटर्न और सुझाव'),
      desc: t('Day-wise trends & cooking plan', 'दिन-वार ट्रेंड और कल का प्लान'),
      to: `/m/${messId}/insights`,
      icon: Sparkles,
    },
    {
      title: t('History', 'इतिहास'),
      desc: t('Edit or review past entries', 'पुरानी एंट्री देखें या बदलें'),
      to: `/m/${messId}/history`,
      icon: History,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-10">
      <Navbar
        user={user}
        onMarkAllRead={handleMarkAllRead}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Missing Yesterday Entry Alert */}
        {stats.yesterdayMissing && (
          <div className="rounded-xl bg-orange-50 border border-orange-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-medium text-orange-950">
              <AlertCircle className="w-5 h-5 text-orange-600 shrink-0" />
              <span>
                {t("Yesterday's entry is missing.", 'कल की एंट्री अभी नहीं भरी गई है।')}
              </span>
            </div>
            <Link
              to={`/m/${messId}/entry?date=${yesterday}`}
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
            >
              {t('Fill Now', 'अभी भरें')}
            </Link>
          </div>
        )}

        {/* BIG CARD: AAJ KA PLAN */}
        <PredictionCard
          messId={messId}
          prediction={tomorrowPrediction}
          entriesCount={entries.length}
        />

        {/* 3 Quick Stat Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KPICard
            label={t('Total entries', 'कुल एंट्री')}
            value={`${entries.length} ${t('days', 'दिन')}`}
            subtext={t('Logged attendance records', 'दर्ज उपस्थिति रिकॉर्ड')}
          />
          <KPICard
            label={t('Avg accuracy', 'औसत सटीकता')}
            value={stats.avgAcc !== null ? `${stats.avgAcc}%` : '—'}
            subtext={
              stats.avgAcc !== null
                ? t('Prediction vs actual score', 'अनुमान बनाम वास्तविक स्कोर')
                : t('Available after 2+ days', '2+ दिन बाद उपलब्ध')
            }
            tone={
              stats.avgAcc === null
                ? 'default'
                : stats.avgAcc >= 85
                ? 'green'
                : stats.avgAcc >= 70
                ? 'amber'
                : 'red'
            }
          />
          <KPICard
            label={t('Last 7 days avg', 'पिछले 7 दिन का औसत')}
            value={stats.last7Avg !== null ? `${stats.last7Avg}` : '—'}
            subtext={t('Average people / day', 'औसत लोग प्रति दिन')}
            tone={stats.last7Avg !== null ? 'indigo' : 'default'}
          />
        </section>

        {/* 4 Navigation Buttons (2x2 Grid) */}
        <section>
          <h2 className="text-sm font-semibold text-slate-600 mb-3">
            {t('Quick Actions', 'त्वरित विकल्प')}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {navCards.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group rounded-2xl bg-white border border-slate-200 p-5 hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors flex flex-col justify-between min-h-[120px]"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center group-hover:bg-indigo-700 group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="mt-4">
                    <p className="text-base font-bold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <BottomNav messId={messId} />
    </div>
  );
}
