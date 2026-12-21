import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '../lib/format';

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  accent = 'emerald',
  prefix = '',
  suffix = '',
  animateValue = true,
  rawValue,
  isCurrency = false,
}: {
  label: string;
  value: string;
  icon: any;
  trend?: string;
  accent?: 'emerald' | 'blue' | 'amber' | 'rose' | 'violet';
  prefix?: string;
  suffix?: string;
  animateValue?: boolean;
  rawValue?: number;
  isCurrency?: boolean;
}) {
  const accentMap: Record<string, string> = {
    emerald: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    blue: 'bg-sky-500/10 text-sky-400 ring-sky-500/20',
    amber: 'bg-amber-500/10 text-amber-400 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-400 ring-rose-500/20',
    violet: 'bg-violet-500/10 text-violet-400 ring-violet-500/20',
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="glass-card p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <div className="mt-2 text-2xl font-bold tracking-tight text-white">
            {animateValue && typeof rawValue === 'number' ? (
              <AnimatedNumber value={rawValue} isCurrency={isCurrency} prefix={prefix} suffix={suffix} />
            ) : (
              <span>{value}</span>
            )}
          </div>
          {trend && <p className="mt-2 text-xs text-slate-500">{trend}</p>}
        </div>
        <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl ring-1', accentMap[accent])}>
          <Icon size={20} />
        </div>
      </div>
    </motion.div>
  );
}

function AnimatedNumber({ value, isCurrency, prefix = '', suffix = '' }: { value: number; isCurrency?: boolean; prefix?: string; suffix?: string }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (latest) => {
    if (isCurrency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(latest);
    }
    return `${prefix}${Math.round(latest).toLocaleString()}${suffix}`;
  });
  const [display, setDisplay] = useState(isCurrency ? '$0' : '0');

  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.9, ease: 'easeOut' });
    const unsub = rounded.on('change', (v) => setDisplay(v));
    return () => {
      controls.stop();
      unsub();
    };
  }, [value, mv, rounded]);

  return <span>{display}</span>;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        className={cn(
          'relative z-10 w-full rounded-2xl border border-white/10 bg-navy-900 p-6 shadow-2xl',
          wide ? 'max-w-2xl' : 'max-w-lg'
        )}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: any;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
        <Icon size={26} />
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-white/5', className)} />;
}
