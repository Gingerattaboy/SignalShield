import type { FinancialInputs, FinancialMetrics } from './types';

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function isFinitePositive(n: number | null | undefined): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isFiniteNumber(n: number | null | undefined): n is number {
  return typeof n === 'number' && Number.isFinite(n);
}

/**
 * Deterministic year-over-year percentage growth calculation.
 * Returns null if prior period is zero, negative, or missing.
 */
export function calculateYoYGrowth(
  current: number | null | undefined,
  previous: number | null | undefined
): number | null {
  if (!isFiniteNumber(current) || !isFinitePositive(previous)) {
    return null;
  }
  return roundTo(((current - previous) / previous) * 100, 2);
}

/**
 * Deterministic Compound Annual Growth Rate (CAGR) over `years` periods.
 */
export function calculateCAGR(
  endingValue: number | null | undefined,
  beginningValue: number | null | undefined,
  years: number
): number | null {
  if (
    !isFinitePositive(endingValue) ||
    !isFinitePositive(beginningValue) ||
    !isFinitePositive(years)
  ) {
    return null;
  }
  const ratio = endingValue / beginningValue;
  return roundTo((Math.pow(ratio, 1 / years) - 1) * 100, 2);
}

/**
 * Deterministic margin calculation from INR Crore revenue and profit values.
 */
export function calculateProfitMargins(
  revenue: number | null | undefined,
  operatingProfit: number | null | undefined,
  netProfit: number | null | undefined
): { operatingMarginPct: number | null; netMarginPct: number | null } {
  if (!isFinitePositive(revenue)) {
    return { operatingMarginPct: null, netMarginPct: null };
  }
  const operatingMarginPct = isFiniteNumber(operatingProfit)
    ? roundTo((operatingProfit / revenue) * 100, 2)
    : null;
  const netMarginPct = isFiniteNumber(netProfit)
    ? roundTo((netProfit / revenue) * 100, 2)
    : null;
  return { operatingMarginPct, netMarginPct };
}

/**
 * Computes all standard financial ratios deterministically in TypeScript,
 * eliminating LLM arithmetic hallucinations.
 */
export function computeFinancialMetrics(
  inputs: FinancialInputs,
  periodLabel = 'Latest Reported Annual / TTM'
): FinancialMetrics {
  const warnings: string[] = [];

  const revenueYoYGrowthPct = calculateYoYGrowth(
    inputs.revenueCurrentCr,
    inputs.revenuePreviousCr
  );
  if (
    isFiniteNumber(inputs.revenueCurrentCr) &&
    isFiniteNumber(inputs.revenuePreviousCr) &&
    inputs.revenuePreviousCr <= 0
  ) {
    warnings.push('Revenue YoY growth omitted: prior-period revenue is zero or negative.');
  }

  const { operatingMarginPct, netMarginPct } = calculateProfitMargins(
    inputs.revenueCurrentCr,
    inputs.operatingProfitCr,
    inputs.netProfitCr
  );
  if (isFiniteNumber(inputs.revenueCurrentCr) && inputs.revenueCurrentCr <= 0) {
    warnings.push('Profit margins omitted: current revenue must be strictly positive.');
  }

  let roePct: number | null = null;
  if (isFiniteNumber(inputs.netProfitCr) && isFinitePositive(inputs.shareholdersEquityCr)) {
    roePct = roundTo((inputs.netProfitCr / inputs.shareholdersEquityCr) * 100, 2);
  } else if (
    isFiniteNumber(inputs.shareholdersEquityCr) &&
    inputs.shareholdersEquityCr <= 0
  ) {
    warnings.push('ROE omitted: shareholders equity is zero or negative.');
  }

  let debtToEquity: number | null = null;
  if (isFiniteNumber(inputs.totalDebtCr) && inputs.totalDebtCr >= 0) {
    if (isFinitePositive(inputs.shareholdersEquityCr)) {
      debtToEquity = roundTo(inputs.totalDebtCr / inputs.shareholdersEquityCr, 2);
    }
  } else if (isFiniteNumber(inputs.totalDebtCr) && inputs.totalDebtCr < 0) {
    warnings.push('Debt-to-Equity omitted: negative debt figure is invalid.');
  }

  let peRatio: number | null = null;
  if (isFinitePositive(inputs.sharePriceInr) && isFinitePositive(inputs.epsInr)) {
    peRatio = roundTo(inputs.sharePriceInr / inputs.epsInr, 2);
  } else if (isFiniteNumber(inputs.epsInr) && inputs.epsInr <= 0) {
    warnings.push('P/E ratio omitted: earnings per share is zero or negative.');
  }

  let pbRatio: number | null = null;
  if (
    isFinitePositive(inputs.sharePriceInr) &&
    isFinitePositive(inputs.bookValuePerShareInr)
  ) {
    pbRatio = roundTo(inputs.sharePriceInr / inputs.bookValuePerShareInr, 2);
  }

  let pegRatio: number | null = null;
  if (peRatio !== null && revenueYoYGrowthPct !== null && revenueYoYGrowthPct > 0) {
    pegRatio = roundTo(peRatio / revenueYoYGrowthPct, 2);
  }

  let currentRatio: number | null = null;
  if (
    isFiniteNumber(inputs.currentAssetsCr) &&
    inputs.currentAssetsCr >= 0 &&
    isFinitePositive(inputs.currentLiabilitiesCr)
  ) {
    currentRatio = roundTo(inputs.currentAssetsCr / inputs.currentLiabilitiesCr, 2);
  }

  return {
    revenueYoYGrowthPct,
    operatingMarginPct,
    netMarginPct,
    roePct,
    debtToEquity,
    peRatio,
    pbRatio,
    pegRatio,
    currentRatio,
    warnings,
    periodLabel,
  };
}
