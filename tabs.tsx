import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  options: Array<TabOption<T>>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: TabsProps<T>) {
  const layoutGroupId = useId();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-zinc-200 bg-zinc-100/80 dark:border-[#27272A] dark:bg-[#09090B]',
        className
      )}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer',
              isActive
                ? 'text-zinc-950 dark:text-zinc-950 font-semibold'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                className="absolute inset-0 rounded-lg bg-emerald-500 shadow-xs"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{opt.label}</span>
              {opt.count !== undefined && (
                <span
                  className={cn(
                    'font-mono tabular-nums text-[11px]',
                    isActive
                      ? 'text-zinc-900/80'
                      : 'text-zinc-400 dark:text-zinc-500'
                  )}
                >
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
