import { UserPlan } from './types';

export const PLAN_PRICES: Record<UserPlan, number> = {
  trial: 0,
  basic: 999,
  pro: 2999,
};

export const PLAN_LABELS: Record<UserPlan, string> = {
  trial: 'Trial (Free)',
  basic: 'Basic (₹999/mo)',
  pro: 'Pro (₹2,999/mo)',
};

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return formatDateISO(new Date());
}

export function addDaysISO(dateStr: string, days: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + days);
  return formatDateISO(dt);
}

export function getDayName(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', { weekday: 'long' });
}

export function formatDayName(dayEn: string, lang: 'en' | 'hi' = 'en'): string {
  if (lang !== 'hi') return dayEn;
  const map: Record<string, string> = {
    Monday: 'सोमवार',
    Tuesday: 'मंगलवार',
    Wednesday: 'बुधवार',
    Thursday: 'गुरुवार',
    Friday: 'शुक्रवार',
    Saturday: 'शनिवार',
    Sunday: 'रविवार',
  };
  return map[dayEn] || dayEn;
}

export function formatDisplayDate(dateStr: string, lang: 'en' | 'hi' = 'en'): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string, lang: 'en' | 'hi' = 'en'): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function daysDiff(fromISO: string, toISO: string): number {
  const a = parseLocalDate(fromISO).getTime();
  const b = parseLocalDate(toISO).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function timeAgo(isoTimestamp: string, lang: 'en' | 'hi' = 'en'): string {
  const diffSec = Math.floor((Date.now() - new Date(isoTimestamp).getTime()) / 1000);
  if (diffSec < 60) return lang === 'hi' ? 'अभी' : 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return lang === 'hi' ? `${mins} मिनट पहले` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === 'hi' ? `${hrs} घंटे पहले` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'hi' ? `${days} दिन पहले` : `${days}d ago`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateMessId(existingIds: string[]): string {
  let candidate = '';
  let attempts = 0;
  do {
    candidate = String(Math.floor(1000 + Math.random() * 9000));
    attempts++;
  } while (existingIds.includes(candidate) && attempts < 500);
  return candidate;
}
