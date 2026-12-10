export type NavSection =
  | 'overview'
  | 'research-desk'
  | 'evidence-vault'
  | 'security-lab'
  | 'research-reports'
  | 'system-health';

export type ClaimStatus = 'Supported' | 'Contradicted' | 'Unverified';

export type SourceTier =
  | 'Primary Disclosure'
  | 'Secondary Reporting'
  | 'Unverified Social';

export type ResearchMode = 'live' | 'demo';

export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface EvidenceSource {
  id: string;
  title: string;
  publisher: string;
  url: string;
  publishedDate: string;
  tier: SourceTier;
  relevantEvidence: string;
  limitations: string;
  isDemo?: boolean;
}

export interface ExtractedClaim {
  id: string;
  statement: string;
  status: ClaimStatus;
  confidenceNote: string;
  explanation: string;
  sourceIds: string[];
  contradictionsOrGaps: string;
  primaryEvidenceType: SourceTier | 'None';
}

export interface SecurityAlert {
  id: string;
  category:
    | 'Prompt Injection'
    | 'Manipulation Hype'
    | 'Unsafe URL'
    | 'Fabricated Citation'
    | 'Input Sanitization';
  severity: AlertSeverity;
  patternMatched: string;
  excerpt: string;
  actionTaken: string;
  timestamp: string;
}

export interface QuarantineResult {
  quarantined: boolean;
  riskLevel: AlertSeverity | 'none';
  alerts: SecurityAlert[];
  sanitizedText: string;
  safeUrl: string | null;
  limitationNote: string;
}

export interface FinancialInputs {
  revenueCurrentCr: number | null;
  revenuePreviousCr: number | null;
  operatingProfitCr: number | null;
  netProfitCr: number | null;
  shareholdersEquityCr: number | null;
  totalDebtCr: number | null;
  sharePriceInr: number | null;
  epsInr: number | null;
  bookValuePerShareInr: number | null;
  currentAssetsCr: number | null;
  currentLiabilitiesCr: number | null;
}

export interface FinancialMetrics {
  revenueYoYGrowthPct: number | null;
  operatingMarginPct: number | null;
  netMarginPct: number | null;
  roePct: number | null;
  debtToEquity: number | null;
  peRatio: number | null;
  pbRatio: number | null;
  pegRatio: number | null;
  currentRatio: number | null;
  warnings: string[];
  periodLabel: string;
}

export interface ProgressStep {
  id: string;
  label: string;
  status: 'pending' | 'active' | 'completed' | 'cancelled' | 'error';
  detail: string;
}

export interface ResearchInvestigation {
  id: string;
  companyName: string;
  symbol: string;
  claimQuery: string;
  mode: ResearchMode;
  createdAt: string;
  cached: boolean;
  evidenceCoveragePct: number;
  executiveSummary: string;
  uncertaintyAndMissingInfo: string[];
  nonAdvisoryDisclaimer: string;
  claims: ExtractedClaim[];
  sources: EvidenceSource[];
  securityAlerts: SecurityAlert[];
  financialInputs: FinancialInputs;
  financialMetrics: FinancialMetrics;
  steps: ProgressStep[];
}

export interface TestCaseResult {
  id: string;
  suite: 'Unit' | 'Integration' | 'Adversarial' | 'Accessibility' | 'Error Handling';
  name: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

export interface TestSuiteSummary {
  executedAt: string;
  total: number;
  passed: number;
  failed: number;
  totalDurationMs: number;
  results: TestCaseResult[];
}
