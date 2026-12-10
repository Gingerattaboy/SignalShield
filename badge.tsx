import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral:
          'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300',
        emerald:
          'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
        amber:
          'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        rose:
          'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
