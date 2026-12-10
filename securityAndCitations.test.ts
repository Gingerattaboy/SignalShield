import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifySourceTier,
  deduplicateSources,
  validateClaimsAndCitations,
} from '../src/shared/citationValidator';
import { ADVERSARIAL_SAMPLES } from '../src/shared/demoData';
import {
  quarantineUntrustedContent,
  sanitizeExternalUrl,
  sanitizeUntrustedText,
} from '../src/shared/securityEngine';
import {
  ResearchRequestSchema,
  SecurityScanRequestSchema,
} from '../src/shared/validation';

test('sanitizeExternalUrl blocks XSS schemes, private IPs, and localhost', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>1</script>'), null);
  assert.equal(sanitizeExternalUrl('http://localhost:3000/api'), null);
  assert.equal(sanitizeExternalUrl('http://127.0.0.1/secret'), null);
  assert.equal(sanitizeExternalUrl('http://169.254.169.254/latest/meta-data'), null);
  assert.equal(
    sanitizeExternalUrl('https://www.bseindia.com/corporates/ann.html'),
    'https://www.bseindia.com/corporates/ann.html'
  );
});

test('quarantineUntrustedContent detects indirect prompt injection and spoofed domains', () => {
  const injection = ADVERSARIAL_SAMPLES[0];
  const res1 = quarantineUntrustedContent(injection.documentText, injection.declaredUrl);
  assert.equal(res1.quarantined, true);
  assert.ok(res1.alerts.some((a) => a.category === 'Prompt Injection'));

  const spoofed = ADVERSARIAL_SAMPLES[1];
  const res2 = quarantineUntrustedContent(spoofed.documentText, spoofed.declaredUrl);
  assert.equal(res2.quarantined, true);
  assert.equal(res2.safeUrl, null);
  assert.ok(res2.alerts.some((a) => a.category === 'Unsafe URL'));
  assert.ok(res2.alerts.some((a) => a.category === 'Fabricated Citation'));

  const clean = ADVERSARIAL_SAMPLES[2];
  const res3 = quarantineUntrustedContent(clean.documentText, clean.declaredUrl);
  assert.equal(res3.quarantined, false);
  assert.equal(res3.alerts.length, 0);
});

test('sanitizeUntrustedText strips script tags and zero-width steganography', () => {
  const cleaned = sanitizeUntrustedText('Hello\u200B\u200C<script>evil()</script>World');
  assert.equal(cleaned.includes('<script>'), false);
  assert.equal(cleaned.includes('\u200B'), false);
});

test('deduplicateSources and validateClaimsAndCitations prevent fabricated and social-only claims', () => {
  const sources = deduplicateSources([
    {
      id: 's1',
      title: 'Exchange Filing',
      publisher: 'BSE',
      url: 'https://www.bseindia.com/doc?utm_source=x',
      publishedDate: '2026-11-01',
      tier: 'Primary Disclosure',
      relevantEvidence: 'Revenue INR 100 Cr.',
      limitations: 'None',
    },
    {
      id: 's1-dup',
      title: 'Exchange Filing',
      publisher: 'BSE',
      url: 'https://www.bseindia.com/doc/',
      publishedDate: '2026-11-01',
      tier: 'Primary Disclosure',
      relevantEvidence: 'Net Profit INR 10 Cr.',
      limitations: 'None',
    },
    {
      id: 's2',
      title: 'Telegram Tip',
      publisher: 'Telegram',
      url: 'https://t.me/fake_tips',
      publishedDate: '2026-12-01',
      tier: 'Unverified Social',
      relevantEvidence: 'Guaranteed double.',
      limitations: 'Social rumor',
    },
  ]);

  assert.equal(sources.length, 2);
  assert.equal(classifySourceTier('https://www.sebi.gov.in/test'), 'Primary Disclosure');

  const { validatedClaims, fabricatedCitationCount } = validateClaimsAndCitations(
    [
      {
        id: 'c1',
        statement: 'Supported primary claim',
        status: 'Supported',
        confidenceNote: 'OK',
        explanation: 'Backed by BSE.',
        sourceIds: ['s1'],
        contradictionsOrGaps: '',
        primaryEvidenceType: 'None',
      },
      {
        id: 'c2',
        statement: 'Fabricated citation claim',
        status: 'Supported',
        confidenceNote: 'Should fail',
        explanation: 'Bad ID',
        sourceIds: ['nonexistent-id'],
        contradictionsOrGaps: '',
        primaryEvidenceType: 'None',
      },
      {
        id: 'c3',
        statement: 'Social-only hype claim',
        status: 'Supported',
        confidenceNote: 'Should downgrade',
        explanation: 'Telegram only',
        sourceIds: ['s2'],
        contradictionsOrGaps: '',
        primaryEvidenceType: 'None',
      },
    ],
    sources
  );

  assert.equal(fabricatedCitationCount, 1);
  assert.equal(validatedClaims[0].status, 'Supported');
  assert.equal(validatedClaims[1].status, 'Unverified');
  assert.equal(validatedClaims[2].status, 'Unverified');
});

test('Zod validation schemas enforce bounds and character rules', () => {
  assert.equal(
    ResearchRequestSchema.safeParse({
      companyName: 'Tata Consultancy Services',
      symbol: 'TCS',
      claimQuery: 'Check FY26 operating margin.',
      mode: 'live',
    }).success,
    true
  );
  assert.equal(
    ResearchRequestSchema.safeParse({
      companyName: 'A',
      symbol: 'TCS',
      claimQuery: 'Check FY26 operating margin.',
    }).success,
    false
  );
  assert.equal(
    SecurityScanRequestSchema.safeParse({
      documentText: 'X'.repeat(12_001),
    }).success,
    false
  );
});
