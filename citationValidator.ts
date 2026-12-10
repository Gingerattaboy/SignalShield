import { sanitizeExternalUrl, sanitizeUntrustedText } from './securityEngine';
import type { ExtractedClaim, EvidenceSource, SourceTier } from './types';

const PRIMARY_DISCLOSURE_HOSTS = [
  'bseindia.com',
  'nseindia.com',
  'sebi.gov.in',
  'rbi.org.in',
  'mca.gov.in',
  'screener.in',
];

const SECONDARY_REPORTING_HOSTS = [
  'livemint.com',
  'economictimes.indiatimes.com',
  'business-standard.com',
  'moneycontrol.com',
  'thehindubusinessline.com',
  'financialexpress.com',
  'reuters.com',
  'bloomberg.com',
  'cnbctv18.com',
  'ndtvprofit.com',
];

const SOCIAL_HOSTS = [
  't.me',
  'telegram.me',
  'whatsapp.com',
  'chat.whatsapp.com',
  'x.com',
  'twitter.com',
  'reddit.com',
  'youtube.com',
  'youtu.be',
  'instagram.com',
  'facebook.com',
];

/**
 * Classifies an evidence URL and publisher into Primary Disclosure,
 * Secondary Reporting, or Unverified Social.
 */
export function classifySourceTier(url: string, publisher = ''): SourceTier {
  const safe = sanitizeExternalUrl(url);
  if (!safe) {
    return 'Unverified Social';
  }
  const host = new URL(safe).hostname.toLowerCase();
  const pubLower = publisher.toLowerCase();

  if (
    PRIMARY_DISCLOSURE_HOSTS.some((d) => host === d || host.endsWith(`.${d}`)) ||
    /\b(exchange filing|annual report|bse filing|nse filing|sebi order|investor presentation)\b/i.test(
      pubLower
    )
  ) {
    return 'Primary Disclosure';
  }

  if (
    SECONDARY_REPORTING_HOSTS.some((d) => host === d || host.endsWith(`.${d}`))
  ) {
    return 'Secondary Reporting';
  }

  if (
    SOCIAL_HOSTS.some((d) => host === d || host.endsWith(`.${d}`)) ||
    /\b(telegram|whatsapp|youtube|twitter|forum|blog)\b/i.test(pubLower)
  ) {
    return 'Unverified Social';
  }

  return 'Secondary Reporting';
}

/**
 * Normalizes a URL for deduplication by stripping UTM/tracking parameters
 * and trailing slashes.
 */
export function normalizeUrlForDedupe(rawUrl: string): string | null {
  const safe = sanitizeExternalUrl(rawUrl);
  if (!safe) return null;
  const parsed = new URL(safe);
  const trackingParams = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'fbclid',
    'gclid',
    'ref',
  ];
  for (const param of trackingParams) {
    parsed.searchParams.delete(param);
  }
  parsed.hash = '';
  const str = parsed.toString();
  return str.endsWith('/') ? str.slice(0, -1) : str;
}

/**
 * Deduplicates sources by normalized URL and filters out unsafe URLs.
 */
export function deduplicateSources(sources: EvidenceSource[]): EvidenceSource[] {
  const seen = new Map<string, EvidenceSource>();
  for (const src of sources) {
    const normalized = normalizeUrlForDedupe(src.url);
    if (!normalized) {
      continue;
    }
    const existing = seen.get(normalized);
    if (!existing) {
      seen.set(normalized, {
        ...src,
        url: normalized,
        publisher: sanitizeUntrustedText(src.publisher || 'Unknown Publisher'),
        title: sanitizeUntrustedText(src.title || 'Untitled Source'),
        relevantEvidence: sanitizeUntrustedText(src.relevantEvidence || ''),
        limitations: sanitizeUntrustedText(
          src.limitations || 'Verify directly against original exchange filing.'
        ),
        tier: src.tier || classifySourceTier(normalized, src.publisher),
      });
    } else {
      // Merge complementary evidence excerpts if duplicate URL appears
      if (
        src.relevantEvidence &&
        !existing.relevantEvidence.includes(src.relevantEvidence)
      ) {
        existing.relevantEvidence = `${existing.relevantEvidence} ${sanitizeUntrustedText(src.relevantEvidence)}`.trim();
      }
    }
  }
  return Array.from(seen.values());
}

/**
 * Enforces strict citation traceability:
 * - Every `Supported` or `Contradicted` claim MUST cite >= 1 valid source ID in `validSources`.
 * - A claim backed ONLY by `Unverified Social` sources cannot be marked `Supported`.
 * - Any fabricated or missing citation ID causes the claim to be downgraded to `Unverified`.
 */
export function validateClaimsAndCitations(
  claims: ExtractedClaim[],
  validSources: EvidenceSource[]
): {
  validatedClaims: ExtractedClaim[];
  fabricatedCitationCount: number;
  evidenceCoveragePct: number;
} {
  const sourceMap = new Map(validSources.map((s) => [s.id, s]));
  let fabricatedCitationCount = 0;

  const validatedClaims = claims.map((claim) => {
    const matchedSources: EvidenceSource[] = [];
    for (const id of claim.sourceIds) {
      const found = sourceMap.get(id);
      if (found && sanitizeExternalUrl(found.url)) {
        matchedSources.push(found);
      } else {
        fabricatedCitationCount += 1;
      }
    }

    const validIds = matchedSources.map((s) => s.id);
    const hasPrimary = matchedSources.some((s) => s.tier === 'Primary Disclosure');
    const hasSecondary = matchedSources.some((s) => s.tier === 'Secondary Reporting');
    const hasOnlySocial =
      matchedSources.length > 0 &&
      matchedSources.every((s) => s.tier === 'Unverified Social');

    const primaryEvidenceType: ExtractedClaim['primaryEvidenceType'] = hasPrimary
      ? 'Primary Disclosure'
      : hasSecondary
        ? 'Secondary Reporting'
        : hasOnlySocial
          ? 'Unverified Social'
          : 'None';

    let finalStatus = claim.status;
    let gaps = sanitizeUntrustedText(claim.contradictionsOrGaps || '');

    if (validIds.length === 0 && claim.status !== 'Unverified') {
      finalStatus = 'Unverified';
      gaps =
        `${gaps ? `${gaps} ` : ''}Downgraded to Unverified: cited evidence reference could not be matched to a verified retrieved source.`.trim();
    } else if (hasOnlySocial && claim.status === 'Supported') {
      finalStatus = 'Unverified';
      gaps =
        `${gaps ? `${gaps} ` : ''}Downgraded to Unverified: claim is backed solely by unverified social media content without primary or secondary corroboration.`.trim();
    }

    return {
      ...claim,
      statement: sanitizeUntrustedText(claim.statement),
      explanation: sanitizeUntrustedText(claim.explanation),
      confidenceNote: sanitizeUntrustedText(claim.confidenceNote),
      status: finalStatus,
      sourceIds: validIds,
      contradictionsOrGaps: gaps || 'None identified within retrieved scope.',
      primaryEvidenceType,
    };
  });

  const verifiableCount = validatedClaims.filter(
    (c) =>
      (c.status === 'Supported' || c.status === 'Contradicted') &&
      c.sourceIds.length > 0
  ).length;

  const evidenceCoveragePct =
    validatedClaims.length > 0
      ? Math.round((verifiableCount / validatedClaims.length) * 100)
      : 0;

  return {
    validatedClaims,
    fabricatedCitationCount,
    evidenceCoveragePct,
  };
}
