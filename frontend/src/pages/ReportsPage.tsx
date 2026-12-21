import { useEffect, useState } from 'react';
import { Download, FileText, FileSpreadsheet, TrendingUp, TrendingDown, PiggyBank } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../lib/api';
import type { ReportResponse } from '../lib/types';
import { formatCurrency, formatDate, monthName } from '../lib/format';
import { PageHeader, Skeleton } from '../components/UI';

export default function ReportsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<'pdf' | 'csv' | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<ReportResponse>('/reports/monthly', { params: { month, year } });
      setReport(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [month, year]);

  const download = async (format: 'pdf' | 'csv') => {
    try {
      setDownloading(format);
      const res = await api.get(`/reports/monthly.${format}`, {
        params: { month, year },
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: format === 'pdf' ? 'application/pdf' : 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finsight-report-${year}-${String(month).padStart(2, '0')}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloading(null);
    }
  };

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Monthly financial summaries you can review and export."
        action={
          <div className="flex flex-wrap gap-2">
            <select className="input-field w-auto" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
            <select className="input-field w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3 mb-6">
        <button onClick={() => download('pdf')} disabled={downloading !== null} className="btn-primary">
          <FileText size={16} /> {downloading === 'pdf' ? 'Downloading...' : 'Download PDF'}
        </button>
        <button onClick={() => download('csv')} disabled={downloading !== null} className="btn-secondary">
          <FileSpreadsheet size={16} /> {downloading === 'csv' ? 'Downloading...' : 'Download CSV'}
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
          <Skeleton className="h-80" />
        </div>
      ) : !report ? (
        <div className="glass-card p-8 text-center text-slate-400">No report data available.</div>
      ) : (
        <>
          {/* Summary */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
            <div className="glass-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Total Income</p>
                  <p className="mt-2 text-2xl font-bold text-emerald-400">{formatCurrency(report.total_income)}</p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center"><TrendingUp size={18} /></div>
              </div>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Total Expenses</p>
                  <p className="mt-2 text-2xl font-bold text-rose-300">{formatCurrency(report.total_expenses)}</p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center"><TrendingDown size={18} /></div>
              </div>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Net Savings</p>
                  <p className={`mt-2 text-2xl font-bold ${report.net_savings >= 0 ? 'text-white' : 'text-rose-300'}`}>{formatCurrency(report.net_savings)}</p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center"><PiggyBank size={18} /></div>
              </div>
            </div>
            <div className="glass-card p-5">
              <p className="text-sm text-slate-400">Savings Rate</p>
              <p className={`mt-2 text-2xl font-bold ${report.savings_rate >= 20 ? 'text-emerald-400' : 'text-amber-400'}`}>{report.savings_rate.toFixed(1)}%</p>
              <p className="mt-2 text-xs text-slate-500">{report.savings_rate >= 20 ? 'Healthy' : 'Below 20% target'}</p>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="glass-card p-5">
              <h2 className="font-semibold text-white mb-4">Category Breakdown</h2>
              <div className="h-72">
                {report.category_breakdown.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.category_breakdown.slice(0, 8)} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                      <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                      <YAxis type="category" dataKey="category" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} width={90} />
                      <Tooltip contentStyle={{ background: '#111a2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, color: '#fff' }} formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="amount" name="Spent" fill="#10b981" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">No expense data for this period.</div>
                )}
              </div>
            </div>

            <div className="glass-card p-5">
              <h2 className="font-semibold text-white mb-4">Budget Performance</h2>
              {report.budget_performance.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No budgets set for this month.</p>
              ) : (
                <div className="space-y-4">
                  {report.budget_performance.map((b) => (
                    <div key={b.category}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="text-slate-300">{b.category}</span>
                        <span className="text-slate-400">{formatCurrency(b.spent)} / {formatCurrency(b.limit)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                        <div className={`h-full rounded-full ${b.status === 'exceeded' ? 'bg-rose-500' : b.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(b.utilization_percent, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <div className="glass-card p-5">
              <h2 className="font-semibold text-white mb-4">Top Expenses</h2>
              {report.top_expenses.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No expenses recorded for this period.</p>
              ) : (
                <div className="space-y-3">
                  {report.top_expenses.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-4 border-b border-white/[0.04] pb-3 last:border-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-sm text-slate-200 truncate">{t.description}</p>
                        <p className="text-xs text-slate-500">{t.category} • {formatDate(t.date)}</p>
                      </div>
                      <span className="text-sm font-medium text-slate-200 flex-shrink-0">{formatCurrency(t.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card p-5">
              <h2 className="font-semibold text-white mb-4">Report Insights</h2>
              <div className="space-y-3">
                {report.insights.slice(0, 6).map((ins) => (
                  <div key={ins.id} className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
                    <p className="text-sm font-medium text-slate-200">{ins.title}</p>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">{ins.message}</p>
                  </div>
                ))}
                {report.insights.length === 0 && <p className="text-sm text-slate-500">No insights available for this period.</p>}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
