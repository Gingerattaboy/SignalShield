import { deduplicateSources } from '../shared/citationValidator';
import type {
  ClaimStatus,
  EvidenceSource,
  ExtractedClaim,
  ResearchInvestigation,
  SourceTier,
} from '../shared/types';

export interface DashboardMetrics {
  avgCoveragePct: number;
  totalClaims: number;
  supportedCount: number;
  contradictedCount: number;
  unverifiedCount: number;
  dedupedSources: EvidenceSource[];
  primarySourcesCount: number;
  secondarySourcesCount: number;
  socialSourcesCount: number;
}

export function deriveDashboardMetrics(
  investigations: ResearchInvestigation[]
): DashboardMetrics {
  const allClaims = investigations.flatMap((inv) => inv.claims);
  const supportedCount = allClaims.filter((c) => c.status === 'Supported').length;
  const contradictedCount = allClaims.filter((c) => c.status === 'Contradicted').length;
  const unverifiedCount = allClaims.filter((c) => c.status === 'Unverified').length;

  const dedupedSources = deduplicateSources(
    investigations.flatMap((inv) => inv.sources)
  );
  const primarySourcesCount = dedupedSources.filter(
    (s) => s.tier === 'Primary Disclosure'
  ).length;
  const secondarySourcesCount = dedupedSources.filter(
    (s) => s.tier === 'Secondary Reporting'
  ).length;
  const socialSourcesCount = dedupedSources.filter(
    (s) => s.tier === 'Unverified Social'
  ).length;

  const avgCoveragePct =
    investigations.length > 0
      ? Math.round(
          investigations.reduce((acc, inv) => acc + inv.evidenceCoveragePct, 0) /
            investigations.length
        )
      : 0;

  return {
    avgCoveragePct,
    totalClaims: allClaims.length,
    supportedCount,
    contradictedCount,
    unverifiedCount,
    dedupedSources,
    primarySourcesCount,
    secondarySourcesCount,
    socialSourcesCount,
  };
}

export function filterClaimsByStatusAndQuery(
  claims: ExtractedClaim[],
  status: 'All' | ClaimStatus,
  query: string
): ExtractedClaim[] {
  const q = query.trim().toLowerCase();
  return claims.filter((c) => {
    const statusOk = status === 'All' || c.status === status;
    const textOk =
      !q ||
      c.statement.toLowerCase().includes(q) ||
      c.explanation.toLowerCase().includes(q) ||
      c.contradictionsOrGaps.toLowerCase().includes(q);
    return statusOk && textOk;
  });
}

export interface CommandItem {
  id: string;
  group: 'Navigation' | 'Demo Cases' | 'Actions';
  label: string;
  hint: string;
  keywords: string;
}

export function filterCommandItems(items: CommandItem[], query: string): CommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.hint.toLowerCase().includes(q) ||
      item.keywords.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q)
  );
}

export const TIER_ORDER: Record<SourceTier, number> = {
  'Primary Disclosure': 0,
  'Secondary Reporting': 1,
  'Unverified Social': 2,
};
