import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Calendar, Check, Save, Users } from 'lucide-react';
import { BottomNav } from '../../components/BottomNav';
import { Navbar } from '../../components/Navbar';
import { useToast } from '../../components/Toast';
import { recalculateHistory } from '../../lib/analysis';
import { useLanguage } from '../../lib/i18n';
import { getEntries, saveEntries, savePredictions } from '../../lib/storage';
import { Entry } from '../../lib/types';
import { useManagerAuth } from '../../lib/useManagerAuth';
import {
  addDaysISO,
  formatDayName,
  formatDisplayDate,
  getDayName,
  getTodayISO,
} from '../../lib/utils';

export default function ManagerEntryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const { lang, t } = useLanguage();
  const { user, messId, ready, handleMarkAllRead, handleLogout } = useManagerAuth();

  const today = getTodayISO();
  const yesterday = addDaysISO(today, -1);

  const [entryDate, setEntryDate] = useState(searchParams.get('date') || today);
  const [actual, setActual] = useState('');
  const [holiday, setHoliday] = useState(false);
  const [examWeek, setExamWeek] = useState(false);
  const [hasExistingForDate, setHasExistingForDate] = useState(false);
  const [error, setError] = useState('');
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  useEffect(() => {
    const paramDate = searchParams.get('date');
    if (paramDate) {
      setEntryDate(paramDate);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!ready || !messId || !entryDate) return;
    const entries = getEntries(messId);
    const existing = entries.find((e) => e.date === entryDate);
    if (existing) {
      setActual(String(existing.actual));
      setHoliday(existing.holiday);
      setExamWeek(existing.exam_week);
      setHasExistingForDate(true);
    } else {
      setActual('');
      setHoliday(false);
      setExamWeek(false);
      setHasExistingForDate(false);
    }
  }, [ready, messId, entryDate]);

  function commitSave() {
    const actualNum = Number(actual);
    const existingEntries = getEntries(messId);

    const newEntry: Entry = {
      date: entryDate,
      day: getDayName(entryDate),
      holiday,
      exam_week: examWeek,
      predicted: 0,
      actual: actualNum,
      prepared_kg: 0,
      wasted_kg: 0,
      accuracy: null,
      submitted_at: new Date().toISOString(),
    };

    const filteredEntries = existingEntries.filter((e) => e.date !== entryDate);
    const rawNext = [...filteredEntries, newEntry].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const recalculated = recalculateHistory(rawNext);
    saveEntries(messId, recalculated.entries);
    savePredictions(messId, recalculated.predictions);

    const savedEntry = recalculated.entries.find((e) => e.date === entryDate);
    const accuracyVal = savedEntry?.accuracy ?? null;

    if (accuracyVal !== null) {
      showToast(
        t(
          `Saved! Tomorrow's plan updated (Accuracy: ${accuracyVal}%)`,
          `सेव हो गया! कल का प्लान अपडेट हो गया (सटीकता: ${accuracyVal}%)`
        ),
        'success'
      );
    } else if (recalculated.entries.length >= 2) {
      showToast(
        t(
          "Saved! Tomorrow's cooking prediction is ready",
          'सेव हो गया! कल का खाना बनाने का अनुमान तैयार है'
        ),
        'success'
      );
    } else {
      showToast(
        t(
          'Saved! Add 1 more day of headcount for tomorrow’s prediction',
          'सेव हो गया! कल के अनुमान के लिए 1 दिन और लोगों की संख्या जोड़ें'
        ),
        'success'
      );
    }

    navigate(`/m/${messId}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!entryDate) {
      setError(t('Please select a date.', 'कृपया तारीख चुनें।'));
      return;
    }

    const actualNum = Number(actual);
    if (!actual || isNaN(actualNum) || actualNum <= 0) {
      setError(t('Please enter a valid people count.', 'लोगों की सही संख्या दर्ज करें।'));
      return;
    }

    const entries = getEntries(messId);
    const exists = entries.some((item) => item.date === entryDate);
    if (exists) {
      setConfirmOverwrite(true);
      return;
    }

    commitSave();
  }

  if (!ready || !user) return null;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-10">
      <Navbar
        user={user}
        onMarkAllRead={handleMarkAllRead}
        onLogout={handleLogout}
      />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="mb-6">
          <p className="text-xs font-medium text-indigo-700">
            {t('Daily Headcount Entry', 'दैनिक लोगों की एंट्री')}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
            {t('Log People Served', 'खाने वालों की संख्या दर्ज करें')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t(
              'Just pick a date and enter how many people ate — the app predicts tomorrow’s full cooking plan.',
              'बस तारीख चुनें और बताएं कितने लोग आए — कल क्या और कितना बनाना है, ऐप खुद बताएगा।'
            )}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-8 space-y-6"
        >
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* Proper Date Selector */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label
                htmlFor="entry-date"
                className="text-sm font-semibold text-slate-800 flex items-center gap-1.5"
              >
                <Calendar className="w-4 h-4 text-indigo-700" />
                <span>{t('Select Date', 'तारीख चुनें')}</span>
              </label>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEntryDate(today)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    entryDate === today
                      ? 'bg-indigo-700 border-indigo-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {t('Today', 'आज')}
                </button>
                <button
                  type="button"
                  onClick={() => setEntryDate(yesterday)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    entryDate === yesterday
                      ? 'bg-indigo-700 border-indigo-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {t('Yesterday', 'कल')}
                </button>
              </div>
            </div>

            <input
              id="entry-date"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="w-full min-h-[50px] px-4 py-2.5 rounded-xl border border-slate-300 text-base font-semibold font-mono-num bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
            />
            {entryDate && (
              <p className="mt-1.5 text-xs text-slate-500 flex items-center justify-between gap-2">
                <span>
                  {formatDayName(getDayName(entryDate), lang)} · {formatDisplayDate(entryDate, lang)}
                </span>
                {hasExistingForDate && (
                  <span className="text-amber-700 font-medium">
                    {t('Entry exists for this date', 'इस तारीख की एंट्री पहले से मौजूद है')}
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Headcount Only */}
          <div>
            <label
              htmlFor="entry-people"
              className="text-sm font-semibold text-slate-800 mb-2 flex items-center gap-1.5"
            >
              <Users className="w-4 h-4 text-indigo-700" />
              <span>{t('How many people ate?', 'कितने लोग खाना खाने आए?')}</span>
            </label>
            <input
              id="entry-people"
              type="number"
              min={1}
              required
              autoFocus
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              placeholder={t('e.g. 320', 'जैसे: 320')}
              className="w-full min-h-[58px] px-4 py-3 rounded-xl border border-slate-300 text-2xl font-bold font-mono-num focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
            />
          </div>

          {/* Optional Day Context */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setHoliday((v) => !v)}
              aria-pressed={holiday}
              className={`min-h-[48px] px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                holiday
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{t('Is it a holiday?', 'क्या आज छुट्टी है?')}</span>
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                  holiday
                    ? 'bg-indigo-700 border-indigo-700 text-white'
                    : 'bg-white border-slate-300'
                }`}
              >
                {holiday && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setExamWeek((v) => !v)}
              aria-pressed={examWeek}
              className={`min-h-[48px] px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                examWeek
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{t('Peak / Exam week ongoing?', 'भीड़ / परीक्षा सप्ताह चल रहा है?')}</span>
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                  examWeek
                    ? 'bg-indigo-700 border-indigo-700 text-white'
                    : 'bg-white border-slate-300'
                }`}
              >
                {examWeek && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          </div>

          <button
            type="submit"
            className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-indigo-700 text-white font-bold text-base hover:bg-indigo-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-5 h-5" />
            {t('Save & Update Prediction', 'सेव करें और कल का अनुमान पाएं')}
          </button>
        </form>
      </main>

      {confirmOverwrite && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2.5 text-amber-700 mb-2">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-base font-bold text-slate-900">
                {t('Entry already exists', 'एंट्री पहले से मौजूद है')}
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              {t(
                `An entry for ${formatDisplayDate(entryDate, lang)} is already saved. Overwrite with the new headcount?`,
                `${formatDisplayDate(entryDate, lang)} की एंट्री पहले से सेव है। क्या आप नई संख्या से बदलना चाहते हैं?`
              )}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOverwrite(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('Cancel', 'रद्द करें')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOverwrite(false);
                  commitSave();
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800 cursor-pointer"
              >
                {t('Overwrite', 'बदलें')}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav messId={messId} />
    </div>
  );
}
