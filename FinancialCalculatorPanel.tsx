import { useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeFinancialMetrics } from '../shared/financialCalculator';
import type { FinancialInputs } from '../shared/types';
import { AnimatedNumber } from './ui/animated-number';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface FinancialCalculatorPanelProps {
  inputs: FinancialInputs;
  baselineInputs?: FinancialInputs;
  periodLabel: string;
  onChangeInputs: (next: FinancialInputs) => void;
  onResetInputs?: () => void;
}

const FIELD_CONFIG: Array<{
  key: keyof FinancialInputs;
  label: string;
  unit: string;
}> = [
  { key: 'revenueCurrentCr', label: 'Revenue (Current)', unit: 'INR Cr' },
  { key: 'revenuePreviousCr', label: 'Revenue (Prior)', unit: 'INR Cr' },
  { key: 'operatingProfitCr', label: 'Operating Profit', unit: 'INR Cr' },
  { key: 'netProfitCr', label: 'Net Profit', unit: 'INR Cr' },
  { key: 'shareholdersEquityCr', label: 'Shareholders Equity', unit: 'INR Cr' },
  { key: 'totalDebtCr', label: 'Total Debt', unit: 'INR Cr' },
  { key: 'sharePriceInr', label: 'Share Price', unit: 'INR' },
  { key: 'epsInr', label: 'EPS (TTM)', unit: 'INR' },
  { key: 'bookValuePerShareInr', label: 'Book Value / Share', unit: 'INR' },
  { key: 'currentAssetsCr', label: 'Current Assets', unit: 'INR Cr' },
  { key: 'currentLiabilitiesCr', label: 'Current Liabilities', unit: 'INR Cr' },
];

export function FinancialCalculatorPanel({
  inputs,
  baselineInputs,
  periodLabel,
  onChangeInputs,
  onResetInputs,
}: FinancialCalculatorPanelProps) {
  const [revenueShockPct, setRevenueShockPct] = useState(0);
  const [priceShockPct, setPriceShockPct] = useState(0);

  const base = baselineInputs ?? inputs;
  const metrics = computeFinancialMetrics(inputs, periodLabel);

  const applySensitivity = (revPct: number, pxPct: number) => {
    setRevenueShockPct(revPct);
    setPriceShockPct(pxPct);
    onChangeInputs({
      ...base,
      revenueCurrentCr:
        base.revenueCurrentCr !== null
          ? Math.round(base.revenueCurrentCr * (1 + revPct / 100) * 100) / 100
          : null,
      sharePriceInr:
        base.sharePriceInr !== null
          ? Math.round(base.sharePriceInr * (1 + pxPct / 100) * 100) / 100
          : null,
    });
  };

  const handleFieldChange = (key: keyof FinancialInputs, raw: string) => {
    if (raw.trim() === '') {
      onChangeInputs({ ...inputs, [key]: null });
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChangeInputs({ ...inputs, [key]: parsed });
    }
  };

  const handleReset = () => {
    setRevenueShockPct(0);
    setPriceShockPct(0);
    onResetInputs?.();
  };

  const ratioCards = [
    { label: 'Revenue YoY Growth', value: metrics.revenueYoYGrowthPct, suffix: '%' },
    { label: 'Operating Margin', value: metrics.operatingMarginPct, suffix: '%' },
    { label: 'Net Profit Margin', value: metrics.netMarginPct, suffix: '%' },
    { label: 'Return on Equity', value: metrics.roePct, suffix: '%' },
    { label: 'Debt-to-Equity', value: metrics.debtToEquity, suffix: 'x' },
    { label: 'P/E Ratio', value: metrics.peRatio, suffix: 'x' },
    { label: 'P/B Ratio', value: metrics.pbRatio, suffix: 'x' },
    { label: 'PEG Ratio', value: metrics.pegRatio, suffix: 'x' },
    { label: 'Current Ratio', value: metrics.currentRatio, suffix: 'x' },
  ];

  const chartData = [
    { name: 'Revenue', value: Math.max(inputs.revenueCurrentCr ?? 0, 0), color: '#71717A' },
    { name: 'Op. Profit', value: Math.max(inputs.operatingProfitCr ?? 0, 0), color: '#10B981' },
    { name: 'Net Profit', value: Math.max(inputs.netProfitCr ?? 0, 0), color: '#34D399' },
  ];

  return (
    <Card aria-label="Deterministic Financial Calculator">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <Calculator className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
          <div>
            <CardTitle>Deterministic Financial Calculator &amp; Sensitivity Sandbox</CardTitle>
            <CardDescription>
              Computed strictly in TypeScript ({metrics.periodLabel}) — zero LLM arithmetic
            </CardDescription>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => applySensitivity(-15, -20)}
          >
            Bear (-15% Rev / -20% Px)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applySensitivity(15, 15)}
          >
            Bull (+15% Rev / +15% Px)
          </Button>
          {onResetInputs && (
            <Button variant="secondary" size="sm" onClick={handleReset}>
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Deterministic Output Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ratioCards.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3.5 py-3"
            >
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {item.label}
              </p>
              <p className="text-base font-semibold text-zinc-950 dark:text-zinc-50 mt-1">
                {item.value === null ? (
                  <span className="font-mono text-zinc-400">N/A</span>
                ) : (
                  <AnimatedNumber value={item.value} decimals={2} suffix={item.suffix} />
                )}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive What-If Sliders + Recharts Margin Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-4 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                Interactive What-If Sliders
              </span>
              <span className="font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                Rev {revenueShockPct >= 0 ? `+${revenueShockPct}` : revenueShockPct}% · Px{' '}
                {priceShockPct >= 0 ? `+${priceShockPct}` : priceShockPct}%
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
                <label htmlFor="rev-shock-slider">Revenue Sensitivity</label>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {inputs.revenueCurrentCr !== null
                    ? `${inputs.revenueCurrentCr.toFixed(2)} Cr`
                    : 'N/A'}
                </span>
              </div>
              <input
                id="rev-shock-slider"
                type="range"
                min={-25}
                max={25}
                step={1}
                value={revenueShockPct}
                onChange={(e) => applySensitivity(Number(e.target.value), priceShockPct)}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
                <label htmlFor="px-shock-slider">Share Price Shock</label>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {inputs.sharePriceInr !== null
                    ? `INR ${inputs.sharePriceInr.toFixed(2)}`
                    : 'N/A'}
                </span>
              </div>
              <input
                id="px-shock-slider"
                type="range"
                min={-30}
                max={30}
                step={1}
                value={priceShockPct}
                onChange={(e) => applySensitivity(revenueShockPct, Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-4 space-y-2">
            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
              Revenue-to-Profit Conversion (INR Crores)
            </p>
            <div className="h-36 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={76}
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderColor: '#27272A',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#FAFAFA',
                    }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 6, 6]} barSize={18} animationDuration={240}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {metrics.warnings.length > 0 && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 space-y-1">
            {metrics.warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        )}

        {/* Editable Financial Inputs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-3 border-t border-zinc-200/80 dark:border-[#27272A]">
          {FIELD_CONFIG.map((f) => {
            const id = `calc-${f.key}`;
            const val = inputs[f.key];
            return (
              <div key={f.key}>
                <label
                  htmlFor={id}
                  className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1 truncate"
                >
                  {f.label} ({f.unit})
                </label>
                <input
                  id={id}
                  type="number"
                  step="any"
                  value={val === null ? '' : val}
                  onChange={(e) => handleFieldChange(f.key, e.target.value)}
                  placeholder="N/A"
                  className="w-full h-9 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3 font-mono text-xs text-zinc-950 dark:text-zinc-100 tabular-nums placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
