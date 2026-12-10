import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  PanelRightOpen,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { sanitizeExternalUrl } from '../shared/securityEngine';
import type { EvidenceSource } from '../shared/types';
import { SourceTierLabel } from './StatusLabel';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface SourceInspectorProps {
  source: EvidenceSource | null;
  totalSources: number;
  allSources: EvidenceSource[];
  onSelectSource: (id: string) => void;
  onOpenDrawer?: () => void;
  embedded?: boolean;
}

export function SourceInspectorBody({
  source,
  allSources,
  onSelectSource,
}: {
  source: EvidenceSource | null;
  allSources: EvidenceSource[];
  onSelectSource: (id: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const safeHref = source ? sanitizeExternalUrl(source.url) : null;

  const handleCopyCitation = async () => {
    if (!source) return;
    const text = `${source.title} — ${source.publisher} (${source.publishedDate}) [${source.tier}]${safeHref ? ` ${safeHref}` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Formatted citation copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard unavailable in this browser context');
    }
  };

  return (
    <div className="space-y-4">
      {allSources.length > 0 && (
        <div>
          <label
            htmlFor="source-inspector-select"
            className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5"
          >
            Retrieved Source ({allSources.length})
          </label>
          <select
            id="source-inspector-select"
            value={source?.id || ''}
            onChange={(e) => onSelectSource(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
          >
            {allSources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.publisher} — {s.tier}
              </option>
            ))}
          </select>
        </div>
      )}

      {!source ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400 py-4">
          Select any citation to inspect publisher provenance, excerpt, and limitations.
        </p>
      ) : (
        <dl className="space-y-3.5 text-xs">
          <div>
            <dt className="text-zinc-500 dark:text-zinc-400 mb-0.5">Document Title</dt>
            <dd className="text-zinc-900 dark:text-zinc-100 font-medium leading-snug">
              {source.title}
            </dd>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400 mb-0.5">Publisher</dt>
              <dd className="text-zinc-800 dark:text-zinc-200 font-medium">
                {source.publisher}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400 mb-0.5">Published</dt>
              <dd className="font-mono text-zinc-800 dark:text-zinc-200 tabular-nums">
                {source.publishedDate}
              </dd>
            </div>
          </div>

          <div>
            <dt className="text-zinc-500 dark:text-zinc-400 mb-1">Authority Tier</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <SourceTierLabel tier={source.tier} />
              {source.isDemo && <Badge variant="amber">Fictional Demo Record</Badge>}
            </dd>
          </div>

          <div>
            <dt className="text-zinc-500 dark:text-zinc-400 mb-1">Verified URL</dt>
            <dd>
              {safeHref ? (
                source.isDemo ? (
                  <span className="font-mono text-zinc-500 dark:text-zinc-400 break-all">
                    {safeHref} (offline demo placeholder)
                  </span>
                ) : (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 break-all"
                  >
                    <span>{safeHref}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Blocked unsafe or malformed URL</span>
                </span>
              )}
            </dd>
          </div>

          <div className="pt-2.5 border-t border-zinc-200/80 dark:border-[#27272A]">
            <dt className="text-zinc-500 dark:text-zinc-400 mb-1">
              Relevant Evidence Excerpt
            </dt>
            <dd className="text-zinc-800 dark:text-zinc-200 leading-relaxed bg-zinc-50 dark:bg-[#09090B] rounded-xl p-3 border border-zinc-200/80 dark:border-[#27272A]">
              {source.relevantEvidence || 'No excerpt captured.'}
            </dd>
          </div>

          <div>
            <dt className="text-zinc-500 dark:text-zinc-400 mb-1">Source Limitations</dt>
            <dd className="text-amber-700 dark:text-amber-300/90 leading-relaxed">
              {source.limitations}
            </dd>
          </div>

          <div className="pt-2.5 border-t border-zinc-200/80 dark:border-[#27272A]">
            <Button variant="outline" size="sm" onClick={handleCopyCitation}>
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  <span>Copied Citation</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Formatted Citation</span>
                </>
              )}
            </Button>
          </div>
        </dl>
      )}
    </div>
  );
}

export function SourceInspector({
  source,
  totalSources,
  allSources,
  onSelectSource,
  onOpenDrawer,
  embedded = false,
}: SourceInspectorProps) {
  const currentIdx = source ? allSources.findIndex((s) => s.id === source.id) : -1;

  const handleStep = (delta: number) => {
    if (allSources.length === 0 || currentIdx === -1) return;
    const nextIdx = (currentIdx + delta + allSources.length) % allSources.length;
    onSelectSource(allSources[nextIdx].id);
  };

  if (embedded) {
    return (
      <SourceInspectorBody
        source={source}
        allSources={allSources}
        onSelectSource={onSelectSource}
      />
    );
  }

  return (
    <Card aria-label="Source Inspector">
      <CardHeader>
        <div>
          <CardTitle>Source Inspector</CardTitle>
          <CardDescription>
            Provenance, excerpts &amp; source limitations
          </CardDescription>
        </div>

        <div className="flex items-center gap-1.5">
          {allSources.length > 1 && (
            <>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleStep(-1)}
                aria-label="Previous source"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleStep(1)}
                aria-label="Next source"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </>
          )}
          {onOpenDrawer && source && (
            <Button
              variant="outline"
              size="icon"
              onClick={onOpenDrawer}
              aria-label="Expand source inspector panel"
              title="Open slide-over panel"
            >
              <PanelRightOpen className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          )}
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums ml-1">
            {totalSources}
          </span>
        </div>
      </CardHeader>

      <CardContent>
        <SourceInspectorBody
          source={source}
          allSources={allSources}
          onSelectSource={onSelectSource}
        />
      </CardContent>
    </Card>
  );
}
