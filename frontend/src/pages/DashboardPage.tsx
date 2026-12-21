import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Wallet, TrendingDown, PiggyBank, TrendingUp, ArrowUpRight, ArrowDownRight,
  Receipt, Sparkles, Target, Calendar
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import api from '../lib/api';
import type { DashboardResponse } from '../lib/types';
import { formatCurrency, formatDate, monthName } from '../lib/format';
import { PageHeader, StatCard, Skeleton } from '../components/UI';
import { Link } from 'react-router-dom';

const COLORS = ['#10b981', '#38bdf8', '#f59e0b', '#f97316', '#a78bfa', '#ef4444', '#14b8a6', '#e879f9', '#94a3b8'];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.get<DashboardResponse>('/dashboard');
        setData(res.data);
      } catch (err: any) {
        setError(err?.response?.data?.detail || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Your financial overview at a glance." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Your financial overview at a glance." />
        <div className="glass-card p-8 text-center text-red-200 border-red-500/20">{error || 'No data available.'}</div>
      </div>
    );
  }

  const { summary, monthly_trend, category_breakdown, weekly_spending, recent_transactions, budgets, goals, insights } = data;
  const net = summary.total_income - summary.total_expenses;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`${monthName(summary.month)} ${summary.year} overview • ${summary.transaction_count} total transactions`}
        action={
          <div className="flex items-center gap-2 text-sm text-slate-400 bg-white/[0.03] border border-white/5 rounded-xl px-3 py-2">
            <Calendar size={16} className="text-emerald-400" />
            <span>{monthName(summary.month)} {summary.year}</span>
          </div>
        }
      />

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Income" value={formatCurrency(summary.total_income)} rawValue={summary.total_income} isCurrency icon={TrendingUp} accent="emerald" trend="Recorded this month" />
        <StatCard label="Total Expenses" value={formatCurrency(summary.total_expenses)} rawValue={summary.total_expenses} isCurrency icon={TrendingDown} accent="rose" trend="Recorded this month" />
        <StatCard label="Available Balance" value={formatCurrency(summary.available_balance)} rawValue={summary.available_balance} isCurrency icon={Wallet} accent={net >= 0 ? 'blue' : 'rose'} trend={net >= 0 ? 'Income minus expenses' : 'Expenses exceed income'} />
        <StatCard label="Total Savings" value={formatCurrency(summary.total_savings)} rawValue={summary.total_savings} isCurrency icon={PiggyBank} accent="violet" trend="Across all savings goals" />
      </div>

      {/* Secondary stats */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm text-slate-400">Savings Rate</p>
              <p className="mt-1 text-2xl font-bold text-white">{summary.savings_rate.toFixed(1)}%</p>
            </div>
            <div className={`text-sm font-medium px-2.5 py-1 rounded-full ${summary.savings_rate >= 20 ? 'bg-emerald-500/10 text-emerald-400' : summary.savings_rate > 0 ? 'bg-amber-500/10 text-amber-400' : 'bg-white/5 text-slate-400'}`}>
              {summary.savings_rate >= 20 ? 'Healthy' : summary.savings_rate > 0 ? 'Below 20%' : 'No savings yet'}
            </div>
          </div>
          <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(Math.max(summary.savings_rate, 0), 100)}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full bg-emerald-500" />
          </div>
          <p className="mt-2 text-xs text-slate-500">Percentage of income kept after expenses this month.</p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm text-slate-400">Budget Utilization</p>
              <p className="mt-1 text-2xl font-bold text-white">{summary.budget_utilization.toFixed(1)}%</p>
            </div>
            <div className={`text-sm font-medium px-2.5 py-1 rounded-full ${summary.budget_utilization >= 100 ? 'bg-rose-500/10 text-rose-400' : summary.budget_utilization >= 80 ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
              {summary.budget_utilization >= 100 ? 'Exceeded' : summary.budget_utilization >= 80 ? 'Near limit' : 'On track'}
            </div>
          </div>
          <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(summary.budget_utilization, 100)}%` }} transition={{ duration: 0.8 }} className={`h-full rounded-full ${summary.budget_utilization >= 100 ? 'bg-rose-500' : summary.budget_utilization >= 80 ? 'bg-amber-500' : 'bg-sky-500'}`} />
          </div>
          <p className="mt-2 text-xs text-slate-500">How much of your budgeted categories has been spent this month.</p>
        </div>
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="glass-card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-semibold text-white">Income vs Expenses</h2>
              <p className="text-xs text-slate-500 mt-1">Last 6 months</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly_trend} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{ background: '#111a2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#64748b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h2 className="font-semibold text-white">Spending by Category</h2>
          <p className="text-xs text-slate-500 mt-1">{monthName(summary.month)} expenses</p>
          <div className="h-56 mt-4">
            {category_breakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={category_breakdown} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {category_breakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#111a2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }} formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">No expense data yet.</div>
            )}
          </div>
          <div className="space-y-2 mt-2 max-h-40 overflow-auto pr-1">
            {category_breakdown.slice(0, 5).map((c, i) => (
              <div key={c.category} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-slate-300 truncate">{c.category}</span>
                </div>
                <span className="text-slate-400 ml-3">{c.percentage.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="glass-card p-5">
          <h2 className="font-semibold text-white">Weekly Spending</h2>
          <p className="text-xs text-slate-500 mt-1">This month's expense distribution</p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekly_spending}>
                <defs>
                  <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="week" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip contentStyle={{ background: '#111a2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }} formatter={(v: number) => formatCurrency(v)} />
                <Area type="monotone" dataKey="amount" name="Spent" stroke="#10b981" fill="url(#spendGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-white">AI Insights</h2>
              <p className="text-xs text-slate-500 mt-1">Generated from your actual data</p>
            </div>
            <Link to="/app/insights" className="text-sm text-emerald-400 hover:text-emerald-300">View all</Link>
          </div>
          <div className="space-y-3">
            {insights.slice(0, 4).map((ins) => (
              <div key={ins.id} className="rounded-xl bg-white/[0.03] border border-white/5 p-4">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 h-2 w-2 rounded-full flex-shrink-0 ${
                    ins.severity === 'positive' ? 'bg-emerald-400' :
                    ins.severity === 'warning' ? 'bg-amber-400' :
                    ins.severity === 'critical' ? 'bg-rose-400' : 'bg-sky-400'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-slate-200">{ins.title}</p>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">{ins.message}</p>
                  </div>
                </div>
              </div>
            ))}
            {insights.length === 0 && <p className="text-sm text-slate-500">No insights yet. Add transactions to get started.</p>}
          </div>
        </div>
      </div>

      {/* Bottom row: recent transactions, budgets, goals */}
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="glass-card p-5 xl:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Recent Transactions</h2>
            <Link to="/app/transactions" className="text-sm text-emerald-400 hover:text-emerald-300">See all</Link>
          </div>
          <div className="space-y-3">
            {recent_transactions.length === 0 && <p className="text-sm text-slate-500 py-6 text-center">No transactions yet.</p>}
            {recent_transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                    {tx.type === 'income' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-slate-200 truncate">{tx.description}</p>
                    <p className="text-xs text-slate-500">{tx.category} • {formatDate(tx.date)}</p>
                  </div>
                </div>
                <span className={`text-sm font-medium flex-shrink-0 ${tx.type === 'income' ? 'text-emerald-400' : 'text-slate-200'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Budget Status</h2>
            <Link to="/app/budgets" className="text-sm text-emerald-400 hover:text-emerald-300">Manage</Link>
          </div>
          <div className="space-y-4">
            {budgets.length === 0 && <p className="text-sm text-slate-500 py-6 text-center">No budgets set for this month.</p>}
            {budgets.slice(0, 5).map((b) => (
              <div key={b.id}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-slate-300">{b.category}</span>
                  <span className="text-slate-400">{formatCurrency(b.spent_amount)} / {formatCurrency(b.limit_amount)}</span>
                </div>
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className={`h-full rounded-full ${b.status === 'exceeded' ? 'bg-rose-500' : b.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(b.utilization_percent, 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Savings Goals</h2>
            <Link to="/app/goals" className="text-sm text-emerald-400 hover:text-emerald-300">Manage</Link>
          </div>
          <div className="space-y-4">
            {goals.length === 0 && <p className="text-sm text-slate-500 py-6 text-center">No savings goals yet.</p>}
            {goals.slice(0, 4).map((g) => (
              <div key={g.id} className="flex items-center gap-4">
                <div className="relative h-12 w-12 flex-shrink-0">
                  <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90">
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={g.color || '#10b981'} strokeWidth="3" strokeDasharray={`${Math.min(g.progress_percent, 100)}, 100`} strokeLinecap="round" />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-slate-300">{Math.round(g.progress_percent)}%</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-200 truncate">{g.name}</p>
                  <p className="text-xs text-slate-500">{formatCurrency(g.current_amount)} of {formatCurrency(g.target_amount)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
