import { Link } from 'react-router-dom';
import { CalendarDays, Users, Utensils, ArrowRight } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { Prediction } from '../lib/types';
import { formatDayName, formatDisplayDate } from '../lib/utils';

interface PredictionCardProps {
  messId: string;
  prediction: Prediction | null;
  entriesCount: number;
}

export function PredictionCard({ messId, prediction, entriesCount }: PredictionCardProps) {
  const { lang, t } = useLanguage();

  if (entriesCount < 2 || !prediction) {
    return (
      <section className="rounded-2xl bg-gradient-to-br from-indigo-700 to-purple-800 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-semibold tracking-wider text-indigo-200">
            {t("TOMORROW'S PLAN", 'कल का प्लान')}
          </span>
          <Utensils className="w-5 h-5 text-indigo-200" />
        </div>
        <h2 className="mt-4 text-xl sm:text-2xl font-bold text-balance">
          {t(
            'Not enough data yet. Predictions start after 2 days of entries.',
            'अभी डेटा कम है। 2 दिन की एंट्री के बाद अनुमान शुरू होगा।'
          )}
        </h2>
        <p className="mt-2 text-sm text-indigo-100 max-w-xl">
          {t(
            `You have logged ${entriesCount} day(s) so far. Add at least 2 days to calculate tomorrow's headcount and food quantities.`,
            `अभी तक ${entriesCount} दिन का हिसाब दर्ज है। कल आने वाले लोगों और खाने की सही मात्रा निकालने के लिए कम से कम 2 दिन का डेटा जोड़ें।`
          )}
        </p>
        <div className="mt-6">
          <Link
            to={`/m/${messId}/entry`}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-indigo-900 font-semibold text-sm hover:bg-indigo-50 transition-colors"
          >
            {t("Log Today's Entry", 'आज का हिसाब भरें')}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    );
  }

  const foodItems = [
    { label: t('Rice', 'चावल'), value: `${prediction.food.chawal} kg` },
    { label: t('Roti', 'रोटी'), value: `${prediction.food.roti} ${t('pcs', 'नग')}` },
    { label: t('Curry / Sabzi', 'सब्जी'), value: `${prediction.food.sabzi} kg` },
    { label: t('Dal', 'दाल'), value: `${prediction.food.dal} kg` },
  ];

  return (
    <section className="rounded-2xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-purple-900 text-white p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-200">
        <span className="font-semibold tracking-wider">
          {t("TOMORROW'S PLAN", 'कल का प्लान')}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono-num">
          <CalendarDays className="w-3.5 h-3.5" />
          {formatDayName(prediction.day, lang)} · {formatDisplayDate(prediction.date, lang)}
        </span>
      </div>

      <div className="mt-5 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-sm text-indigo-100 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-indigo-200" />
            {t('Expected people tomorrow', 'कल आने वाले अनुमानित लोग')}
          </p>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-5xl sm:text-6xl font-extrabold font-mono-num tracking-tight">
              {prediction.predicted}
            </span>
            <span className="text-sm font-mono-num text-indigo-200">
              {t('Range', 'अनुमान सीमा')}: {prediction.range_low} – {prediction.range_high}
            </span>
          </div>
          <p className="mt-2 text-xs text-indigo-200">
            {t(
              `Based on ${entriesCount} days of data`,
              `${entriesCount} दिनों के डेटा पर आधारित`
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:w-[440px]">
          {foodItems.map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-3 backdrop-blur-sm"
            >
              <p className="text-xs text-indigo-200">{item.label}</p>
              <p className="mt-1 text-lg font-bold font-mono-num text-white">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
