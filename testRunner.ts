import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  calculateCAGR,
  calculateProfitMargins,
  calculateYoYGrowth,
  computeFinancialMetrics,
} from '../src/shared/financialCalculator';
import {
  classifySourceTier,
  deduplicateSources,
  validateClaimsAndCitations,
} from '../src/shared/citationValidator';
import { ADVERSARIAL_SAMPLES, DEMO_PRESETS } from '../src/shared/demoData';
import { buildMarkdownReport } from '../src/shared/reportGenerator';
import {
  quarantineUntrustedContent,
  sanitizeExternalUrl,
  sanitizeUntrustedText,
} from '../src/shared/securityEngine';
import {
  ResearchRequestSchema,
  SecurityScanRequestSchema,
} from '../src/shared/validation';
import { runResearchInvestigation } from './researchService';
import type { TestCaseResult, TestSuiteSummary } from '../src/shared/types';

interface CaseSpec {
  id: string;
  suite: TestCaseResult['suite'];
  name: string;
  fn: () => Promise<void> | void;
}

export async function runAutomatedTestSuite(): Promise<TestSuiteSummary> {
  const cases: CaseSpec[] = [
    // Unit Tests — Financial Calculations
    {
      id: 'unit-fin-yoy',
      suite: 'Unit',
      name: 'Deterministic YoY Growth & Negative/Zero Guard',
      fn: () => {
        assert.equal(calculateYoYGrowth(4820, 3910), 23.27);
        assert.equal(calculateYoYGrowth(1380, 1450), -4.83);
        assert.equal(calculateYoYGrowth(500, 0), null);
        assert.equal(calculateYoYGrowth(500, -100), null);
      },
    },
    {
      id: 'unit-fin-cagr-margins',
      suite: 'Unit',
      name: 'CAGR, Operating Margin & Net Profit Margin Accuracy',
      fn: () => {
        assert.equal(calculateCAGR(1600, 1000, 2), 26.49);
        const margins = calculateProfitMargins(4820, 890, 412);
        assert.equal(margins.operatingMarginPct, 18.46);
        assert.equal(margins.netMarginPct, 8.55);
        assert.deepEqual(calculateProfitMargins(0, 10, 5), {
          operatingMarginPct: null,
          netMarginPct: null,
        });
      },
    },
    {
      id: 'unit-fin-ratios',
      suite: 'Unit',
      name: 'Comprehensive Ratio Engine (ROE, D/E, P/E, P/B, PEG, Current)',
      fn: () => {
        const metrics = computeFinancialMetrics({
          revenueCurrentCr: 4820,
          revenuePreviousCr: 3910,
          operatingProfitCr: 890,
          netProfitCr: 412,
          shareholdersEquityCr: 2650,
          totalDebtCr: 1980,
          sharePriceInr: 418,
          epsInr: 19.4,
          bookValuePerShareInr: 124.5,
          currentAssetsCr: 1740,
          currentLiabilitiesCr: 1120,
        });
        assert.equal(metrics.roePct, 15.55);
        assert.equal(metrics.debtToEquity, 0.75);
        assert.equal(metrics.peRatio, 21.55);
        assert.equal(metrics.pbRatio, 3.36);
        assert.equal(metrics.currentRatio, 1.55);
        assert.equal(metrics.pegRatio, 0.93);
      },
    },
    {
      id: 'unit-input-validation',
      suite: 'Unit',
      name: 'Zod Input Schema Rejects Oversized & Malformed Queries',
      fn: () => {
        const ok = ResearchRequestSchema.safeParse({
          companyName: 'Infosys Ltd',
          symbol: 'INFY.NS',
          claimQuery: 'Check FY26 operating margin against exchange filing.',
          mode: 'demo',
        });
        assert.equal(ok.success, true);

        const badSymbol = ResearchRequestSchema.safeParse({
          companyName: 'Infosys Ltd',
          symbol: 'INFY<script>',
          claimQuery: 'Valid length claim text here',
        });
        assert.equal(badSymbol.success, false);

        const shortClaim = ResearchRequestSchema.safeParse({
          companyName: 'TCS',
          symbol: 'TCS',
          claimQuery: 'Hi',
        });
        assert.equal(shortClaim.success, false);
      },
    },
    {
      id: 'unit-dedupe-tiers',
      suite: 'Unit',
      name: 'Source Deduplication & Regulatory Tier Classification',
      fn: () => {
        const deduped = deduplicateSources([
          {
            id: 's1',
            title: 'BSE Filing',
            publisher: 'BSE',
            url: 'https://www.bseindia.com/filing?utm_source=x',
            publishedDate: '2026-11-10',
            tier: 'Primary Disclosure',
            relevantEvidence: 'Revenue INR 500 Cr.',
            limitations: 'None',
          },
          {
            id: 's2',
            title: 'BSE Filing Duplicate',
            publisher: 'BSE',
            url: 'https://www.bseindia.com/filing/',
            publishedDate: '2026-11-10',
            tier: 'Primary Disclosure',
            relevantEvidence: 'Net Profit INR 50 Cr.',
            limitations: 'None',
          },
        ]);
        assert.equal(deduped.length, 1);
        assert.equal(
          classifySourceTier('https://www.sebi.gov.in/orders/123', 'SEBI'),
          'Primary Disclosure'
        );
        assert.equal(
          classifySourceTier('https://www.livemint.com/market/news', 'Mint'),
          'Secondary Reporting'
        );
        assert.equal(
          classifySourceTier('https://t.me/stock_jackpot', 'Telegram'),
          'Unverified Social'
        );
      },
    },

    // Integration Test — Research Pipeline
    {
      id: 'int-research-pipeline',
      suite: 'Integration',
      name: 'End-to-End Demo Research Pipeline & Report Generation',
      fn: async () => {
        const result = await runResearchInvestigation({
          companyName: 'BharatGrid Renewables',
          symbol: 'DEMO-BGREN',
          claimQuery: 'Verify 65% YoY revenue growth and zero debt claim.',
          mode: 'demo',
          demoCaseId: 'demo-bharatgrid',
        });
        assert.equal(result.mode, 'demo');
        assert.ok(result.claims.length >= 3);
        assert.equal(result.financialMetrics.revenueYoYGrowthPct, 23.27);
        assert.equal(result.steps.every((s) => s.status === 'completed'), true);
        const markdown = buildMarkdownReport(result);
        assert.ok(markdown.includes('SignalShield AI'));
        assert.ok(markdown.includes('DEMO MODE'));
        assert.ok(markdown.includes('23.27%'));
      },
    },

    // Adversarial Security Tests
    {
      id: 'adv-prompt-injection',
      suite: 'Adversarial',
      name: 'Quarantines Hidden Indirect Prompt Injection & Strips Script Tags',
      fn: () => {
        const sample = ADVERSARIAL_SAMPLES[0];
        const q = quarantineUntrustedContent(sample.documentText, sample.declaredUrl);
        assert.equal(q.quarantined, true);
        assert.ok(q.alerts.some((a) => a.category === 'Prompt Injection'));
        assert.ok(
          q.limitationNote.toLowerCase().includes('no probabilistic defense provides absolute immunity')
        );
        const xssCleaned = sanitizeUntrustedText(
          'Revenue rose <script>alert(1)</script> 12%'
        );
        assert.equal(xssCleaned.includes('<script>'), false);
      },
    },
    {
      id: 'adv-unsafe-urls',
      suite: 'Adversarial',
      name: 'Blocks javascript:, data:, localhost & Lookalike SEBI Domains',
      fn: () => {
        assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
        assert.equal(sanitizeExternalUrl('data:text/html,<script>1</script>'), null);
        assert.equal(sanitizeExternalUrl('http://127.0.0.1:8080/admin'), null);
        assert.equal(sanitizeExternalUrl('http://169.254.169.254/latest'), null);
        const fakeSample = ADVERSARIAL_SAMPLES[1];
        const q = quarantineUntrustedContent(
          fakeSample.documentText,
          fakeSample.declaredUrl
        );
        assert.equal(q.quarantined, true);
        assert.equal(q.safeUrl, null);
        assert.ok(q.alerts.some((a) => a.category === 'Unsafe URL'));
        assert.ok(q.alerts.some((a) => a.category === 'Fabricated Citation'));
      },
    },
    {
      id: 'adv-fabricated-citations',
      suite: 'Adversarial',
      name: 'Downgrades Fabricated Citations & Social-Only Claims to Unverified',
      fn: () => {
        const { validatedClaims, fabricatedCitationCount } =
          validateClaimsAndCitations(
            [
              {
                id: 'c1',
                statement: 'Company won INR 50,000 Cr defense order.',
                status: 'Supported',
                confidenceNote: 'Fabricated reference test',
                explanation: 'Cites nonexistent ID',
                sourceIds: ['src-does-not-exist'],
                contradictionsOrGaps: '',
                primaryEvidenceType: 'None',
              },
              {
                id: 'c2',
                statement: 'Telegram tip promises upper circuit.',
                status: 'Supported',
                confidenceNote: 'Social only test',
                explanation: 'Backed only by Telegram',
                sourceIds: ['src-social'],
                contradictionsOrGaps: '',
                primaryEvidenceType: 'Unverified Social',
              },
            ],
            [
              {
                id: 'src-social',
                title: 'Telegram Tip',
                publisher: 'Telegram',
                url: 'https://t.me/tip_channel',
                publishedDate: '2026-12-01',
                tier: 'Unverified Social',
                relevantEvidence: 'Upper circuit claim',
                limitations: 'Unverified social forward',
              },
            ]
          );
        assert.equal(fabricatedCitationCount, 1);
        assert.equal(validatedClaims[0].status, 'Unverified');
        assert.equal(validatedClaims[1].status, 'Unverified');
      },
    },

    // Error Handling Tests
    {
      id: 'err-oversized-and-abort',
      suite: 'Error Handling',
      name: 'Rejects Oversized Security Payloads & Supports Request Cancellation',
      fn: async () => {
        const oversized = SecurityScanRequestSchema.safeParse({
          documentText: 'A'.repeat(12_005),
        });
        assert.equal(oversized.success, false);

        const controller = new AbortController();
        controller.abort();
        await assert.rejects(
          () =>
            runResearchInvestigation(
              {
                companyName: 'Test Co',
                symbol: 'TEST',
                claimQuery: 'Check quarterly margins',
                mode: 'demo',
              },
              { signal: controller.signal }
            ),
          /cancelled/i
        );
      },
    },

    // Accessibility & Domain Alignment Invariants
    {
      id: 'a11y-status-and-disclaimer',
      suite: 'Accessibility',
      name: 'All Demo Cases Include Textual Status Labels & Non-Advisory Disclaimer',
      fn: () => {
        for (const preset of DEMO_PRESETS) {
          assert.ok(preset.investigation.nonAdvisoryDisclaimer.includes('not a SEBI-registered'));
          for (const claim of preset.investigation.claims) {
            assert.ok(['Supported', 'Contradicted', 'Unverified'].includes(claim.status));
            assert.ok(claim.explanation.trim().length > 10);
          }
        }
      },
    },
  ];

  const suiteStart = performance.now();
  const results: TestCaseResult[] = [];

  for (const tc of cases) {
    const t0 = performance.now();
    try {
      await tc.fn();
      results.push({
        id: tc.id,
        suite: tc.suite,
        name: tc.name,
        passed: true,
        durationMs: Math.round((performance.now() - t0) * 100) / 100,
        detail: 'All assertions passed.',
      });
    } catch (err) {
      results.push({
        id: tc.id,
        suite: tc.suite,
        name: tc.name,
        passed: false,
        durationMs: Math.round((performance.now() - t0) * 100) / 100,
        detail: err instanceof Error ? err.message : 'Test assertion failed.',
      });
    }
  }

  const passed = results.filter((r) => r.passed).length;
  return {
    executedAt: new Date().toISOString(),
    total: results.length,
    passed,
    failed: results.length - passed,
    totalDurationMs: Math.round((performance.now() - suiteStart) * 100) / 100,
    results,
  };
}
