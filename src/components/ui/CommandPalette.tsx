import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bot,
  Command,
  CornerDownLeft,
  LayoutDashboard,
  Link2,
  Mic,
  Moon,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Sun,
} from 'lucide-react';
import type { PageId, RoleplayScenario, ScoredCall, ThemeMode } from '../../types/letsdojo';

export interface CommandAction {
  id: string;
  label: string;
  subtitle: string;
  group: 'Navigation' | 'Quick Launch' | 'Scored Calls' | 'Workspace';
  icon: typeof LayoutDashboard;
  shortcut?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
  onLaunchRoleplay: (scenarioId: string) => void;
  onInspectCall: (callId: string) => void;
  onOpenElgSandbox: () => void;
  onToggleTheme: () => void;
  onResetDemo: () => void;
  theme: ThemeMode;
  scenarios: RoleplayScenario[];
  calls: ScoredCall[];
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onLaunchRoleplay,
  onInspectCall,
  onOpenElgSandbox,
  onToggleTheme,
  onResetDemo,
  theme,
  scenarios,
  calls,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo<CommandAction[]>(() => {
    const navActions: CommandAction[] = [
      {
        id: 'nav-overview',
        label: 'Command Center',
        subtitle: 'Executive readiness index, trajectory & 4-pillar overview',
        group: 'Navigation',
        icon: LayoutDashboard,
        shortcut: '1',
        run: () => onNavigate('overview'),
      },
      {
        id: 'nav-roleplay',
        label: 'AI Roleplay Studio',
        subtitle: 'Pillar 1 — Pre-call simulation vs. AI buyers',
        group: 'Navigation',
        icon: Mic,
        shortcut: '2',
        run: () => onNavigate('roleplay'),
      },
      {
        id: 'nav-scoring',
        label: '100% Call Scoring & ELG Sandbox',
        subtitle: 'Pillar 2 — Automated playbooks, waveform & Free Call-Scoring Link',
        group: 'Navigation',
        icon: Activity,
        shortcut: '3',
        run: () => onNavigate('scoring'),
      },
      {
        id: 'nav-copilot',
        label: 'Live Call Copilot HUD',
        subtitle: 'Pillar 3 — Real-time objection cues & sentiment tracker',
        group: 'Navigation',
        icon: ShieldCheck,
        shortcut: '4',
        run: () => onNavigate('copilot'),
      },
      {
        id: 'nav-voice-qa',
        label: 'AI Voice Agent QA',
        subtitle: 'Pillar 4 — Human vs. AI parity leaderboard & hallucination guardrails',
        group: 'Navigation',
        icon: Bot,
        shortcut: '5',
        run: () => onNavigate('voice-qa'),
      },
      {
        id: 'nav-rubrics',
        label: 'Rubrics & Playbooks',
        subtitle: 'Customize live scoring weights & talk-to-listen band',
        group: 'Navigation',
        icon: Sliders,
        shortcut: '6',
        run: () => onNavigate('rubrics'),
      },
    ];

    const quickLaunch: CommandAction[] = [
      {
        id: 'launch-elg',
        label: 'Open Free Call-Scoring Link (ELG Sandbox)',
        subtitle: 'Paste or load a call transcript and grade it live in 1.2s',
        group: 'Quick Launch',
        icon: Link2,
        run: onOpenElgSandbox,
      },
      ...scenarios.map((s) => ({
        id: `rp-${s.id}`,
        label: `Drill: ${s.title}`,
        subtitle: `${s.category} · ${s.buyerName} (${s.dealSize})`,
        group: 'Quick Launch' as const,
        icon: Mic,
        run: () => onLaunchRoleplay(s.id),
      })),
    ];

    const callItems: CommandAction[] = calls.slice(0, 5).map((c) => ({
      id: `call-${c.id}`,
      label: `Inspect Call: ${c.title}`,
      subtitle: `${c.repName} · ${c.outcome} · ${c.durationLabel}`,
      group: 'Scored Calls',
      icon: Activity,
      run: () => onInspectCall(c.id),
    }));

    const workspaceActions: CommandAction[] = [
      {
        id: 'ws-theme',
        label: `Switch to ${theme === 'dark' ? 'Gallery Light' : 'Obsidian Dark'} Mode`,
        subtitle: 'Toggle display theme across the entire platform',
        group: 'Workspace',
        icon: theme === 'dark' ? Sun : Moon,
        run: onToggleTheme,
      },
      {
        id: 'ws-reset',
        label: 'Reset Demo State',
        subtitle: 'Restore default rubrics, roleplay history, and guardrail alerts',
        group: 'Workspace',
        icon: RotateCcw,
        run: onResetDemo,
      },
    ];

    return [...navActions, ...quickLaunch, ...callItems, ...workspaceActions];
  }, [
    calls,
    onInspectCall,
    onLaunchRoleplay,
    onNavigate,
    onOpenElgSandbox,
    onResetDemo,
    onToggleTheme,
    scenarios,
    theme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtered, onClose, open, selectedIndex]);

  const grouped = useMemo(() => {
    const groups: Array<{ name: CommandAction['group']; items: Array<CommandAction & { flatIdx: number }> }> = [];
    const order: CommandAction['group'][] = [
      'Navigation',
      'Quick Launch',
      'Scored Calls',
      'Workspace',
    ];
    order.forEach((groupName) => {
      const items = filtered
        .map((item, flatIdx) => ({ ...item, flatIdx }))
        .filter((item) => item.group === groupName);
      if (items.length > 0) groups.push({ name: groupName, items });
    });
    return groups;
  }, [filtered]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[11vh] backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/12 bg-white dark:bg-[#111116] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-zinc-200 dark:border-white/[0.08] px-4 py-3">
              <Search className="h-4 w-4 text-zinc-400 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to pillar, launch CFO roleplay, inspect call, or toggle theme..."
                className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
              />
              <kbd className="rounded border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                ESC
              </kbd>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2">
              {grouped.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500">
                  No matching commands for “{query}”
                </div>
              ) : (
                grouped.map((grp) => (
                  <div key={grp.name} className="mb-2 last:mb-0">
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                      {grp.name}
                    </div>
                    {grp.items.map((item) => {
                      const Icon = item.icon;
                      const active = item.flatIdx === selectedIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(item.flatIdx)}
                          onClick={() => {
                            item.run();
                            onClose();
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors ${
                            active
                              ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300'
                              : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                active
                                  ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-500 dark:text-indigo-400'
                                  : 'border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] text-zinc-500'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                {item.label}
                              </div>
                              <div className="truncate text-[11px] text-zinc-500">
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          {item.shortcut ? (
                            <kbd className="ml-2 rounded border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                              {item.shortcut}
                            </kbd>
                          ) : active ? (
                            <CornerDownLeft className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-zinc-200 dark:border-white/[0.08] bg-zinc-50/70 dark:bg-white/[0.02] px-4 py-2 text-[11px] text-zinc-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Command className="h-3 w-3" />K to toggle
                </span>
                <span>↑↓ navigate</span>
                <span>↵ run</span>
              </div>
              <span className="font-mono text-[10px] text-indigo-500 dark:text-indigo-400">
                Letsdojo Command OS
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
