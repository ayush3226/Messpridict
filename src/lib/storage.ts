import { AdminSession, Entry, ManagerSession, Prediction, User } from './types';

export const ADMIN_EMAIL = 'ayush.sahu3226@gmail.com';

const KEYS = {
  USERS: 'mp_users',
  ADMIN_SESSION: 'mp_admin_session',
  ADMIN_PASSWORD: 'mp_admin_password',
  MANAGER_SESSION: 'mp_manager_session',
  entries: (messId: string) => `mp_entries_${messId}`,
  predictions: (messId: string) => `mp_predictions_${messId}`,
};

export function isAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function getAdminPassword(): string {
  if (typeof window === 'undefined') return 'admin123';
  return window.localStorage.getItem(KEYS.ADMIN_PASSWORD) || 'admin123';
}

export function setAdminPassword(newPassword: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEYS.ADMIN_PASSWORD, newPassword);
}

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getUsers(): User[] {
  return safeRead<User[]>(KEYS.USERS, []);
}

export function saveUsers(users: User[]): void {
  safeWrite(KEYS.USERS, users);
}

export function findUserByEmail(email: string): User | undefined {
  const normalized = email.trim().toLowerCase();
  return getUsers().find((u) => u.email.trim().toLowerCase() === normalized);
}

export function findUserById(userId: string): User | undefined {
  return getUsers().find((u) => u.id === userId);
}

export function findUserByMessId(messId: string): User | undefined {
  return getUsers().find((u) => u.mess_id === messId);
}

export function updateUser(updated: User): void {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === updated.id);
  if (idx >= 0) {
    users[idx] = updated;
    saveUsers(users);
  }
}

export function getAdminSession(): AdminSession | null {
  return safeRead<AdminSession | null>(KEYS.ADMIN_SESSION, null);
}

export function setAdminSession(): void {
  safeWrite<AdminSession>(KEYS.ADMIN_SESSION, {
    logged_in: true,
    at: new Date().toISOString(),
  });
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(KEYS.ADMIN_SESSION);
}

export function getManagerSession(): ManagerSession | null {
  return safeRead<ManagerSession | null>(KEYS.MANAGER_SESSION, null);
}

export function setManagerSession(userId: string): void {
  safeWrite<ManagerSession>(KEYS.MANAGER_SESSION, {
    user_id: userId,
    at: new Date().toISOString(),
  });
}

export function clearManagerSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(KEYS.MANAGER_SESSION);
}

export function getEntries(messId: string): Entry[] {
  return safeRead<Entry[]>(KEYS.entries(messId), []);
}

export function saveEntries(messId: string, entries: Entry[]): void {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  safeWrite(KEYS.entries(messId), sorted);
}

export function getPredictions(messId: string): Prediction[] {
  return safeRead<Prediction[]>(KEYS.predictions(messId), []);
}

export function savePredictions(messId: string, predictions: Prediction[]): void {
  const sorted = [...predictions].sort((a, b) => a.date.localeCompare(b.date));
  safeWrite(KEYS.predictions(messId), sorted);
}
