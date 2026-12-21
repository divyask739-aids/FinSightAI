import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Pencil, Trash2, ArrowUpRight, ArrowDownRight, Filter, X, Receipt } from 'lucide-react';
import api from '../lib/api';
import type { Transaction, TransactionType } from '../lib/types';
import { CATEGORIES } from '../lib/types';
import { formatCurrency, formatDate } from '../lib/format';
import { PageHeader, Modal, EmptyState } from '../components/UI';

type FormState = {
  amount: string;
  type: TransactionType;
  category: string;
  description: string;
  date: string;
  notes: string;
};

const emptyForm = (): FormState => ({
  amount: '',
  type: 'expense',
  category: 'Food',
  description: '',
  date: new Date().toISOString().slice(0, 10),
  notes: '',
});

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sort, setSort] = useState('date_desc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const params: any = { sort };
      if (typeFilter !== 'all') params.type = typeFilter;
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get<Transaction[]>('/transactions', { params });
      setTransactions(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [typeFilter, categoryFilter, sort]); // eslint-disable-line

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => { load(); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-line
  }, [search]);

  const totals = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of transactions) {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    }
    return { income, expense, net: income - expense };
  }, [transactions]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setForm({
      amount: String(tx.amount),
      type: tx.type,
      category: tx.category,
      description: tx.description,
      date: tx.date,
      notes: tx.notes || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) return setFormError('Enter a valid amount greater than 0.');
    if (!form.description.trim()) return setFormError('Description is required.');
    if (!form.date) return setFormError('Date is required.');

    const payload = {
      amount,
      type: form.type,
      category: form.category,
      description: form.description.trim(),
      date: form.date,
      notes: form.notes.trim() || null,
    };

    try {
      setSaving(true);
      if (editing) {
        await api.put(`/transactions/${editing.id}`, payload);
      } else {
        await api.post('/transactions', payload);
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      setFormError(err?.response?.data?.detail || 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tx: Transaction) => {
    if (!window.confirm(`Delete "${tx.description}" (${formatCurrency(tx.amount)})?`)) return;
    try {
      await api.delete(`/transactions/${tx.id}`);
      setTransactions((prev) => prev.filter((t) => t.id !== tx.id));
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to delete transaction.');
    }
  };

  const incomeCategories = ['Salary', 'Freelance', 'Other'];
  const expenseCategories = CATEGORIES.filter((c) => !['Salary', 'Freelance'].includes(c));
  const categoryOptions = form.type === 'income' ? [...incomeCategories, ...expenseCategories] : [...expenseCategories, ...incomeCategories];

  return (
    <div>
      <PageHeader
        title="Transactions"
        subtitle="Track and manage your income and expenses."
        action={
          <button onClick={openAdd} className="btn-primary">
            <Plus size={16} /> Add Transaction
          </button>
        }
      />

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Income (filtered)</p>
          <p className="mt-1 text-xl font-bold text-emerald-400">{formatCurrency(totals.income)}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Expenses (filtered)</p>
          <p className="mt-1 text-xl font-bold text-rose-300">{formatCurrency(totals.expense)}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-400">Net (filtered)</p>
          <p className={`mt-1 text-xl font-bold ${totals.net >= 0 ? 'text-white' : 'text-rose-300'}`}>{formatCurrency(totals.net)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              className="input-field pl-9"
              placeholder="Search description, notes, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:flex gap-3">
            <select className="input-field lg:w-36" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as any)}>
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select className="input-field lg:w-44" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="input-field lg:w-40" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="amount_desc">Amount high-low</option>
              <option value="amount_asc">Amount low-high</option>
            </select>
            {(typeFilter !== 'all' || categoryFilter !== 'all' || search) && (
              <button
                onClick={() => { setTypeFilter('all'); setCategoryFilter('all'); setSearch(''); }}
                className="btn-secondary px-3 py-2.5 text-sm"
              >
                <X size={14} /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="glass-card p-8 text-center text-slate-400">Loading transactions...</div>
      ) : error ? (
        <div className="glass-card p-8 text-center text-red-200">{error}</div>
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No transactions found"
          description={search || typeFilter !== 'all' || categoryFilter !== 'all' ? "Try adjusting your filters or search." : "Start by adding your first income or expense transaction."}
          action={<button onClick={openAdd} className="btn-primary"><Plus size={16} /> Add transaction</button>}
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="border-b border-white/5 text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-medium">Transaction</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium text-right">Amount</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {transactions.map((tx) => (
                    <motion.tr
                      key={tx.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="border-b border-white/[0.04] hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                            {tx.type === 'income' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-200">{tx.description}</p>
                            {tx.notes && <p className="text-xs text-slate-500 truncate max-w-[260px]">{tx.notes}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-300">{tx.category}</span>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-400">{formatDate(tx.date)}</td>
                      <td className={`px-5 py-4 text-right text-sm font-semibold ${tx.type === 'income' ? 'text-emerald-400' : 'text-slate-200'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(tx)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Edit">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => handleDelete(tx)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300" aria-label="Delete">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Transaction' : 'Add Transaction'}>
        {formError && <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{formError}</div>}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Type</label>
              <select className="input-field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TransactionType })}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="label">Amount</label>
              <input className="input-field" type="number" min="0.01" step="0.01" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input className="input-field" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input-field" placeholder="e.g. Grocery shopping" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </div>
          <div>
            <label className="label">Notes (optional)</label>
            <textarea className="input-field min-h-[80px] resize-y" placeholder="Add a note..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : (editing ? 'Save changes' : 'Add transaction')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
