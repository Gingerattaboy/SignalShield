import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-xs font-semibold transition-all duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090B]',
  {
    variants: {
      variant: {
        primary:
          'bg-emerald-500 text-zinc-950 hover:bg-emerald-400 shadow-xs shadow-emerald-950/10',
        secondary:
          'bg-zinc-100 text-zinc-900 border border-zinc-200 hover:bg-zinc-200/80 dark:bg-[#18181B] dark:text-zinc-100 dark:border-[#27272A] dark:hover:bg-zinc-800',
        outline:
          'border border-zinc-200 bg-transparent text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:border-[#27272A] dark:text-zinc-300 dark:hover:bg-[#18181B] dark:hover:text-zinc-50',
        ghost:
          'bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-[#18181B] dark:hover:text-zinc-100',
        danger:
          'border border-rose-500/35 bg-rose-500/10 text-rose-600 hover:bg-rose-500/15 dark:text-rose-300',
        amber:
          'bg-amber-400 text-zinc-950 hover:bg-amber-300',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-lg',
        md: 'h-9 px-4 text-xs rounded-xl',
        lg: 'h-10 px-5 text-sm rounded-xl',
        icon: 'h-8 w-8 rounded-lg p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';
