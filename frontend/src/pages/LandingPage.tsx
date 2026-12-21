
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  ArrowRight,
  Shield,
  Sparkles,
  PieChart,
  Target,
  Wallet,
  BarChart3,
  Brain,
  BellRing,
  LineChart,
  CheckCircle2,
  ChevronRight,
  Menu,
  X,
  FileBarChart2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: 'easeOut' },
  },
};

const stagger = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12 },
  },
};

export default function LandingPage() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-navy-950 text-white overflow-x-hidden">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(16,185,129,0.18),transparent_60%)]" />
        <div className="absolute top-1/3 -left-32 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-sky-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_20%,black,transparent)]" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-navy-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20">
              <TrendingUp size={20} />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">
              FinSight <span className="text-emerald-400">AI</span>
            </span>
          </div>

          <nav className="hidden items-center gap-8 md:flex">
            <button onClick={() => scrollTo('features')} className="text-sm text-slate-300 hover:text-white transition">Features</button>
            <button onClick={() => scrollTo('how-it-works')} className="text-sm text-slate-300 hover:text-white transition">How it works</button>
            <button onClick={() => scrollTo('benefits')} className="text-sm text-slate-300 hover:text-white transition">Benefits</button>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link to="/app/dashboard" className="btn-primary">
                Go to Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>

          <button
            className="md:hidden rounded-lg p-2 text-slate-300 hover:bg-white/5"
            onClick={() => setMobileOpen(v => !v)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-white/5 bg-navy-950 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <button onClick={() => scrollTo('features')} className="text-left text-sm text-slate-300 py-2">Features</button>
              <button onClick={() => scrollTo('how-it-works')} className="text-left text-sm text-slate-300 py-2">How it works</button>
              <button onClick={() => scrollTo('benefits')} className="text-left text-sm text-slate-300 py-2">Benefits</button>
              <div className="pt-2 flex gap-3">
                {user ? (
                  <Link to="/app/dashboard" className="btn-primary w-full">Go to Dashboard</Link>
                ) : (
                  <>
                    <Link to="/login" className="btn-secondary flex-1">Sign in</Link>
                    <Link to="/register" className="btn-primary flex-1">Get Started</Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative px-4 pt-16 pb-10 sm:px-6 sm:pt-24 lg:px-8 lg:pt-28">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-8">
          <motion.div variants={stagger} initial="hidden" animate="show">
            <motion.div variants={fadeUp} className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Sparkles size={14} />
              AI-powered financial clarity
            </motion.div>

            <motion.h1 variants={fadeUp} className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Take Control of Your Money.{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Understand Every Decision.
              </span>
            </motion.h1>

            <motion.p variants={fadeUp} className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              FinSight AI transforms everyday financial activity into meaningful insights, smarter budgets, and achievable savings goals.
            </motion.p>

            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={user ? "/app/dashboard" : "/register"} className="btn-primary px-7 py-3 text-base">
                Get Started <ArrowRight size={18} />
              </Link>
              <button onClick={() => scrollTo('features')} className="btn-secondary px-7 py-3 text-base">
                Explore Features
              </button>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-400">
              <span className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400" /> Free to use</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400" /> Private &amp; secure</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400" /> Real insights, not guesses</span>
            </motion.div>
          </motion.div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
            className="relative"
          >
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-emerald-500/20 to-sky-500/10 blur-2xl" />

            <div className="relative glass-card p-5 sm:p-6 border-white/10">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-sm text-slate-400">Monthly overview</p>
                  <p className="text-2xl font-bold text-white mt-1">
                    $4,280.00 <span className="text-sm font-medium text-emerald-400">+12%</span>
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/20">
                  Live insights
                </div>
              </div>

              <div className="h-44 sm:h-52 flex items-end gap-2 sm:gap-3">
                {[
                  { inc: 55, exp: 38 },
                  { inc: 62, exp: 42 },
                  { inc: 58, exp: 50 },
                  { inc: 72, exp: 45 },
                  { inc: 68, exp: 52 },
                  { inc: 80, exp: 48 },
                ].map((b, i) => (
                  <div key={i} className="flex-1 flex items-end gap-1 h-full">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${b.inc}%` }}
                      transition={{ duration: 0.7, delay: 0.4 + i * 0.08, ease: 'easeOut' }}
                      className="flex-1 rounded-t-md bg-emerald-500/70"
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${b.exp}%` }}
                      transition={{ duration: 0.7, delay: 0.45 + i * 0.08, ease: 'easeOut' }}
                      className="flex-1 rounded-t-md bg-slate-500/40"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 flex justify-between text-[10px] text-slate-500">
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map(m => <span key={m}>{m}</span>)}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3">
                {[
                  { label: 'Income', val: '$5,100', color: 'text-emerald-400' },
                  { label: 'Expenses', val: '$3,240', color: 'text-slate-200' },
                  { label: 'Savings', val: '$1,860', color: 'text-sky-300' },
                ].map(s => (
                  <div key={s.label} className="rounded-xl bg-white/[0.03] p-3">
                    <p className="text-[11px] text-slate-500">{s.label}</p>
                    <p className={`mt-1 font-semibold ${s.color}`}>{s.val}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Floating cards */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-2 sm:-left-6 top-10 glass-card px-4 py-3 shadow-glow"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <Brain size={18} />
                </div>
                <div>
                  <p className="text-xs text-slate-400">AI Insight</p>
                  <p className="text-sm font-medium text-white">Spending down 8%</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              className="absolute -right-2 sm:-right-4 bottom-16 glass-card px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-sky-500/15 flex items-center justify-center text-sky-400">
                  <Target size={18} />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Savings goal</p>
                  <p className="text-sm font-medium text-white">72% complete</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
            variants={stagger}
            className="mx-auto max-w-2xl text-center"
          >
            <motion.p variants={fadeUp} className="text-sm font-semibold uppercase tracking-wider text-emerald-400">Features</motion.p>
            <motion.h2 variants={fadeUp} className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to master your finances
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-slate-400">
              Built for clarity, not complexity. Every feature turns your data into confident decisions.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-60px' }}
            variants={stagger}
            className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[
              { icon: BarChart3, title: 'Smart Dashboard', desc: 'See income, expenses, savings, and trends in one clear view built from your real records.' },
              { icon: Brain, title: 'AI Spending Insights', desc: 'Understand patterns, detect unusual spending, and get suggestions grounded in your data.' },
              { icon: Wallet, title: 'Budget Planner', desc: 'Set category limits, track utilization in real time, and get warned before overspending.' },
              { icon: Target, title: 'Savings Goals', desc: 'Set targets, track progress, and see estimated completion based on your savings rate.' },
              { icon: LineChart, title: 'Predictions & Trends', desc: 'Estimate month-end spending with a transparent hybrid of pace and historical analysis.' },
              { icon: FileBarChart2, title: 'Reports & Exports', desc: 'Generate monthly financial reports and download them as PDF or CSV anytime.' },
            ].map(f => (
              <motion.div key={f.title} variants={fadeUp} className="glass-card p-6 hover:border-emerald-500/20 transition-colors group">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20 group-hover:bg-emerald-500/15 transition">
                  <f.icon size={22} />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="px-4 py-20 sm:px-6 lg:px-8 border-y border-white/5 bg-navy-900/30">
        <div className="mx-auto max-w-7xl">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger} className="text-center max-w-2xl mx-auto">
            <motion.p variants={fadeUp} className="text-sm font-semibold uppercase tracking-wider text-emerald-400">How it works</motion.p>
            <motion.h2 variants={fadeUp} className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              From transactions to clarity in minutes
            </motion.h2>
          </motion.div>

          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger} className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { step: '01', title: 'Track your money', desc: 'Add income and expenses with categories, dates, and notes. Your data stays organized and private.', icon: Wallet },
              { step: '02', title: 'Get AI-powered insights', desc: 'FinSight analyzes your real records to surface patterns, anomalies, and practical suggestions.', icon: Sparkles },
              { step: '03', title: 'Plan and grow', desc: 'Set budgets and savings goals, monitor progress, and make confident financial decisions.', icon: Target },
            ].map((s, i) => (
              <motion.div key={s.step} variants={fadeUp} className="relative glass-card p-6">
                <div className="flex items-center gap-4 mb-4">
                  <span className="text-3xl font-extrabold text-emerald-500/20 font-display">{s.step}</span>
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <s.icon size={20} />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{s.desc}</p>
                {i < 2 && <div className="hidden md:block absolute top-1/2 -right-3 text-emerald-500/30"><ChevronRight size={24} /></div>}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl grid gap-12 lg:grid-cols-2 items-center">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
            <motion.p variants={fadeUp} className="text-sm font-semibold uppercase tracking-wider text-emerald-400">Why FinSight AI</motion.p>
            <motion.h2 variants={fadeUp} className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Built for people who want real financial control
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-slate-400 leading-relaxed">
              Not just charts. FinSight connects your transactions, budgets, and goals into one intelligent system that explains what's happening and what to do next.
            </motion.p>

            <div className="mt-8 space-y-4">
              {[
                { icon: Shield, title: 'Private by design', desc: 'Your financial records are tied to your account and protected with authenticated access.' },
                { icon: Brain, title: 'Explainable insights', desc: 'Every insight shows the reasoning and the numbers behind it — no black-box guesses.' },
                { icon: BellRing, title: 'Proactive budget awareness', desc: 'See when you’re approaching limits before overspending becomes a problem.' },
                { icon: PieChart, title: 'A complete financial picture', desc: 'Transactions, budgets, goals, reports, and predictions in one cohesive workspace.' },
              ].map(b => (
                <motion.div key={b.title} variants={fadeUp} className="flex gap-4">
                  <div className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
                    <b.icon size={18} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{b.title}</h3>
                    <p className="mt-1 text-sm text-slate-400">{b.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-white">AI Financial Health</h3>
              <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">This month</span>
            </div>

            <div className="space-y-5">
              {[
                { label: 'Savings rate', value: 36, color: 'bg-emerald-500', note: 'Healthy (above 20%)' },
                { label: 'Budget adherence', value: 82, color: 'bg-sky-500', note: 'Most categories on track' },
                { label: 'Spending consistency', value: 68, color: 'bg-violet-500', note: 'Moderately consistent' },
              ].map(m => (
                <div key={m.label}>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-slate-300">{m.label}</span>
                    <span className="text-white font-medium">{m.value}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${m.value}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className={`h-full rounded-full ${m.color}`}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">{m.note}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl bg-emerald-500/5 border border-emerald-500/10 p-4">
              <div className="flex gap-3">
                <Sparkles size={18} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-emerald-200">Smart suggestion</p>
                  <p className="mt-1 text-sm text-slate-400">
                    Reducing Shopping by 15% would save about $60 this month based on your actual spending.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Call to action */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl glass-card p-8 sm:p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.15),transparent_60%)]" />
          <div className="relative">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Ready to understand your money better?
            </h2>
            <p className="mt-4 text-slate-300 max-w-2xl mx-auto">
              Start tracking, get AI-powered insights, and build savings habits that actually stick.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to={user ? "/app/dashboard" : "/register"} className="btn-primary px-8 py-3 text-base">
                {user ? 'Open Dashboard' : 'Create free account'} <ArrowRight size={18} />
              </Link>
              <button onClick={() => scrollTo('features')} className="btn-secondary px-8 py-3 text-base">
                See features
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <TrendingUp size={18} />
            </div>
            <div>
              <p className="font-display font-bold text-white">
                FinSight <span className="text-emerald-400">AI</span>
              </p>
              <p className="text-xs text-slate-500">AI-powered personal finance analysis</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
            <button onClick={() => scrollTo('features')} className="hover:text-white">Features</button>
            <button onClick={() => scrollTo('how-it-works')} className="hover:text-white">How it works</button>
            <button onClick={() => scrollTo('benefits')} className="hover:text-white">Benefits</button>
            <Link to="/login" className="hover:text-white">Sign in</Link>
          </div>

          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} FinSight AI. Built for smarter financial decisions.
          </p>
        </div>
      </footer>
    </div>
  );
}
