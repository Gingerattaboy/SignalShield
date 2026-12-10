import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCAGR,
  calculateProfitMargins,
  calculateYoYGrowth,
  computeFinancialMetrics,
} from '../src/shared/financialCalculator';

test('calculateYoYGrowth computes accurate positive and negative growth', () => {
  assert.equal(calculateYoYGrowth(4820, 3910), 23.27);
  assert.equal(calculateYoYGrowth(1380, 1450), -4.83);
  assert.equal(calculateYoYGrowth(100, 100), 0);
});

test('calculateYoYGrowth guards against zero, negative, or missing priors', () => {
  assert.equal(calculateYoYGrowth(500, 0), null);
  assert.equal(calculateYoYGrowth(500, -50), null);
  assert.equal(calculateYoYGrowth(null, 500), null);
});

test('calculateCAGR and calculateProfitMargins handle edge cases cleanly', () => {
  assert.equal(calculateCAGR(1600, 1000, 2), 26.49);
  assert.equal(calculateCAGR(1600, 0, 2), null);
  assert.deepEqual(calculateProfitMargins(4820, 890, 412), {
    operatingMarginPct: 18.46,
    netMarginPct: 8.55,
  });
  assert.deepEqual(calculateProfitMargins(0, 100, 50), {
    operatingMarginPct: null,
    netMarginPct: null,
  });
});

test('computeFinancialMetrics computes all ratios deterministically with warnings', () => {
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

  assert.equal(metrics.revenueYoYGrowthPct, 23.27);
  assert.equal(metrics.operatingMarginPct, 18.46);
  assert.equal(metrics.netMarginPct, 8.55);
  assert.equal(metrics.roePct, 15.55);
  assert.equal(metrics.debtToEquity, 0.75);
  assert.equal(metrics.peRatio, 21.55);
  assert.equal(metrics.pbRatio, 3.36);
  assert.equal(metrics.pegRatio, 0.93);
  assert.equal(metrics.currentRatio, 1.55);
  assert.equal(metrics.warnings.length, 0);

  const negativeEps = computeFinancialMetrics({
    revenueCurrentCr: 100,
    revenuePreviousCr: 0,
    operatingProfitCr: -10,
    netProfitCr: -20,
    shareholdersEquityCr: 50,
    totalDebtCr: 10,
    sharePriceInr: 120,
    epsInr: -4,
    bookValuePerShareInr: 25,
    currentAssetsCr: 30,
    currentLiabilitiesCr: 15,
  });
  assert.equal(negativeEps.peRatio, null);
  assert.equal(negativeEps.revenueYoYGrowthPct, null);
  assert.ok(negativeEps.warnings.length >= 2);
});
