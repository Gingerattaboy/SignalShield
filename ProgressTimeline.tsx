import { CheckCircle2, Circle, Loader2, StopCircle, XCircle } from 'lucide-react';
import { motion } from 'motion/react';
import type { ProgressStep } from '../shared/types';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface ProgressTimelineProps {
  steps: ProgressStep[];
  isRunning: boolean;
  onCancel?: () => void;
  announcement: string;
}

export function ProgressTimeline({
  steps,
  isRunning,
  onCancel,
  announcement,
}: ProgressTimelineProps) {
  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const pct = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  return (
    <Card aria-label="Research progress timeline">
      <CardHeader>
        <div>
          <CardTitle>Live Investigation Pipeline</CardTitle>
          <CardDescription>
            Sequential backend verification stages from threat screening to deterministic math
          </CardDescription>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
            {completedCount}/{steps.length} complete
          </span>
          {isRunning && onCancel && (
            <Button variant="danger" size="sm" onClick={onCancel}>
              <StopCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Cancel</span>
            </Button>
          )}
        </div>
      </CardHeader>

      <div className="h-1 w-full bg-zinc-100 dark:bg-[#18181B] overflow-hidden">
        <motion.div
          className="h-full bg-emerald-500"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      {/* Screen-reader polite announcement region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <CardContent>
        <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {steps.map((step, index) => {
            const isCompleted = step.status === 'completed';
            const isActive = step.status === 'active';
            const isError = step.status === 'error' || step.status === 'cancelled';

            return (
              <li
                key={step.id}
                className={`rounded-xl p-3.5 border transition-colors duration-150 ${
                  isActive
                    ? 'bg-emerald-500/8 border-emerald-500/40 dark:bg-emerald-500/10'
                    : isError
                      ? 'bg-rose-500/8 border-rose-500/35'
                      : isCompleted
                        ? 'bg-zinc-50 border-zinc-200/80 dark:bg-[#09090B] dark:border-[#27272A]'
                        : 'bg-zinc-50/50 border-zinc-200/50 dark:bg-[#09090B]/50 dark:border-[#27272A]/60'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 shrink-0" aria-hidden="true">
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : isActive ? (
                      <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
                    ) : isError ? (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <Circle className="w-4 h-4 text-zinc-400 dark:text-zinc-600" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {index + 1}. {step.label}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
