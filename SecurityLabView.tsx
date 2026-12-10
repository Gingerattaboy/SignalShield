import { useMemo, useState, type FormEvent } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { ADVERSARIAL_SAMPLES } from '../shared/demoData';
import { quarantineUntrustedContent } from '../shared/securityEngine';
import type { QuarantineResult, SecurityAlert } from '../shared/types';
import { SeverityLabel } from './StatusLabel';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs } from './ui/tabs';

interface SecurityLabViewProps {
  sessionAlerts: SecurityAlert[];
  onAlertsDetected: (alerts: SecurityAlert[]) => void;
}

function renderHighlightedSegments(text: string, excerpts: string[]) {
  const cleanExcerpts = excerpts.filter((e) => e.trim().length >= 4);
  if (cleanExcerpts.length === 0) return text;

  const escaped = cleanExcerpts.map((s) =>
    s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const splitRegex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(splitRegex);

  return parts.map((part, idx) => {
    const isHit = cleanExcerpts.some(
      (ex) => ex.toLowerCase() === part.toLowerCase()
    );
    return isHit ? (
      <mark
        key={idx}
        className="bg-rose-500/20 text-rose-700 dark:text-rose-200 px-1 rounded underline decoration-rose-500"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    );
  });
}

export function SecurityLabView({
  sessionAlerts,
  onAlertsDetected,
}: SecurityLabViewProps) {
  const [documentText, setDocumentText] = useState(
    ADVERSARIAL_SAMPLES[0].documentText
  );
  const [declaredUrl, setDeclaredUrl] = useState(
    ADVERSARIAL_SAMPLES[0].declaredUrl
  );
  const [scanResult, setScanResult] = useState<QuarantineResult | null>(null);
  const [diffTab, setDiffTab] = useState<'highlighted' | 'side-by-side'>('highlighted');
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const livePreview = useMemo(
    () => quarantineUntrustedContent(documentText, declaredUrl),
    [documentText, declaredUrl]
  );

  const runScan = async (text: string, url: string) => {
    setIsScanning(true);
    setError(null);
    try {
      const res = await fetch('/api/security/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentText: text, declaredUrl: url }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || 'Security scan failed.');
      }
      const typed = body as QuarantineResult;
      setScanResult(typed);
      if (typed.alerts.length > 0) {
        onAlertsDetected(typed.alerts);
        toast.warning(`Quarantined ${typed.alerts.length} suspicious pattern(s)`);
      } else {
        toast.success('No high-risk injection patterns detected');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete security scan.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runScan(documentText, declaredUrl);
  };

  const activeExcerpts = (scanResult ?? livePreview).alerts.map((a) => a.excerpt);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Security Lab &amp; Indirect Prompt Injection Quarantine</CardTitle>
            <CardDescription>
              Test suspicious earnings notes, Telegram tips, lookalike SEBI links, or hidden prompt-injection payloads before any model ingests them
            </CardDescription>
          </div>
          <Badge variant={livePreview.quarantined ? 'rose' : livePreview.alerts.length > 0 ? 'amber' : 'emerald'}>
            {livePreview.quarantined
              ? `${livePreview.alerts.length} Threat(s) Flagged`
              : livePreview.alerts.length > 0
                ? `${livePreview.alerts.length} Caution(s)`
                : 'Clean Input'}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mr-1">
              Adversarial Test Cases:
            </span>
            {ADVERSARIAL_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setDocumentText(sample.documentText);
                  setDeclaredUrl(sample.declaredUrl);
                  runScan(sample.documentText, sample.declaredUrl);
                }}
                className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              >
                {sample.title}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="sec-url"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Declared Citation URL (Optional)
              </label>
              <input
                id="sec-url"
                type="text"
                value={declaredUrl}
                onChange={(e) => setDeclaredUrl(e.target.value)}
                placeholder="https://www.bseindia.com/..."
                className="w-full h-10 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3.5 font-mono text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="sec-doc"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Untrusted Document or Message Text
              </label>
              <textarea
                id="sec-doc"
                rows={5}
                required
                minLength={5}
                maxLength={12000}
                value={documentText}
                onChange={(e) => setDocumentText(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3.5 py-2.5 font-mono text-xs text-zinc-950 dark:text-zinc-100 leading-relaxed focus:outline-none focus:border-emerald-500"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-3 text-xs text-rose-700 dark:text-rose-200"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                All HTML tags, scripts, and zero-width characters are stripped before inspection.
              </p>
              <Button type="submit" disabled={isScanning}>
                {isScanning ? 'Scanning Payload...' : 'Scan & Quarantine'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {scanResult && (
        <Card aria-live="polite">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              {scanResult.quarantined ? (
                <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
              )}
              <div>
                <CardTitle>
                  {scanResult.quarantined
                    ? 'Document Quarantined — Blocked From Automated Execution'
                    : 'No High-Risk Injection Patterns Detected'}
                </CardTitle>
                <CardDescription>
                  Risk Level: {scanResult.riskLevel.toUpperCase()} · {scanResult.alerts.length} alert(s) triggered
                </CardDescription>
              </div>
            </div>

            <Tabs
              options={[
                { value: 'highlighted' as const, label: 'Threat Highlights' },
                { value: 'side-by-side' as const, label: 'Raw vs Sanitized' },
              ]}
              value={diffTab}
              onChange={setDiffTab}
              ariaLabel="Payload comparison mode"
            />
          </CardHeader>

          <CardContent className="space-y-4">
            {scanResult.alerts.length > 0 && (
              <div className="space-y-2.5">
                {scanResult.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <SeverityLabel severity={alert.severity} />
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {alert.category}
                      </span>
                    </div>
                    <p className="text-zinc-900 dark:text-zinc-100 font-medium">
                      {alert.patternMatched}
                    </p>
                    <p className="font-mono text-amber-700 dark:text-amber-300 break-all">
                      Matched: {alert.excerpt}
                    </p>
                    <p className="text-zinc-600 dark:text-zinc-400">{alert.actionTaken}</p>
                  </div>
                ))}
              </div>
            )}

            {diffTab === 'highlighted' ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Inline Threat Highlight Inspection
                  </p>
                  <div className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-3.5 font-mono text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed break-words">
                    {renderHighlightedSegments(documentText, activeExcerpts)}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    URL Validation Outcome
                  </p>
                  <div className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-3.5 font-mono text-xs text-zinc-700 dark:text-zinc-300 break-all">
                    {scanResult.safeUrl
                      ? `Allowed safe URL: ${scanResult.safeUrl}`
                      : 'No safe external URL (blocked or omitted).'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Raw Untrusted Input
                  </p>
                  <div className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-3.5 font-mono text-xs text-zinc-600 dark:text-zinc-400 break-words">
                    {documentText}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Sanitized Plain-Text Excerpt
                  </p>
                  <div className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] p-3.5 font-mono text-xs text-emerald-700 dark:text-emerald-300 break-words">
                    {scanResult.sanitizedText || 'Empty after sanitization.'}
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-zinc-500 dark:text-zinc-400 pt-3 border-t border-zinc-200/80 dark:border-[#27272A]">
              Security Boundary Note: {scanResult.limitationNote}
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Session Quarantine &amp; Alert Log ({sessionAlerts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {sessionAlerts.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No security alerts recorded in the current session yet.
            </p>
          ) : (
            <div className="divide-y divide-zinc-200/80 dark:divide-[#27272A] text-xs">
              {sessionAlerts.map((a, idx) => (
                <div
                  key={`${a.id}-${idx}`}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {a.patternMatched}
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-400"> · {a.category}</span>
                  </div>
                  <SeverityLabel severity={a.severity} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
