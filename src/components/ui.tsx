import type { ReactNode } from 'react';
import type { FactStatus } from '../data/types';

export function Screen({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-xl px-4 pb-28 pt-2 sm:px-6">{children}</div>;
}

export function TopBar({ title, sub, onBack, right }: { title: string; sub?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-4 flex items-center gap-2 bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
      {onBack && (
        <button
          onClick={onBack}
          aria-label="返回"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream text-ink shadow-sm ring-1 ring-line active:scale-95"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-serif text-xl font-bold text-ink">{title}</h1>
        {sub && <p className="truncate text-sm text-ink-soft">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'clay';
const btnStyles: Record<BtnVariant, string> = {
  primary: 'bg-sage-deep text-white shadow-sm hover:bg-sage-darker',
  clay: 'bg-clay text-white shadow-sm hover:bg-clay-deep',
  secondary: 'bg-cream text-ink ring-1 ring-line hover:bg-white',
  ghost: 'bg-transparent text-ink-soft hover:bg-cream',
  danger: 'bg-danger text-white shadow-sm hover:bg-danger-deep',
};

export function Button({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled,
  big,
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: BtnVariant;
  className?: string;
  disabled?: boolean;
  big?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${
        big ? 'min-h-14 px-6 text-lg' : 'min-h-12 px-4 text-base'
      } ${btnStyles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  const pad = /(^|\s)p-\d/.test(className) ? '' : 'p-4';
  return <div className={`rounded-3xl bg-cream shadow-sm ring-1 ring-line ${pad} ${className}`}>{children}</div>;
}

export function Chip({ selected, onClick, children, className = '' }: { selected?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-12 rounded-2xl px-4 text-base font-semibold transition active:scale-95 ${
        selected ? 'bg-sage-deep text-white shadow-sm' : 'bg-white text-ink ring-1 ring-line hover:ring-sage'
      } ${className}`}
    >
      {children}
    </button>
  );
}

const tagStyle: Record<string, string> = {
  demo: 'bg-clay-soft text-clay-deep',
  future: 'bg-mist text-sage-darker',
  placeholder: 'bg-sand text-ink-soft',
  fiction: 'bg-lilac text-lilac-deep',
  'to-verify': 'bg-amber-soft text-amber-deep',
  verified: 'bg-mist text-sage-darker',
  general: 'bg-mist text-sage-darker',
};

export function Tag({ kind, children }: { kind: keyof typeof tagStyle; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${tagStyle[kind]}`}>{children}</span>;
}

export const statusLabel: Record<FactStatus, string> = {
  verified: '已核實',
  'to-verify': '待田野核實',
  fiction: '虛構情節',
  placeholder: '示範佔位',
  general: '一般描述',
};

export function StatusTag({ status }: { status: FactStatus }) {
  if (status === 'general') return null;
  return <Tag kind={status}>{statusLabel[status]}</Tag>;
}

export function Modal({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose?: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center" onClick={onClose} role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-3xl bg-paper p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-3 font-serif text-xl font-bold text-ink">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function SectionTitle({ step, children }: { step?: string; children: ReactNode }) {
  return (
    <h2 className="mb-3 mt-6 flex items-center gap-2 text-lg font-bold text-ink">
      {step && <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sage-deep text-sm text-white">{step}</span>}
      {children}
    </h2>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={`rounded-2xl p-3 text-sm leading-relaxed ${tone === 'warn' ? 'bg-amber-soft text-amber-deep' : 'bg-mist text-sage-darker'}`}>
      {children}
    </div>
  );
}
