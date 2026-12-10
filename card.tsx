import * as React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
  delayIndex?: number;
}

export function Card({
  className,
  elevated = false,
  interactive = false,
  delayIndex,
  children,
  ...props
}: CardProps) {
  const baseClass = cn(
    'rounded-2xl border transition-colors duration-150',
    elevated
      ? 'bg-zinc-50 border-zinc-200 dark:bg-[#18181B] dark:border-[#27272A]'
      : 'bg-white border-zinc-200/90 dark:bg-[#111113] dark:border-[#27272A]',
    interactive &&
      'hover:border-zinc-300 dark:hover:border-zinc-700',
    'shadow-xs shadow-zinc-950/[0.03] dark:shadow-black/25',
    className
  );

  if (delayIndex !== undefined) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.22,
          delay: Math.min(delayIndex * 0.04, 0.24),
          ease: [0.22, 1, 0.36, 1],
        }}
        className={baseClass}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={baseClass} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-zinc-200/80 dark:border-[#27272A]',
        className
      )}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50',
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-xs text-zinc-500 dark:text-zinc-400 mt-0.5', className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />;
}
