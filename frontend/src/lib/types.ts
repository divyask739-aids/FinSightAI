export type TransactionType = 'income' | 'expense';

export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Transaction {
  id: number;
  user_id: number;
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  date: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: number;
  user_id: number;
  category: string;
  month: number;
  year: number;
  limit_amount: number;
  spent_amount: number;
  remaining_amount: number;
  utilization_percent: number;
  status: 'ok' | 'warning' | 'exceeded';
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: number;
  user_id: number;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  color: string;
  progress_percent: number;
  remaining_amount: number;
  is_completed: boolean;
  estimated_completion_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategorySpend {
  category: string;
  amount: number;
  percentage: number;
}

export interface MonthlyPoint {
  month: string;
  income: number;
  expenses: number;
  savings: number;
}

export interface InsightItem {
  id: string;
  type: 'pattern' | 'anomaly' | 'prediction' | 'suggestion' | 'health';
  severity: 'info' | 'positive' | 'warning' | 'critical';
  title: string;
  message: string;
  explanation: string;
  metric?: string | null;
  value?: number | null;
}

export interface DashboardSummary {
  total_income: number;
  total_expenses: number;
  available_balance: number;
  total_savings: number;
  savings_rate: number;
  budget_utilization: number;
  month: number;
  year: number;
  transaction_count: number;
}

export interface DashboardResponse {
  summary: DashboardSummary;
  monthly_trend: MonthlyPoint[];
  category_breakdown: CategorySpend[];
  weekly_spending: { week: string; amount: number }[];
  recent_transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  insights: InsightItem[];
}

export interface PredictionResponse {
  predicted_month_end_expenses: number;
  current_month_expenses: number;
  daily_average: number;
  days_remaining: number;
  confidence: 'low' | 'medium' | 'high';
  method: string;
  explanation: string;
  history: MonthlyPoint[];
}

export interface InsightsResponse {
  month: number;
  year: number;
  month_name: string;
  summary: {
    income: number;
    expenses: number;
    previous_expenses: number;
    savings_rate: number;
    budget_adherence: number;
    consistency_score: number;
    consistency_label: string;
    balance_trend: string;
  };
  category_breakdown: CategorySpend[];
  category_comparison: { category: string; current: number; previous: number; change_percent: number | null }[];
  monthly_trend: MonthlyPoint[];
  prediction: PredictionResponse;
  insights: InsightItem[];
}

export interface ReportResponse {
  month: number;
  year: number;
  month_name: string;
  total_income: number;
  total_expenses: number;
  net_savings: number;
  savings_rate: number;
  category_breakdown: CategorySpend[];
  budget_performance: {
    category: string;
    limit: number;
    spent: number;
    remaining: number;
    utilization_percent: number;
    status: string;
  }[];
  top_expenses: Transaction[];
  insights: InsightItem[];
}

export const CATEGORIES = [
  'Food', 'Transportation', 'Shopping', 'Education', 'Entertainment',
  'Healthcare', 'Housing', 'Utilities', 'Travel', 'Salary', 'Freelance', 'Other'
] as const;
