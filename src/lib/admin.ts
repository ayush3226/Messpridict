import { NotificationItem, User, UserPlan } from './types';
import { getUsers, saveUsers } from './storage';
import { addDaysISO, daysDiff, getTodayISO } from './utils';

export function getUserDaysLeft(user: User): number | null {
  if (!user.subscription_end) return null;
  return daysDiff(getTodayISO(), user.subscription_end);
}

export type EffectiveStatus = 'pending' | 'active' | 'expiring' | 'expired' | 'revoked';

export function getEffectiveStatus(user: User): EffectiveStatus {
  if (user.status === 'pending') return 'pending';
  if (user.status === 'revoked') return 'revoked';
  if (user.status === 'expired') return 'expired';
  const left = getUserDaysLeft(user);
  if (left === null || left < 0) return 'expired';
  if (left <= 7) return 'expiring';
  return 'active';
}

function makeNotification(message: string, message_hi?: string): NotificationItem {
  return {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    message,
    message_hi,
    sent_at: new Date().toISOString(),
    read: false,
  };
}

export function approveUser(userId: string, plan?: UserPlan): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const today = getTodayISO();
  const end = addDaysISO(today, 30);
  const candidate = plan && plan !== 'trial' ? plan : users[idx].plan;
  const assignedPlan: UserPlan = candidate === 'pro' ? 'pro' : 'basic';
  const updated: User = {
    ...users[idx],
    plan: assignedPlan,
    status: 'approved',
    subscription_start: today,
    subscription_end: end,
    notifications: [
      makeNotification(
        `Your account is approved! 30-day ${assignedPlan.toUpperCase()} package is now active.`,
        `आपका खाता स्वीकृत हो गया है! 30 दिनों का ${assignedPlan.toUpperCase()} पैकेज शुरू हो गया है।`
      ),
      ...users[idx].notifications,
    ],
  };
  users[idx] = updated;
  saveUsers(users);
  return updated;
}

export function updateUserPlan(userId: string, plan: UserPlan): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const updated: User = {
    ...users[idx],
    plan,
  };
  users[idx] = updated;
  saveUsers(users);
  return updated;
}

export function rejectUser(userId: string): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const updated: User = {
    ...users[idx],
    status: 'revoked',
    notifications: [
      makeNotification(
        'Your access request was declined by the administrator.',
        'एडमिन द्वारा आपका एक्सेस अनुरोध अस्वीकृत कर दिया गया है।'
      ),
      ...users[idx].notifications,
    ],
  };
  users[idx] = updated;
  saveUsers(users);
  return updated;
}

export function renewSubscription(userId: string, days: number): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const current = users[idx];
  const today = getTodayISO();
  const baseDate =
    current.subscription_end && current.subscription_end > today
      ? current.subscription_end
      : today;
  const newEnd = addDaysISO(baseDate, days);
  const assignedPlan: UserPlan = current.plan === 'pro' ? 'pro' : 'basic';
  const updated: User = {
    ...current,
    plan: assignedPlan,
    status: 'approved',
    subscription_start: current.subscription_start || today,
    subscription_end: newEnd,
    notifications: [
      makeNotification(
        `Your subscription has been extended by ${days} days (Valid till ${newEnd}).`,
        `आपकी सदस्यता ${days} दिनों के लिए बढ़ा दी गई है (${newEnd} तक मान्य)।`
      ),
      ...current.notifications,
    ],
  };
  users[idx] = updated;
  saveUsers(users);
  return updated;
}

export function sendReminder(
  userId: string,
  customMessage?: string,
  customMessageHi?: string
): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const left = getUserDaysLeft(users[idx]);
  const defaultMsg =
    left !== null && left < 0
      ? 'Your MessPredict AI package has expired. Please renew to continue.'
      : left !== null && left <= 7
      ? `Reminder: Your package expires in ${left} day(s). Please contact support to renew.`
      : 'Reminder: Log your daily entries on time for more accurate predictions.';
  const defaultMsgHi =
    left !== null && left < 0
      ? 'आपका MessPredict AI पैकेज समाप्त हो गया है। जारी रखने के लिए कृपया नवीनीकरण कराएं।'
      : left !== null && left <= 7
      ? `रिमाइंडर: आपका पैकेज ${left} दिन में समाप्त होने वाला है। नवीनीकरण के लिए संपर्क करें।`
      : 'रिमाइंडर: सटीक अनुमान के लिए रोज समय पर डेटा दर्ज करें।';
  const updated: User = {
    ...users[idx],
    notifications: [
      makeNotification(customMessage || defaultMsg, customMessageHi || defaultMsgHi),
      ...users[idx].notifications,
    ],
  };
  users[idx] = updated;
  saveUsers(users);
  return updated;
}

export function revokeUser(userId: string): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const updated: User = {
    ...users[idx],
    status: 'revoked',
    notifications: [
      makeNotification(
        'Your account access has been revoked by the administrator.',
        'एडमिन द्वारा आपके खाते का एक्सेस रद्द कर दिया गया है।'
      ),
      ...users[idx].notifications,
    ],
  };
  users[idx] = updated;
  saveUsers(users);
  return updated;
}

export function markAllNotificationsRead(userId: string): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const updated: User = {
    ...users[idx],
    notifications: users[idx].notifications.map((n) => ({ ...n, read: true })),
  };
  users[idx] = updated;
  saveUsers(users);
  return updated;
}
