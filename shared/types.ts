export interface User {
  id: string;
  slack_id: string;
  slack_name: string;
  display_name: string;
  email: string | null;
  avatar_url: string | null;
  country: string | null;
  birthday: string | null; // YYYY-MM-DD
  start_date: string | null; // YYYY-MM-DD
  balance: number;
  is_admin: boolean;
  is_qa_starter: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  from_user_id: string | null; // null = bank
  to_user_id: string;
  amount: number;
  description: string;
  type: TransactionType;
  qa_session_id: string | null;
  multiplier: number;
  created_at: string;
  // Joined fields
  from_user?: User;
  to_user?: User;
}

export type TransactionType =
  | "give"
  | "bank_give"
  | "birthday"
  | "anniversary"
  | "purchase"
  | "cagnote_contribution"
  | "cagnote_refund";

export interface DailyAllowance {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  remaining: number;
  created_at: string;
}

export interface LateReport {
  id: string;
  reporter_id: string;
  late_user_id: string;
  minutes: number;
  meeting_name: string;
  created_at: string;
  // Joined
  reporter?: User;
  late_user?: User;
}

export interface Reward {
  id: string;
  name: string;
  description: string;
  price: number;
  category: "personal" | "team";
  image_url: string | null;
  is_active: boolean;
  stock: number | null; // null = unlimited
  created_at: string;
}

export interface Purchase {
  id: string;
  user_id: string;
  reward_id: string;
  amount: number;
  status: "pending" | "fulfilled" | "cancelled";
  created_at: string;
  fulfilled_at: string | null;
  // Joined
  user?: User;
  reward?: Reward;
}

export interface Cagnote {
  id: string;
  reward_id: string;
  created_by: string;
  goal_amount: number;
  current_amount: number;
  deadline: string;
  status: "active" | "completed" | "failed" | "refunded";
  created_at: string;
  // Joined
  reward?: Reward;
  creator?: User;
  contributions?: CagnoteContribution[];
}

export interface CagnoteContribution {
  id: string;
  cagnote_id: string;
  user_id: string;
  amount: number;
  created_at: string;
  // Joined
  user?: User;
}

export interface QaSession {
  id: string;
  started_by: string;
  multiplier: number;
  description: string;
  is_active: boolean;
  started_at: string;
  ends_at: string;
  // Joined
  starter?: User;
}

export interface SystemSetting {
  key: string;
  value: string;
  updated_at: string;
}
