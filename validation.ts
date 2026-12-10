import { z } from 'zod';

export const ResearchRequestSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, 'Company name must be at least 2 characters.')
    .max(120, 'Company name cannot exceed 120 characters.'),
  symbol: z
    .string()
    .trim()
    .max(24, 'Stock symbol cannot exceed 24 characters.')
    .regex(
      /^[A-Za-z0-9._-]*$/,
      'Stock symbol may only contain letters, numbers, dots, underscores, or hyphens.'
    )
    .optional()
    .default(''),
  claimQuery: z
    .string()
    .trim()
    .min(5, 'Please enter a financial claim or question of at least 5 characters.')
    .max(1500, 'Claim text cannot exceed 1,500 characters.'),
  mode: z.enum(['live', 'demo']).optional().default('live'),
  demoCaseId: z.string().trim().max(64).optional(),
});

export const SecurityScanRequestSchema = z.object({
  documentText: z
    .string()
    .trim()
    .min(5, 'Document text must be at least 5 characters.')
    .max(12000, 'Document exceeds the 12,000-character security sandbox limit.'),
  declaredUrl: z
    .string()
    .trim()
    .max(2048, 'URL exceeds maximum allowed length.')
    .optional()
    .default(''),
});

export const FinancialInputSchema = z.object({
  revenueCurrentCr: z.number().finite().min(0).max(10_000_000).nullable(),
  revenuePreviousCr: z.number().finite().min(0).max(10_000_000).nullable(),
  operatingProfitCr: z.number().finite().min(-1_000_000).max(10_000_000).nullable(),
  netProfitCr: z.number().finite().min(-1_000_000).max(10_000_000).nullable(),
  shareholdersEquityCr: z.number().finite().min(-1_000_000).max(10_000_000).nullable(),
  totalDebtCr: z.number().finite().min(0).max(10_000_000).nullable(),
  sharePriceInr: z.number().finite().min(0).max(1_000_000).nullable(),
  epsInr: z.number().finite().min(-100_000).max(100_000).nullable(),
  bookValuePerShareInr: z.number().finite().min(-100_000).max(1_000_000).nullable(),
  currentAssetsCr: z.number().finite().min(0).max(10_000_000).nullable(),
  currentLiabilitiesCr: z.number().finite().min(0).max(10_000_000).nullable(),
});

export type ValidatedResearchRequest = z.infer<typeof ResearchRequestSchema>;
export type ValidatedSecurityScanRequest = z.infer<typeof SecurityScanRequestSchema>;
