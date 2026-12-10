import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { AlertSeverity, ClaimStatus, SourceTier } from '../shared/types';

export function ClaimStatusLabel({ status }: { status: ClaimStatus }) {
  if (status === 'Supported') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Supported</span>
      </span>
    );
  }
  if (status === 'Contradicted') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Contradicted</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Unverified</span>
    </span>
  );
}

export function SourceTierLabel({ tier }: { tier: SourceTier | 'None' }) {
  if (tier === 'Primary Disclosure') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Primary Disclosure</span>
      </span>
    );
  }
  if (tier === 'Secondary Reporting') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
        <span>Secondary Reporting</span>
      </span>
    );
  }
  if (tier === 'Unverified Social') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Unverified Social</span>
      </span>
    );
  }
  return <span className="text-xs text-zinc-500 dark:text-zinc-400">No Source</span>;
}

export function SeverityLabel({ severity }: { severity: AlertSeverity }) {
  const map: Record<AlertSeverity, { label: string; cls: string }> = {
    critical: { label: 'Critical Risk', cls: 'text-rose-700 dark:text-rose-400' },
    high: { label: 'High Risk', cls: 'text-rose-600 dark:text-rose-300' },
    medium: { label: 'Medium Risk', cls: 'text-amber-700 dark:text-amber-300' },
    low: { label: 'Low Risk', cls: 'text-zinc-700 dark:text-zinc-300' },
  };
  const cfg = map[severity];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${cfg.cls}`}>
      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
