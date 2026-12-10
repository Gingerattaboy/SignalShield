import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deriveDashboardMetrics,
  filterClaimsByStatusAndQuery,
  filterCommandItems,
  type CommandItem,
} from '../src/lib/dashboardMetrics';
import { DEMO_PRESETS } from '../src/shared/demoData';

test('deriveDashboardMetrics aggregates claims and deduplicates sources accurately', () => {
  const investigations = DEMO_PRESETS.map((p) => p.investigation);
  const metrics = deriveDashboardMetrics(investigations);

  assert.equal(metrics.totalClaims, 8);
  assert.equal(metrics.supportedCount, 3);
  assert.equal(metrics.contradictedCount, 4);
  assert.equal(metrics.unverifiedCount, 1);
  assert.equal(metrics.dedupedSources.length, 5);
  assert.equal(metrics.primarySourcesCount, 3);
  assert.equal(metrics.secondarySourcesCount, 1);
  assert.equal(metrics.socialSourcesCount, 1);
  assert.equal(metrics.avgCoveragePct, 89);
});

test('filterClaimsByStatusAndQuery filters by verification status and keyword case-insensitively', () => {
  const claims = DEMO_PRESETS[0].investigation.claims;

  const contradicted = filterClaimsByStatusAndQuery(claims, 'Contradicted', '');
  assert.equal(contradicted.length, 2);

  const debtOnly = filterClaimsByStatusAndQuery(claims, 'Contradicted', 'zero-debt');
  assert.equal(debtOnly.length, 1);
  assert.equal(debtOnly[0].id, 'claim-2');

  const unverified = filterClaimsByStatusAndQuery(claims, 'Unverified', 'sovereign');
  assert.equal(unverified.length, 1);
  assert.equal(unverified[0].id, 'claim-4');
});

test('filterCommandItems matches label, hint, group, and keywords', () => {
  const items: CommandItem[] = [
    {
      id: 'nav-overview',
      group: 'Navigation',
      label: 'Go to Overview Dashboard',
      hint: 'Bento metrics',
      keywords: 'home',
    },
    {
      id: 'demo-bg',
      group: 'Demo Cases',
      label: 'BharatGrid Renewables',
      hint: 'DEMO-BGREN',
      keywords: 'sovereign debt',
    },
  ];

  assert.equal(filterCommandItems(items, '').length, 2);
  assert.equal(filterCommandItems(items, 'bgren').length, 1);
  assert.equal(filterCommandItems(items, 'bento')[0].id, 'nav-overview');
  assert.equal(filterCommandItems(items, 'missing').length, 0);
});
