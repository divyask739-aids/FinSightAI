import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, Target, Calendar, TrendingUp, Sparkles, CheckCircle2 } from 'lucide-react';
import api from '../lib/api';
import type { Goal } from '../lib/types';
import { formatCurrency, formatDate } from '../lib/format';
import { PageHeader, Modal, EmptyState } from '../components/UI';

type FormState = { name: string; target_amount: string; current_amount: string; target_date: string; color: string };
const emptyForm = (): FormState => ({
  name: '',
  target_amount: '',
  current_amount: '0',
  target_date: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
  color: '#10b981',
});

const colorOptions = ['#10b981', '#38bdf8', '#a78bfa', '#f59e0b', '#f97316', '#ef4444'];

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<Goal[]>('/goals');
      setGoals(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm(emptyForm()); setError(''); setModalOpen(true); };
  const openEdit = (g: Goal) => {
    setEditing(g);
    setForm({ name: g.name, target_amount: String(g.target_amount), current_amount: String(g.current_amount), target_date: g.target_date, color: g.color || '#10b981' });
    setError(''); setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const target = parseFloat(form.target_amount);
    const current = parseFloat(form.current_amount);
    if (!form.name.trim()) return setError('Goal name is required.');
    if (!target || target <= 0) return setError('Target amount must be greater than 0.');
    if (isNaN(current) || current < 0) return setError('Current amount cannot be negative.');
    if (!form.target_date) return setError('Target date is required.');
    try {
      setSaving(true);
      const payload = { name: form.name.trim(), target_amount: target, current_amount: current, target_date: form.target_date, color: form.color };
      if (editing) await api.put(`/goals/${editing.id}`, payload);
      else await api.post('/goals', payload);
      setModalOpen(false);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to save goal.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (g: Goal) => {
    if (!window.confirm(`Delete goal "${g.name}"?`)) return;
    await api.delete(`/goals/${g.id}`);
    await load();
  };

  const quickAdd = async (g: Goal, amount: number) => {
    const newAmount = Math.max(0, g.current_amount + amount);
    await api.put(`/goals/${g.id}`, { current_amount: newAmount });
    await load();
  };

  const totalTarget = goals.reduce((s, g) => s + g.target_amount, 0);
  const totalSaved = goals.reduce((s, g) => s + g.current_amount, 0);
  const completed = goals.filter(g => g.is_completed).length;

  return (
    <div>
      <PageHeader
        title="Savings Goals"
        subtitle="Set targets, track progress, and build momentum."
        action={<button onClick={openAdd} className="btn-primary"><Plus size={16} /> New Goal</button>}
      />

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Total Saved</p>
          <p className="mt-1 text-xl font-bold text-emerald-400">{formatCurrency(totalSaved)}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Total Target</p>
          <p className="mt-1 text-xl font-bold text-white">{formatCurrency(totalTarget)}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Completed Goals</p>
          <p className="mt-1 text-xl font-bold text-sky-300">{completed} / {goals.length}</p>
        </div>
      </div>

      {loading ? (
        <div className="glass-card p-8 text-center text-slate-400">Loading goals...</div>
      ) : goals.length === 0 ? (
        <EmptyState icon={Target} title="No savings goals yet" description="Create a goal to start tracking your progress toward something meaningful." action={<button onClick={openAdd} className="btn-primary"><Plus size={16} /> Create goal</button>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((g) => {
            const pct = Math.min(g.progress_percent, 100);
            return (
              <motion.div key={g.id} whileHover={{ y: -2 }} className="glass-card p-5 relative overflow-hidden">
                {g.is_completed && (
                  <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 flex-shrink-0">
                      <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.2" />
                        <motion.path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke={g.color || '#10b981'}
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          initial={{ strokeDasharray: '0, 100' }}
                          animate={{ strokeDasharray: `${pct}, 100` }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">{Math.round(pct)}%</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-white flex items-center gap-2">
                        {g.name}
                        {g.is_completed && <CheckCircle2 size={16} className="text-emerald-400" />}
                      </h3>
                      <p className="text-sm text-slate-400 mt-0.5">{formatCurrency(g.current_amount)} <span className="text-slate-600">/</span> {formatCurrency(g.target_amount)}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(g)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><Pencil size={15} /></button>
                    <button onClick={() => remove(g)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"><Trash2 size={15} /></button>
                  </div>
                </div>

                <div className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Remaining</span>
                    <span className="text-slate-200 font-medium">{g.is_completed ? 'Goal reached!' : formatCurrency(g.remaining_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1"><Calendar size={13} /> Target date</span>
                    <span className="text-slate-300">{formatDate(g.target_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1"><TrendingUp size={13} /> Estimated completion</span>
                    <span className="text-slate-300">
                      {g.is_completed ? 'Completed' : g.estimated_completion_date ? formatDate(g.estimated_completion_date) : 'Not enough data'}
                    </span>
                  </div>
                </div>

                {g.is_completed ? (
                  <div className="mt-5 rounded-xl bg-emerald-500/10 border border-emerald-500/15 px-4 py-3 flex items-center gap-3">
                    <Sparkles size={18} className="text-emerald-400" />
                    <p className="text-sm text-emerald-200">Congratulations! You've reached this goal.</p>
                  </div>
                ) : (
                  <div className="mt-5 flex gap-2">
                    <button onClick={() => quickAdd(g, 50)} className="btn-secondary flex-1 py-2 text-xs">+ $50</button>
                    <button onClick={() => quickAdd(g, 100)} className="btn-secondary flex-1 py-2 text-xs">+ $100</button>
                    <button onClick={() => openEdit(g)} className="btn-secondary flex-1 py-2 text-xs">Update</button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Goal' : 'Create Savings Goal'}>
        {error && <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">Goal name</label>
            <input className="input-field" placeholder="e.g. Emergency Fund" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Target amount</label>
              <input className="input-field" type="number" min="1" step="0.01" placeholder="5000" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value })} required />
            </div>
            <div>
              <label className="label">Current saved</label>
              <input className="input-field" type="number" min="0" step="0.01" placeholder="0" value={form.current_amount} onChange={(e) => setForm({ ...form, current_amount: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Target date</label>
            <input className="input-field" type="date" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} required />
          </div>
          <div>
            <label className="label">Color</label>
            <div className="flex gap-2">
              {colorOptions.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setForm({ ...form, color: c })}
                  className={`h-8 w-8 rounded-full border-2 transition ${form.color === c ? 'border-white scale-110' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : (editing ? 'Save changes' : 'Create goal')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
