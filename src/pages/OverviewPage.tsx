import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Link2,
  Mic,
  Radio,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  DriftAlert,
  ExecutivePersona,
  PageId,
  RoleplaySessionRecord,
  RubricConfig,
  ScoredCall,
  VoiceAgentMember,
} from '../types/letsdojo';
import { WEEKLY_TRAJECTORY } from '../data/mockData';
import { DIMENSION_META, computeWeightedScore } from '../utils/scoringEngine';

interface OverviewPageProps {
  persona: ExecutivePersona;
  rubric: RubricConfig;
  calls: ScoredCall[];
  roleplayHistory: RoleplaySessionRecord[];
  members: VoiceAgentMember[];
  alerts: DriftAlert[];
  onNavigate: (page: PageId) => void;
  onLaunchRoleplay: (scenarioId: string) => void;
  onInspectCall: (callId: string) => void;
  onOpenElgSandbox: () => void;
}

const PERSONA_CALLOUT: Record<
  ExecutivePersona,
  { badge: string; headline: string; sub: string; ctaLabel: string; ctaTarget: PageId }
> = {
  cro: {
    badge: 'CRO / VP Sales Lens',
    headline: 'Win rate up +6.8 pts where reps complete 4+ AI roleplays before CFO calls.',
    sub: '100% of human and AI voice calls graded automatically — zero blind spots in Q1 pipeline.',
    ctaLabel: 'Inspect Human + AI Parity',
    ctaTarget: 'voice-qa',
  },
  enablement: {
    badge: 'Enablement Lead Lens',
    headline: 'Ramp compressed by 27 days; 18 hrs/wk saved from manual Friday call audits.',
    sub: 'Reps practice live procurement pushback in Roleplay Studio before touching Tier-1 accounts.',
    ctaLabel: 'Customize Scoring Rubric',
    ctaTarget: 'rubrics',
  },
  ae: {
    badge: 'Account Executive Lens',
    headline: 'Your live Copilot rescued 3 budget-freeze calls this week (+14% demo booking lift).',
    sub: 'Warm up against the Enterprise CFO buyer for 3 minutes before your 2:00 PM discovery.',
    ctaLabel: 'Start 3-Min CFO Warmup',
    ctaTarget: 'roleplay',
  },
};

export function OverviewPage({
  persona,
  rubric,
  calls,
  roleplayHistory,
  members,
  alerts,
  onNavigate,
  onLaunchRoleplay,
  onInspectCall,
  onOpenElgSandbox,
}: OverviewPageProps) {
  const avgCallScore = useMemo(() => {
    if (calls.length === 0) return 0;
    const sum = calls.reduce((acc, c) => acc + computeWeightedScore(c.dimensions, rubric), 0);
    return Math.round((sum / calls.length) * 10) / 10;
  }, [calls, rubric]);

  const humanMembers = members.filter((m) => m.type === 'human');
  const aiMembers = members.filter((m) => m.type === 'ai-agent');

  const avgHuman = useMemo(() => {
    if (!humanMembers.length) return 0;
    return Math.round(
      humanMembers.reduce((a, m) => a + computeWeightedScore(m.dimensions, rubric), 0) /
        humanMembers.length
    );
  }, [humanMembers, rubric]);

  const avgAi = useMemo(() => {
    if (!aiMembers.length) return 0;
    return Math.round(
      aiMembers.reduce((a, m) => a + computeWeightedScore(m.dimensions, rubric), 0) /
        aiMembers.length
    );
  }, [aiMembers, rubric]);

  const openDriftCount = alerts.filter((a) => a.severity !== 'resolved').length;
  const parityPct = Math.min(
    100,
    Math.round((1 - Math.abs(avgHuman - avgAi) / Math.max(1, avgHuman)) * 1000) / 10
  );

  const dimensionMasteryData = useMemo(() => {
    return (['painDiscovery', 'objectionHandling', 'talkRatio', 'nextStepCommitment'] as const).map(
      (key) => {
        const humanAvg = Math.round(
          humanMembers.reduce((s, m) => s + m.dimensions[key], 0) /
            Math.max(1, humanMembers.length)
        );
        const aiAvg = Math.round(
          aiMembers.reduce((s, m) => s + m.dimensions[key], 0) / Math.max(1, aiMembers.length)
        );
        return {
          name: DIMENSION_META[key].shortLabel,
          Human: humanAvg,
          'AI Agent': aiAvg,
        };
      }
    );
  }, [aiMembers, humanMembers]);

  const callout = PERSONA_CALLOUT[persona];

  const kpis = [
    {
      label: 'Revenue Readiness Index',
      value: `${avgCallScore}`,
      delta: '+6.4 pts',
      sub: 'vs. 30-day rolling baseline',
      tone: 'indigo',
    },
    {
      label: 'Call QA Coverage',
      value: '100%',
      delta: `${calls.length * 284} calls`,
      sub: 'vs. ~4% manual manager audits',
      tone: 'emerald',
    },
    {
      label: 'Human ↔ AI Parity',
      value: `${parityPct}%`,
      delta: `${avgHuman} vs ${avgAi}`,
      sub: 'Unified rubric alignment score',
      tone: 'indigo',
    },
    {
      label: 'Active Voice Drift Alerts',
      value: `${openDriftCount}`,
      delta: openDriftCount > 0 ? 'Guardrail ready' : 'All clear',
      sub: openDriftCount > 0 ? 'Hallucination / VAD checks' : 'Zero unresolved drift',
      tone: openDriftCount > 0 ? 'rose' : 'emerald',
    },
  ];

  const pillars = [
    {
      id: 'roleplay' as PageId,
      num: '01',
      title: 'AI Roleplay Studio',
      subtitle: 'Pre-Call Training',
      description:
        'Reps rehearse Discovery, Pricing Objections & CFO Pushback with live voice waveforms and instant delta coaching.',
      stat: `${roleplayHistory.length} drills completed`,
      icon: Mic,
      accent: 'from-indigo-500/20 to-violet-500/5 border-indigo-500/25',
      actionLabel: 'Launch CFO Roleplay',
      onAction: () => onLaunchRoleplay('rp-cfo'),
    },
    {
      id: 'scoring' as PageId,
      num: '02',
      title: '100% Call Scoring',
      subtitle: 'Post-Call + ELG Sandbox',
      description:
        'Every call auto-graded 0–100 with clickable waveform highlights plus a shareable Free Call-Scoring Link.',
      stat: `${calls.length} scored conversations`,
      icon: Activity,
      accent: 'from-emerald-500/20 to-teal-500/5 border-emerald-500/25',
      actionLabel: 'Open Free Grader Link',
      onAction: onOpenElgSandbox,
    },
    {
      id: 'copilot' as PageId,
      num: '03',
      title: 'Live Call Copilot',
      subtitle: 'In-Call Real-Time HUD',
      description:
        'Transcribes objections live at 140ms, fires next-best questions, and tracks buyer sentiment to Demo Booked.',
      stat: '+31% objection recovery',
      icon: Radio,
      accent: 'from-amber-500/20 to-orange-500/5 border-amber-500/25',
      actionLabel: 'Start Live Call HUD',
      onAction: () => onNavigate('copilot'),
    },
    {
      id: 'voice-qa' as PageId,
      num: '04',
      title: 'AI Voice Agent QA',
      subtitle: 'Human + AI Parity',
      description:
        'Grades outbound/inbound AI voice bots on the exact same rubric as AEs — catching hallucinations & compliance drift.',
      stat: `${aiMembers.length} AI agents audited`,
      icon: Bot,
      accent: 'from-cyan-500/20 to-indigo-500/5 border-cyan-500/25',
      actionLabel: 'Inspect Parity Matrix',
      onAction: () => onNavigate('voice-qa'),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Executive Persona Banner */}
      <div className="dojo-surface relative overflow-hidden rounded-2xl p-5">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" />
              {callout.badge}
            </div>
            <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-zinc-900 dark:text-white">
              {callout.headline}
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{callout.sub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenElgSandbox}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.08]"
            >
              <Link2 className="h-3.5 w-3.5 text-emerald-500" />
              ELG Call Grader Link
            </button>
            <button
              type="button"
              onClick={() => onNavigate(callout.ctaTarget)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500"
            >
              {callout.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="dojo-surface rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>{kpi.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  kpi.tone === 'rose'
                    ? 'bg-rose-500/12 text-rose-500'
                    : kpi.tone === 'emerald'
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {kpi.delta}
              </span>
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white tabular-nums">
              {kpi.value}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* 4 Core Pillars Launch Grid */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            The 4 Letsdojo Pillars — Interactive Modules
          </h3>
          <span className="font-mono text-[11px] text-zinc-400">
            Active Rubric: {rubric.name}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.id}
                className="dojo-surface group flex flex-col justify-between rounded-2xl p-4 transition-all hover:border-indigo-500/35"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border bg-gradient-to-br ${pillar.accent}`}
                    >
                      <Icon className="h-4 w-4 text-zinc-900 dark:text-white" />
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400">
                      PILLAR {pillar.num}
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      {pillar.subtitle}
                    </div>
                    <h4 className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-white">
                      {pillar.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {pillar.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-200 dark:border-white/[0.06] pt-3">
                  <span className="font-mono text-[11px] text-zinc-500">{pillar.stat}</span>
                  <button
                    type="button"
                    onClick={pillar.onAction}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 dark:bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-indigo-600 dark:hover:bg-indigo-500"
                  >
                    {pillar.actionLabel}
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="dojo-surface rounded-2xl p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                8-Week Score &amp; Demo Conversion Trajectory
              </h3>
              <p className="text-[11px] text-zinc-500">
                Human AE rubric score vs. AI Voice Agents alongside demo booking rate
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-3 w-3" />
              +17 pts Human Lift
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_TRAJECTORY} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradHuman" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradAi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.16)" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: '#71717a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[50, 100]}
                  tick={{ fill: '#71717a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111116',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f4f4f5',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="humanScore"
                  name="Human AEs"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#gradHuman)"
                />
                <Area
                  type="monotone"
                  dataKey="aiAgentScore"
                  name="AI Voice Agents"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#gradAi)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dojo-surface rounded-2xl p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                Rubric Dimension Parity
              </h3>
              <p className="text-[11px] text-zinc-500">
                Average score per dimension: Human AEs vs. AI Voice Agents
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rubrics')}
              className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Tune Weights
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dimensionMasteryData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.16)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#71717a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[40, 100]}
                  tick={{ fill: '#71717a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111116',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f4f4f5',
                  }}
                />
                <Bar dataKey="Human" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={22} />
                <Bar dataKey="AI Agent" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Feed: Recent Graded Calls & Drift Alerts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="dojo-surface rounded-2xl p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Latest Graded Calls (Click to Inspect Waveform)
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('scoring')}
              className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all calls →
            </button>
          </div>
          <div className="space-y-2">
            {calls.slice(0, 4).map((call) => {
              const score = computeWeightedScore(call.dimensions, rubric);
              return (
                <button
                  key={call.id}
                  type="button"
                  onClick={() => onInspectCall(call.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] px-3.5 py-2.5 text-left transition-all hover:border-indigo-500/35 hover:bg-indigo-500/[0.04]"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {call.title}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          call.speakerType === 'ai-agent'
                            ? 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400'
                            : 'bg-zinc-200/80 dark:bg-white/10 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {call.speakerType === 'ai-agent' ? 'AI Voice' : 'Human AE'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">
                      {call.repName} · {call.outcome} · {call.durationLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="font-mono text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                        {score}
                      </div>
                      <div className="text-[10px] text-zinc-400">Rubric</div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="dojo-surface rounded-2xl p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Voice Agent Guardrails &amp; Drift Queue
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('voice-qa')}
              className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Open QA Console →
            </button>
          </div>
          <div className="space-y-2.5">
            {alerts.map((alert) => {
              const resolved = alert.severity === 'resolved';
              return (
                <div
                  key={alert.id}
                  className="rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {resolved ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : (
                        <ShieldAlert
                          className={`h-4 w-4 shrink-0 ${
                            alert.severity === 'critical' ? 'text-rose-500' : 'text-amber-500'
                          }`}
                        />
                      )}
                      <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {alert.title}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                      {alert.detectedAt}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-500 line-clamp-2">
                    {alert.agentName} · {alert.transcriptExcerpt}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
