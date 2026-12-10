import test from 'node:test';
import assert from 'node:assert/strict';
import { runResearchInvestigation } from '../server/researchService';
import { runAutomatedTestSuite } from '../server/testRunner';
import { buildMarkdownReport } from '../src/shared/reportGenerator';

test('runResearchInvestigation completes end-to-end demo workflow and produces traceable report', async () => {
  const stepsSeen: string[] = [];
  const investigation = await runResearchInvestigation(
    {
      companyName: 'BharatGrid Renewables',
      symbol: 'DEMO-BGREN',
      claimQuery: 'Viral post claims 65% YoY growth and zero debt.',
      mode: 'demo',
      demoCaseId: 'demo-bharatgrid',
    },
    {
      onProgress: (_steps, activeId) => {
        stepsSeen.push(activeId);
      },
    }
  );

  assert.equal(investigation.mode, 'demo');
  assert.ok(stepsSeen.includes('validate'));
  assert.ok(stepsSeen.includes('report'));
  assert.equal(investigation.financialMetrics.revenueYoYGrowthPct, 23.27);
  assert.ok(investigation.claims.some((c) => c.status === 'Contradicted'));

  const md = buildMarkdownReport(investigation);
  assert.ok(md.includes('DEMO MODE'));
  assert.ok(md.includes('23.27%'));
});

test('runResearchInvestigation respects AbortSignal cancellation', async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () =>
      runResearchInvestigation(
        {
          companyName: 'Test Co',
          symbol: 'TEST',
          claimQuery: 'Verify quarterly revenue growth.',
          mode: 'demo',
        },
        { signal: controller.signal }
      ),
    /cancelled/i
  );
});

test('runAutomatedTestSuite executes all suites cleanly with zero failures', async () => {
  const summary = await runAutomatedTestSuite();
  assert.ok(summary.total >= 10);
  assert.equal(summary.failed, 0);
  assert.equal(summary.passed, summary.total);
});
