import { Command, Moon, Play, Sun } from 'lucide-react';
import type { ExecutivePersona, PageId, ThemeMode } from '../../types/letsdojo';

interface TopbarProps {
  activePage: PageId;
  theme: ThemeMode;
  onToggleTheme: () => void;
  persona: ExecutivePersona;
  onChangePersona: (p: ExecutivePersona) => void;
  onOpenCommand: () => void;
  onStartDirectorTour: () => void;
}

const PAGE_META: Record<PageId, { title: string; subtitle: string }> = {
  overview: {
    title: 'Command Center',
    subtitle: 'Unified revenue readiness across human reps and AI voice agents',
  },
  roleplay: {
    title: 'AI Roleplay Studio',
    subtitle: 'Pillar 1 · Pre-call voice & objection simulation before touching live pipeline',
  },
  scoring: {
    title: '100% Call Scoring',
    subtitle: 'Pillar 2 · Automated playbook grading, timeline scrubber & ELG sandbox link',
  },
  copilot: {
    title: 'Live Call Copilot',
    subtitle: 'Pillar 3 · Real-time STT transcription, objection cues & sentiment lift',
  },
  'voice-qa': {
    title: 'AI Voice Agent QA',
    subtitle: 'Pillar 4 · Human + AI parity matrix, hallucination alerts & compliance guardrails',
  },
  rubrics: {
    title: 'Rubrics & Playbooks',
    subtitle: 'Live scoring criteria weights synced across Post-Call, Copilot & Voice QA',
  },
};

const PERSONAS: Array<{ id: ExecutivePersona; label: string }> = [
  { id: 'cro', label: 'CRO / VP Sales' },
  { id: 'enablement', label: 'Enablement' },
  { id: 'ae', label: 'Sales Rep' },
];

export function Topbar({
  activePage,
  theme,
  onToggleTheme,
  persona,
  onChangePersona,
  onOpenCommand,
  onStartDirectorTour,
}: TopbarProps) {
  const meta = PAGE_META[activePage];

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 dark:border-white/[0.075] bg-white/80 dark:bg-[#0b0b0f]/80 px-5 dojo-glass">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {meta.title}
          </h1>
        </div>
        <p className="truncate text-[11px] text-zinc-500">{meta.subtitle}</p>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Role Perspective Toggle */}
        <div
          className="hidden md:flex items-center rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-100/80 dark:bg-white/[0.03] p-0.5"
          role="group"
          aria-label="Viewer persona lens"
        >
          {PERSONAS.map((p) => {
            const active = persona === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onChangePersona(p.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-all ${
                  active
                    ? 'bg-white dark:bg-white/[0.1] text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Director Walkthrough Trigger */}
        <button
          type="button"
          onClick={onStartDirectorTour}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300 transition-colors hover:bg-indigo-500/20"
        >
          <Play className="h-3 w-3 fill-current" />
          <span className="hidden sm:inline">Demo Walkthrough</span>
        </button>

        {/* Cmd+K Trigger */}
        <button
          type="button"
          onClick={onOpenCommand}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
        >
          <Command className="h-3 w-3 text-zinc-400" />
          <span className="font-mono text-[10px]">K</span>
        </button>

        {/* Theme Switch */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
      </div>
    </header>
  );
}
