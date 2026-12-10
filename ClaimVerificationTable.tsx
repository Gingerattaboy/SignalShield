import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronRight, ExternalLink, Search } from 'lucide-react';
import { filterClaimsByStatusAndQuery } from '../lib/dashboardMetrics';
import type { ClaimStatus, EvidenceSource, ExtractedClaim } from '../shared/types';
import { ClaimStatusLabel, SourceTierLabel } from './StatusLabel';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs } from './ui/tabs';

interface ClaimVerificationTableProps {
  claims: ExtractedClaim[];
  sources: EvidenceSource[];
  selectedSourceId: string | null;
  onSelectSource: (sourceId: string) => void;
}

export function ClaimVerificationTable({
  claims,
  sources,
  selectedSourceId,
  onSelectSource,
}: ClaimVerificationTableProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | ClaimStatus>('All');
  const [searchText, setSearchText] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const firstContradicted = claims.find((c) => c.status === 'Contradicted')?.id;
    return firstContradicted ? new Set([firstContradicted]) : new Set();
  });

  const sourceMap = useMemo(
    () => new Map(sources.map((s) => [s.id, s])),
    [sources]
  );

  const filteredClaims = useMemo(
    () => filterClaimsByStatusAndQuery(claims, statusFilter, searchText),
    [claims, statusFilter, searchText]
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (claims.length === 0) {
    return (
      <Card>
        <CardContent className="text-sm text-zinc-500 dark:text-zinc-400">
          No extracted claims available yet. Submit a query in the Research Desk to begin verification.
        </CardContent>
      </Card>
    );
  }

  const filterOptions: Array<{
    value: 'All' | ClaimStatus;
    label: string;
    count: number;
  }> = [
    { value: 'All', label: 'All', count: claims.length },
    {
      value: 'Supported',
      label: 'Supported',
      count: claims.filter((c) => c.status === 'Supported').length,
    },
    {
      value: 'Contradicted',
      label: 'Contradicted',
      count: claims.filter((c) => c.status === 'Contradicted').length,
    },
    {
      value: 'Unverified',
      label: 'Unverified',
      count: claims.filter((c) => c.status === 'Unverified').length,
    },
  ];

  return (
    <Card aria-label="Claim verification matrix">
      <CardHeader className="flex-col items-stretch gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Claim Verification Matrix</CardTitle>
            <CardDescription>
              Expand any claim card for contradiction analysis or click a citation to open the side inspector
            </CardDescription>
          </div>
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {filteredClaims.length} of {claims.length} claims
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Tabs
            options={filterOptions}
            value={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter claims by verification status"
          />

          <div className="relative w-full sm:w-60">
            <label htmlFor="claim-table-search" className="sr-only">
              Filter claims by keyword
            </label>
            <Search
              className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="claim-table-search"
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter findings..."
              className="w-full h-9 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] pl-8 pr-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {filteredClaims.length === 0 ? (
          <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No claims match the selected status or search filter.
          </p>
        ) : (
          filteredClaims.map((claim) => {
            const isExpanded = expandedIds.has(claim.id);
            return (
              <div
                key={claim.id}
                className="rounded-xl border border-zinc-200/80 dark:border-[#27272A] bg-zinc-50/70 dark:bg-[#09090B] overflow-hidden transition-colors"
              >
                <div className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <ClaimStatusLabel status={claim.status} />
                      <span className="text-zinc-300 dark:text-zinc-700">·</span>
                      <SourceTierLabel tier={claim.primaryEvidenceType} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {claim.sourceIds.length === 0 ? (
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          No verified citation
                        </span>
                      ) : (
                        claim.sourceIds.map((srcId) => {
                          const src = sourceMap.get(srcId);
                          const isSelected = selectedSourceId === srcId;
                          return (
                            <button
                              key={srcId}
                              type="button"
                              onClick={() => onSelectSource(srcId)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-semibold'
                                  : 'border-zinc-200 dark:border-[#27272A] bg-white dark:bg-[#111113] text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-300'
                              }`}
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate max-w-[150px]">
                                {src ? src.publisher : srcId}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExpand(claim.id)}
                    aria-expanded={isExpanded}
                    className="w-full text-left flex items-start gap-2 group cursor-pointer"
                  >
                    <span className="mt-0.5 text-zinc-400 group-hover:text-emerald-500 shrink-0">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="text-sm font-medium text-zinc-950 dark:text-zinc-100 leading-snug group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                      {claim.statement}
                    </span>
                  </button>

                  <p className="text-xs text-zinc-600 dark:text-zinc-400 pl-6 leading-relaxed">
                    {claim.explanation}
                  </p>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden border-t border-zinc-200/80 dark:border-[#27272A] bg-white dark:bg-[#111113]"
                    >
                      <div className="px-4 py-3.5 pl-10 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-zinc-700 dark:text-zinc-300 mb-0.5">
                            Verification Note
                          </p>
                          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                            {claim.confidenceNote || 'Evaluated against retrieved sources.'}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-amber-700 dark:text-amber-300 mb-0.5">
                            Contradictions / Missing Evidence
                          </p>
                          <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                            {claim.contradictionsOrGaps}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
