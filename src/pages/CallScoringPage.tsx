import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileAudio,
  Link2,
  Mic,
  Pause,
  Play,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  CallMomentKind,
  RubricConfig,
  RubricDimensionKey,
  ScoredCall,
} from '../types/letsdojo';
import { ELG_SAMPLE_TRANSCRIPTS } from '../data/mockData';
import {
  DIMENSION_META,
  computeWeightedScore,
  getScoreTier,
  gradeCustomTranscript,
} from '../utils/scoringEngine';
import { ScoreRing } from '../components/ui/ScoreRing';

interface CallScoringPageProps {
  calls: ScoredCall[];
  selectedCallId: string;
  onSelectCall: (id: string) => void;
  elgOpen: boolean;
  onToggleElg: (open: boolean) => void;
  rubric: RubricConfig;
  onAddGradedCall: (call: ScoredCall) => void;
  onPracticeInRoleplay: (scenarioId: string) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const MOMENT_STYLE: Record<CallMomentKind, { dot: string; chip: string; label: string }> = {
  strength: {
    dot: 'bg-emerald-500',
    chip: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
    label: 'Strength',
  },
  recovery: {
    dot: 'bg-indigo-500',
    chip: 'border-indigo-500/30 bg-indigo-500/12 text-indigo-600 dark:text-indigo-400',
    label: 'Recovery',
  },
  objection: {
    dot: 'bg-amber-500',
    chip: 'border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-400',
    label: 'Objection',
  },
  missed: {
    dot: 'bg-rose-500',
    chip: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-400',
    label: 'Missed',
  },
  compliance: {
    dot: 'bg-rose-500',
    chip: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-400',
    label: 'Compliance',
  },
};

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function CallScoringPage({
  calls,
  selectedCallId,
  onSelectCall,
  elgOpen,
  onToggleElg,
  rubric,
  onAddGradedCall,
  onPracticeInRoleplay,
  onNotify,
}: CallScoringPageProps) {
  const [speakerFilter, setSpeakerFilter] = useState<'all' | 'human' | 'ai-agent'>('all');
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5 | 2>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);

  // ELG Sandbox state
  const [elgTitle, setElgTitle] = useState('Acme SaaS — Inbound Discovery Call');
  const [elgTranscript, setElgTranscript] = useState(ELG_SAMPLE_TRANSCRIPTS[0].transcript);
  const [gradingStage, setGradingStage] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const lineRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const filteredCalls = useMemo(() => {
    if (speakerFilter === 'all') return calls;
    return calls.filter((c) => c.speakerType === speakerFilter);
  }, [calls, speakerFilter]);

  const activeCall = useMemo(
    () => calls.find((c) => c.id === selectedCallId) ?? filteredCalls[0] ?? calls[0],
    [calls, filteredCalls, selectedCallId]
  );

  // Reset scrubber when switching calls
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setActiveHighlightId(activeCall?.highlights[0]?.id ?? null);
  }, [activeCall?.id]);

  // Simulated audio playhead progression
  useEffect(() => {
    if (!isPlaying || !activeCall) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + playbackSpeed;
        if (next >= activeCall.durationSeconds) {
          setIsPlaying(false);
          return activeCall.durationSeconds;
        }
        return next;
      });
    }, 500);
    return () => window.clearInterval(interval);
  }, [activeCall, isPlaying, playbackSpeed]);

  const overallScore = useMemo(
    () => (activeCall ? computeWeightedScore(activeCall.dimensions, rubric) : 0),
    [activeCall, rubric]
  );
  const tier = getScoreTier(overallScore);

  const jumpToTime = (seconds: number, highlightId?: string) => {
    setCurrentTime(seconds);
    if (highlightId) {
      setActiveHighlightId(highlightId);
      const matchingLine = activeCall?.transcript.find((t) => t.highlightId === highlightId);
      if (matchingLine && lineRefs.current[matchingLine.id]) {
        lineRefs.current[matchingLine.id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `https://app.letsdojo.ai/grade/free-sandbox?call=${activeCall?.id ?? 'demo'}&rubric=${rubric.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
    setCopiedLink(true);
    onNotify('Copied Free Call-Scoring Link to clipboard', 'success');
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRunElgGrading = () => {
    if (!elgTranscript.trim() || gradingStage !== null) return;
    setGradingStage(0);

    const stages = [1, 2, 3];
    stages.forEach((step, idx) => {
      window.setTimeout(() => setGradingStage(step), (idx + 1) * 320);
    });

    window.setTimeout(() => {
      const graded = gradeCustomTranscript(
        elgTranscript,
        rubric,
        elgTitle.trim() || 'ELG Sandbox Call Grading'
      );
      setGradingStage(null);
      onAddGradedCall(graded);
      onSelectCall(graded.id);
      onToggleElg(false);
      onNotify(
        `Graded "${graded.title}" — ${computeWeightedScore(graded.dimensions, rubric)}/100`,
        'success'
      );
    }, 1250);
  };

  const handleUploadSampleAudio = () => {
    setElgTitle('Uploaded Call Recording — Meridian RevOps (mp3)');
    setElgTranscript(ELG_SAMPLE_TRANSCRIPTS[0].transcript);
    onNotify('Audio file transcribed & loaded into ELG Call Grader', 'info');
  };

  const progressPct = activeCall
    ? Math.min(100, Math.round((currentTime / Math.max(1, activeCall.durationSeconds)) * 100))
    : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Top Action Bar: Mode Toggle + Shareable ELG Link */}
      <div className="dojo-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleElg(false)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
              !elgOpen
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
            }`}
          >
            Team Call Library ({calls.length})
          </button>
          <button
            type="button"
            onClick={() => onToggleElg(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
              elgOpen
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Free Call-Scoring Link (ELG Mode)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-black/30 px-3 py-1.5 font-mono text-[11px] text-zinc-500">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            app.letsdojo.ai/grade/free-sandbox
          </div>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08]"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedLink ? 'Copied Link' : 'Copy ELG Link'}
          </button>
        </div>
      </div>

      {/* ELG Free Call-Scoring Link Sandbox Panel */}
      {elgOpen ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="dojo-surface rounded-2xl p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 dark:border-white/[0.08] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <Sparkles className="h-3 w-3" />
                External Growth Loop · Public Sandbox
              </div>
              <h2 className="mt-2 text-base font-semibold text-zinc-900 dark:text-white">
                Instant Free Call-Scoring Link
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Prospects drop a recording or paste any transcript to receive an instant 0–100 Letsdojo scorecard against your playbook.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {ELG_SAMPLE_TRANSCRIPTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setElgTitle(sample.label);
                    setElgTranscript(sample.transcript);
                  }}
                  className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:border-indigo-500/40"
                >
                  Load: {sample.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleUploadSampleAudio}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
              >
                <FileAudio className="h-3.5 w-3.5" />
                Simulate Audio Drop (.mp3)
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                  Call Title / Account
                </label>
                <input
                  value={elgTitle}
                  onChange={(e) => setElgTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0d0d12] px-3.5 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                  Transcript (Prefix lines with Rep: and Buyer:)
                </label>
                <textarea
                  rows={8}
                  value={elgTranscript}
                  onChange={(e) => setElgTranscript(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0d0d12] p-3.5 font-mono text-xs leading-relaxed text-zinc-900 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50/80 dark:bg-white/[0.02] p-4 lg:col-span-4">
              <div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Active Playbook Weights
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500">{rubric.name}</p>
                <div className="mt-3 space-y-2">
                  {(Object.keys(rubric.weights) as RubricDimensionKey[]).map((key) => (
                    <div key={key} className="flex items-center justify-between text-xs">
                      <span className="text-zinc-600 dark:text-zinc-300">
                        {DIMENSION_META[key].label}
                      </span>
                      <span className="font-mono font-semibold text-indigo-500">
                        {rubric.weights[key]}%
                      </span>
                    </div>
                  ))}
                </div>

                {gradingStage !== null && (
                  <div className="mt-4 space-y-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3">
                    {[
                      'Diarizing speaker turns...',
                      'Detecting pricing & budget objections...',
                      'Computing weighted rubric score...',
                      'Building waveform highlights...',
                    ].map((stepLabel, idx) => (
                      <div
                        key={stepLabel}
                        className={`flex items-center gap-2 text-[11px] ${
                          gradingStage >= idx
                            ? 'text-indigo-600 dark:text-indigo-300 font-medium'
                            : 'text-zinc-400'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            gradingStage > idx
                              ? 'bg-emerald-500'
                              : gradingStage === idx
                                ? 'bg-indigo-500 animate-ping'
                                : 'bg-zinc-400'
                          }`}
                        />
                        {stepLabel}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleRunElgGrading}
                disabled={gradingStage !== null || !elgTranscript.trim()}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-emerald-600/25 transition-colors hover:bg-emerald-500 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {gradingStage !== null ? 'Grading Call...' : 'Grade Call & Generate Scorecard'}
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        /* Main Call Scoring Split Workbench */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Rail: Call Queue */}
          <div className="dojo-surface flex flex-col rounded-2xl p-3.5 lg:col-span-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                100% Graded Calls
              </span>
              <div className="flex rounded-lg border border-zinc-200 dark:border-white/10 p-0.5">
                {(['all', 'human', 'ai-agent'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSpeakerFilter(f)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      speakerFilter === f
                        ? 'bg-indigo-600 text-white'
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {f === 'all' ? 'All' : f === 'human' ? 'Human' : 'AI Voice'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-0.5">
              {filteredCalls.map((call) => {
                const callScore = computeWeightedScore(call.dimensions, rubric);
                const selected = call.id === activeCall?.id;
                return (
                  <button
                    key={call.id}
                    type="button"
                    onClick={() => onSelectCall(call.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? 'border-indigo-500/50 bg-indigo-500/[0.08] ring-1 ring-indigo-500/20'
                        : 'border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] hover:border-zinc-300 dark:hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {call.speakerType === 'ai-agent' ? (
                            <Bot className="h-3.5 w-3.5 shrink-0 text-cyan-500" />
                          ) : (
                            <User className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                          )}
                          <span className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                            {call.title}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-zinc-500">
                          {call.repName} · {call.durationLabel} · {call.recordedAt}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                          callScore >= 85
                            ? 'text-emerald-500'
                            : callScore >= 72
                              ? 'text-indigo-500'
                              : 'text-amber-500'
                        }`}
                      >
                        {callScore}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="rounded bg-zinc-200/70 dark:bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-600 dark:text-zinc-300">
                        {call.outcome}
                      </span>
                      {!call.compliancePass && (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-500">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Drift Alert
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Deep Interactive Call Inspector */}
          {activeCall && (
            <div className="space-y-4 lg:col-span-8">
              {/* Top Call Overview & Score Ring */}
              <div className="dojo-surface rounded-2xl p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <ScoreRing score={overallScore} size={82} strokeWidth={6} label="Score" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${tier.badgeClass}`}>
                          {tier.label}
                        </span>
                        <span className="rounded-md border border-zinc-200 dark:border-white/10 px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                          {activeCall.outcome}
                        </span>
                        {activeCall.speakerType === 'ai-agent' && (
                          <span className="rounded-md bg-cyan-500/12 px-2 py-0.5 font-mono text-[10px] font-medium text-cyan-600 dark:text-cyan-400">
                            AI Agent · {activeCall.latencyMs ?? 280}ms latency
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1.5 text-base font-semibold text-zinc-900 dark:text-white">
                        {activeCall.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {activeCall.repName} ({activeCall.repRole}) · {activeCall.account} ·{' '}
                        {activeCall.dealValue}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPracticeInRoleplay(activeCall.linkedRoleplayScenarioId)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    Practice in Roleplay
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-3 rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] px-3.5 py-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                  {activeCall.executiveSummary}
                </p>
              </div>

              {/* Interactive Audio Waveform & Clickable Timeline Highlights Scrubber */}
              <div className="dojo-surface rounded-2xl p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition-colors hover:bg-indigo-500"
                      aria-label={isPlaying ? 'Pause call playback' : 'Play call playback'}
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                      )}
                    </button>
                    <div>
                      <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-white tabular-nums">
                        {formatClock(currentTime)} / {activeCall.durationLabel}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        Click any bar or moment marker to jump playhead &amp; transcript
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-zinc-500">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Rep ({activeCall.talkRatioRep}%)
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-zinc-500">
                      <span className="h-2 w-2 rounded-full bg-indigo-500" />
                      Buyer ({100 - activeCall.talkRatioRep}%)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPlaybackSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))
                      }
                      className="rounded-lg border border-zinc-200 dark:border-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      {playbackSpeed}x
                    </button>
                  </div>
                </div>

                {/* Dual-Track Clickable Waveform */}
                <div className="relative rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-black/35 px-3 py-4">
                  <div className="flex h-16 items-center gap-[3px]">
                    {activeCall.waveform.map((bar, idx) => {
                      const barPct = (idx / activeCall.waveform.length) * 100;
                      const barSeconds = Math.round(
                        (idx / activeCall.waveform.length) * activeCall.durationSeconds
                      );
                      const played = barPct <= progressPct;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => jumpToTime(barSeconds)}
                          title={`Jump to ${formatClock(barSeconds)}`}
                          className="group flex h-full flex-1 flex-col items-center justify-center gap-[2px]"
                        >
                          <span
                            className={`w-full rounded-full transition-colors ${
                              played
                                ? 'bg-emerald-500'
                                : 'bg-emerald-500/25 group-hover:bg-emerald-500/60'
                            }`}
                            style={{ height: `${Math.max(12, Math.round(bar.rep * 0.52))}%` }}
                          />
                          <span
                            className={`w-full rounded-full transition-colors ${
                              played
                                ? 'bg-indigo-500'
                                : 'bg-indigo-500/25 group-hover:bg-indigo-500/60'
                            }`}
                            style={{ height: `${Math.max(12, Math.round(bar.buyer * 0.52))}%` }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Clickable Coaching Highlight Markers */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeCall.highlights.map((hl) => {
                    const style = MOMENT_STYLE[hl.kind];
                    const selected = activeHighlightId === hl.id;
                    return (
                      <button
                        key={hl.id}
                        type="button"
                        onClick={() => jumpToTime(hl.timeSeconds, hl.id)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition-all ${
                          selected
                            ? 'border-indigo-500 bg-indigo-500/12 text-zinc-900 dark:text-white ring-1 ring-indigo-500/30'
                            : 'border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.02] text-zinc-600 dark:text-zinc-300 hover:border-indigo-500/40'
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                        <span className="font-mono text-[10px] text-zinc-400">{hl.timeLabel}</span>
                        <span className="font-medium">{hl.title}</span>
                        <span
                          className={`font-mono text-[10px] font-semibold ${
                            hl.scoreImpact >= 0 ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {hl.scoreImpact >= 0 ? `+${hl.scoreImpact}` : hl.scoreImpact}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rubric Scorecard + Synced Transcript */}
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                {/* Rubric Breakdown */}
                <div className="dojo-surface rounded-2xl p-4 xl:col-span-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                      Playbook Rubric Breakdown
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-400">
                      Weighted dynamically
                    </span>
                  </div>
                  {(Object.keys(activeCall.dimensions) as RubricDimensionKey[]).map((key) => {
                    const detail = activeCall.dimensions[key];
                    const meta = DIMENSION_META[key];
                    const weight = rubric.weights[key];
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] p-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {meta.label}
                            </span>
                            <span className="ml-2 font-mono text-[10px] text-zinc-400">
                              {weight}% wt
                            </span>
                          </div>
                          <span className="font-mono text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                            {detail.score}/100
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/[0.08]">
                          <div
                            className={`h-full rounded-full ${
                              detail.score >= 85
                                ? 'bg-emerald-500'
                                : detail.score >= 70
                                  ? 'bg-indigo-500'
                                  : 'bg-amber-500'
                            }`}
                            style={{ width: `${detail.score}%` }}
                          />
                        </div>
                        <p className="mt-2 text-[11px] text-zinc-600 dark:text-zinc-300">
                          {detail.evidence}
                        </p>
                        <div className="mt-1.5 inline-flex items-start gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
                          <span>{detail.coachingTip}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Synced Transcript with Coaching Moments */}
                <div className="dojo-surface flex flex-col rounded-2xl p-4 xl:col-span-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                      Synced Call Transcript
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-400">
                      {activeCall.transcript.length} turns
                    </span>
                  </div>
                  <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
                    {activeCall.transcript.map((line) => {
                      const matchedHighlight = activeCall.highlights.find(
                        (h) => h.id === line.highlightId
                      );
                      const isActive =
                        (line.highlightId && line.highlightId === activeHighlightId) ||
                        Math.abs(currentTime - line.timeSeconds) < 15;

                      return (
                        <div
                          key={line.id}
                          ref={(el) => {
                            lineRefs.current[line.id] = el;
                          }}
                          onClick={() => jumpToTime(line.timeSeconds, line.highlightId)}
                          className={`cursor-pointer rounded-xl border p-3 transition-all ${
                            isActive
                              ? 'border-indigo-500/50 bg-indigo-500/[0.08]'
                              : 'border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] hover:border-zinc-300 dark:hover:border-white/15'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[11px] font-semibold ${
                                line.speaker === 'Buyer'
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : line.speaker === 'AI Agent'
                                    ? 'text-cyan-600 dark:text-cyan-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {line.speakerName}
                            </span>
                            <span className="font-mono text-[10px] text-zinc-400">
                              {line.timeLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                            {line.text}
                          </p>
                          {matchedHighlight && (
                            <div
                              className={`mt-2 inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-medium ${
                                MOMENT_STYLE[matchedHighlight.kind].chip
                              }`}
                            >
                              <span>{matchedHighlight.title}</span>
                              <span>·</span>
                              <span>{matchedHighlight.summary}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
