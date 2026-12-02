import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Flame,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  StepForward,
  Zap,
} from 'lucide-react';
import type {
  CopilotCue,
  LiveCallScenario,
  LiveCallScriptStep,
  SentimentStage,
} from '../types/letsdojo';
import { INJECTABLE_OBJECTIONS } from '../data/mockData';
import { VoiceWaveform } from '../components/ui/VoiceWaveform';

interface CopilotPageProps {
  scenarios: LiveCallScenario[];
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const SENTIMENT_STAGES: SentimentStage[] = [
  'Guarded',
  'Hesitant',
  'Curious',
  'Interested',
  'Demo Booked',
];

function highlightPhrase(text: string, phrase?: string) {
  if (!phrase) return text;
  const idx = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + phrase.length);
  const after = text.slice(idx + phrase.length);
  return (
    <>
      {before}
      <mark className="rounded bg-amber-500/20 px-1 py-0.5 text-amber-700 dark:text-amber-300 font-medium">
        {match}
      </mark>
      {after}
    </>
  );
}

export function CopilotPage({ scenarios, onNotify }: CopilotPageProps) {
  const [scenarioId, setScenarioId] = useState(scenarios[0].id);
  const scenario = useMemo(
    () => scenarios.find((s) => s.id === scenarioId) ?? scenarios[0],
    [scenarios, scenarioId]
  );

  const [isStreaming, setIsStreaming] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [scriptIndex, setScriptIndex] = useState(2);
  const [transcript, setTranscript] = useState<LiveCallScriptStep[]>(() =>
    scenarios[0].steps.slice(0, 2)
  );
  const [cues, setCues] = useState<CopilotCue[]>(() => {
    const initial: CopilotCue[] = [];
    scenarios[0].steps.slice(0, 2).forEach((s) => {
      if (s.cue) {
        initial.push({
          ...s.cue,
          id: `cue-${s.id}`,
          triggeredAtLabel: s.timeLabel,
          used: false,
        });
      }
    });
    return initial.reverse();
  });

  const feedRef = useRef<HTMLDivElement>(null);

  const loadScenario = (nextScenario: LiveCallScenario) => {
    setIsStreaming(false);
    const seed = nextScenario.steps.slice(0, 2);
    setScriptIndex(2);
    setTranscript(seed);
    const seedCues: CopilotCue[] = [];
    seed.forEach((s) => {
      if (s.cue) {
        seedCues.push({
          ...s.cue,
          id: `cue-${s.id}`,
          triggeredAtLabel: s.timeLabel,
          used: false,
        });
      }
    });
    setCues(seedCues.reverse());
  };

  useEffect(() => {
    loadScenario(scenario);
  }, [scenario]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [transcript]);

  const appendStep = (step: LiveCallScriptStep) => {
    setTranscript((prev) => [...prev, step]);
    if (step.cue) {
      const nextCue: CopilotCue = {
        ...step.cue,
        id: `cue-${step.id}-${Date.now()}`,
        triggeredAtLabel: step.timeLabel,
        used: false,
      };
      setCues((prev) => [nextCue, ...prev]);
    }
  };

  const stepNext = () => {
    if (scriptIndex >= scenario.steps.length) {
      setIsStreaming(false);
      return;
    }
    const nextStep = scenario.steps[scriptIndex];
    appendStep(nextStep);
    setScriptIndex((i) => i + 1);
    if (scriptIndex + 1 >= scenario.steps.length) {
      setIsStreaming(false);
    }
  };

  // Auto-advance timer when live stream is active
  useEffect(() => {
    if (!isStreaming) return;
    if (scriptIndex >= scenario.steps.length) {
      setIsStreaming(false);
      return;
    }
    const delay = speed === 2 ? 1250 : 2300;
    const timer = window.setTimeout(() => {
      stepNext();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isStreaming, scriptIndex, speed, scenario.steps]);

  const handleInjectObjection = (objId: string) => {
    const obj = INJECTABLE_OBJECTIONS.find((o) => o.id === objId);
    if (!obj) return;
    const sec = transcript.length * 24 + 14;
    const label = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(
      2,
      '0'
    )}`;

    const injectedStep: LiveCallScriptStep = {
      id: `inj-${Date.now()}`,
      timeLabel: label,
      speaker: 'Buyer',
      text: obj.buyerText,
      triggerPhrase: obj.triggerPhrase,
      sentimentScore: 34,
      sentimentStage: 'Hesitant',
      repTalkPct: 38,
      cue: {
        triggerPhrase: obj.triggerPhrase,
        cueTitle: obj.cueTitle,
        tacticalAdvice: obj.tacticalAdvice,
        nextBestQuestion: obj.nextBestQuestion,
        battlecardSnippet: obj.battlecardSnippet,
        urgency: 'high',
      },
    };
    appendStep(injectedStep);
    onNotify(`Curveball injected: ${obj.label} — Copilot fired live rescue cue`, 'warning');
  };

  const handleDeliverCueLine = (cue: CopilotCue) => {
    const cleanedLine = cue.nextBestQuestion.replace(/^"|"$/g, '');
    const latest = transcript[transcript.length - 1];
    const currentScore = latest?.sentimentScore ?? 45;
    const liftedScore = Math.min(96, currentScore + 26);
    const nextStage: SentimentStage =
      liftedScore >= 90
        ? 'Demo Booked'
        : liftedScore >= 72
          ? 'Interested'
          : liftedScore >= 52
            ? 'Curious'
            : 'Hesitant';

    const sec = transcript.length * 24 + 18;
    const label = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(
      2,
      '0'
    )}`;

    const repReply: LiveCallScriptStep = {
      id: `used-${Date.now()}`,
      timeLabel: label,
      speaker: 'You',
      text: cleanedLine,
      sentimentScore: liftedScore,
      sentimentStage: nextStage,
      repTalkPct: 42,
      milestoneUnlocked: nextStage === 'Demo Booked' ? 'Demo Booked' : 'Objection Neutralized',
    };

    setTranscript((prev) => [...prev, repReply]);
    setCues((prev) => prev.map((c) => (c.id === cue.id ? { ...c, used: true } : c)));
    onNotify(`Delivered Next Best Question — Buyer shifted to ${nextStage}`, 'success');
  };

  const latestStep = transcript[transcript.length - 1];
  const currentSentimentStage: SentimentStage = latestStep?.sentimentStage ?? 'Guarded';
  const currentSentimentScore = latestStep?.sentimentScore ?? 34;
  const currentRepTalkPct = latestStep?.repTalkPct ?? 40;
  const activeStageIndex = SENTIMENT_STAGES.indexOf(currentSentimentStage);

  const chartData = transcript.map((s) => ({
    time: s.timeLabel,
    sentiment: s.sentimentScore,
  }));

  const unlockedMilestones = useMemo(() => {
    const set = new Set<string>();
    transcript.forEach((t) => {
      if (t.milestoneUnlocked) set.add(t.milestoneUnlocked);
    });
    return Array.from(set);
  }, [transcript]);

  const activeSpeaker =
    latestStep?.speaker === 'Buyer' ? 'buyer' : latestStep?.speaker === 'You' ? 'rep' : 'idle';

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Top HUD Control Bar */}
      <div className="dojo-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <Radio className={`h-3.5 w-3.5 ${isStreaming ? 'animate-pulse' : ''}`} />
            {isStreaming ? 'Copilot Listening · 140ms STT' : 'HUD Armed · Ready'}
          </div>
          <select
            value={scenarioId}
            onChange={(e) => setScenarioId(e.target.value)}
            aria-label="Select live call scenario"
            className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0d0d12] px-3 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.account})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsStreaming((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition-colors ${
              isStreaming
                ? 'bg-amber-600 hover:bg-amber-500'
                : 'bg-indigo-600 hover:bg-indigo-500 shadow-sm shadow-indigo-500/25'
            }`}
          >
            {isStreaming ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause Live Call
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                {scriptIndex >= scenario.steps.length ? 'Call Complete' : 'Stream Live Call'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={stepNext}
            disabled={scriptIndex >= scenario.steps.length}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08] disabled:opacity-40"
          >
            <StepForward className="h-3.5 w-3.5" />
            Next Turn
          </button>

          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
            className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-zinc-600 dark:text-zinc-300"
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => loadScenario(scenario)}
            title="Restart live simulation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.08]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Surprise Curveball Injection Bar */}
      <div className="dojo-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2 text-xs">
          <Zap className="h-4 w-4 text-amber-500 shrink-0" />
          <span className="font-semibold text-zinc-900 dark:text-white">
            Director Curveball Simulator:
          </span>
          <span className="text-zinc-500">
            Inject a live buyer objection to watch the HUD fire instant rescue cues
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {INJECTABLE_OBJECTIONS.map((obj) => (
            <button
              key={obj.id}
              type="button"
              onClick={() => handleInjectObjection(obj.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300 transition-colors hover:bg-amber-500/20"
            >
              <Flame className="h-3 w-3" />
              Inject: {obj.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sentiment Progression Milestone Rail */}
      <div className="dojo-surface rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-zinc-900 dark:text-white">
              Live Buyer Sentiment Progression
            </div>
            <div className="text-[11px] text-zinc-500">
              {scenario.buyerName} ({scenario.buyerTitle} @ {scenario.account}) ·{' '}
              {scenario.dealValue}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-zinc-500">
              Rep Talk: <strong className="text-zinc-900 dark:text-white">{currentRepTalkPct}%</strong>
            </span>
            <span className="rounded-lg bg-emerald-500/12 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {currentSentimentStage} ({currentSentimentScore}/100)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {SENTIMENT_STAGES.map((stage, idx) => {
            const passed = idx <= activeStageIndex;
            const current = idx === activeStageIndex;
            return (
              <div key={stage} className="space-y-1.5">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    current
                      ? 'bg-emerald-500 shadow-xs shadow-emerald-500/40'
                      : passed
                        ? 'bg-indigo-500'
                        : 'bg-zinc-200 dark:bg-white/[0.08]'
                  }`}
                />
                <div
                  className={`text-center text-[11px] font-medium ${
                    current
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : passed
                        ? 'text-zinc-800 dark:text-zinc-200'
                        : 'text-zinc-400'
                  }`}
                >
                  {stage}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split: Live Transcript Stream vs. Floating Copilot Cues HUD */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Live Call Transcript & Audio Stream */}
        <div className="dojo-surface flex flex-col overflow-hidden rounded-2xl lg:col-span-6">
          <div className="border-b border-zinc-200 dark:border-white/[0.08] bg-zinc-50/70 dark:bg-white/[0.02] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                Live Transcribed Audio Stream
              </span>
              <span className="font-mono text-[10px] text-zinc-400">
                {transcript.length} live turns
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-white/[0.07] bg-white/80 dark:bg-black/30 px-3 py-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isStreaming ? 'bg-emerald-500 animate-ping' : 'bg-indigo-500'
                }`}
              />
              <VoiceWaveform active={isStreaming} speaker={activeSpeaker} bars={38} height={28} />
            </div>
          </div>

          <div
            ref={feedRef}
            className="flex-1 space-y-2.5 overflow-y-auto p-4 max-h-[430px] min-h-[320px]"
          >
            <AnimatePresence initial={false}>
              {transcript.map((step) => {
                const isBuyer = step.speaker === 'Buyer';
                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`rounded-xl border p-3 ${
                      isBuyer
                        ? 'border-indigo-500/25 bg-indigo-500/[0.05]'
                        : 'border-emerald-500/20 bg-emerald-500/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`font-semibold ${
                          isBuyer
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isBuyer ? `${scenario.buyerName} (Buyer)` : 'You (Account Executive)'}
                      </span>
                      <div className="flex items-center gap-2">
                        {step.milestoneUnlocked && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                            ✓ {step.milestoneUnlocked}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-zinc-400">
                          {step.timeLabel}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                      {highlightPhrase(step.text, step.triggerPhrase)}
                    </p>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Real-Time Copilot Cues HUD + Sentiment Sparkline */}
        <div className="space-y-4 lg:col-span-6">
          {/* Active Coach Cues Stack */}
          <div className="dojo-surface rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-indigo-500" />
                Live Coach Cues &amp; Next Best Questions
              </div>
              <span className="font-mono text-[10px] text-zinc-400">
                {cues.length} active cues
              </span>
            </div>

            {cues.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-white/10 p-6 text-center text-xs text-zinc-500">
                Click <strong>Stream Live Call</strong> or inject a buyer objection above to see real-time Copilot cues appear.
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-0.5">
                <AnimatePresence initial={false}>
                  {cues.map((cue) => (
                    <motion.div
                      key={cue.id}
                      initial={{ opacity: 0, x: 12, scale: 0.98 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ duration: 0.22 }}
                      className={`rounded-xl border p-3.5 ${
                        cue.used
                          ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                          : cue.urgency === 'high'
                            ? 'border-amber-500/40 bg-amber-500/[0.07]'
                            : 'border-indigo-500/35 bg-indigo-500/[0.07]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {cue.used ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                          ) : (
                            <ShieldAlert
                              className={`h-4 w-4 shrink-0 ${
                                cue.urgency === 'high' ? 'text-amber-500' : 'text-indigo-500'
                              }`}
                            />
                          )}
                          <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                            {cue.cueTitle}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-zinc-400">
                          {cue.triggeredAtLabel}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                        {cue.tacticalAdvice}
                      </p>

                      <div className="mt-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-black/35 p-2.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                          Next Best Question
                        </div>
                        <p className="mt-1 text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {cue.nextBestQuestion}
                        </p>
                      </div>

                      {cue.battlecardSnippet && (
                        <div className="mt-2 text-[11px] text-zinc-500">
                          <strong className="text-zinc-700 dark:text-zinc-300">Battlecard:</strong>{' '}
                          {cue.battlecardSnippet}
                        </div>
                      )}

                      {!cue.used && (
                        <div className="mt-2.5 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeliverCueLine(cue)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white shadow-xs transition-colors hover:bg-indigo-500"
                          >
                            Use / Deliver Line Live
                          </button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Live Sentiment Chart & Milestones */}
          <div className="dojo-surface rounded-2xl p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                Sentiment Lift Curve
              </span>
              <div className="flex flex-wrap gap-1.5">
                {unlockedMilestones.map((m) => (
                  <span
                    key={m}
                    className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400"
                  >
                    ✓ {m}
                  </span>
                ))}
              </div>
            </div>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sentimentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.16)" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#71717a', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#71717a', fontSize: 10 }}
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
                  <Area
                    type="monotone"
                    dataKey="sentiment"
                    name="Buyer Sentiment"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#sentimentGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
