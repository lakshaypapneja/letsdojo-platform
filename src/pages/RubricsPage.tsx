import { useMemo } from 'react';
import { Check, RotateCcw, Sliders } from 'lucide-react';
import type { RubricConfig, RubricDimensionKey, ScoredCall } from '../types/letsdojo';
import { DEFAULT_RUBRIC } from '../data/mockData';
import { DIMENSION_META, computeWeightedScore } from '../utils/scoringEngine';

interface RubricsPageProps {
  rubric: RubricConfig;
  calls: ScoredCall[];
  onChangeRubric: (next: RubricConfig) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export function RubricsPage({
  rubric,
  calls,
  onChangeRubric,
  onNotify,
}: RubricsPageProps) {
  const totalWeight = useMemo(
    () =>
      (Object.keys(rubric.weights) as RubricDimensionKey[]).reduce(
        (acc, k) => acc + rubric.weights[k],
        0
      ),
    [rubric.weights]
  );

  const updateWeight = (key: RubricDimensionKey, value: number) => {
    onChangeRubric({
      ...rubric,
      weights: {
        ...rubric.weights,
        [key]: value,
      },
    });
  };

  const toggleCriterion = (id: string) => {
    onChangeRubric({
      ...rubric,
      criteria: rubric.criteria.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)),
    });
  };

  const handleReset = () => {
    onChangeRubric(DEFAULT_RUBRIC);
    onNotify('Restored default B2B Enterprise Playbook v4 weights', 'info');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="dojo-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-500">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
              {rubric.name}
            </h2>
            <p className="text-[11px] text-zinc-500">
              Changes persist to localStorage and recalculate scores across 100% Call Scoring &amp; AI Voice QA immediately.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Weights + Talk Ratio Band */}
        <div className="dojo-surface space-y-4 rounded-2xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Dimension Weighting
            </h3>
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                totalWeight === 100
                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
              }`}
            >
              Total: {totalWeight}% {totalWeight !== 100 && '(Auto-normalized)'}
            </span>
          </div>

          <div className="space-y-4">
            {(Object.keys(rubric.weights) as RubricDimensionKey[]).map((key) => {
              const meta = DIMENSION_META[key];
              const value = rubric.weights[key];
              return (
                <div
                  key={key}
                  className="rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                        {meta.label}
                      </div>
                      <div className="text-[11px] text-zinc-500">{meta.description}</div>
                    </div>
                    <span className="font-mono text-sm font-semibold text-indigo-500 tabular-nums">
                      {value}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={value}
                    onChange={(e) => updateWeight(key, Number(e.target.value))}
                    aria-label={`${meta.label} weight`}
                    className="mt-3 w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-900 dark:text-white">
              <span>Optimal Rep Talk-to-Listen Band</span>
              <span className="font-mono text-emerald-500">
                {rubric.targetTalkRatioMin}% – {rubric.targetTalkRatioMax}%
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-zinc-500">Min Rep Talk %</label>
                <input
                  type="range"
                  min={25}
                  max={44}
                  value={rubric.targetTalkRatioMin}
                  onChange={(e) =>
                    onChangeRubric({
                      ...rubric,
                      targetTalkRatioMin: Math.min(
                        Number(e.target.value),
                        rubric.targetTalkRatioMax - 4
                      ),
                    })
                  }
                  className="mt-1 w-full accent-emerald-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-500">Max Rep Talk %</label>
                <input
                  type="range"
                  min={42}
                  max={60}
                  value={rubric.targetTalkRatioMax}
                  onChange={(e) =>
                    onChangeRubric({
                      ...rubric,
                      targetTalkRatioMax: Math.max(
                        Number(e.target.value),
                        rubric.targetTalkRatioMin + 4
                      ),
                    })
                  }
                  className="mt-1 w-full accent-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Playbook Checklist + Live Score Impact Preview */}
        <div className="space-y-4 lg:col-span-5">
          <div className="dojo-surface rounded-2xl p-5">
            <h3 className="mb-3 text-xs font-semibold text-zinc-900 dark:text-white">
              Checklist Criteria ({rubric.criteria.filter((c) => c.enabled).length} Active)
            </h3>
            <div className="space-y-2">
              {rubric.criteria.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCriterion(c.id)}
                  className="flex w-full items-start gap-3 rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] p-3 text-left transition-colors hover:border-indigo-500/40"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      c.enabled
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-zinc-300 dark:border-zinc-700'
                    }`}
                  >
                    {c.enabled && <Check className="h-3 w-3" />}
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                      {c.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">{c.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="dojo-surface rounded-2xl p-5">
            <h3 className="mb-2 text-xs font-semibold text-zinc-900 dark:text-white">
              Live Recalculation Preview
            </h3>
            <p className="mb-3 text-[11px] text-zinc-500">
              Watch how call scores shift dynamically as you drag rubric weights:
            </p>
            <div className="space-y-2">
              {calls.slice(0, 4).map((call) => {
                const score = computeWeightedScore(call.dimensions, rubric);
                return (
                  <div
                    key={call.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-white/[0.06] px-3 py-2 text-xs"
                  >
                    <span className="truncate pr-2 text-zinc-700 dark:text-zinc-200">
                      {call.title}
                    </span>
                    <span className="font-mono font-semibold text-indigo-500 tabular-nums">
                      {score}/100
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
