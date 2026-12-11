import { calcAccuracy, predict } from './analysis';
import {
  findUserByEmail,
  getEntries,
  getUsers,
  saveEntries,
  savePredictions,
  saveUsers,
  setManagerSession,
} from './storage';
import { Entry, Prediction, User } from './types';
import { addDaysISO, generateMessId, getDayName, getTodayISO } from './utils';

const DEMO_EMAIL = 'demo@messpilot.com';
const PRESENTATION_USER_EMAIL = 'ayushsahu322006@gmail.com';

export function buildSeedEntries(daysCount = 30, baseStudents = 320): {
  entries: Entry[];
  predictions: Prediction[];
} {
  const today = getTodayISO();
  const entries: Entry[] = [];
  const predictions: Prediction[] = [];

  const dayMultipliers: Record<string, number> = {
    Monday: 0.9,
    Tuesday: 0.98,
    Wednesday: 1.02,
    Thursday: 1.0,
    Friday: 1.13,
    Saturday: 0.94,
    Sunday: 0.78,
  };

  for (let offset = daysCount; offset >= 1; offset--) {
    const dateStr = addDaysISO(today, -offset);
    const day = getDayName(dateStr);
    const mult = dayMultipliers[day] ?? 1;

    const idx = daysCount - offset;
    const exam_week = idx >= 18 && idx <= 22;
    const holiday = !exam_week && (idx === 8 || idx === 25);

    let expected = baseStudents * mult;
    if (exam_week) expected += 38;
    if (holiday) expected -= 62;

    const noise = ((idx * 17) % 29) - 14;
    const actual = Math.max(120, Math.round(expected + noise));

    let predictedVal = 0;
    let accuracyVal: number | null = null;

    if (entries.length >= 2) {
      const predObj = predict(entries, dateStr, { holiday, exam: exam_week });
      if (predObj) {
        predictedVal = predObj.predicted;
        accuracyVal = calcAccuracy(predictedVal, actual);
        predictions.push({ ...predObj, accuracy: accuracyVal });
      }
    }

    const prepared_kg = Math.round(actual * 0.42);
    const wasteBase = day === 'Wednesday' ? 0.11 : day === 'Sunday' ? 0.095 : 0.065;
    const wasted_kg = Math.max(2, Math.round(prepared_kg * wasteBase * 10) / 10);

    entries.push({
      date: dateStr,
      day,
      holiday,
      exam_week,
      predicted: predictedVal,
      actual,
      prepared_kg,
      wasted_kg,
      accuracy: accuracyVal,
      submitted_at: `${dateStr}T21:15:00`,
    });
  }

  const tomorrow = addDaysISO(today, 1);
  const tomorrowPred = predict(entries, tomorrow, { holiday: false, exam: false });
  if (tomorrowPred) {
    predictions.push(tomorrowPred);
  }
  const todayPred = predict(entries, today, { holiday: false, exam: false });
  if (todayPred) {
    predictions.push(todayPred);
  }

  return { entries, predictions };
}

export function seedAccountEntries(
  messId: string,
  daysCount = 35,
  baseStudents = 340
): void {
  const seed = buildSeedEntries(daysCount, baseStudents);
  saveEntries(messId, seed.entries);
  savePredictions(messId, seed.predictions);
}

function ensurePresentationAccount(): void {
  const today = getTodayISO();
  const users = getUsers();
  const idx = users.findIndex(
    (u) => u.email.trim().toLowerCase() === PRESENTATION_USER_EMAIL
  );

  if (idx < 0) {
    const messId = generateMessId(users.map((u) => u.mess_id));
    const presentationUser: User = {
      id: 'user_presentation',
      mess_id: messId,
      name: 'Ayush Sahu',
      email: PRESENTATION_USER_EMAIL,
      password: '1234',
      phone: '9876543210',
      mess_name: 'Annapurna Bhojnalaya & Mess',
      plan: 'pro',
      status: 'approved',
      subscription_start: addDaysISO(today, -5),
      subscription_end: addDaysISO(today, 25),
      created_at: `${addDaysISO(today, -5)}T10:00:00`,
      notifications: [
        {
          id: 'n_pres_1',
          message:
            'Welcome to MessPredict AI! 35 days of canteen data and tomorrow’s plan are ready.',
          message_hi:
            'MessPredict AI में आपका स्वागत है! 35 दिनों का डेटा और कल का प्लान तैयार है।',
          sent_at: new Date().toISOString(),
          read: false,
        },
      ],
    };
    saveUsers([...users, presentationUser]);
    seedAccountEntries(messId, 35, 340);
    return;
  }

  const existing = users[idx];
  const needsApproval = existing.status !== 'approved' || !existing.subscription_end;
  const hasHinglishSeed = existing.notifications.some((n) => n.id === 'n_pres_1' && !n.message_hi);
  if (needsApproval || hasHinglishSeed) {
    users[idx] = {
      ...existing,
      status: 'approved',
      plan: existing.plan === 'trial' ? 'pro' : existing.plan || 'pro',
      subscription_start: existing.subscription_start || today,
      subscription_end: existing.subscription_end || addDaysISO(today, 30),
      notifications: hasHinglishSeed
        ? existing.notifications.map((n) =>
            n.id === 'n_pres_1'
              ? {
                  ...n,
                  message:
                    'Welcome to MessPredict AI! 35 days of canteen data and tomorrow’s plan are ready.',
                  message_hi:
                    'MessPredict AI में आपका स्वागत है! 35 दिनों का डेटा और कल का प्लान तैयार है।',
                }
              : n
          )
        : existing.notifications,
    };
    saveUsers(users);
  }

  const existingEntries = getEntries(existing.mess_id);
  if (existingEntries.length < 5) {
    seedAccountEntries(existing.mess_id, 35, 340);
  }
}

export function ensureSeedData(): void {
  const existing = getUsers();
  if (existing.length === 0) {
    const today = getTodayISO();

    const demoUser: User = {
      id: 'user_demo',
      mess_id: '4821',
      name: 'Ramesh Sharma',
      email: DEMO_EMAIL,
      password: 'demo',
      phone: '9876543210',
      mess_name: 'Ramesh Bhojnalaya',
      plan: 'pro',
      status: 'approved',
      subscription_start: addDaysISO(today, -5),
      subscription_end: addDaysISO(today, 25),
      created_at: `${addDaysISO(today, -5)}T10:00:00`,
      notifications: [
        {
          id: 'n_demo_1',
          message: 'Welcome to MessPredict AI! Tomorrow’s prediction is ready.',
          message_hi: 'MessPredict AI में आपका स्वागत है! कल का अनुमान तैयार है।',
          sent_at: new Date().toISOString(),
          read: false,
        },
      ],
    };

    const pendingUser: User = {
      id: 'user_002',
      mess_id: '7394',
      name: 'Suresh Verma',
      email: 'suresh.canteen@gmail.com',
      password: 'pass',
      phone: '9826011223',
      mess_name: 'Shree Ganesh Bhojnalaya',
      plan: 'basic',
      status: 'pending',
      subscription_start: null,
      subscription_end: null,
      created_at: new Date().toISOString(),
      notifications: [],
    };

    const expiringUser: User = {
      id: 'user_003',
      mess_id: '6150',
      name: 'Anita Joshi',
      email: 'anita@annapurnamess.in',
      password: 'pass',
      phone: '9981234567',
      mess_name: 'Annapurna Mess',
      plan: 'basic',
      status: 'approved',
      subscription_start: addDaysISO(today, -26),
      subscription_end: addDaysISO(today, 4),
      created_at: `${addDaysISO(today, -26)}T09:30:00`,
      notifications: [
        {
          id: 'n_003_1',
          message: 'Your subscription is expiring in 4 days.',
          message_hi: 'आपकी सदस्यता 4 दिनों में समाप्त होने वाली है।',
          sent_at: new Date().toISOString(),
          read: false,
        },
      ],
    };

    const expiredUser: User = {
      id: 'user_004',
      mess_id: '2918',
      name: 'Vikram Patel',
      email: 'vikram@mahalaxmimess.in',
      password: 'pass',
      phone: '9755443322',
      mess_name: 'Mahalaxmi Tiffin & Mess',
      plan: 'basic',
      status: 'approved',
      subscription_start: addDaysISO(today, -33),
      subscription_end: addDaysISO(today, -3),
      created_at: `${addDaysISO(today, -33)}T11:15:00`,
      notifications: [],
    };

    saveUsers([demoUser, pendingUser, expiringUser, expiredUser]);

    const demoSeed = buildSeedEntries(30, 330);
    saveEntries(demoUser.mess_id, demoSeed.entries);
    savePredictions(demoUser.mess_id, demoSeed.predictions);

    const expiringSeed = buildSeedEntries(14, 240);
    saveEntries(expiringUser.mess_id, expiringSeed.entries);
    savePredictions(expiringUser.mess_id, expiringSeed.predictions);

    const expiredSeed = buildSeedEntries(10, 190);
    saveEntries(expiredUser.mess_id, expiredSeed.entries);
    savePredictions(expiredUser.mess_id, expiredSeed.predictions);

    saveEntries(pendingUser.mess_id, []);
    savePredictions(pendingUser.mess_id, []);
  }

  ensurePresentationAccount();
}

export function createOrLoginDemoUser(): User {
  ensureSeedData();
  const today = getTodayISO();
  let demo = findUserByEmail(DEMO_EMAIL);
  const users = getUsers();

  if (!demo) {
    const messId = generateMessId(users.map((u) => u.mess_id));
    demo = {
      id: `user_${Date.now()}`,
      mess_id: messId,
      name: 'Rahul Verma',
      email: DEMO_EMAIL,
      password: 'demo',
      phone: '9876543210',
      mess_name: 'Demo Canteen & Mess',
      plan: 'pro',
      status: 'approved',
      subscription_start: today,
      subscription_end: addDaysISO(today, 30),
      created_at: new Date().toISOString(),
      notifications: [
        {
          id: `n_${Date.now()}`,
          message: 'Demo account is active! 30 days of sample data loaded.',
          message_hi: 'डेमो खाता सक्रिय है! 30 दिनों का डेटा लोड हो चुका है।',
          sent_at: new Date().toISOString(),
          read: false,
        },
      ],
    };
    saveUsers([...users, demo]);
  } else {
    demo = {
      ...demo,
      status: 'approved',
      subscription_start: demo.subscription_start || today,
      subscription_end: addDaysISO(today, 30),
    };
    const updatedUsers = users.map((u) => (u.id === demo!.id ? demo! : u));
    saveUsers(updatedUsers);
  }

  const existingEntries = getEntries(demo.mess_id);
  if (existingEntries.length < 5) {
    const seed = buildSeedEntries(30, 330);
    saveEntries(demo.mess_id, seed.entries);
    savePredictions(demo.mess_id, seed.predictions);
  }

  setManagerSession(demo.id);
  return demo;
}
