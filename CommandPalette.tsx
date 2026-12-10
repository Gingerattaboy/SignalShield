import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowRight,
  FileText,
  LayoutDashboard,
  Moon,
  Search,
  SearchCheck,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import { filterCommandItems, type CommandItem } from '../lib/dashboardMetrics';
import { DEMO_PRESETS } from '../shared/demoData';
import type { NavSection, ResearchMode } from '../shared/types';
import { cn } from '../lib/utils';
import { Dialog } from './ui/dialog';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  theme: 'dark' | 'light';
  researchMode: ResearchMode;
  onNavigate: (section: NavSection) => void;
  onQuickLaunchDemo: (presetId: string) => void;
  onToggleTheme: () => void;
  onToggleResearchMode: () => void;
}

export function CommandPalette({
  open,
  onClose,
  theme,
  researchMode,
  onNavigate,
  onQuickLaunchDemo,
  onToggleTheme,
  onToggleResearchMode,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: 'nav-overview',
        group: 'Navigation',
        label: 'Go to Overview Dashboard',
        hint: 'Bento metrics & coverage',
        keywords: 'home dashboard bento overview',
      },
      {
        id: 'nav-research-desk',
        group: 'Navigation',
        label: 'Open Research Desk',
        hint: 'Live claim verification & calculator',
        keywords: 'research desk query gemini verify',
      },
      {
        id: 'nav-evidence-vault',
        group: 'Navigation',
        label: 'Open Evidence Vault',
        hint: 'Deduplicated filings & sources',
        keywords: 'vault sources citations filings',
      },
      {
        id: 'nav-security-lab',
        group: 'Navigation',
        label: 'Open Security Lab',
        hint: 'Prompt injection & URL quarantine',
        keywords: 'security lab injection quarantine',
      },
      {
        id: 'nav-research-reports',
        group: 'Navigation',
        label: 'Open Research Reports',
        hint: 'Export Markdown or JSON audit',
        keywords: 'reports export markdown json',
      },
      {
        id: 'nav-system-health',
        group: 'Navigation',
        label: 'Open System Health & Tests',
        hint: 'Run server verification suite',
        keywords: 'tests health verification suite',
      },
      ...DEMO_PRESETS.map((preset) => ({
        id: `demo:${preset.id}`,
        group: 'Demo Cases' as const,
        label: preset.label,
        hint: preset.symbol,
        keywords: `${preset.companyName} ${preset.symbol} ${preset.claimQuery}`,
      })),
      {
        id: 'action-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        hint: 'Appearance',
        keywords: 'theme dark light mode appearance',
      },
      {
        id: 'action-mode',
        group: 'Actions',
        label:
          researchMode === 'live'
            ? 'Switch Research Mode to Fictional Demo'
            : 'Switch Research Mode to Live Grounded',
        hint: 'Pipeline mode',
        keywords: 'mode live demo toggle',
      },
    ],
    [theme, researchMode]
  );

  const filtered = useMemo(() => filterCommandItems(items, query), [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = (item: CommandItem) => {
    if (item.id.startsWith('nav-')) {
      const section = item.id.replace('nav-', '') as NavSection;
      onNavigate(section);
    } else if (item.id.startsWith('demo:')) {
      onQuickLaunchDemo(item.id.replace('demo:', ''));
    } else if (item.id === 'action-theme') {
      onToggleTheme();
    } else if (item.id === 'action-mode') {
      onToggleResearchMode();
    }
    onClose();
  };

  const renderIcon = (id: string) => {
    if (id === 'nav-overview') return <LayoutDashboard className="w-4 h-4" />;
    if (id === 'nav-research-desk') return <SearchCheck className="w-4 h-4" />;
    if (id === 'nav-evidence-vault') return <Archive className="w-4 h-4" />;
    if (id === 'nav-security-lab') return <ShieldAlert className="w-4 h-4" />;
    if (id === 'nav-research-reports') return <FileText className="w-4 h-4" />;
    if (id === 'nav-system-health') return <Activity className="w-4 h-4" />;
    if (id.startsWith('demo:')) return <Sparkles className="w-4 h-4 text-amber-400" />;
    if (id === 'action-theme') {
      return theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />;
    }
    return <ArrowRight className="w-4 h-4" />;
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      ariaLabel="Global command palette"
      maxWidthClass="max-w-lg"
      hideCloseButton
    >
      <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-[#27272A]">
        <Search className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) =>
                filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
              );
            } else if (e.key === 'Enter' && filtered[activeIndex]) {
              e.preventDefault();
              executeItem(filtered[activeIndex]);
            }
          }}
          placeholder="Type a command, workspace, or demo company..."
          aria-label="Search commands"
          className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
        />
        <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-zinc-200 dark:border-[#27272A] text-zinc-500">
          ESC
        </kbd>
      </div>

      <div className="max-h-80 overflow-y-auto p-2 space-y-1">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No matching commands or companies found.
          </p>
        ) : (
          filtered.map((item, idx) => {
            const isSelected = idx === activeIndex;
            const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
            return (
              <div key={item.id}>
                {item.group !== prevGroup && (
                  <p className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    {item.group}
                  </p>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeItem(item)}
                  className={cn(
                    'w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#18181B]'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="text-zinc-400 dark:text-zinc-500 shrink-0">
                      {renderIcon(item.id)}
                    </span>
                    <span className="font-medium truncate">{item.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 shrink-0">
                    {item.hint}
                  </span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </Dialog>
  );
}
