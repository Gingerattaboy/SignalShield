import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { TIER_ORDER } from '../lib/dashboardMetrics';
import { deduplicateSources } from '../shared/citationValidator';
import type { EvidenceSource, ResearchInvestigation, SourceTier } from '../shared/types';
import { SourceInspector, SourceInspectorBody } from './SourceInspector';
import { SourceTierLabel } from './StatusLabel';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Drawer } from './ui/drawer';
import { Tabs } from './ui/tabs';

interface EvidenceVaultViewProps {
  investigations: ResearchInvestigation[];
}

type SortOption = 'tier' | 'newest' | 'publisher';

export function EvidenceVaultView({ investigations }: EvidenceVaultViewProps) {
  const [tierFilter, setTierFilter] = useState<'All' | SourceTier>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('tier');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const allSources = useMemo(() => {
    const raw: EvidenceSource[] = investigations.flatMap((inv) => inv.sources);
    return deduplicateSources(raw);
  }, [investigations]);

  const filteredSources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allSources.filter((src) => {
      const tierOk = tierFilter === 'All' || src.tier === tierFilter;
      const queryOk =
        !q ||
        src.title.toLowerCase().includes(q) ||
        src.publisher.toLowerCase().includes(q) ||
        src.relevantEvidence.toLowerCase().includes(q);
      return tierOk && queryOk;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'tier') {
        const diff = TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
        if (diff !== 0) return diff;
      }
      if (sortBy === 'newest') {
        return b.publishedDate.localeCompare(a.publishedDate);
      }
      return a.publisher.localeCompare(b.publisher);
    });
  }, [allSources, tierFilter, searchQuery, sortBy]);

  const [selectedId, setSelectedId] = useState<string | null>(
    allSources[0]?.id ?? null
  );

  const selectedSource =
    filteredSources.find((s) => s.id === selectedId) ?? filteredSources[0] ?? null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-col items-stretch gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle>Evidence Vault</CardTitle>
              <CardDescription>
                Deduplicated source registry separating primary filings, secondary press, and unverified social forwards
              </CardDescription>
            </div>
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {filteredSources.length} of {allSources.length} deduplicated sources
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <Tabs
              options={[
                { value: 'All' as const, label: 'All Tiers', count: allSources.length },
                {
                  value: 'Primary Disclosure' as const,
                  label: 'Primary',
                  count: allSources.filter((s) => s.tier === 'Primary Disclosure').length,
                },
                {
                  value: 'Secondary Reporting' as const,
                  label: 'Secondary',
                  count: allSources.filter((s) => s.tier === 'Secondary Reporting').length,
                },
                {
                  value: 'Unverified Social' as const,
                  label: 'Social',
                  count: allSources.filter((s) => s.tier === 'Unverified Social').length,
                },
              ]}
              value={tierFilter}
              onChange={setTierFilter}
              ariaLabel="Filter sources by evidence tier"
            />

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label htmlFor="vault-sort" className="sr-only">
                  Sort evidence sources
                </label>
                <select
                  id="vault-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                >
                  <option value="tier">Sort: Trust Tier Priority</option>
                  <option value="newest">Sort: Newest Date</option>
                  <option value="publisher">Sort: Publisher A–Z</option>
                </select>
              </div>

              <div className="relative w-full sm:w-64">
                <label htmlFor="vault-search" className="sr-only">
                  Search evidence sources
                </label>
                <Search
                  className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="vault-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search publisher or excerpt..."
                  className="w-full h-9 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] pl-8 pr-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <Card className="xl:col-span-2 overflow-hidden">
          {filteredSources.length === 0 ? (
            <CardContent className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No sources match the active filter criteria.
            </CardContent>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#18181B] text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    <th scope="col" className="py-3 px-4">
                      Source &amp; Publisher
                    </th>
                    <th scope="col" className="py-3 px-4 w-44">
                      Classification
                    </th>
                    <th scope="col" className="py-3 px-4 w-32">
                      Date
                    </th>
                    <th scope="col" className="py-3 px-4 w-24">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80 dark:divide-[#27272A] text-xs">
                  {filteredSources.map((src) => {
                    const isSelected = selectedSource?.id === src.id;
                    return (
                      <tr
                        key={src.id}
                        className={`transition-colors ${
                          isSelected
                            ? 'bg-emerald-500/8'
                            : 'hover:bg-zinc-50 dark:hover:bg-[#18181B]/50'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                            {src.title}
                          </p>
                          <p className="text-zinc-500 dark:text-zinc-400 mt-1">
                            {src.publisher}
                            {src.isDemo ? ' · Fictional Demo' : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <SourceTierLabel tier={src.tier} />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                          {src.publishedDate}
                        </td>
                        <td className="py-3.5 px-4">
                          <Button
                            variant={isSelected ? 'secondary' : 'outline'}
                            size="sm"
                            onClick={() => {
                              setSelectedId(src.id);
                              setDrawerOpen(true);
                            }}
                          >
                            Inspect
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div>
          <SourceInspector
            source={selectedSource}
            totalSources={filteredSources.length}
            allSources={filteredSources}
            onSelectSource={setSelectedId}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Evidence Source Inspector"
        subtitle={selectedSource?.publisher}
      >
        <SourceInspectorBody
          source={selectedSource}
          allSources={filteredSources}
          onSelectSource={setSelectedId}
        />
      </Drawer>
    </div>
  );
}
