import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  ComplianceCheckItem,
  DriftAlert,
  RubricConfig,
  RubricDimensionKey,
  VoiceAgentMember,
} from '../types/letsdojo';
import { DIMENSION_META, computeWeightedScore } from '../utils/scoringEngine';

interface VoiceQaPageProps {
  members: VoiceAgentMember[];
  alerts: DriftAlert[];
  complianceChecks: ComplianceCheckItem[];
  rubric: RubricConfig;
  onResolveAlert: (alertId: string) => void;
  onInspectCall: (callId: string) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

type SortField = 'overall' | RubricDimensionKey | 'complianceRate' | 'conversionRate';

export function VoiceQaPage({
  members,
  alerts,
  complianceChecks,
  rubric,
  onResolveAlert,
  onInspectCall,
  onNotify,
}: VoiceQaPageProps) {
  const [filterType, setFilterType] = useState<'all' | 'human' | 'ai-agent'>('all');
  const [sortField, setSortField] = useState<SortField>('overall');
  const [regressionResult, setRegressionResult] = useState<string | null>(null);

  const enrichedMembers = useMemo(() => {
    return members.map((m) => ({
      ...m,
      overallScore: computeWeightedScore(m.dimensions, rubric),
    }));
  }, [members, rubric]);

  const humanFleet = enrichedMembers.filter((m) => m.type === 'human');
  const aiFleet = enrichedMembers.filter((m) => m.type === 'ai-agent');

  const avgMetric = (list: typeof enrichedMembers, getter: (m: (typeof enrichedMembers)[0]) => number) =>
    list.length ? Math.round((list.reduce((s, m) => s + getter(m), 0) / list.length) * 10) / 10 : 0;

  const humanOverall = avgMetric(humanFleet, (m) => m.overallScore);
  const aiOverall = avgMetric(aiFleet, (m) => m.overallScore);

  const parityBarData = useMemo(() => {
    return (['painDiscovery', 'objectionHandling', 'talkRatio', 'nextStepCommitment'] as const).map(
      (dim) => ({
        dimension: DIMENSION_META[dim].shortLabel,
        'Human Reps': Math.round(avgMetric(humanFleet, (m) => m.dimensions[dim])),
        'AI Voice Agents': Math.round(avgMetric(aiFleet, (m) => m.dimensions[dim])),
      })
    );
  }, [aiFleet, humanFleet]);

  const leaderboard = useMemo(() => {
    const base =
      filterType === 'all'
        ? enrichedMembers
        : enrichedMembers.filter((m) => m.type === filterType);

    return [...base].sort((a, b) => {
      if (sortField === 'overall') return b.overallScore - a.overallScore;
      if (sortField === 'complianceRate') return b.complianceRate - a.complianceRate;
      if (sortField === 'conversionRate') return b.conversionRate - a.conversionRate;
      return b.dimensions[sortField] - a.dimensions[sortField];
    });
  }, [enrichedMembers, filterType, sortField]);

  const unresolvedAlerts = alerts.filter((a) => a.severity !== 'resolved').length;

  const handleRunRegression = () => {
    setRegressionResult('Running 100-call voice guardrail replay...');
    window.setTimeout(() => {
      setRegressionResult(
        unresolvedAlerts === 0
          ? '100/100 calls passed · Zero hallucinations or pricing drift detected.'
          : `97/100 calls passed · ${unresolvedAlerts} open guardrail rule(s) ready to push above.`
      );
      onNotify('Completed 100-call AI Voice regression replay', 'info');
    }, 850);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Parity Summary Matrix Cards */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        <div className="dojo-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Human AE Avg Score</span>
            <User className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-zinc-900 dark:text-white tabular-nums">
              {humanOverall}
            </span>
            <span className="font-mono text-xs text-zinc-400">/ 100</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            {humanFleet.reduce((a, m) => a + m.callsEvaluated, 0)} calls graded · Strongest on CFO empathy
          </div>
        </div>

        <div className="dojo-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>AI Voice Agent Avg Score</span>
            <Bot className="h-4 w-4 text-cyan-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-zinc-900 dark:text-white tabular-nums">
              {aiOverall}
            </span>
            <span className="font-mono text-xs text-zinc-400">/ 100</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            {aiFleet.reduce((a, m) => a + m.callsEvaluated, 0).toLocaleString()} AI calls graded · 286ms avg latency
          </div>
        </div>

        <div className="dojo-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Drift &amp; Hallucination Queue</span>
            {unresolvedAlerts === 0 ? (
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-rose-500" />
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-zinc-900 dark:text-white tabular-nums">
              {unresolvedAlerts}
            </span>
            <span className="text-xs text-zinc-500">open alerts</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            Evaluated on exact same rubric: {rubric.name}
          </div>
        </div>
      </div>

      {/* Parity Chart + Side-by-Side Comparison */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="dojo-surface rounded-2xl p-4 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                Human vs. AI Voice Parity by Rubric Dimension
              </h3>
              <p className="text-[11px] text-zinc-500">
                1:1 apples-to-apples rubric calibration across all voice channels
              </p>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={parityBarData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.16)" vertical={false} />
                <XAxis
                  dataKey="dimension"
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
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: '#f4f4f5',
                  }}
                />
                <Bar dataKey="Human Reps" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="AI Voice Agents" fill="#06b6d4" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Compliance & Guardrail Checks Matrix */}
        <div className="dojo-surface rounded-2xl p-4 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                Automated Compliance &amp; Guardrail Matrix
              </h3>
              <p className="text-[11px] text-zinc-500">
                Real-time policy verification across human &amp; AI voice streams
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunRegression}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
            >
              <Sparkles className="h-3 w-3" />
              Run 100-Call Replay
            </button>
          </div>

          {regressionResult && (
            <div className="mb-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
              {regressionResult}
            </div>
          )}

          <div className="space-y-2">
            {complianceChecks.map((check) => {
              const aiAdjusted =
                check.id === 'comp-claims' && unresolvedAlerts === 0
                  ? 99.4
                  : check.aiPassRate;
              const statusEffective =
                check.id === 'comp-claims' && unresolvedAlerts === 0
                  ? 'passing'
                  : check.status;

              return (
                <div
                  key={check.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] px-3 py-2.5"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          statusEffective === 'passing'
                            ? 'bg-emerald-500'
                            : statusEffective === 'watch'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        }`}
                      />
                      <span className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {check.name}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                      {check.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                    <div className="text-right">
                      <div className="text-zinc-400 text-[9px]">HUMAN</div>
                      <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {check.humanPassRate}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-zinc-400 text-[9px]">AI AGENT</div>
                      <div
                        className={`font-semibold ${
                          aiAdjusted >= 98
                            ? 'text-emerald-500'
                            : aiAdjusted >= 95
                              ? 'text-amber-500'
                              : 'text-rose-500'
                        }`}
                      >
                        {aiAdjusted}%
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unified Leaderboard: Human Reps vs. AI Voice Agents */}
      <div className="dojo-surface rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Unified Leaderboard — Human Reps vs. AI Voice Agents
            </h3>
            <p className="text-[11px] text-zinc-500">
              Ranked on the exact same customizable rubric ({rubric.name})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-zinc-200 dark:border-white/10 p-0.5">
              {(['all', 'human', 'ai-agent'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    filterType === t
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {t === 'all' ? 'All (Human + AI)' : t === 'human' ? 'Human Reps' : 'AI Voice Agents'}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] px-2.5 py-1 text-[11px]">
              <ArrowUpDown className="h-3 w-3 text-zinc-400" />
              <select
                value={sortField}
                onChange={(e) => setSortField(e.target.value as SortField)}
                aria-label="Sort leaderboard"
                className="bg-transparent text-xs font-medium text-zinc-800 dark:text-zinc-200 focus:outline-none"
              >
                <option value="overall">Sort: Overall Rubric</option>
                <option value="painDiscovery">Sort: Pain Discovery</option>
                <option value="objectionHandling">Sort: Objection Handling</option>
                <option value="nextStepCommitment">Sort: Next Steps</option>
                <option value="complianceRate">Sort: Compliance %</option>
                <option value="conversionRate">Sort: Demo Conversion %</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-white/[0.08] text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 pr-3">Rank / Entity</th>
                <th className="px-3 py-2.5">Channel</th>
                <th className="px-3 py-2.5 text-right">Overall</th>
                <th className="px-3 py-2.5 text-right">Discovery</th>
                <th className="px-3 py-2.5 text-right">Objections</th>
                <th className="px-3 py-2.5 text-right">Talk Ratio</th>
                <th className="px-3 py-2.5 text-right">Next Step</th>
                <th className="px-3 py-2.5 text-right">Compliance</th>
                <th className="pl-3 py-2.5 text-right">Demo %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.05] text-xs">
              {leaderboard.map((m, idx) => (
                <tr
                  key={m.id}
                  className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.02]"
                >
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 font-mono text-[11px] text-zinc-400">#{idx + 1}</span>
                      <div>
                        <div className="font-semibold text-zinc-900 dark:text-white">{m.name}</div>
                        <div className="text-[11px] text-zinc-500">
                          {m.roleOrModel} · {m.callsEvaluated} calls
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        m.type === 'ai-agent'
                          ? 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400'
                          : 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300'
                      }`}
                    >
                      {m.type === 'ai-agent' ? (
                        <Bot className="h-3 w-3" />
                      ) : (
                        <User className="h-3 w-3" />
                      )}
                      {m.type === 'ai-agent' ? 'AI Voice' : 'Human AE'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                    {m.overallScore}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {m.dimensions.painDiscovery}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {m.dimensions.objectionHandling}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {m.talkRatioRep}%
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {m.dimensions.nextStepCommitment}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums">
                    <span
                      className={
                        m.complianceRate >= 98
                          ? 'text-emerald-500 font-semibold'
                          : m.complianceRate >= 95
                            ? 'text-amber-500 font-semibold'
                            : 'text-rose-500 font-semibold'
                      }
                    >
                      {m.complianceRate}%
                    </span>
                  </td>
                  <td className="pl-3 py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {m.conversionRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drift & Hallucination Alerts Center */}
      <div className="dojo-surface rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Drift &amp; Hallucination Guardrail Alerts
            </h3>
            <p className="text-[11px] text-zinc-500">
              Inspect exact voice excerpts, review root-cause diffs, and push guardrails live
            </p>
          </div>
          <span className="font-mono text-[11px] text-zinc-400">
            {alerts.length} monitored events
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {alerts.map((alert) => {
            const resolved = alert.severity === 'resolved';
            return (
              <div
                key={alert.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                  resolved
                    ? 'border-emerald-500/30 bg-emerald-500/[0.05]'
                    : alert.severity === 'critical'
                      ? 'border-rose-500/35 bg-rose-500/[0.06]'
                      : 'border-amber-500/35 bg-amber-500/[0.06]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        resolved
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : alert.severity === 'critical'
                            ? 'bg-rose-500/15 text-rose-500'
                            : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {resolved ? 'Guardrail Pushed' : `${alert.severity} · ${alert.category}`}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">{alert.detectedAt}</span>
                  </div>

                  <h4 className="mt-2.5 text-xs font-semibold text-zinc-900 dark:text-white">
                    {alert.title}
                  </h4>
                  <div className="mt-0.5 text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
                    {alert.agentName}
                  </div>

                  <div className="mt-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white/80 dark:bg-black/35 p-2.5 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                    {alert.transcriptExcerpt}
                  </div>

                  <div className="mt-2.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                    <strong className="text-zinc-900 dark:text-white">Expected:</strong>{' '}
                    {alert.expectedBehavior}
                  </div>

                  <div className="mt-2 rounded-lg border border-indigo-500/25 bg-indigo-500/8 p-2 text-[11px] text-indigo-700 dark:text-indigo-300">
                    <strong>Patch:</strong> {alert.guardrailPatch}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-200 dark:border-white/[0.08] pt-3">
                  <button
                    type="button"
                    onClick={() => onInspectCall(alert.callId)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-indigo-500"
                  >
                    Inspect Call
                    <ArrowUpRight className="h-3 w-3" />
                  </button>

                  {resolved ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Active in Prod
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onResolveAlert(alert.id)}
                      className="rounded-xl bg-zinc-900 dark:bg-white px-3 py-1.5 text-[11px] font-semibold text-white dark:text-zinc-900 transition-opacity hover:opacity-90"
                    >
                      Approve &amp; Push Guardrail
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
