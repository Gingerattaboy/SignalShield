import { Bell, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { NavSection, ResearchMode } from '../shared/types';
import { cn } from '../lib/utils';
import { SignalShieldLogo } from './SignalShieldLogo';

interface TopNavProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  researchMode: ResearchMode;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  alertCount: number;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'research-desk', label: 'Research Desk' },
  { id: 'evidence-vault', label: 'Evidence Vault' },
  { id: 'security-lab', label: 'Security Lab' },
  { id: 'research-reports', label: 'Reports' },
  { id: 'system-health', label: 'Health' },
];

export function TopNav({
  activeSection,
  onNavigate,
  researchMode,
  theme,
  onToggleTheme,
  onOpenCommandPalette,
  alertCount,
  mobileOpen,
  onToggleMobile,
  onCloseMobile,
}: TopNavProps) {
  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <header className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 shrink-0 z-30">
      <div className="h-16 rounded-full border border-zinc-200/90 dark:border-[#242428] bg-white/90 dark:bg-[#121215]/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-3 shadow-sm dark:shadow-black/40">
        {/* Left: Brand Logo + Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full focus-visible:outline-none cursor-pointer shrink-0"
        >
          <SignalShieldLogo size={28} />
          <span className="font-semibold text-sm sm:text-base tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
            SignalShield{' '}
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              AI
            </span>
          </span>
        </button>

        {/* Center: Floating Pill Navigation Tabs (Desktop) */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-1.5 min-w-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative px-4 py-2 rounded-full text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer border',
                  isActive
                    ? 'text-zinc-950 border-transparent font-semibold'
                    : 'text-zinc-600 border-zinc-200 bg-zinc-100/70 hover:text-zinc-950 hover:bg-zinc-200/70 dark:text-zinc-400 dark:border-[#26262A] dark:bg-[#19191D] dark:hover:text-zinc-100 dark:hover:border-zinc-700'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="top-pill-active"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-full bg-zinc-950 dark:bg-white shadow-xs"
                  />
                )}
                <span
                  className={cn(
                    'relative z-10',
                    isActive ? 'text-white dark:text-zinc-950' : ''
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right: Circular Icon Controls matching reference header */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200 dark:border-[#26262A] bg-zinc-50 dark:bg-[#19191D] text-[11px] font-medium text-zinc-600 dark:text-zinc-400 whitespace-nowrap"
            title="Current execution mode"
          >
            <span
              aria-hidden="true"
              className={cn(
                'w-1.5 h-1.5 rounded-full',
                researchMode === 'demo' ? 'bg-amber-400' : 'bg-emerald-500'
              )}
            />
            <span>{researchMode === 'demo' ? 'Demo' : 'Live'}</span>
          </span>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette (Ctrl+K)"
            title="Search & commands (Ctrl+K)"
            className="w-9 h-9 rounded-full border border-zinc-200 dark:border-[#26262A] bg-zinc-50 dark:bg-[#19191D] flex items-center justify-center text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleSelect('security-lab')}
            aria-label={`Security Lab alerts (${alertCount})`}
            title="Security Lab alerts"
            className="relative w-9 h-9 rounded-full border border-zinc-200 dark:border-[#26262A] bg-zinc-50 dark:bg-[#19191D] flex items-center justify-center text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {alertCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-[#19191D]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-9 h-9 rounded-full border border-zinc-200 dark:border-[#26262A] bg-zinc-50 dark:bg-[#19191D] flex items-center justify-center text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMobile}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-9 h-9 rounded-full border border-zinc-200 dark:border-[#26262A] bg-zinc-50 dark:bg-[#19191D] flex items-center justify-center text-zinc-700 dark:text-zinc-200 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation Pill List */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden mt-2 rounded-2xl border border-zinc-200 dark:border-[#26262A] bg-white dark:bg-[#121215] p-2 grid grid-cols-2 gap-1.5 shadow-xl"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer',
                  isActive
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#19191D]'
                )}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
