import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle, CheckCircle2, Wallet } from 'lucide-react';
import api from '../lib/api';
import type { Budget } from '../lib/types';
import { CATEGORIES } from '../lib/types';
import { formatCurrency, monthName } from '../lib/format';
import { PageHeader, Modal, EmptyState } from '../components/UI';

type FormState = { category: string; month: number; year: number; limit_amount: string };
const now = new Date();
const emptyForm = (): FormState => ({ category: 'Food', month: now.getMonth() + 1, year: now.getFullYear(), limit_amount: '' });

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get<Budget[]>('/budgets', { params: { month, year } });
      setBudgets(res.data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [month, year]);

  const openAdd = () => { setEditing(null); setForm({ ...emptyForm(), month, year }); setError(''); setModalOpen(true); };
  const openEdit = (b: Budget) => {
    setEditing(b);
    setForm({ category: b.category, month: b.month, year: b.year, limit_amount: String(b.limit_amount) });
    setError(''); setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const limit = parseFloat(form.limit_amount);
    if (!limit || limit <= 0) return setError('Enter a valid limit amount.');
    try {
      setSaving(true);
      const payload = { category: form.category, month: form.month, year: form.year, limit_amount: limit };
      if (editing) await api.put(`/budgets/${editing.id}`, payload);
      else await api.post('/budgets', payload);
      setModalOpen(false);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to save budget.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (b: Budget) => {
    if (!window.confirm(`Delete ${b.category} budget for ${monthName(b.month)} ${b.year}?`)) return;
    await api.delete(`/budgets/${b.id}`);
    await load();
  };

  const totalLimit = budgets.reduce((s, b) => s + b.limit_amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent_amount, 0);
  const overCount = budgets.filter(b => b.status === 'exceeded').length;
  const warningCount = budgets.filter(b => b.status === 'warning').length;

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div>
      <PageHeader
        title="Budget Planner"
        subtitle="Set category limits and keep your spending on track."
        action={<button onClick={openAdd} className="btn-primary"><Plus size={16} /> Create Budget</button>}
      />

      <div className="glass-card p-4 mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label className="text-sm text-slate-400">Period:</label>
          <select className="input-field w-auto" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
          <select className="input-field w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="text-sm text-slate-400">
          <span className="text-white font-medium">{monthName(month)} {year}</span> • {budgets.length} budget(s)
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Total Budgeted</p>
          <p className="mt-1 text-xl font-bold text-white">{formatCurrency(totalLimit)}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Total Spent (budgeted categories)</p>
          <p className="mt-1 text-xl font-bold text-slate-200">{formatCurrency(totalSpent)}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Budget Health</p>
          <p className={`mt-1 text-xl font-bold ${overCount > 0 ? 'text-rose-400' : warningCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {overCount > 0 ? `${overCount} exceeded` : warningCount > 0 ? `${warningCount} near limit` : 'On track'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="glass-card p-8 text-center text-slate-400">Loading budgets...</div>
      ) : budgets.length === 0 ? (
        <EmptyState icon={Wallet} title="No budgets for this period" description={`Create category budgets for ${monthName(month)} ${year} to track your spending limits.`} action={<button onClick={openAdd} className="btn-primary"><Plus size={16} /> Create budget</button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((b) => (
            <div key={b.id} className="glass-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white">{b.category}</h3>
                    {b.status === 'exceeded' && <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300"><AlertTriangle size={11} /> Exceeded</span>}
                    {b.status === 'warning' && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300"><AlertTriangle size={11} /> Near limit</span>}
                    {b.status === 'ok' && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"><CheckCircle2 size={11} /> On track</span>}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{monthName(b.month)} {b.year}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(b)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><Pencil size={15} /></button>
                  <button onClick={() => remove(b)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"><Trash2 size={15} /></button>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-400">Spent <span className="text-slate-200 font-medium">{formatCurrency(b.spent_amount)}</span></span>
                  <span className="text-slate-400">Limit <span className="text-slate-200 font-medium">{formatCurrency(b.limit_amount)}</span></span>
                </div>
                <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${b.status === 'exceeded' ? 'bg-rose-500' : b.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(b.utilization_percent, 100)}%` }} />
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-2">
                  <span>{b.utilization_percent.toFixed(1)}% used</span>
                  <span>{b.remaining_amount > 0 ? `${formatCurrency(b.remaining_amount)} remaining` : `${formatCurrency(b.spent_amount - b.limit_amount)} over budget`}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Budget' : 'Create Budget'}>
        {error && <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">Category</label>
            <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.filter(c => !['Salary', 'Freelance'].includes(c)).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Month</label>
              <select className="input-field" value={form.month} onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Year</label>
              <select className="input-field" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Monthly limit (USD)</label>
            <input className="input-field" type="number" min="1" step="0.01" placeholder="e.g. 500" value={form.limit_amount} onChange={(e) => setForm({ ...form, limit_amount: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : (editing ? 'Save changes' : 'Create budget')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
