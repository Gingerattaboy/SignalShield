import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Download,
  FileJson,
  PanelRightOpen,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { DEMO_PRESETS } from '../shared/demoData';
import { buildMarkdownReport } from '../shared/reportGenerator';
import type {
  FinancialInputs,
  ProgressStep,
  ResearchInvestigation,
  ResearchMode,
} from '../shared/types';
import { ClaimVerificationTable } from './ClaimVerificationTable';
import { FinancialCalculatorPanel } from './FinancialCalculatorPanel';
import { ProgressTimeline } from './ProgressTimeline';
import { SourceInspector, SourceInspectorBody } from './SourceInspector';
import { AnimatedNumber } from './ui/animated-number';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Drawer } from './ui/drawer';
import { ResearchSkeleton } from './ui/skeleton';
import { Tabs } from './ui/tabs';

interface ResearchDeskViewProps {
  activeInvestigation: ResearchInvestigation | null;
  baselineFinancialInputs?: FinancialInputs;
  mode: ResearchMode;
  liveGeminiConfigured: boolean | null;
  pendingQuickPrompt: string | null;
  onConsumeQuickPrompt: () => void;
  onModeChange: (mode: ResearchMode) => void;
  onInvestigationComplete: (inv: ResearchInvestigation) => void;
  onUpdateFinancialInputs: (invId: string, inputs: FinancialInputs) => void;
  onResetFinancialInputs: (invId: string) => void;
}

const DEFAULT_STEPS: ProgressStep[] = [
  { id: 'validate', label: 'Input & Threat Validation', status: 'pending', detail: 'Awaiting submission.' },
  { id: 'retrieve', label: 'Grounded Retrieval', status: 'pending', detail: 'Will query Gemini Search grounding or demo dataset.' },
  { id: 'claims', label: 'Claim Extraction & Matching', status: 'pending', detail: 'Extracts atomic factual claims.' },
  { id: 'calc', label: 'Deterministic Financial Math', status: 'pending', detail: 'Computes growth and valuation ratios in TypeScript.' },
  { id: 'audit', label: 'Citation & Security Audit', status: 'pending', detail: 'Validates URLs and blocks unbacked claims.' },
  { id: 'report', label: 'Report Synthesis', status: 'pending', detail: 'Assembles evidence report.' },
];

const EXAMPLE_QUERIES = [
  {
    company: 'Infosys Limited',
    symbol: 'INFY',
    claim: 'Verify latest annual revenue growth, operating margin, and debt-to-equity profile from official disclosures.',
  },
  {
    company: 'Tata Consultancy Services',
    symbol: 'TCS',
    claim: 'Audit recent FY operating margin and ROE figures against BSE/NSE corporate filings.',
  },
  {
    company: 'HDFC Bank Limited',
    symbol: 'HDFCBANK',
    claim: 'Verify reported net interest margin trend and asset quality commentary from quarterly exchange disclosures.',
  },
];

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ResearchDeskView({
  activeInvestigation,
  baselineFinancialInputs,
  mode,
  liveGeminiConfigured,
  pendingQuickPrompt,
  onConsumeQuickPrompt,
  onModeChange,
  onInvestigationComplete,
  onUpdateFinancialInputs,
  onResetFinancialInputs,
}: ResearchDeskViewProps) {
  const [companyName, setCompanyName] = useState(
    activeInvestigation?.companyName || 'Infosys Limited'
  );
  const [symbol, setSymbol] = useState(activeInvestigation?.symbol || 'INFY');
  const [claimQuery, setClaimQuery] = useState(
    activeInvestigation?.claimQuery ||
      'Verify latest annual revenue growth, operating margin, and debt-to-equity profile from official disclosures.'
  );
  const [selectedDemoPresetId, setSelectedDemoPresetId] = useState<string>(
    DEMO_PRESETS[0].id
  );

  const [isRunning, setIsRunning] = useState(false);
  const [steps, setSteps] = useState<ProgressStep[]>(
    activeInvestigation?.steps ?? DEFAULT_STEPS
  );
  const [announcement, setAnnouncement] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestDemoSwitch, setSuggestDemoSwitch] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(
    activeInvestigation?.sources[0]?.id ?? null
  );
  const [inspectorDrawerOpen, setInspectorDrawerOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (activeInvestigation && !isRunning) {
      setCompanyName(activeInvestigation.companyName);
      setSymbol(activeInvestigation.symbol);
      setClaimQuery(activeInvestigation.claimQuery);
      setSteps(activeInvestigation.steps);
      setSelectedSourceId(activeInvestigation.sources[0]?.id ?? null);
    }
  }, [activeInvestigation?.id]);

  // If user launched a quick query from Overview, pre-fill and trigger investigation
  useEffect(() => {
    if (!pendingQuickPrompt) return;
    setClaimQuery(pendingQuickPrompt);
    const inferredCompany = pendingQuickPrompt.split(/\s+/).slice(0, 3).join(' ');
    setCompanyName(inferredCompany || 'Indian Listed Company');
    setSymbol('');
    onConsumeQuickPrompt();
    executeResearch(mode, undefined, {
      companyName: inferredCompany || 'Indian Listed Company',
      symbol: '',
      claimQuery: pendingQuickPrompt,
    });
  }, [pendingQuickPrompt]);

  const handleLoadDemoPreset = (presetId: string) => {
    const preset = DEMO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedDemoPresetId(preset.id);
    setCompanyName(preset.companyName);
    setSymbol(preset.symbol);
    setClaimQuery(preset.claimQuery);
    onModeChange('demo');
    setErrorMessage(null);
    setSuggestDemoSwitch(false);
  };

  const executeResearch = async (
    requestedMode: ResearchMode,
    demoId?: string,
    overrideFields?: { companyName: string; symbol: string; claimQuery: string }
  ) => {
    setErrorMessage(null);
    setSuggestDemoSwitch(false);
    setIsRunning(true);
    setSteps(
      DEFAULT_STEPS.map((s, idx) =>
        idx === 0 ? { ...s, status: 'active', detail: 'Starting investigation...' } : s
      )
    );
    setAnnouncement('Starting financial evidence investigation.');

    const controller = new AbortController();
    abortRef.current = controller;

    const payloadCompany = overrideFields?.companyName ?? companyName;
    const payloadSymbol = overrideFields?.symbol ?? symbol;
    const payloadClaim = overrideFields?.claimQuery ?? claimQuery;

    try {
      const response = await fetch('/api/research/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: payloadCompany,
          symbol: payloadSymbol,
          claimQuery: payloadClaim,
          mode: requestedMode,
          demoCaseId: requestedMode === 'demo' ? demoId || selectedDemoPresetId : undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Request failed with status ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response body unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          const eventLine = lines.find((l) => l.startsWith('event: '));
          const dataLine = lines.find((l) => l.startsWith('data: '));
          if (!eventLine || !dataLine) continue;

          const eventName = eventLine.slice(7).trim();
          const payload = JSON.parse(dataLine.slice(6));

          if (eventName === 'progress') {
            setSteps(payload.steps);
            const active = (payload.steps as ProgressStep[]).find(
              (s) => s.id === payload.activeStepId
            );
            if (active) {
              setAnnouncement(`${active.label}: ${active.detail}`);
            }
          } else if (eventName === 'result') {
            const inv = payload as ResearchInvestigation;
            setSteps(inv.steps);
            onInvestigationComplete(inv);
            setSelectedSourceId(inv.sources[0]?.id ?? null);
            setAnnouncement(
              `Investigation complete for ${inv.companyName}. Evidence coverage ${inv.evidenceCoveragePct} percent.`
            );
            toast.success(`Investigation ready for ${inv.companyName}`);
          } else if (eventName === 'cancelled') {
            setAnnouncement('Research investigation cancelled.');
            toast.info('Research investigation cancelled');
            setSteps((prev) =>
              prev.map((s) =>
                s.status === 'active' || s.status === 'pending'
                  ? { ...s, status: 'cancelled', detail: 'Cancelled by user.' }
                  : s
              )
            );
          } else if (eventName === 'error') {
            setErrorMessage(payload.message || 'Research failed.');
            setSuggestDemoSwitch(Boolean(payload.suggestDemoMode));
            setAnnouncement(`Research error: ${payload.message}`);
            toast.error(payload.message || 'Research failed');
            setSteps((prev) =>
              prev.map((s) =>
                s.status === 'active'
                  ? { ...s, status: 'error', detail: payload.message }
                  : s
              )
            );
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setAnnouncement('Research investigation cancelled.');
        toast.info('Research investigation cancelled');
        setSteps((prev) =>
          prev.map((s) =>
            s.status === 'active' || s.status === 'pending'
              ? { ...s, status: 'cancelled', detail: 'Cancelled by user.' }
              : s
          )
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Network error during investigation.';
        setErrorMessage(msg);
        setAnnouncement(`Research error: ${msg}`);
        toast.error(msg);
      }
    } finally {
      setIsRunning(false);
      abortRef.current = null;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    executeResearch(mode);
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleSelectCitation = (sourceId: string) => {
    setSelectedSourceId(sourceId);
    setInspectorDrawerOpen(true);
  };

  const selectedSource =
    activeInvestigation?.sources.find((s) => s.id === selectedSourceId) ??
    activeInvestigation?.sources[0] ??
    null;

  const contradictedClaims =
    activeInvestigation?.claims.filter((c) => c.status === 'Contradicted') ?? [];

  const handleDownloadMarkdown = () => {
    if (!activeInvestigation) return;
    const slug = (activeInvestigation.symbol || activeInvestigation.companyName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    triggerDownload(
      `signalshield-${slug}-report.md`,
      buildMarkdownReport(activeInvestigation),
      'text/markdown;charset=utf-8'
    );
    toast.success('Markdown report downloaded');
  };

  const handleDownloadJson = () => {
    if (!activeInvestigation) return;
    const slug = (activeInvestigation.symbol || activeInvestigation.companyName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    triggerDownload(
      `signalshield-${slug}-report.json`,
      JSON.stringify(activeInvestigation, null, 2),
      'application/json;charset=utf-8'
    );
    toast.success('JSON audit export downloaded');
  };

  return (
    <div className="space-y-6">
      {/* Centerpiece Research Inquiry Workspace */}
      <Card aria-label="Research inquiry desk">
        <CardHeader>
          <div>
            <CardTitle>Autonomous Research Desk</CardTitle>
            <CardDescription>
              Cross-check company metrics, headlines, or social forwards against grounded sources or offline fictional filings
            </CardDescription>
          </div>

          <Tabs
            options={[
              { value: 'live' as const, label: 'Live Grounded' },
              { value: 'demo' as const, label: 'Demo Mode (Fictional)' },
            ]}
            value={mode}
            onChange={onModeChange}
            ariaLabel="Research execution mode"
          />
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Example Queries + Fictional Demo Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mr-1">
              {mode === 'demo' ? 'Fictional Demo Presets:' : 'Example Queries:'}
            </span>

            {mode === 'demo'
              ? DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleLoadDemoPreset(preset.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      selectedDemoPresetId === preset.id
                        ? 'border-amber-500/45 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        : 'border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))
              : EXAMPLE_QUERIES.map((ex) => (
                  <button
                    key={ex.symbol}
                    type="button"
                    onClick={() => {
                      setCompanyName(ex.company);
                      setSymbol(ex.symbol);
                      setClaimQuery(ex.claim);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                  >
                    {ex.symbol} · {ex.company.split(' ')[0]}
                  </button>
                ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label
                  htmlFor="research-company"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Company Name
                </label>
                <input
                  id="research-company"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Tata Consultancy Services Ltd"
                  className="w-full h-10 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3.5 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label
                  htmlFor="research-symbol"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  NSE / BSE Symbol (Optional)
                </label>
                <input
                  id="research-symbol"
                  type="text"
                  maxLength={24}
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  placeholder="e.g. TCS"
                  className="w-full h-10 rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3.5 font-mono text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="research-claim"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Natural-Language Research Question, Headline, or Social Forward
              </label>
              <textarea
                id="research-claim"
                rows={3}
                required
                minLength={5}
                maxLength={1500}
                value={claimQuery}
                onChange={(e) => setClaimQuery(e.target.value)}
                placeholder="Paste a headline, WhatsApp forward, or specific financial ratio claim to investigate..."
                className="w-full rounded-xl border border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {mode === 'live' && liveGeminiConfigured === false && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
                  <span>
                    Live Gemini API key is not set in server secrets. Switch to Demo Mode for offline fictional verification.
                  </span>
                </div>
                <Button variant="amber" size="sm" onClick={() => onModeChange('demo')}>
                  Switch to Demo Mode
                </Button>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-3.5 text-xs text-rose-700 dark:text-rose-200 flex flex-wrap items-center justify-between gap-3"
              >
                <span>{errorMessage}</span>
                {suggestDemoSwitch && (
                  <Button
                    variant="amber"
                    size="sm"
                    onClick={() => {
                      onModeChange('demo');
                      executeResearch('demo', selectedDemoPresetId);
                    }}
                  >
                    Run Fictional Demo Instead
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {mode === 'demo'
                  ? 'Demo Mode uses clearly labelled fictional filings—never presented as live market data.'
                  : 'Live Mode queries server-side Search grounding and enforces citation verification.'}
              </p>
              <Button type="submit" disabled={isRunning} size="lg">
                {mode === 'live' ? (
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isRunning
                    ? 'Investigating...'
                    : mode === 'demo'
                      ? 'Run Demo Investigation'
                      : 'Run Live Investigation'}
                </span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Real Backend SSE Progress Timeline */}
      <ProgressTimeline
        steps={steps}
        isRunning={isRunning}
        onCancel={handleCancel}
        announcement={announcement}
      />

      {/* Skeleton loading state while executing */}
      {isRunning && <ResearchSkeleton />}

      {/* Investigation Findings */}
      {!isRunning && activeInvestigation && (
        <>
          <Card>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral" className="font-mono">
                      {activeInvestigation.symbol || 'NO-TICKER'}
                    </Badge>
                    <Badge
                      variant={activeInvestigation.mode === 'demo' ? 'amber' : 'emerald'}
                    >
                      {activeInvestigation.mode === 'demo'
                        ? 'DEMO MODE (FICTIONAL DATA)'
                        : 'LIVE GROUNDED RESEARCH'}
                    </Badge>
                    {activeInvestigation.cached && <Badge variant="neutral">Cached</Badge>}
                  </div>
                  <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    {activeInvestigation.companyName}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right mr-1">
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Evidence Coverage
                    </p>
                    <p className="text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                      <AnimatedNumber
                        value={activeInvestigation.evidenceCoveragePct}
                        suffix="%"
                      />
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleDownloadMarkdown}>
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Markdown</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadJson}>
                    <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>JSON</span>
                  </Button>
                </div>
              </div>

              <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                {activeInvestigation.executiveSummary}
              </p>

              {/* Contradiction & Security Findings Alerts */}
              {(contradictedClaims.length > 0 ||
                activeInvestigation.securityAlerts.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {contradictedClaims.length > 0 && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/8 p-3.5 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {contradictedClaims.length} Contradicted Claim(s) Detected
                        </span>
                      </div>
                      <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {contradictedClaims[0].contradictionsOrGaps}
                      </p>
                    </div>
                  )}

                  {activeInvestigation.securityAlerts.length > 0 && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3.5 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {activeInvestigation.securityAlerts.length} Security / Hype Flag(s)
                        </span>
                      </div>
                      <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {activeInvestigation.securityAlerts[0].actionTaken}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-3 border-t border-zinc-200/80 dark:border-[#27272A]">
                {activeInvestigation.nonAdvisoryDisclaimer}
              </p>
            </CardContent>
          </Card>

          {/* Claims Matrix + Docked Side Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
            <div className="xl:col-span-2">
              <ClaimVerificationTable
                claims={activeInvestigation.claims}
                sources={activeInvestigation.sources}
                selectedSourceId={selectedSource?.id ?? null}
                onSelectSource={handleSelectCitation}
              />
            </div>

            <div className="space-y-3">
              <SourceInspector
                source={selectedSource}
                totalSources={activeInvestigation.sources.length}
                allSources={activeInvestigation.sources}
                onSelectSource={setSelectedSourceId}
                onOpenDrawer={() => setInspectorDrawerOpen(true)}
              />
              {selectedSource && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() => setInspectorDrawerOpen(true)}
                >
                  <PanelRightOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Slide-Over Evidence Inspector</span>
                </Button>
              )}
            </div>
          </div>

          {/* Deterministic Financial Calculator */}
          <FinancialCalculatorPanel
            inputs={activeInvestigation.financialInputs}
            baselineInputs={baselineFinancialInputs}
            periodLabel={activeInvestigation.financialMetrics.periodLabel}
            onChangeInputs={(nextInputs) =>
              onUpdateFinancialInputs(activeInvestigation.id, nextInputs)
            }
            onResetInputs={() => onResetFinancialInputs(activeInvestigation.id)}
          />
        </>
      )}

      {/* Slide-Over Evidence Inspector Drawer */}
      <Drawer
        open={inspectorDrawerOpen}
        onClose={() => setInspectorDrawerOpen(false)}
        title="Evidence Source Inspector"
        subtitle={
          selectedSource
            ? `${selectedSource.publisher} · ${selectedSource.publishedDate}`
            : undefined
        }
      >
        <SourceInspectorBody
          source={selectedSource}
          allSources={activeInvestigation?.sources ?? []}
          onSelectSource={setSelectedSourceId}
        />
      </Drawer>
    </div>
  );
}
