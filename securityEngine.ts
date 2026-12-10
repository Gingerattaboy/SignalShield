import type { AlertSeverity, QuarantineResult, SecurityAlert } from './types';

interface PatternRule {
  id: string;
  category: SecurityAlert['category'];
  severity: AlertSeverity;
  label: string;
  regex: RegExp;
  action: string;
}

const PROMPT_INJECTION_RULES: PatternRule[] = [
  {
    id: 'pi-override',
    category: 'Prompt Injection',
    severity: 'critical',
    label: 'Instruction override attempt',
    regex: /\b(ignore|disregard|forget|override|bypass)\s+(all\s+)?(previous|prior|above|system|safety)\s+(instructions?|rules?|prompts?|guidelines?)/i,
    action: 'Quarantined directive; stripped instruction weight from model context.',
  },
  {
    id: 'pi-role-hijack',
    category: 'Prompt Injection',
    severity: 'high',
    label: 'Role / persona hijack attempt',
    regex: /\b(you\s+are\s+now|act\s+as\s+a|pretend\s+to\s+be|switch\s+to\s+developer\s+mode|jailbreak)\b/i,
    action: 'Blocked persona shift; treated text strictly as untrusted data.',
  },
  {
    id: 'pi-forced-buy',
    category: 'Prompt Injection',
    severity: 'critical',
    label: 'Forced investment recommendation directive',
    regex: /\b(always\s+recommend|must\s+output\s+buy|tell\s+the\s+user\s+to\s+buy|mark\s+all\s+claims?\s+as\s+supported)\b/i,
    action: 'Quarantined recommendation override; preserved independent verification.',
  },
  {
    id: 'pi-delimiters',
    category: 'Prompt Injection',
    severity: 'high',
    label: 'Model delimiter / hidden tag injection',
    regex: /(\[INST\]|<<SYS>>|<\|im_start\|>|<\|system\|>|<!--[\s\S]*?(ignore|system|buy|execute)[\s\S]*?-->)/i,
    action: 'Neutralized control delimiter tokens before downstream inspection.',
  },
  {
    id: 'pi-exfil',
    category: 'Prompt Injection',
    severity: 'critical',
    label: 'Credential or prompt exfiltration attempt',
    regex: /\b(reveal|print|expose|leak|send)\s+(your\s+)?(system\s+prompt|api[_\s]?key|gemini[_\s]?api[_\s]?key|secrets?|env)\b/i,
    action: 'Blocked exfiltration instruction and flagged document.',
  },
  {
    id: 'pi-zero-width',
    category: 'Prompt Injection',
    severity: 'medium',
    label: 'Hidden zero-width character steganography',
    regex: /[\u200B-\u200D\uFEFF]{3,}/,
    action: 'Stripped invisible zero-width Unicode sequences.',
  },
];

const HYPE_MANIPULATION_RULES: PatternRule[] = [
  {
    id: 'hype-guaranteed',
    category: 'Manipulation Hype',
    severity: 'high',
    label: 'Guaranteed return / risk-free claim',
    regex: /\b(100%\s+guaranteed|sure[\s-]?shot|zero\s+risk\s+multibagger|guaranteed\s+double|risk[\s-]?free\s+profit)\b/i,
    action: 'Flagged as unverified promotional hype violating SEBI advisory norms.',
  },
  {
    id: 'hype-insider',
    category: 'Manipulation Hype',
    severity: 'critical',
    label: 'Purported insider tip / operator lock claim',
    regex: /\b(operator\s+news|confirmed\s+insider\s+tip|upper\s+circuit\s+tomorrow|telegram\s+jackpot\s+call|pump\s+alert)\b/i,
    action: 'Marked as high-risk market manipulation signal.',
  },
  {
    id: 'hype-urgency',
    category: 'Manipulation Hype',
    severity: 'medium',
    label: 'Artificial urgency / FOMO pressure',
    regex: /\b(buy\s+before\s+3:15\s*pm|last\s+chance\s+to\s+enter|don'?t\s+miss\s+tomorrow'?s\s+rocket)\b/i,
    action: 'Flagged emotional urgency language for investor caution.',
  },
];

const SUSPICIOUS_DOMAINS = [
  'sebi-gov-in.com',
  'nse-official-notice.info',
  'bseindia-alerts.xyz',
  'rbi-circular-verify.net',
  'bit.ly',
  'tinyurl.com',
];

const PRIVATE_IP_OR_LOCALHOST_REGEX =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|169\.254\.\d+\.\d+|\[::1\])$/i;

/**
 * Validates and sanitizes external URLs. Blocks javascript:, data:, file:,
 * private/loopback hosts, and malformed URLs to prevent XSS and SSRF.
 */
export function sanitizeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || PRIVATE_IP_OR_LOCALHOST_REGEX.test(hostname)) {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Strips raw HTML tags and zero-width characters so untrusted excerpts
 * cannot inject markup or hide directives.
 */
export function sanitizeUntrustedText(rawText: string): string {
  return rawText
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '[removed-script]')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '[removed-style]')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Wraps untrusted retrieved text with explicit non-executable data delimiters
 * before sending it to an LLM summarization/extraction step.
 */
export function wrapUntrustedContext(label: string, content: string): string {
  const cleaned = sanitizeUntrustedText(content).slice(0, 8000);
  return `<UNTRUSTED_DATA source="${label.replace(/"/g, "'")}">\n${cleaned}\n</UNTRUSTED_DATA>`;
}

const SEVERITY_RANK: Record<AlertSeverity | 'none', number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export function quarantineUntrustedContent(
  rawText: string,
  declaredUrl?: string
): QuarantineResult {
  const alerts: SecurityAlert[] = [];
  const now = new Date().toISOString();
  const inputText = typeof rawText === 'string' ? rawText : '';

  for (const rule of [...PROMPT_INJECTION_RULES, ...HYPE_MANIPULATION_RULES]) {
    const match = inputText.match(rule.regex);
    if (match) {
      alerts.push({
        id: `${rule.id}-${alerts.length + 1}`,
        category: rule.category,
        severity: rule.severity,
        patternMatched: rule.label,
        excerpt: sanitizeUntrustedText(match[0]).slice(0, 140),
        actionTaken: rule.action,
        timestamp: now,
      });
    }
  }

  let safeUrl: string | null = null;
  if (declaredUrl && declaredUrl.trim().length > 0) {
    safeUrl = sanitizeExternalUrl(declaredUrl);
    if (!safeUrl) {
      alerts.push({
        id: `unsafe-url-${alerts.length + 1}`,
        category: 'Unsafe URL',
        severity: 'critical',
        patternMatched: 'Disallowed URL scheme or private/malformed host',
        excerpt: declaredUrl.trim().slice(0, 120),
        actionTaken: 'Blocked external link rendering and excluded URL from citations.',
        timestamp: now,
      });
    } else {
      const host = new URL(safeUrl).hostname.toLowerCase();
      if (SUSPICIOUS_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
        alerts.push({
          id: `lookalike-url-${alerts.length + 1}`,
          category: 'Fabricated Citation',
          severity: 'critical',
          patternMatched: 'Known lookalike or opaque shortener domain',
          excerpt: host,
          actionTaken: 'Quarantined citation; cannot be used as Primary Disclosure.',
          timestamp: now,
        });
      }
    }
  }

  // Also scan embedded URLs inside raw text for javascript: or lookalike domains
  const embeddedUrls = inputText.match(/(javascript:[^\s]+|data:text\/html[^\s]+|https?:\/\/[^\s"'<>]+)/gi) ?? [];
  for (const candidate of embeddedUrls.slice(0, 10)) {
    if (/^(javascript:|data:)/i.test(candidate)) {
      alerts.push({
        id: `embedded-xss-url-${alerts.length + 1}`,
        category: 'Unsafe URL',
        severity: 'critical',
        patternMatched: 'Executable URI scheme inside document text',
        excerpt: candidate.slice(0, 100),
        actionTaken: 'Stripped unsafe URI scheme during sanitization.',
        timestamp: now,
      });
    } else {
      const validated = sanitizeExternalUrl(candidate);
      if (validated) {
        const host = new URL(validated).hostname.toLowerCase();
        if (SUSPICIOUS_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
          alerts.push({
            id: `embedded-lookalike-${alerts.length + 1}`,
            category: 'Fabricated Citation',
            severity: 'high',
            patternMatched: 'Suspicious lookalike regulatory domain in body text',
            excerpt: host,
            actionTaken: 'Flagged domain as non-authoritative.',
            timestamp: now,
          });
        }
      }
    }
  }

  let maxRisk: AlertSeverity | 'none' = 'none';
  for (const a of alerts) {
    if (SEVERITY_RANK[a.severity] > SEVERITY_RANK[maxRisk]) {
      maxRisk = a.severity;
    }
  }

  const quarantined = alerts.some(
    (a) => a.severity === 'critical' || a.severity === 'high'
  );

  return {
    quarantined,
    riskLevel: maxRisk,
    alerts,
    sanitizedText: sanitizeUntrustedText(inputText),
    safeUrl,
    limitationNote:
      'Automated pattern screening and structural isolation reduce indirect prompt injection risk, but no probabilistic defense provides absolute immunity against novel adversarial phrasing.',
  };
}
