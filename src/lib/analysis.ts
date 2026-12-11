import { AnalysisResult, Entry, Prediction } from './types';
import { addDaysISO, getDayName, getTodayISO } from './utils';

export function average(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function analyze(entries: Entry[]): AnalysisResult | null {
  if (entries.length === 0) return null;
  const baseAvg = average(entries.map((e) => e.actual));
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayAvg: Record<string, number> = {};
  days.forEach((d) => {
    const de = entries.filter((e) => e.day === d);
    dayAvg[d] = de.length ? average(de.map((e) => e.actual)) : baseAvg;
  });
  const holidayEntries = entries.filter((e) => e.holiday);
  const examEntries = entries.filter((e) => e.exam_week);
  const holidayEffect = holidayEntries.length
    ? average(holidayEntries.map((e) => e.actual)) - baseAvg
    : 0;
  const examEffect = examEntries.length
    ? average(examEntries.map((e) => e.actual)) - baseAvg
    : 0;
  const wastePerc = entries
    .filter((e) => e.prepared_kg > 0)
    .map((e) => (e.wasted_kg / e.prepared_kg) * 100);
  return {
    baseAvg,
    dayAvg,
    holidayEffect,
    examEffect,
    avgWastePercent: average(wastePerc),
    totalEntries: entries.length,
  };
}

export function predict(
  entries: Entry[],
  targetDate: string,
  opts: { holiday: boolean; exam: boolean }
): Prediction | null {
  const a = analyze(entries);
  if (!a) return null;
  const day = getDayName(targetDate);
  let v = a.dayAvg[day] ?? a.baseAvg;
  if (opts.holiday) v += a.holidayEffect;
  if (opts.exam) v += a.examEffect;
  v = Math.max(10, v);
  const n = entries.length;
  const spread = n < 7 ? 0.2 : n < 30 ? 0.15 : 0.1;
  return {
    date: targetDate,
    day,
    predicted: Math.round(v),
    range_low: Math.round(v * (1 - spread)),
    range_high: Math.round(v * (1 + spread)),
    food: {
      chawal: Math.round(v * 0.14),
      roti: Math.round(v * 2),
      sabzi: Math.round(v * 0.11),
      dal: Math.round(v * 0.08),
    },
    created_at: new Date().toISOString(),
  };
}

export function calcAccuracy(pred: number, actual: number): number {
  if (!pred || pred <= 0) return 0;
  const raw = (1 - Math.abs(pred - actual) / pred) * 100;
  return Math.max(0, Math.round(raw * 10) / 10);
}

/**
 * Re-runs chronological predictions & accuracies when entries are edited or deleted.
 */
export function recalculateHistory(entries: Entry[]): {
  entries: Entry[];
  predictions: Prediction[];
} {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const updatedEntries: Entry[] = [];
  const updatedPredictions: Prediction[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const current = { ...sorted[i] };
    current.day = getDayName(current.date);

    if (i < 2) {
      current.predicted = 0;
      current.accuracy = null;
    } else {
      const prior = updatedEntries.slice(0, i);
      const predObj = predict(prior, current.date, {
        holiday: current.holiday,
        exam: current.exam_week,
      });
      const predictedVal = predObj ? predObj.predicted : 0;
      const accuracyVal = predictedVal > 0 ? calcAccuracy(predictedVal, current.actual) : null;
      current.predicted = predictedVal;
      current.accuracy = accuracyVal;
      if (predObj) {
        updatedPredictions.push({ ...predObj, accuracy: accuracyVal });
      }
    }
    updatedEntries.push(current);
  }

  // Generate tomorrow's prediction if >= 2 entries
  if (updatedEntries.length >= 2) {
    const tomorrow = addDaysISO(getTodayISO(), 1);
    const tomorrowPred = predict(updatedEntries, tomorrow, {
      holiday: false,
      exam: false,
    });
    if (tomorrowPred) {
      const idx = updatedPredictions.findIndex((p) => p.date === tomorrow);
      if (idx >= 0) {
        updatedPredictions[idx] = tomorrowPred;
      } else {
        updatedPredictions.push(tomorrowPred);
      }
    }
  }

  return { entries: updatedEntries, predictions: updatedPredictions };
}

export interface InsightMetrics {
  baseAvg: number;
  sundayAvg: number;
  sundayDiffPct: number;
  fridayAvg: number;
  fridayDiffPct: number;
  mondayAvg: number;
  peakDay: { day: string; avg: number; diffPct: number };
  lowDay: { day: string; avg: number; diffPct: number };
  examEffect: number;
  holidayEffect: number;
  highestWasteDay: { day: string; avgKg: number };
  avgWastePercent: number;
  avgPreparedKg: number;
  monthlySavingsINR: number;
  yearlySavingsINR: number;
  targetWastePercent: number;
  qualityTier: 'Data kam hai' | 'Improving' | 'Good' | 'Excellent confidence';
}

export function computeInsights(entries: Entry[]): InsightMetrics | null {
  const analysis = analyze(entries);
  if (!analysis || entries.length === 0) return null;

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const base = Math.max(1, analysis.baseAvg);

  const dayList = days.map((d) => ({
    day: d,
    avg: Math.round(analysis.dayAvg[d]),
    diffPct: Math.round(((analysis.dayAvg[d] - base) / base) * 100),
  }));

  const sortedByAvg = [...dayList].sort((a, b) => b.avg - a.avg);
  const peakDay = sortedByAvg[0];
  const lowDay = sortedByAvg[sortedByAvg.length - 1];

  const sundayAvg = Math.round(analysis.dayAvg['Sunday']);
  const sundayDiffPct = Math.round(((analysis.dayAvg['Sunday'] - base) / base) * 100);

  const fridayAvg = Math.round(analysis.dayAvg['Friday']);
  const fridayDiffPct = Math.round(((analysis.dayAvg['Friday'] - base) / base) * 100);

  const mondayAvg = Math.round(analysis.dayAvg['Monday']);

  const wasteByDay = days.map((d) => {
    const de = entries.filter((e) => e.day === d);
    return {
      day: d,
      avgKg: de.length ? Math.round(average(de.map((e) => e.wasted_kg)) * 10) / 10 : 0,
    };
  });
  wasteByDay.sort((a, b) => b.avgKg - a.avgKg);
  const highestWasteDay = wasteByDay[0];

  const avgPreparedKg = Math.round(average(entries.map((e) => e.prepared_kg)) * 10) / 10;
  const avgWastedKg = average(entries.map((e) => e.wasted_kg));
  const avgWastePercent = Math.round(analysis.avgWastePercent * 10) / 10;
  const targetWastePercent = Math.max(2, Math.round((avgWastePercent * 0.4) * 10) / 10);

  // Estimate ₹85 per kg cooked food cost saved by reducing waste to targetWastePercent
  const savedKgPerDay = Math.max(0.5, avgWastedKg * 0.6);
  const monthlySavingsINR = Math.round(savedKgPerDay * 85 * 30);
  const yearlySavingsINR = monthlySavingsINR * 12;

  const n = entries.length;
  const qualityTier =
    n < 7
      ? 'Data kam hai'
      : n < 30
      ? 'Improving'
      : n < 90
      ? 'Good'
      : 'Excellent confidence';

  return {
    baseAvg: Math.round(base),
    sundayAvg,
    sundayDiffPct,
    fridayAvg,
    fridayDiffPct,
    mondayAvg,
    peakDay,
    lowDay,
    examEffect: Math.round(analysis.examEffect),
    holidayEffect: Math.round(analysis.holidayEffect),
    highestWasteDay,
    avgWastePercent,
    avgPreparedKg,
    monthlySavingsINR,
    yearlySavingsINR,
    targetWastePercent,
    qualityTier,
  };
}
