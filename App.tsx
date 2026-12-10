import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Toaster, toast } from 'sonner';
import { CommandPalette } from './components/CommandPalette';
import { EvidenceVaultView } from './components/EvidenceVaultView';
import { OverviewView } from './components/OverviewView';
import { ResearchDeskView } from './components/ResearchDeskView';
import { ResearchReportsView } from './components/ResearchReportsView';
import { SecurityLabView } from './components/SecurityLabView';
import { SystemHealthView } from './components/SystemHealthView';
import { TopNav } from './components/TopNav';
import { DEMO_PRESETS } from './shared/demoData';
import { computeFinancialMetrics } from './shared/financialCalculator';
import type {
  FinancialInputs,
  NavSection,
  ResearchInvestigation,
  ResearchMode,
  SecurityAlert,
} from './shared/types';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'research-desk';
    }
    return 'overview';
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('signalshield-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [pendingQuickPrompt, setPendingQuickPrompt] = useState<string | null>(null);

  const [liveGeminiConfigured, setLiveGeminiConfigured] = useState<boolean | null>(
    null
  );
  const [researchMode, setResearchMode] = useState<ResearchMode>('live');

  const [investigations, setInvestigations] = useState<ResearchInvestigation[]>(() =>
    DEMO_PRESETS.map((p) => p.investigation)
  );
  const [baselineInputsById, setBaselineInputsById] = useState<
    Record<string, FinancialInputs>
  >(() =>
    Object.fromEntries(
      DEMO_PRESETS.map((p) => [p.investigation.id, p.investigation.financialInputs])
    )
  );
  const [activeInvestigationId, setActiveInvestigationId] = useState<string>(
    DEMO_PRESETS[0].investigation.id
  );
  const [securityLog, setSecurityLog] = useState<SecurityAlert[]>(
    DEMO_PRESETS[0].investigation.securityAlerts
  );

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('signalshield-theme', theme);
  }, [theme]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setLiveGeminiConfigured(Boolean(data.liveGeminiConfigured));
        if (!data.liveGeminiConfigured) {
          setResearchMode('demo');
        }
      })
      .catch(() => {
        if (active) {
          setLiveGeminiConfigured(false);
          setResearchMode('demo');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const activeInvestigation =
    investigations.find((inv) => inv.id === activeInvestigationId) ??
    investigations[0] ??
    null;

  const handleInvestigationComplete = (inv: ResearchInvestigation) => {
    setInvestigations((prev) => [inv, ...prev.filter((i) => i.id !== inv.id)]);
    setBaselineInputsById((prev) => ({ ...prev, [inv.id]: inv.financialInputs }));
    setActiveInvestigationId(inv.id);
    if (inv.securityAlerts.length > 0) {
      handleAlertsDetected(inv.securityAlerts);
    }
  };

  const handleUpdateFinancialInputs = (invId: string, inputs: FinancialInputs) => {
    setInvestigations((prev) =>
      prev.map((inv) => {
        if (inv.id !== invId) return inv;
        return {
          ...inv,
          financialInputs: inputs,
          financialMetrics: computeFinancialMetrics(
            inputs,
            inv.financialMetrics.periodLabel
          ),
        };
      })
    );
  };

  const handleResetFinancialInputs = (invId: string) => {
    const baseline = baselineInputsById[invId];
    if (!baseline) return;
    handleUpdateFinancialInputs(invId, baseline);
    toast.info('Financial inputs reset to filing baseline');
  };

  const handleAlertsDetected = (alerts: SecurityAlert[]) => {
    setSecurityLog((prev) => {
      const existingKeys = new Set(
        prev.map((a) => `${a.category}:${a.patternMatched}:${a.excerpt}`)
      );
      const fresh = alerts.filter(
        (a) => !existingKeys.has(`${a.category}:${a.patternMatched}:${a.excerpt}`)
      );
      return [...fresh, ...prev].slice(0, 40);
    });
  };

  const handleQuickLaunchDemo = (presetId: string) => {
    const found = DEMO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setResearchMode('demo');
    setActiveInvestigationId(found.investigation.id);
    setActiveSection('research-desk');
    toast.info(`Loaded fictional demo: ${found.symbol}`);
  };

  const handleSubmitPromptToDesk = (queryText: string) => {
    setPendingQuickPrompt(queryText);
    setActiveSection('research-desk');
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleResearchMode = () => {
    setResearchMode((prev) => {
      const next = prev === 'live' ? 'demo' : 'live';
      toast.info(
        next === 'demo'
          ? 'Switched to Fictional Demo Mode'
          : 'Switched to Live Grounded Mode'
      );
      return next;
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col obsidian-backdrop text-zinc-950 dark:text-zinc-50 transition-colors duration-150">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-emerald-500 focus:text-zinc-950 focus:font-semibold"
        >
          Skip to main content
        </a>

        <TopNav
          activeSection={activeSection}
          onNavigate={setActiveSection}
          researchMode={researchMode}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          alertCount={securityLog.length}
          mobileOpen={mobileMenuOpen}
          onToggleMobile={() => setMobileMenuOpen((o) => !o)}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 sm:p-6 lg:px-8 lg:py-6 max-w-[1380px] w-full mx-auto focus:outline-none"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeSection === 'overview' && (
                <OverviewView
                  activeInvestigation={activeInvestigation}
                  investigations={investigations}
                  securityLog={securityLog}
                  theme={theme}
                  onNavigate={setActiveSection}
                  onSelectInvestigation={(inv) => setActiveInvestigationId(inv.id)}
                  onQuickLaunchDemo={handleQuickLaunchDemo}
                  onSubmitPromptToDesk={handleSubmitPromptToDesk}
                />
              )}

              {activeSection === 'research-desk' && (
                <ResearchDeskView
                  activeInvestigation={activeInvestigation}
                  baselineFinancialInputs={
                    activeInvestigation
                      ? baselineInputsById[activeInvestigation.id]
                      : undefined
                  }
                  mode={researchMode}
                  liveGeminiConfigured={liveGeminiConfigured}
                  pendingQuickPrompt={pendingQuickPrompt}
                  onConsumeQuickPrompt={() => setPendingQuickPrompt(null)}
                  onModeChange={setResearchMode}
                  onInvestigationComplete={handleInvestigationComplete}
                  onUpdateFinancialInputs={handleUpdateFinancialInputs}
                  onResetFinancialInputs={handleResetFinancialInputs}
                />
              )}

              {activeSection === 'evidence-vault' && (
                <EvidenceVaultView investigations={investigations} />
              )}

              {activeSection === 'security-lab' && (
                <SecurityLabView
                  sessionAlerts={securityLog}
                  onAlertsDetected={handleAlertsDetected}
                />
              )}

              {activeSection === 'research-reports' && (
                <ResearchReportsView
                  investigations={investigations}
                  activeInvestigation={activeInvestigation}
                  onSelectInvestigation={(inv) => setActiveInvestigationId(inv.id)}
                />
              )}

              {activeSection === 'system-health' && <SystemHealthView />}
            </motion.div>
          </AnimatePresence>
        </main>

        <CommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          theme={theme}
          researchMode={researchMode}
          onNavigate={setActiveSection}
          onQuickLaunchDemo={handleQuickLaunchDemo}
          onToggleTheme={handleToggleTheme}
          onToggleResearchMode={handleToggleResearchMode}
        />

        <Toaster
          theme={theme}
          position="bottom-right"
          richColors
          closeButton
        />
      </div>
    </MotionConfig>
  );
}
