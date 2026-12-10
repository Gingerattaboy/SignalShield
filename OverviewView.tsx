import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  MoreVertical,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { deriveDashboardMetrics } from '../lib/dashboardMetrics';
import { DEMO_PRESETS } from '../shared/demoData';
import type {
  NavSection,
  ResearchInvestigation,
  SecurityAlert,
} from '../shared/types';
import { AnimatedNumber } from './ui/animated-number';
import { Dialog } from './ui/dialog';

interface OverviewViewProps {
  activeInvestigation: ResearchInvestigation | null;
  investigations: ResearchInvestigation[];
  securityLog: SecurityAlert[];
  theme: 'dark' | 'light';
  onNavigate: (section: NavSection) => void;
  onSelectInvestigation: (inv: ResearchInvestigation) => void;
  onQuickLaunchDemo: (presetId: string) => void;
  onSubmitPromptToDesk: (queryText: string) => void;
}

interface BarColumnData {
  id: string;
  label: string;
  title: string;
  totalPct: number;
  verifiedPct: number;
  primaryMetric: string;
  secondaryMetric: string;
  isFlagged?: boolean;
}

const DOT_ROWS = 5;
const DOT_COLS = 9;

function DotMatrixGraphic({ variant }: { variant: 'emerald' | 'coral' }) {
  const palette =
    variant === 'emerald'
      ? ['#064e3b', '#059669', '#10b981', '#4ade80', '#e4e4e7']
      : ['#7c2d12', '#ea580c', '#f97316', '#f87171', '#e4e4e7'];

  return (
    <div
      aria-hidden="true"
      className="grid gap-1.5 pt-2"
      style={{ gridTemplateColumns: `repeat(${DOT_COLS}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: DOT_ROWS }).map((_, rIdx) =>
        Array.from({ length: DOT_COLS }).map((__, cIdx) => {
          // Rising slope from bottom-left to top-right
          const threshold = Math.round(((DOT_COLS - 1 - cIdx) / (DOT_COLS - 1)) * (DOT_ROWS - 1));
          const visible = rIdx >= threshold;
          const intensityIdx = Math.min(
            palette.length - 1,
            Math.max(0, Math.floor(((cIdx + (DOT_ROWS - rIdx)) / (DOT_COLS + DOT_ROWS)) * palette.length))
          );

          return (
            <span
              key={`${rIdx}-${cIdx}`}
              className="w-2.5 h-2.5 rounded-full transition-opacity"
              style={{
                backgroundColor: visible ? palette[intensityIdx] : 'transparent',
                opacity: visible ? (intensityIdx === 4 ? 0.92 : 0.85) : 0,
              }}
            />
          );
        })
      )}
    </div>
  );
}

// Crisp hexagonal dotted world/financial-network map matching reference Product Distributor card
const MAP_DOTS: Array<{ x: number; y: number; hot?: boolean }> = [
  // Americas / West nodes
  { x: 24, y: 30 }, { x: 34, y: 28 }, { x: 44, y: 32 }, { x: 28, y: 40 }, { x: 38, y: 42 },
  { x: 48, y: 42, hot: true }, { x: 32, y: 52 }, { x: 42, y: 54 }, { x: 50, y: 58 },
  { x: 48, y: 74 }, { x: 56, y: 76 }, { x: 54, y: 86 }, { x: 60, y: 94 }, { x: 56, y: 104 },
  // Europe / Middle East / India hub
  { x: 98, y: 26 }, { x: 108, y: 24 }, { x: 118, y: 26, hot: true }, { x: 128, y: 28 },
  { x: 104, y: 36 }, { x: 114, y: 36 }, { x: 124, y: 38 }, { x: 134, y: 38 },
  { x: 112, y: 48 }, { x: 122, y: 50 }, { x: 132, y: 52, hot: true }, { x: 142, y: 54, hot: true },
  { x: 110, y: 64 }, { x: 120, y: 66 }, { x: 118, y: 76 }, { x: 126, y: 82 },
  // Asia-Pacific / India Exchanges cluster
  { x: 148, y: 42, hot: true }, { x: 158, y: 38, hot: true }, { x: 168, y: 36 },
  { x: 178, y: 40 }, { x: 152, y: 52, hot: true }, { x: 162, y: 50, hot: true },
  { x: 172, y: 50, hot: true }, { x: 182, y: 52 }, { x: 160, y: 62, hot: true },
  { x: 170, y: 62 }, { x: 180, y: 64 }, { x: 178, y: 84 }, { x: 188, y: 86 }, { x: 192, y: 96 },
];

export function OverviewView({
  activeInvestigation,
  investigations,
  securityLog,
  onNavigate,
  onSelectInvestigation,
  onQuickLaunchDemo,
  onSubmitPromptToDesk,
}: OverviewViewProps) {
  const metrics = useMemo(
    () => deriveDashboardMetrics(investigations),
    [investigations]
  );

  const [selectedCaseFilter, setSelectedCaseFilter] = useState<string>('all');
  const [selectedBarIdx, setSelectedBarIdx] = useState<number>(5);
  const [quickDialogOpen, setQuickDialogOpen] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');

  const scopedInvestigations = useMemo(() => {
    if (selectedCaseFilter === 'all') return investigations;
    return investigations.filter((inv) => inv.id === selectedCaseFilter);
  }, [investigations, selectedCaseFilter]);

  const scopedMetrics = useMemo(
    () => deriveDashboardMetrics(scopedInvestigations),
    [scopedInvestigations]
  );

  const featuredInv =
    scopedInvestigations[0] ?? activeInvestigation ?? investigations[0] ?? null;

  // Build 10 interactive rounded-bar columns derived from actual verification & financial metrics
  const barColumns: BarColumnData[] = useMemo(() => {
    const inv = featuredInv;
    const fm = inv?.financialMetrics;
    const cov = scopedMetrics.avgCoveragePct;
    const supPct = scopedMetrics.totalClaims
      ? Math.round((scopedMetrics.supportedCount / scopedMetrics.totalClaims) * 100)
      : 0;
    const conPct = scopedMetrics.totalClaims
      ? Math.round((scopedMetrics.contradictedCount / scopedMetrics.totalClaims) * 100)
      : 0;
    const priPct = scopedMetrics.dedupedSources.length
      ? Math.round((scopedMetrics.primarySourcesCount / scopedMetrics.dedupedSources.length) * 100)
      : 0;

    return [
      {
        id: 'filings',
        label: 'Docs',
        title: 'Primary Filings',
        totalPct: Math.max(24, priPct),
        verifiedPct: Math.max(18, Math.round(priPct * 0.75)),
        primaryMetric: `${scopedMetrics.primarySourcesCount} Primary`,
        secondaryMetric: `${scopedMetrics.dedupedSources.length} Total Sources`,
      },
      {
        id: 'growth',
        label: 'YoY',
        title: 'YoY Growth Math',
        totalPct: Math.min(95, Math.max(28, Math.round(Math.abs(fm?.revenueYoYGrowthPct ?? 23) * 2.8))),
        verifiedPct: 48,
        primaryMetric:
          fm?.revenueYoYGrowthPct != null
            ? `${fm.revenueYoYGrowthPct.toFixed(2)}% YoY`
            : 'N/A',
        secondaryMetric: 'Deterministic Calc',
      },
      {
        id: 'opm',
        label: 'OPM',
        title: 'Operating Margin',
        totalPct: Math.min(92, Math.max(26, Math.round((fm?.operatingMarginPct ?? 18) * 3.5))),
        verifiedPct: 42,
        primaryMetric:
          fm?.operatingMarginPct != null
            ? `${fm.operatingMarginPct.toFixed(2)}% OPM`
            : 'N/A',
        secondaryMetric: 'Verified P&L',
      },
      {
        id: 'roe',
        label: 'ROE',
        title: 'Return on Equity',
        totalPct: Math.min(94, Math.max(25, Math.round((fm?.roePct ?? 15) * 4.2))),
        verifiedPct: 38,
        primaryMetric: fm?.roePct != null ? `${fm.roePct.toFixed(2)}% ROE` : 'N/A',
        secondaryMetric: 'Capital Efficiency',
      },
      {
        id: 'coverage',
        label: 'Cov',
        title: 'Evidence Coverage',
        totalPct: Math.max(25, cov),
        verifiedPct: Math.round(cov * 0.72),
        primaryMetric: `${cov}% Covered`,
        secondaryMetric: `${scopedMetrics.supportedCount} Supported`,
      },
      {
        id: 'audit',
        label: 'Audit',
        title: inv ? `${inv.symbol} Audit` : 'Claim Audit',
        totalPct: Math.max(38, Math.max(cov, 68)),
        verifiedPct: Math.max(22, supPct),
        primaryMetric: `${scopedMetrics.contradictedCount} Contradicted`,
        secondaryMetric: `${scopedMetrics.supportedCount} Supported`,
        isFlagged: scopedMetrics.contradictedCount > 0,
      },
      {
        id: 'debt',
        label: 'Debt',
        title: 'Leverage Check',
        totalPct: Math.min(90, Math.max(30, Math.round((fm?.debtToEquity ?? 0.75) * 45))),
        verifiedPct: 34,
        primaryMetric:
          fm?.debtToEquity != null ? `${fm.debtToEquity.toFixed(2)}x D/E` : 'N/A',
        secondaryMetric: 'Balance Sheet',
      },
      {
        id: 'liquidity',
        label: 'Curr',
        title: 'Current Ratio',
        totalPct: Math.min(88, Math.max(28, Math.round((fm?.currentRatio ?? 1.55) * 42))),
        verifiedPct: 36,
        primaryMetric:
          fm?.currentRatio != null ? `${fm.currentRatio.toFixed(2)}x Ratio` : 'N/A',
        secondaryMetric: 'Short-Term Buffer',
      },
      {
        id: 'social',
        label: 'Hype',
        title: 'Hype & Alerts',
        totalPct: Math.max(26, Math.min(85, conPct + securityLog.length * 16)),
        verifiedPct: 20,
        primaryMetric: `${securityLog.length} Quarantined`,
        secondaryMetric: `${scopedMetrics.unverifiedCount} Unverified`,
      },
      {
        id: 'score',
        label: 'Score',
        title: 'Traceability',
        totalPct: Math.max(35, cov),
        verifiedPct: Math.round(cov * 0.68),
        primaryMetric: `${scopedInvestigations.length} Cases`,
        secondaryMetric: `${scopedMetrics.totalClaims} Claims`,
      },
    ];
  }, [featuredInv, scopedMetrics, scopedInvestigations.length, securityLog.length]);

  const activeBar = barColumns[selectedBarIdx] ?? barColumns[5];
  const flaggedCount = scopedMetrics.contradictedCount + scopedMetrics.unverifiedCount;

  // Dynamic deterministic headline for bottom-right card
  const insightHeadline = useMemo(() => {
    if (!featuredInv) {
      return 'Every financial claim is verified against primary filings.';
    }
    const fm = featuredInv.financialMetrics;
    const shortName = featuredInv.companyName.replace(/\s*\(Fictional Demo\)/i, '');
    if (fm.revenueYoYGrowthPct !== null) {
      const sign = fm.revenueYoYGrowthPct >= 0 ? 'up' : 'down';
      return `${shortName} revenue is ${sign} ${Math.abs(fm.revenueYoYGrowthPct).toFixed(2)}% YoY.`;
    }
    return `${shortName}: ${featuredInv.evidenceCoveragePct}% evidence coverage verified.`;
  }, [featuredInv]);

  const handleQuickPromptSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    setQuickDialogOpen(false);
    if (!trimmed) {
      onNavigate('research-desk');
      return;
    }
    setQuickPrompt('');
    onSubmitPromptToDesk(trimmed);
  };

  return (
    <div className="space-y-5">
      {/* ROW 1: Top-Left Interactive Bar Chart (7 cols) + Top-Right Coverage & Dot Matrix Card (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top-Left Card: Rounded Vertical Bar Chart matching Revenue card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          aria-label="Claim verification and financial metric breakdown"
          className="lg:col-span-7 rounded-[20px] border border-zinc-200/90 dark:border-[#242428] bg-white dark:bg-[#121215] p-5 sm:p-6 flex flex-col justify-between shadow-xs dark:shadow-black/30"
        >
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                Verification Signal
              </h2>
              <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>Reported Metric</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-emerald-500/40 border border-emerald-400/60"
                    aria-hidden="true"
                  />
                  <span>Primary Verified</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <label htmlFor="overview-case-filter" className="sr-only">
                  Filter verification scope
                </label>
                <select
                  id="overview-case-filter"
                  value={selectedCaseFilter}
                  onChange={(e) => setSelectedCaseFilter(e.target.value)}
                  className="appearance-none h-8 pl-3.5 pr-8 rounded-full border border-zinc-200 dark:border-[#2A2A2F] bg-zinc-50 dark:bg-[#1A1A1E] text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Cases</option>
                  {investigations.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.symbol || inv.companyName.slice(0, 14)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              <button
                type="button"
                onClick={() => onNavigate('research-desk')}
                aria-label="Open full Research Desk"
                title="Open Research Desk"
                className="w-8 h-8 rounded-full border border-zinc-200 dark:border-[#2A2A2F] bg-zinc-50 dark:bg-[#1A1A1E] flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer transition-colors"
              >
                <MoreVertical className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive Rounded-Top Bar Chart with Floating White Tooltip */}
          <div className="mt-5 pt-12 relative">
            <div className="flex items-end gap-2 sm:gap-3 h-52">
              {/* Subtle Y-axis labels */}
              <div
                aria-hidden="true"
                className="hidden sm:flex flex-col justify-between h-full pb-7 pr-1 text-[11px] font-mono text-zinc-400 dark:text-zinc-500 tabular-nums select-none"
              >
                <span>100%</span>
                <span>75%</span>
                <span>50%</span>
                <span>25%</span>
                <span>0%</span>
              </div>

              {/* Columns */}
              <div className="flex-1 grid grid-cols-10 gap-1 sm:gap-2.5 h-full items-end">
                {barColumns.map((col, idx) => {
                  const isActive = idx === selectedBarIdx;
                  const useAmber = isActive && col.isFlagged;
                  const tooltipAlignClass =
                    idx <= 1
                      ? 'left-0'
                      : idx >= 7
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2';

                  return (
                    <div
                      key={col.id}
                      className="relative flex flex-col items-center justify-end h-full group"
                    >
                      {/* Floating Crisp White Callout Tooltip on Active Column */}
                      {isActive && (
                        <motion.div
                          layoutId="bar-callout"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className={`absolute -top-12 ${tooltipAlignClass} z-20 min-w-[134px] rounded-2xl bg-white text-zinc-950 px-3 py-2 shadow-xl shadow-black/35 border border-zinc-200/90 pointer-events-none`}
                        >
                          <p className="text-[11px] font-semibold text-zinc-900 truncate">
                            {col.title}
                          </p>
                          <div className="mt-0.5 space-y-0.5 text-[10px] font-mono text-zinc-600 tabular-nums">
                            <p className="flex items-center gap-1.5 whitespace-nowrap">
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  useAmber ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                              />
                              <span className="font-semibold text-zinc-900">
                                {col.primaryMetric}
                              </span>
                            </p>
                            <p className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 shrink-0" />
                              <span>{col.secondaryMetric}</span>
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {/* Bar Container */}
                      <button
                        type="button"
                        onClick={() => setSelectedBarIdx(idx)}
                        aria-label={`${col.title}: ${col.primaryMetric}, ${col.secondaryMetric}`}
                        className="relative w-full flex-1 flex items-end justify-center pb-1.5 cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`relative w-full rounded-t-xl transition-all duration-200 overflow-hidden ${
                            isActive
                              ? useAmber
                                ? 'bg-gradient-to-b from-amber-300 via-orange-400 to-orange-950/90 shadow-md shadow-orange-500/20'
                                : 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-950/90 shadow-md shadow-emerald-500/20'
                              : idx % 2 === 1
                                ? 'bg-gradient-to-b from-emerald-500/45 to-emerald-950/30 dark:from-emerald-500/35 dark:to-emerald-950/20 group-hover:from-emerald-400/60'
                                : 'bg-gradient-to-b from-emerald-600/25 to-zinc-900/20 dark:from-emerald-500/18 dark:to-zinc-900/10 group-hover:from-emerald-400/45'
                          }`}
                          style={{ height: `${col.totalPct}%` }}
                        >
                          {/* Inner Hatched Verified Bar */}
                          <div
                            className={`absolute bottom-0 inset-x-1 rounded-t-lg diagonal-hatch border-t border-white/25 ${
                              isActive
                                ? useAmber
                                  ? 'bg-orange-400/45'
                                  : 'bg-emerald-400/40'
                                : 'bg-emerald-500/15'
                            }`}
                            style={{ height: `${Math.min(100, col.verifiedPct)}%` }}
                          />
                        </div>
                      </button>

                      {/* X-axis label (Crisp white pill on active) */}
                      <span
                        className={`mt-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 font-semibold'
                            : 'text-zinc-500 dark:text-zinc-500'
                        }`}
                      >
                        {col.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Top-Right Card: Evidence Coverage + Nested Dot-Matrix Cards matching Total Profits */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.04 }}
          aria-label="Evidence coverage and claim health"
          className="lg:col-span-5 rounded-[20px] border border-zinc-200/90 dark:border-[#242428] bg-white dark:bg-[#121215] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs dark:shadow-black/30"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                Evidence Coverage
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('research-desk')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-zinc-200 dark:border-[#2A2A2F] bg-zinc-50 dark:bg-[#1A1A1E] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                <span>View all</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                <AnimatedNumber value={scopedMetrics.avgCoveragePct} suffix="%" />
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                  scopedMetrics.supportedCount > 0
                    ? 'bg-emerald-400 text-zinc-950'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {scopedMetrics.supportedCount > 0 ? (
                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="w-3 h-3" aria-hidden="true" />
                )}
                <span>
                  {scopedMetrics.supportedCount}/{scopedMetrics.totalClaims} Verified
                </span>
              </span>
            </div>
          </div>

          {/* Nested 2-Column Sub-Cards with Rising Dot Matrix */}
          <div className="grid grid-cols-2 gap-3">
            {/* Supported Claims Sub-Card */}
            <button
              type="button"
              onClick={() => onNavigate('research-desk')}
              className="rounded-2xl border border-zinc-200/80 dark:border-[#26262B] bg-zinc-50 dark:bg-[#18181C] p-3.5 text-left hover:border-emerald-500/40 transition-colors flex flex-col justify-between gap-2 cursor-pointer"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  Supported Claims
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xl font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                    <AnimatedNumber value={scopedMetrics.supportedCount} />
                  </span>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-400 text-zinc-950 text-[10px] font-semibold">
                    <ArrowUpRight className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>Primary</span>
                  </span>
                </div>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  +{scopedMetrics.primarySourcesCount} primary filings backed
                </p>
              </div>
              <DotMatrixGraphic variant="emerald" />
            </button>

            {/* Contradicted / Flagged Sub-Card */}
            <button
              type="button"
              onClick={() => onNavigate('security-lab')}
              className="rounded-2xl border border-zinc-200/80 dark:border-[#26262B] bg-zinc-50 dark:bg-[#18181C] p-3.5 text-left hover:border-rose-500/40 transition-colors flex flex-col justify-between gap-2 cursor-pointer"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  Flagged &amp; Hype
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xl font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                    <AnimatedNumber value={flaggedCount} />
                  </span>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-semibold">
                    <ArrowDownRight className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>{scopedMetrics.contradictedCount} False</span>
                  </span>
                </div>
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                  {scopedMetrics.unverifiedCount} unverified · {securityLog.length} alert
                </p>
              </div>
              <DotMatrixGraphic variant="coral" />
            </button>
          </div>
        </motion.section>
      </div>

      {/* ROW 2: AI Orb Launcher (3 cols) + Source Provenance Map (4 cols) + Deterministic Insight Area Curve (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bottom-Left Card: Luminous AI Orb Launcher */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.08 }}
          aria-label="AI research report launcher"
          className="lg:col-span-3 rounded-[20px] border border-zinc-200/90 dark:border-[#242428] bg-white dark:bg-[#121215] dot-matrix-surface p-6 flex flex-col items-center justify-center text-center gap-5 shadow-xs dark:shadow-black/30 min-h-[260px]"
        >
          {/* Glowing Emerald Glass Orb with Sparkles */}
          <div className="relative w-24 h-24 rounded-full flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-emerald-400/25 blur-xl"
            />
            <div
              className="relative w-22 h-22 rounded-full flex items-center justify-center border border-emerald-300/60 shadow-lg shadow-emerald-500/30"
              style={{
                background:
                  'radial-gradient(circle at 35% 30%, #bbf7d0 0%, #4ade80 35%, #10b981 72%, #065f46 100%)',
              }}
            >
              <Sparkles
                className="w-9 h-9 text-white drop-shadow-sm"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-medium leading-snug text-zinc-900 dark:text-zinc-100">
              AI-verified audit{' '}
              <br />
              in a few seconds
            </h2>

            <button
              type="button"
              onClick={() => setQuickDialogOpen(true)}
              className="px-6 py-2 rounded-full bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all shadow-md cursor-pointer"
            >
              Create Now
            </button>
          </div>
        </motion.section>

        {/* Bottom-Center Card: Source Provenance & Dotted Map */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.12 }}
          aria-label="Source provenance distribution"
          className="lg:col-span-4 rounded-[20px] border border-zinc-200/90 dark:border-[#242428] bg-white dark:bg-[#121215] p-5 sm:p-6 flex flex-col justify-between gap-4 relative overflow-hidden shadow-xs dark:shadow-black/30 min-h-[260px]"
        >
          {/* Ambient Dotted Map SVG in Right Half */}
          <svg
            viewBox="0 0 210 120"
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 w-64 h-44 opacity-85"
          >
            {MAP_DOTS.map((d, i) => (
              <circle
                key={i}
                cx={d.x}
                cy={d.y}
                r={d.hot ? 2.4 : 2.1}
                className={d.hot ? 'fill-orange-600 dark:fill-orange-500' : 'fill-zinc-300 dark:fill-zinc-700'}
                opacity={d.hot ? 0.9 : 0.7}
              />
            ))}
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Source Provenance
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('evidence-vault')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-zinc-200 dark:border-[#2A2A2F] bg-zinc-50 dark:bg-[#1A1A1E] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              <span>See more</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-3">
            {/* Left Floating Glass List matching reference */}
            <div className="w-52 rounded-2xl border border-zinc-200/80 dark:border-[#2C2C32] bg-white/90 dark:bg-[#18181B]/90 backdrop-blur-sm p-2.5 space-y-1.5 text-xs">
              {[
                {
                  label: 'Primary Filings',
                  count: metrics.primarySourcesCount,
                  dot: 'bg-emerald-500',
                  target: 'evidence-vault' as NavSection,
                },
                {
                  label: 'Press Reports',
                  count: metrics.secondarySourcesCount,
                  dot: 'bg-zinc-400',
                  target: 'evidence-vault' as NavSection,
                },
                {
                  label: 'Social Tips',
                  count: metrics.socialSourcesCount,
                  dot: 'bg-amber-400',
                  target: 'evidence-vault' as NavSection,
                },
                {
                  label: 'Quarantined',
                  count: securityLog.length,
                  dot: 'bg-rose-500',
                  target: 'security-lab' as NavSection,
                },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => onNavigate(row.target)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-zinc-50 dark:bg-[#222227]/80 hover:bg-zinc-100 dark:hover:bg-[#2A2A30] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-200 font-medium">
                    <span className={`w-2 h-2 rounded-full ${row.dot}`} aria-hidden="true" />
                    <span>{row.label}</span>
                  </span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {row.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Right Floating White Node Callout Chips */}
            <div className="hidden sm:flex flex-col items-end gap-3 pr-1">
              <button
                type="button"
                onClick={() => onNavigate('evidence-vault')}
                className="px-2.5 py-1.5 rounded-xl bg-white text-zinc-950 text-[11px] font-semibold shadow-lg shadow-black/40 border border-zinc-200/80 flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-transform"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>BSE/NSE: {metrics.primarySourcesCount}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('security-lab')}
                className="px-2.5 py-1.5 rounded-xl bg-white text-zinc-950 text-[11px] font-semibold shadow-lg shadow-black/40 border border-zinc-200/80 flex items-center gap-1.5 mr-4 cursor-pointer hover:scale-105 transition-transform"
              >
                <ShieldAlert className="w-3 h-3 text-rose-500" aria-hidden="true" />
                <span>Alerts: {securityLog.length}</span>
              </button>
            </div>
          </div>
        </motion.section>

        {/* Bottom-Right Card: Editorial Deterministic Financial Signal + Dotted Area Curve */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.16 }}
          aria-label="Deterministic financial insight"
          className="lg:col-span-5 rounded-[20px] border border-zinc-200/90 dark:border-[#242428] bg-white dark:bg-[#121215] p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden shadow-xs dark:shadow-black/30 min-h-[260px]"
        >
          {/* Top Editorial Headline + Quick Case Switcher */}
          <div className="relative z-10 space-y-2.5 max-w-md">
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight leading-snug text-zinc-950 dark:text-zinc-50">
              {insightHeadline}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {investigations.slice(0, 3).map((inv) => {
                const isSelected = featuredInv?.id === inv.id;
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => {
                      onSelectInvestigation(inv);
                      setSelectedCaseFilter(inv.id);
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/35 font-semibold'
                        : 'bg-zinc-100 dark:bg-[#1A1A1E] text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-[#2A2A2F] hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {inv.symbol.replace('DEMO-', '')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dotted-Matrix Emerald Area Curve + Floating White Callout */}
          <div className="relative h-32 mt-2 flex items-end justify-between">
            <svg
              viewBox="0 0 360 110"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-full"
            >
              <defs>
                <pattern
                  id="curve-dot-fill"
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="3" cy="3" r="1.4" fill="#10b981" opacity="0.28" />
                </pattern>
              </defs>
              <path
                d="M70 110 C110 95, 135 68, 170 64 C205 60, 225 22, 260 22 C295 22, 325 68, 360 95 L360 110 Z"
                fill="url(#curve-dot-fill)"
              />
              <path
                d="M70 110 C110 95, 135 68, 170 64 C205 60, 225 22, 260 22 C295 22, 325 68, 360 95"
                fill="none"
                stroke="#4ade80"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Peak glowing node */}
              <circle cx="260" cy="22" r="7" fill="#10b981" opacity="0.25" />
              <circle cx="260" cy="22" r="3.5" fill="#4ade80" />
            </svg>

            <button
              type="button"
              onClick={() => {
                if (featuredInv) onSelectInvestigation(featuredInv);
                onNavigate('research-desk');
              }}
              className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-zinc-200 dark:border-[#2A2A2F] bg-zinc-50/90 dark:bg-[#1A1A1E]/90 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:border-emerald-500/40 transition-colors cursor-pointer"
            >
              <span>Inspect Case</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {/* Floating White Callout Pill */}
            <div className="relative z-10 mb-14 mr-2 rounded-2xl bg-white text-zinc-950 px-3 py-2 shadow-xl shadow-black/40 border border-zinc-200/80 text-[11px]">
              <p className="font-semibold text-zinc-900">
                {featuredInv?.financialMetrics.periodLabel || 'FY26 Deterministic'}
              </p>
              <p className="flex items-center gap-1.5 font-mono text-zinc-600 mt-0.5 tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>
                  Op Margin:{' '}
                  {featuredInv?.financialMetrics.operatingMarginPct != null
                    ? `${featuredInv.financialMetrics.operatingMarginPct.toFixed(2)}%`
                    : 'N/A'}
                </span>
              </p>
            </div>
          </div>
        </motion.section>
      </div>

      {/* Quick Launch Modal from AI Orb "Create Now" Button */}
      <Dialog
        open={quickDialogOpen}
        onClose={() => setQuickDialogOpen(false)}
        ariaLabel="Launch new financial claim verification"
        maxWidthClass="max-w-lg"
      >
        <div className="p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Start Evidence Investigation
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Enter any Indian listed company or paste a financial headline/forward, or launch a fictional demo scenario.
            </p>
          </div>

          <form onSubmit={handleQuickPromptSubmit} className="space-y-4">
            <div className="relative">
              <label htmlFor="orb-quick-query" className="sr-only">
                Company or financial claim to verify
              </label>
              <Search
                className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="orb-quick-query"
                type="text"
                autoFocus
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="e.g. Verify Infosys FY revenue growth & operating margin..."
                className="w-full h-11 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] pl-10 pr-4 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Or launch a fictional offline demo case:
              </p>
              <div className="flex flex-wrap gap-2">
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setQuickDialogOpen(false);
                      onQuickLaunchDemo(preset.id);
                    }}
                    className="px-3 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-[11px] font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                  >
                    {preset.symbol}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickDialogOpen(false)}
                className="px-4 py-2 rounded-full border border-zinc-200 dark:border-[#27272A] text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                Run Investigation
              </button>
            </div>
          </form>
        </div>
      </Dialog>
    </div>
  );
}
