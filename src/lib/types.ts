export type UserPlan = 'trial' | 'basic' | 'pro';
export type UserStatus = 'pending' | 'approved' | 'revoked' | 'expired';

export interface NotificationItem {
  id: string;
  message: string;
  message_hi?: string;
  sent_at: string;
  read: boolean;
}

export interface User {
  id: string;
  mess_id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  mess_name: string;
  plan: UserPlan;
  status: UserStatus;
  subscription_start: string | null;
  subscription_end: string | null;
  created_at: string;
  notifications: NotificationItem[];
}

export interface AdminSession {
  logged_in: boolean;
  at: string;
}

export interface ManagerSession {
  user_id: string;
  at: string;
}

export interface Entry {
  date: string;
  day: string;
  holiday: boolean;
  exam_week: boolean;
  predicted: number;
  actual: number;
  prepared_kg: number;
  wasted_kg: number;
  accuracy: number | null;
  submitted_at: string;
}

export interface FoodBreakdown {
  chawal: number;
  roti: number;
  sabzi: number;
  dal: number;
}

export interface Prediction {
  date: string;
  day: string;
  predicted: number;
  range_low: number;
  range_high: number;
  food: FoodBreakdown;
  accuracy?: number | null;
  created_at: string;
}

export interface AnalysisResult {
  baseAvg: number;
  dayAvg: Record<string, number>;
  holidayEffect: number;
  examEffect: number;
  avgWastePercent: number;
  totalEntries: number;
}
