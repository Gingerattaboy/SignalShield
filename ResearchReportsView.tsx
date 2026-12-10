import { Download, FileJson } from 'lucide-react';
import { toast } from 'sonner';
import { buildMarkdownReport } from '../shared/reportGenerator';
import type { ResearchInvestigation } from '../shared/types';
import { ClaimStatusLabel } from './StatusLabel';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';

interface ResearchReportsViewProps {
  investigations: ResearchInvestigation[];
  activeInvestigation: ResearchInvestigation | null;
  onSelectInvestigation: (inv: ResearchInvestigation) => void;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ResearchReportsView({
  investigations,
  activeInvestigation,
  onSelectInvestigation,
}: ResearchReportsViewProps) {
  const reportInv = activeInvestigation ?? investigations[0] ?? null;

  if (!reportInv) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No research reports generated yet. Run an investigation from the Research Desk first.
        </CardContent>
      </Card>
    );
  }

  const slug = (reportInv.symbol || reportInv.companyName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownReport(reportInv);
    triggerDownload(`signalshield-${slug}-report.md`, md, 'text/markdown;charset=utf-8');
    toast.success(`Downloaded signalshield-${slug}-report.md`);
  };

  const handleDownloadJson = () => {
    triggerDownload(
      `signalshield-${slug}-report.json`,
      JSON.stringify(reportInv, null, 2),
      'application/json;charset=utf-8'
    );
    toast.success(`Downloaded signalshield-${slug}-report.json`);
  };

  const m = reportInv.financialMetrics;
  const fmt = (v: number | null, suffix = '') =>
    v === null ? 'N/A' : `${v.toFixed(2)}${suffix}`;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[220px]">
            <label
              htmlFor="report-selector"
              className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5"
            >
              Select Investigation Report
            </label>
            <select
              id="report-selector"
              value={reportInv.id}
              onChange={(e) => {
                const found = investigations.find((i) => i.id === e.target.value);
                if (found) onSelectInvestigation(found);
              }}
              className="w-full max-w-md h-9 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
            >
              {investigations.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.companyName} ({inv.mode === 'demo' ? 'Demo' : 'Live'}) — {inv.evidenceCoveragePct}% coverage
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <Button variant="primary" onClick={handleDownloadMarkdown}>
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download Markdown (.md)</span>
            </Button>
            <Button variant="outline" onClick={handleDownloadJson}>
              <FileJson className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Export JSON</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-6">
          <header className="border-b border-zinc-200/80 dark:border-[#27272A] pb-5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Badge variant="neutral" className="font-mono">
                {reportInv.symbol || 'N/A'}
              </Badge>
              <Badge variant={reportInv.mode === 'demo' ? 'amber' : 'emerald'}>
                {reportInv.mode === 'demo'
                  ? 'DEMO MODE — FICTIONAL SAMPLE DATA'
                  : 'LIVE GROUNDED RESEARCH'}
              </Badge>
              <span className="font-mono tabular-nums">
                {new Date(reportInv.createdAt).toLocaleString()}
              </span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                Coverage: {reportInv.evidenceCoveragePct}%
              </span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {reportInv.companyName}
            </h2>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {reportInv.executiveSummary}
            </p>
          </header>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Verified Claims &amp; Contradictions
            </h3>
            <div className="divide-y divide-zinc-200/80 dark:divide-[#27272A]">
              {reportInv.claims.map((claim) => (
                <div key={claim.id} className="py-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ClaimStatusLabel status={claim.status} />
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      Primary Evidence: {claim.primaryEvidenceType}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                    {claim.statement}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {claim.explanation}
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-300/90">
                    Gap / Contradiction: {claim.contradictionsOrGaps}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Deterministic Financial Ratios ({m.periodLabel})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {[
                ['Revenue YoY', fmt(m.revenueYoYGrowthPct, '%')],
                ['Operating Margin', fmt(m.operatingMarginPct, '%')],
                ['Net Margin', fmt(m.netMarginPct, '%')],
                ['ROE', fmt(m.roePct, '%')],
                ['Debt-to-Equity', fmt(m.debtToEquity, 'x')],
                ['P/E Ratio', fmt(m.peRatio, 'x')],
                ['P/B Ratio', fmt(m.pbRatio, 'x')],
                ['PEG Ratio', fmt(m.pegRatio, 'x')],
                ['Current Ratio', fmt(m.currentRatio, 'x')],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-3"
                >
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{label}</p>
                  <p className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-100 mt-1 tabular-nums">
                    {val}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Uncertainty &amp; Missing Information
            </h3>
            <ul className="list-disc pl-5 text-xs text-zinc-700 dark:text-zinc-300 space-y-1.5">
              {reportInv.uncertaintyAndMissingInfo.map((u, idx) => (
                <li key={idx}>{u}</li>
              ))}
            </ul>
          </section>

          <footer className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-4 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {reportInv.nonAdvisoryDisclaimer}
          </footer>
        </CardContent>
      </Card>
    </div>
  );
}
