import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Brain, TrendingUp, AlertTriangle, Lightbulb, HeartPulse, Sparkles,
  ArrowUpRight, ArrowDownRight, ShieldCheck, Activity
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line, Legend
} from 'recharts';
import api from '../lib/api';
import type { InsightsResponse } from '../lib/types';
import { formatCurrency, monthName } from '../lib/format';
import { PageHeader, Skeleton } from '../components/UI';

const severityStyles: Record<string, string> = {
  positive: 'border-emerald-500/20 bg-emerald-500/[0.06]',
  warning: 'border-amber-500/20 bg-amber-500/[0.06]',
  critical: 'border-rose-500/20 bg-rose-500/[0.06]',
  info: 'border-sky-500/20 bg-sky-500/[0.06]',
};
const severityDot: Record<string, string> = {
  positive: 'bg-emerald-400',
  warning: 'bg-amber-400',
  critical: 'bg-rose-400',
  info: 'bg-sky-400',
};
const typeIcon: Record<string, any> = {
  pattern: TrendingUp,
  anomaly: AlertTriangle,
  prediction: Brain,
  suggestion: Lightbulb,
  health: HeartPulse,
};

export default function InsightsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get<InsightsResponse>('/insights', { params: { month, year } });
        setData(res.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [month, year]);

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  if (loading) {
    return (
      <div>
        <PageHeader title="AI Spending Insights" subtitle="Understand your money with data-driven analysis." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
      </div>
    );
  }

  if (!data) return <div className="glass-card p-8 text-center text-slate-400">No insight data available.</div>;

  const { summary, prediction, insights, category_comparison, monthly_trend } = data;

  const healthCards = [
    {
      label: 'Savings Rate',
      value: `${summary.savings_rate.toFixed(1)}%`,
      note: summary.savings_rate >= 20 ? 'Healthy (20%+ target)' : summary.income > 0 ? 'Below 20% target' : 'Record income to calculate',
      icon: ShieldCheck,
      color: summary.savings_rate >= 20 ? 'text-emerald-400' : 'text-amber-400',
      bar: Math.max(0, Math.min(summary.savings_rate, 100)),
      barColor: summary.savings_rate >= 20 ? 'bg-emerald-500' : 'bg-amber-500',
    },
    {
      label: 'Budget Adherence',
      value: `${summary.budget_adherence.toFixed(0)}%`,
      note: summary.budget_adherence >= 100 ? 'All budgets on track' : 'Some budgets exceeded',
      icon: WalletIcon,
      color: summary.budget_adherence >= 100 ? 'text-emerald-400' : 'text-rose-400',
      bar: Math.max(0, Math.min(summary.budget_adherence, 100)),
      barColor: summary.budget_adherence >= 100 ? 'bg-emerald-500' : 'bg-rose-500',
    },
    {
      label: 'Spending Consistency',
      value: `${summary.consistency_score.toFixed(0)}/100`,
      note: summary.consistency_label,
      icon: Activity,
      color: summary.consistency_score >= 70 ? 'text-emerald-400' : summary.consistency_score >= 40 ? 'text-sky-400' : 'text-amber-400',
      bar: summary.consistency_score,
      barColor: summary.consistency_score >= 70 ? 'bg-emerald-500' : summary.consistency_score >= 40 ? 'bg-sky-500' : 'bg-amber-500',
    },
    {
      label: 'Balance Trend',
      value: summary.balance_trend.charAt(0).toUpperCase() + summary.balance_trend.slice(1),
      note: 'Based on last 6 months net savings',
      icon: summary.balance_trend === 'improving' ? ArrowUpRight : summary.balance_trend === 'declining' ? ArrowDownRight : TrendingUp,
      color: summary.balance_trend === 'improving' ? 'text-emerald-400' : summary.balance_trend === 'declining' ? 'text-rose-400' : 'text-slate-200',
      bar: summary.balance_trend === 'improving' ? 75 : summary.balance_trend === 'declining' ? 30 : 50,
      barColor: summary.balance_trend === 'improving' ? 'bg-emerald-500' : summary.balance_trend === 'declining' ? 'bg-rose-500' : 'bg-slate-500',
    },
  ];

  const comparisonData = category_comparison.filter(c => c.current > 0 || c.previous > 0).slice(0, 8);

  return (
    <div>
      <PageHeader
        title="AI Spending Insights"
        subtitle="Patterns, predictions, and suggestions based on your real financial data."
        action={
          <div className="flex gap-2">
            <select className="input-field w-auto" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
            <select className="input-field w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        }
      />

      {/* Health indicators */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {healthCards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} whileHover={{ y: -2 }} className="glass-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-400">{card.label}</p>
                  <p className={`mt-2 text-2xl font-bold ${card.color}`}>{card.value}</p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-300">
                  <Icon size={18} />
                </div>
              </div>
              <div className="mt-4 h-2 rounded-full bg-white/5 overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${card.bar}%` }} transition={{ duration: 0.8 }} className={`h-full rounded-full ${card.barColor}`} />
              </div>
              <p className="mt-2 text-xs text-slate-500">{card.note}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Prediction + trend */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-1">
            <Brain size={18} className="text-emerald-400" />
            <h2 className="font-semibold text-white">Month-End Spending Prediction</h2>
          </div>
          <p className="text-xs text-slate-500 mb-5">Estimate based on your recorded activity (not a guarantee).</p>

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="rounded-xl bg-white/[0.03] p-4">
              <p className="text-xs text-slate-500">Current month expenses</p>
              <p className="mt-1 text-xl font-bold text-white">{formatCurrency(prediction.current_month_expenses)}</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/10 p-4">
              <p className="text-xs text-emerald-300/80">Predicted month-end</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">{formatCurrency(prediction.predicted_month_end_expenses)}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5 text-sm">
            <div>
              <p className="text-slate-500 text-xs">Daily average</p>
              <p className="text-slate-200 font-medium mt-1">{formatCurrency(prediction.daily_average)}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Days remaining</p>
              <p className="text-slate-200 font-medium mt-1">{prediction.days_remaining}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Confidence</p>
              <p className={`font-medium mt-1 capitalize ${prediction.confidence === 'high' ? 'text-emerald-400' : prediction.confidence === 'medium' ? 'text-amber-400' : 'text-slate-300'}`}>{prediction.confidence}</p>
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/5 p-4">
            <p className="text-xs font-medium text-slate-300 mb-1">How this was calculated</p>
            <p className="text-xs text-slate-400 leading-relaxed">{prediction.explanation}</p>
            <p className="mt-2 text-[11px] text-slate-500">Method: {prediction.method}</p>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="font-semibold text-white">Spending Trend (6 Months)</h2>
          <p className="text-xs text-slate-500 mb-4">Income, expenses, and net savings over time.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip contentStyle={{ background: '#111a2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }} formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Line type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#f87171" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="savings" name="Net savings" stroke="#38bdf8" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category comparison */}
      <div className="mt-6 glass-card p-6">
        <h2 className="font-semibold text-white">Category Comparison</h2>
        <p className="text-xs text-slate-500 mb-4">Current month vs previous month (expenses).</p>
        <div className="h-80">
          {comparisonData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <YAxis type="category" dataKey="category" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} width={90} />
                <Tooltip contentStyle={{ background: '#111a2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }} formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="previous" name="Previous month" fill="#475569" radius={[0, 4, 4, 0]} />
                <Bar dataKey="current" name="Current month" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-500">Not enough category data to compare yet.</div>
          )}
        </div>
      </div>

      {/* Insight cards */}
      <div className="mt-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles size={18} className="text-emerald-400" />
          <h2 className="font-semibold text-white">Detailed Insights</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {insights.map((ins, i) => {
            const Icon = typeIcon[ins.type] || Sparkles;
            return (
              <motion.div
                key={ins.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`rounded-2xl border p-5 ${severityStyles[ins.severity] || severityStyles.info}`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white/5 text-slate-200">
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-white text-sm">{ins.title}</h3>
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                        <span className={`h-1.5 w-1.5 rounded-full ${severityDot[ins.severity]}`} />
                        {ins.type}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">{ins.message}</p>
                    <details className="mt-3 group">
                      <summary className="cursor-pointer text-xs text-slate-500 hover:text-slate-300 select-none">Why this insight?</summary>
                      <p className="mt-2 text-xs text-slate-400 leading-relaxed border-t border-white/5 pt-2">{ins.explanation}</p>
                    </details>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// small icon used above
function WalletIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </svg>
  );
}
