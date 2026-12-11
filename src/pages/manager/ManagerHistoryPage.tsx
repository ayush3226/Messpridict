import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { BottomNav } from '../../components/BottomNav';
import { Navbar } from '../../components/Navbar';
import { useToast } from '../../components/Toast';
import { recalculateHistory } from '../../lib/analysis';
import { useLanguage } from '../../lib/i18n';
import { getEntries, saveEntries, savePredictions } from '../../lib/storage';
import { Entry } from '../../lib/types';
import { useManagerAuth } from '../../lib/useManagerAuth';
import { formatDayName } from '../../lib/utils';

const PAGE_SIZE = 30;

export default function ManagerHistoryPage() {
  const { user, messId, ready, handleMarkAllRead, handleLogout } = useManagerAuth();
  const { showToast } = useToast();
  const { lang, t } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [page, setPage] = useState(1);

  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editActual, setEditActual] = useState('');
  const [editHoliday, setEditHoliday] = useState(false);
  const [editExam, setEditExam] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!ready || !messId) return;
    setEntries(getEntries(messId));
  }, [ready, messId]);

  const sortedLatestFirst = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date)),
    [entries]
  );

  const totalPages = Math.max(1, Math.ceil(sortedLatestFirst.length / PAGE_SIZE));
  const paginated = sortedLatestFirst.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  function startEdit(entry: Entry) {
    setEditingDate(entry.date);
    setEditActual(String(entry.actual));
    setEditHoliday(entry.holiday);
    setEditExam(entry.exam_week);
  }

  function saveEdit(date: string) {
    const num = Number(editActual);
    if (!editActual || isNaN(num) || num <= 0) {
      showToast(
        t('People count must be greater than 0', 'लोगों की संख्या 0 से अधिक होनी चाहिए'),
        'error'
      );
      return;
    }

    const updatedRaw = entries.map((e) =>
      e.date === date
        ? { ...e, actual: num, holiday: editHoliday, exam_week: editExam }
        : e
    );
    const recalculated = recalculateHistory(updatedRaw);
    saveEntries(messId, recalculated.entries);
    savePredictions(messId, recalculated.predictions);
    setEntries(recalculated.entries);
    setEditingDate(null);
    showToast(
      t('Entry updated and accuracy recalculated', 'एंट्री अपडेट हो गई और सटीकता पुनः गणना की गई'),
      'success'
    );
  }

  function confirmDelete(date: string) {
    const remaining = entries.filter((e) => e.date !== date);
    const recalculated = recalculateHistory(remaining);
    saveEntries(messId, recalculated.entries);
    savePredictions(messId, recalculated.predictions);
    setEntries(recalculated.entries);
    setDeleteTarget(null);
    showToast(t('Entry deleted', 'एंट्री हटा दी गई'), 'info');
  }

  if (!ready || !user) return null;

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-10">
      <Navbar
        user={user}
        onMarkAllRead={handleMarkAllRead}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t('All Entries History', 'सभी एंट्री का इतिहास')}
            </h1>
            <p className="text-sm text-slate-500">
              {t(
                `Latest first · Total ${entries.length} entries`,
                `नवीनतम पहले · कुल ${entries.length} एंट्री`
              )}
            </p>
          </div>
          <Link
            to={`/m/${messId}/entry`}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800 self-start sm:self-auto"
          >
            {t('+ New Entry', '+ नई एंट्री')}
          </Link>
        </div>

        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">{t('Date', 'तारीख')}</th>
                  <th className="py-3 px-4">{t('Day', 'दिन')}</th>
                  <th className="py-3 px-4">{t('Holiday', 'छुट्टी')}</th>
                  <th className="py-3 px-4">{t('Exam', 'परीक्षा')}</th>
                  <th className="py-3 px-4 text-right">{t('Predicted', 'अनुमान')}</th>
                  <th className="py-3 px-4 text-right">{t('Actual', 'वास्तविक')}</th>
                  <th className="py-3 px-4 text-right">{t('Accuracy', 'सटीकता')}</th>
                  <th className="py-3 px-4 text-right">{t('Actions', 'विकल्प')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      {t('No entries logged yet.', 'अभी कोई एंट्री नहीं है।')}
                    </td>
                  </tr>
                ) : (
                  paginated.map((e) => {
                    const isEditing = editingDate === e.date;
                    return (
                      <tr key={e.date} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                          {e.date}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {formatDayName(e.day, lang)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isEditing ? (
                            <input
                              type="checkbox"
                              checked={editHoliday}
                              onChange={(ev) => setEditHoliday(ev.target.checked)}
                              className="w-4 h-4 accent-indigo-700"
                            />
                          ) : (
                            <span className="text-xs text-slate-600">
                              {e.holiday ? t('Yes', 'हाँ') : t('No', 'नहीं')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isEditing ? (
                            <input
                              type="checkbox"
                              checked={editExam}
                              onChange={(ev) => setEditExam(ev.target.checked)}
                              className="w-4 h-4 accent-indigo-700"
                            />
                          ) : (
                            <span className="text-xs text-slate-600">
                              {e.exam_week ? t('Yes', 'हाँ') : t('No', 'नहीं')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                          {e.predicted > 0 ? e.predicted : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                          {isEditing ? (
                            <input
                              type="number"
                              min={1}
                              value={editActual}
                              onChange={(ev) => setEditActual(ev.target.value)}
                              className="w-20 px-2 py-1 rounded border border-indigo-300 text-right font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            />
                          ) : (
                            e.actual
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-xs">
                          {e.accuracy !== null ? (
                            <span
                              className={`inline-flex px-2 py-0.5 rounded border font-semibold ${
                                e.accuracy >= 85
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : e.accuracy >= 70
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-red-50 text-red-800 border-red-200'
                              }`}
                            >
                              {e.accuracy}%
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => saveEdit(e.date)}
                                title={t('Save', 'सेव करें')}
                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingDate(null)}
                                title={t('Cancel', 'रद्द करें')}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEdit(e)}
                                title={t('Edit', 'संपादित करें')}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(e.date)}
                                title={t('Delete', 'हटाएं')}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>
                {t(`Page ${page} of ${totalPages}`, `पेज ${page} / ${totalPages}`)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  {t('Prev', 'पिछला')}
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  {t('Next', 'अगला')}
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900">
              {t('Delete Entry?', 'एंट्री हटाएं?')}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {t(
                `Are you sure you want to delete the entry for ${deleteTarget}? All predictions and accuracies will be recalculated.`,
                `क्या आप ${deleteTarget} की एंट्री हटाना चाहते हैं? सभी अनुमान और सटीकता पुनः गणना की जाएगी।`
              )}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('Cancel', 'रद्द करें')}
              </button>
              <button
                type="button"
                onClick={() => confirmDelete(deleteTarget)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 cursor-pointer"
              >
                {t('Delete', 'हटाएं')}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav messId={messId} />
    </div>
  );
}
