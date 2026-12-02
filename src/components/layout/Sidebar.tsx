import {
  Activity,
  Bot,
  LayoutDashboard,
  Mic,
  Radio,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type { PageId } from '../../types/letsdojo';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  openAlertsCount: number;
  roleplayCount: number;
  scoredCallCount: number;
}

export function Sidebar({
  activePage,
  onNavigate,
  openAlertsCount,
  roleplayCount,
  scoredCallCount,
}: SidebarProps) {
  const pillarNav: Array<{
    id: PageId;
    label: string;
    tag: string;
    icon: typeof Mic;
    badge?: string | number;
    badgeTone?: 'indigo' | 'emerald' | 'rose';
  }> = [
    {
      id: 'roleplay',
      label: 'Roleplay Studio',
      tag: 'Pre-Call AI',
      icon: Mic,
      badge: roleplayCount,
      badgeTone: 'indigo',
    },
    {
      id: 'scoring',
      label: '100% Call Scoring',
      tag: 'Post-Call + ELG',
      icon: Activity,
      badge: scoredCallCount,
      badgeTone: 'emerald',
    },
    {
      id: 'copilot',
      label: 'Live Call Copilot',
      tag: 'In-Call HUD',
      icon: Radio,
      badge: 'LIVE',
      badgeTone: 'emerald',
    },
    {
      id: 'voice-qa',
      label: 'AI Voice QA',
      tag: 'Human + AI Parity',
      icon: Bot,
      badge: openAlertsCount > 0 ? `${openAlertsCount} drift` : 'OK',
      badgeTone: openAlertsCount > 0 ? 'rose' : 'emerald',
    },
  ];

  const badgeClass = (tone: 'indigo' | 'emerald' | 'rose' = 'indigo') => {
    if (tone === 'rose') {
      return 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/20';
    }
    if (tone === 'emerald') {
      return 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
    }
    return 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20';
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-200 dark:border-white/[0.075] bg-white dark:bg-[#0b0b0f] px-3 py-4">
      {/* Brand Header */}
      <button
        type="button"
        onClick={() => onNavigate('overview')}
        className="group mb-5 flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.04]"
      >
        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 17L10 6l4 7 6-9" />
            <circle cx="20" cy="4" r="1.5" fill="currentColor" stroke="none" />
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Letsdojo
            </span>
            <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              OS
            </span>
          </div>
          <div className="truncate text-[11px] text-zinc-500">
            AI Sales Coach &amp; Voice QA
          </div>
        </div>
      </button>

      {/* Executive Overview */}
      <div className="mb-4">
        <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          Overview
        </div>
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-all ${
            activePage === 'overview'
              ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/25'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.04] hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            Command Center
          </span>
          <span className="font-mono text-[10px] text-zinc-400">1</span>
        </button>
      </div>

      {/* 4 Core Pillars */}
      <div className="flex-1 space-y-1">
        <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          4 Core Pillars
        </div>
        {pillarNav.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`group flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition-all ${
                active
                  ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/25 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.04] hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium leading-tight">
                    {item.label}
                  </div>
                  <div className="truncate text-[10px] text-zinc-400 dark:text-zinc-500">
                    {item.tag}
                  </div>
                </div>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`ml-2 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${badgeClass(
                    item.badgeTone
                  )}`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4">
          <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Calibration
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rubrics')}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-all ${
              activePage === 'rubrics'
                ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/25'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.04] hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Sliders className="h-4 w-4 shrink-0" />
              Rubrics &amp; Playbooks
            </span>
            <span className="font-mono text-[10px] text-zinc-400">6</span>
          </button>
        </div>
      </div>

      {/* Bottom Telemetry Card */}
      <div className="mt-4 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50/90 dark:bg-white/[0.025] p-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Offline Engine
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            100% Sync
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
          Rubric edits, roleplay scores, ELG uploads &amp; QA guardrails persist locally.
        </p>
        <div className="mt-2.5 flex items-center justify-between border-t border-zinc-200 dark:border-white/[0.06] pt-2 text-[10px] text-zinc-400">
          <span>Quick Search</span>
          <kbd className="rounded border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:text-zinc-300">
            ⌘K
          </kbd>
        </div>
      </div>
    </aside>
  );
}
