import type { ResearchInvestigation } from './types';

function formatMetric(value: number | null, suffix = ''): string {
  return value === null ? 'N/A' : `${value.toFixed(2)}${suffix}`;
}

export function buildMarkdownReport(inv: ResearchInvestigation): string {
  const sourceMap = new Map(inv.sources.map((s) => [s.id, s]));
  const lines: string[] = [];

  lines.push(`# SignalShield AI — Financial Evidence Report`);
  lines.push('');
  lines.push(`- **Company:** ${inv.companyName} (${inv.symbol || 'Unlisted / N/A'})`);
  lines.push(`- **Research Mode:** ${inv.mode === 'demo' ? 'DEMO MODE (Fictional Sample Data)' : 'Live Grounded Research'}`);
  lines.push(`- **Generated At:** ${inv.createdAt}`);
  lines.push(`- **Evidence Coverage:** ${inv.evidenceCoveragePct}%`);
  lines.push('');
  lines.push(`> **Disclaimer:** ${inv.nonAdvisoryDisclaimer}`);
  lines.push('');
  lines.push(`## Claim Investigated`);
  lines.push(inv.claimQuery);
  lines.push('');
  lines.push(`## Executive Summary`);
  lines.push(inv.executiveSummary);
  lines.push('');
  lines.push(`## Claim Verification Breakdown`);
  lines.push('');

  for (const claim of inv.claims) {
    const citedTitles = claim.sourceIds
      .map((id) => sourceMap.get(id)?.publisher ?? id)
      .join(', ');
    lines.push(`### [${claim.status}] ${claim.statement}`);
    lines.push(`- **Primary Evidence Tier:** ${claim.primaryEvidenceType}`);
    lines.push(`- **Sources:** ${citedTitles || 'None verified'}`);
    lines.push(`- **Explanation:** ${claim.explanation}`);
    lines.push(`- **Contradictions / Gaps:** ${claim.contradictionsOrGaps}`);
    lines.push('');
  }

  lines.push(`## Deterministic Financial Metrics (${inv.financialMetrics.periodLabel})`);
  lines.push(`| Metric | Value |`);
  lines.push(`| --- | --- |`);
  lines.push(`| Revenue YoY Growth | ${formatMetric(inv.financialMetrics.revenueYoYGrowthPct, '%')} |`);
  lines.push(`| Operating Margin | ${formatMetric(inv.financialMetrics.operatingMarginPct, '%')} |`);
  lines.push(`| Net Profit Margin | ${formatMetric(inv.financialMetrics.netMarginPct, '%')} |`);
  lines.push(`| Return on Equity (ROE) | ${formatMetric(inv.financialMetrics.roePct, '%')} |`);
  lines.push(`| Debt-to-Equity | ${formatMetric(inv.financialMetrics.debtToEquity, 'x')} |`);
  lines.push(`| P/E Ratio | ${formatMetric(inv.financialMetrics.peRatio, 'x')} |`);
  lines.push(`| P/B Ratio | ${formatMetric(inv.financialMetrics.pbRatio, 'x')} |`);
  lines.push(`| PEG Ratio | ${formatMetric(inv.financialMetrics.pegRatio, 'x')} |`);
  lines.push(`| Current Ratio | ${formatMetric(inv.financialMetrics.currentRatio, 'x')} |`);
  lines.push('');

  if (inv.financialMetrics.warnings.length > 0) {
    lines.push(`### Calculation Warnings`);
    for (const w of inv.financialMetrics.warnings) {
      lines.push(`- ${w}`);
    }
    lines.push('');
  }

  lines.push(`## Uncertainty & Missing Information`);
  for (const item of inv.uncertaintyAndMissingInfo) {
    lines.push(`- ${item}`);
  }
  lines.push('');

  lines.push(`## Evidence Sources (${inv.sources.length})`);
  lines.push('');
  for (const src of inv.sources) {
    lines.push(`- **${src.title}** (${src.tier})`);
    lines.push(`  - Publisher: ${src.publisher} · Date: ${src.publishedDate}`);
    lines.push(`  - URL: ${src.url}`);
    lines.push(`  - Evidence: ${src.relevantEvidence}`);
    lines.push(`  - Limitations: ${src.limitations}`);
  }

  if (inv.securityAlerts.length > 0) {
    lines.push('');
    lines.push(`## Security & Manipulation Alerts (${inv.securityAlerts.length})`);
    for (const alert of inv.securityAlerts) {
      lines.push(`- **[${alert.severity.toUpperCase()}] ${alert.category}:** ${alert.patternMatched} — ${alert.actionTaken}`);
    }
  }

  return lines.join('\n');
}
