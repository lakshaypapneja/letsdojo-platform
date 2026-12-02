import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BuyerMood,
  RoleplayMessage,
  RoleplayScenario,
  RoleplaySessionRecord,
} from '../types/letsdojo';
import { VoiceWaveform } from '../components/ui/VoiceWaveform';
import { ScoreRing } from '../components/ui/ScoreRing';
import { buildRoleplayVerdict, evaluateRoleplayTurn } from '../utils/scoringEngine';

interface RoleplayPageProps {
  scenarios: RoleplayScenario[];
  selectedScenarioId: string;
  onSelectScenario: (id: string) => void;
  history: RoleplaySessionRecord[];
  onSaveSession: (record: RoleplaySessionRecord) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const MOODS: BuyerMood[] = ['Guarded', 'Analytical', 'Time-Pressed'];

export function RoleplayPage({
  scenarios,
  selectedScenarioId,
  onSelectScenario,
  history,
  onSaveSession,
  onNotify,
}: RoleplayPageProps) {
  const scenario = useMemo(
    () => scenarios.find((s) => s.id === selectedScenarioId) ?? scenarios[0],
    [scenarios, selectedScenarioId]
  );

  const [mood, setMood] = useState<BuyerMood>(scenario.defaultMood);
  const [messages, setMessages] = useState<RoleplayMessage[]>([]);
  const [confidence, setConfidence] = useState<number>(52);
  const [confidenceHistory, setConfidenceHistory] = useState<number[]>([52]);
  const [activeSpeaker, setActiveSpeaker] = useState<'buyer' | 'rep' | 'idle'>('idle');
  const [isBuyerThinking, setIsBuyerThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const [voiceAudioEnabled, setVoiceAudioEnabled] = useState(false);
  const [simulatingMic, setSimulatingMic] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState<RoleplaySessionRecord | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset stage cleanly whenever scenario changes
  useEffect(() => {
    setMood(scenario.defaultMood);
    setConfidence(52);
    setConfidenceHistory([52]);
    setSessionCompleted(null);
    setDraft('');
    setIsBuyerThinking(false);
    setMessages([
      {
        id: `init-${scenario.id}`,
        speaker: 'buyer',
        text: scenario.openingBuyerLine,
        timestamp: '00:08',
        sentimentLabel: scenario.defaultMood,
      },
    ]);
    setActiveSpeaker('buyer');
    const timer = window.setTimeout(() => setActiveSpeaker('idle'), 1400);
    return () => window.clearTimeout(timer);
  }, [scenario]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isBuyerThinking]);

  const speakIfEnabled = (text: string) => {
    if (!voiceAudioEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors in restricted environments
    }
  };

  const repTurnsCount = messages.filter((m) => m.speaker === 'rep').length;
  const currentQuickOptions =
    scenario.tacticalOptionsByTurn[
      Math.min(repTurnsCount, scenario.tacticalOptionsByTurn.length - 1)
    ] ?? [];

  const handleReset = () => {
    setConfidence(52);
    setConfidenceHistory([52]);
    setSessionCompleted(null);
    setDraft('');
    setIsBuyerThinking(false);
    setMessages([
      {
        id: `init-${scenario.id}-${Date.now()}`,
        speaker: 'buyer',
        text: scenario.openingBuyerLine,
        timestamp: '00:08',
        sentimentLabel: mood,
      },
    ]);
    setActiveSpeaker('buyer');
    window.setTimeout(() => setActiveSpeaker('idle'), 1200);
    onNotify(`Reset "${scenario.category}" simulation`, 'info');
  };

  const sendRepTurn = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isBuyerThinking || sessionCompleted) return;

    const repTurnNum = messages.filter((m) => m.speaker === 'rep').length;
    const secs = (repTurnNum + 1) * 32;
    const ts = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(
      2,
      '0'
    )}`;

    const evaluation = evaluateRoleplayTurn({
      scenario,
      repText: trimmed,
      turnIndex: repTurnNum,
      mood,
      currentConfidence: confidence,
    });

    const repMsg: RoleplayMessage = {
      id: `rep-${Date.now()}`,
      speaker: 'rep',
      text: trimmed,
      timestamp: ts,
      coachNote: evaluation.coachNote,
      scoreDelta: evaluation.scoreDelta,
    };

    setMessages((prev) => [...prev, repMsg]);
    setDraft('');
    setActiveSpeaker('rep');
    setIsBuyerThinking(true);

    window.setTimeout(() => {
      setActiveSpeaker('buyer');
      const buyerSecs = secs + 18;
      const buyerTs = `${String(Math.floor(buyerSecs / 60)).padStart(2, '0')}:${String(
        buyerSecs % 60
      ).padStart(2, '0')}`;

      const buyerMsg: RoleplayMessage = {
        id: `buyer-${Date.now()}`,
        speaker: 'buyer',
        text: evaluation.buyerReply,
        timestamp: buyerTs,
        sentimentLabel: evaluation.sentimentLabel,
      };

      setMessages((prev) => [...prev, buyerMsg]);
      setConfidence(evaluation.nextConfidence);
      setConfidenceHistory((prev) => [...prev, evaluation.nextConfidence]);
      setIsBuyerThinking(false);
      speakIfEnabled(evaluation.buyerReply);

      window.setTimeout(() => setActiveSpeaker('idle'), 1600);
    }, 650);
  };

  const handleSimulateVoiceInput = () => {
    if (simulatingMic || isBuyerThinking || sessionCompleted) return;
    setSimulatingMic(true);
    setActiveSpeaker('rep');
    const suggested = currentQuickOptions[0]?.text ??
      'Fair point — roughly how many hours a week are managers spending scoring calls manually right now?';
    window.setTimeout(() => {
      setSimulatingMic(false);
      sendRepTurn(suggested);
    }, 850);
  };

  const handleFinishSession = () => {
    if (repTurnsCount === 0) {
      onNotify('Send at least one turn before grading the session', 'warning');
      return;
    }
    const repChars = messages
      .filter((m) => m.speaker === 'rep')
      .reduce((acc, m) => acc + m.text.length, 0);
    const totalChars = Math.max(
      1,
      messages.reduce((acc, m) => acc + m.text.length, 0)
    );
    const talkRatioRep = Math.max(28, Math.min(72, Math.round((repChars / totalChars) * 100)));
    const finalScore = Math.max(
      45,
      Math.min(97, Math.round(confidence * 0.85 + (talkRatioRep <= 48 ? 14 : 5)))
    );

    const record: RoleplaySessionRecord = {
      id: `rps-${Date.now()}`,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      category: scenario.category,
      mood,
      finalScore,
      confidenceEnd: confidence,
      talkRatioRep,
      turns: repTurnsCount,
      completedAt: 'Just now',
      messages,
      verdict: buildRoleplayVerdict(messages, confidence, scenario.title),
    };

    setSessionCompleted(record);
    onSaveSession(record);
    onNotify(`Roleplay graded (${finalScore}/100) & saved to history`, 'success');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Top Scenario Selector Rail */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
        {scenarios.map((item) => {
          const active = item.id === scenario.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectScenario(item.id)}
              className={`rounded-2xl border p-3.5 text-left transition-all ${
                active
                  ? 'border-indigo-500/50 bg-indigo-500/[0.08] shadow-xs ring-1 ring-indigo-500/20'
                  : 'dojo-surface hover:border-zinc-300 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                  {item.category}
                </span>
                <span className="font-mono text-[10px] text-zinc-400">{item.difficulty}</span>
              </div>
              <div className="mt-2 truncate text-xs font-semibold text-zinc-900 dark:text-white">
                {item.buyerName} · {item.buyerRole}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-zinc-500">
                {item.company} · {item.dealSize}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Interactive Voice & Conversation Stage */}
        <div className="dojo-surface flex flex-col overflow-hidden rounded-2xl lg:col-span-8">
          {/* Buyer Voice Header + Live Waveform */}
          <div className="border-b border-zinc-200 dark:border-white/[0.08] bg-zinc-50/70 dark:bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
                  {scenario.buyerName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-[#111116] ${
                      activeSpeaker === 'buyer'
                        ? 'bg-indigo-400 animate-ping'
                        : 'bg-emerald-500'
                    }`}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                      {scenario.buyerName}
                    </span>
                    <span className="rounded-md border border-zinc-200 dark:border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                      AI Buyer Persona
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {scenario.buyerRole} @ {scenario.company} · {scenario.dealSize}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Mood Selector */}
                <div className="flex items-center rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-black/20 p-0.5">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMood(m)}
                      className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                        mood === m
                          ? 'bg-indigo-600 text-white'
                          : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setVoiceAudioEnabled((v) => !v)}
                  title="Toggle browser TTS voice output"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.08]"
                >
                  {voiceAudioEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-indigo-500" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  title="Restart roleplay"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.08]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Live Waveform Strip */}
            <div className="mt-3 flex items-center gap-4 rounded-xl border border-zinc-200/80 dark:border-white/[0.07] bg-white/80 dark:bg-black/35 px-3.5 py-2">
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`h-2 w-2 rounded-full ${
                    activeSpeaker === 'buyer'
                      ? 'bg-indigo-500 animate-pulse'
                      : activeSpeaker === 'rep'
                        ? 'bg-emerald-500 animate-pulse'
                        : 'bg-zinc-400'
                  }`}
                />
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {activeSpeaker === 'buyer'
                    ? `${scenario.buyerName.split(' ')[0]} Speaking`
                    : activeSpeaker === 'rep'
                      ? simulatingMic
                        ? 'Capturing Voice...'
                        : 'Rep Turn'
                      : 'Voice Channel Ready'}
                </span>
              </div>
              <VoiceWaveform
                active={activeSpeaker !== 'idle' || isBuyerThinking}
                speaker={activeSpeaker}
                bars={44}
                height={34}
              />
            </div>
          </div>

          {/* Conversation Stream */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4 max-h-[380px] min-h-[290px]">
            <AnimatePresence initial={false}>
              {messages.map((msg) => {
                const isRep = msg.speaker === 'rep';
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex flex-col ${isRep ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                        isRep
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                          : 'border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.04] text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-4 text-[10px] opacity-75">
                        <span className="font-semibold">
                          {isRep ? 'You (Account Executive)' : scenario.buyerName}
                        </span>
                        <span className="font-mono">{msg.timestamp}</span>
                      </div>
                      <p>{msg.text}</p>
                    </div>

                    {isRep && msg.coachNote && (
                      <div className="mt-1.5 flex max-w-[85%] items-center gap-2 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#16161d] px-2.5 py-1.5 text-[11px]">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            (msg.scoreDelta ?? 0) >= 0
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {(msg.scoreDelta ?? 0) >= 0 ? `+${msg.scoreDelta}` : msg.scoreDelta} pts
                        </span>
                        <span className="text-zinc-600 dark:text-zinc-300">{msg.coachNote}</span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {isBuyerThinking && (
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="inline-flex gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.15s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.3s]" />
                </span>
                {scenario.buyerName} is responding...
              </div>
            )}

            {sessionCompleted && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ScoreRing score={sessionCompleted.finalScore} size={64} strokeWidth={5} label="Dojo" />
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <Award className="h-4 w-4" />
                        Session Graded &amp; Saved
                      </div>
                      <p className="mt-1 max-w-lg text-xs text-zinc-700 dark:text-zinc-200">
                        {sessionCompleted.verdict}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-3 py-1.5 text-xs font-medium hover:opacity-90"
                  >
                    Drill Again
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Tactical Quick Plays + Custom Response Composer */}
          <div className="border-t border-zinc-200 dark:border-white/[0.08] bg-zinc-50/70 dark:bg-white/[0.02] p-4 space-y-3">
            {!sessionCompleted && (
              <>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                      Test a Tactical Move (or type your own response below)
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">
                      Turn {repTurnsCount + 1}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                    {currentQuickOptions.map((opt) => {
                      const badgeStyle =
                        opt.quality === 'strong'
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          : opt.quality === 'trap'
                            ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                            : 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-400';

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isBuyerThinking}
                          onClick={() => sendRepTurn(opt.text)}
                          className="group rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111116] p-2.5 text-left transition-all hover:border-indigo-500/40 hover:shadow-xs disabled:opacity-50"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">
                              {opt.label}
                            </span>
                            <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${badgeStyle}`}>
                              {opt.strategy}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-zinc-500">
                            {opt.text}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendRepTurn(draft);
                  }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={handleSimulateVoiceInput}
                    disabled={isBuyerThinking || simulatingMic}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                      simulatingMic
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-zinc-700 dark:text-zinc-200 hover:border-indigo-500/40'
                    }`}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>{simulatingMic ? 'Listening...' : 'Speak Turn'}</span>
                  </button>

                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type your response to handle the buyer objection..."
                    className="w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0d0d12] px-3.5 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={!draft.trim() || isBuyerThinking}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>

                  <button
                    type="button"
                    onClick={handleFinishSession}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Finish &amp; Grade
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* Right: Live Confidence Telemetry, Brief & Session History */}
        <div className="space-y-4 lg:col-span-4">
          {/* Confidence Progression Card */}
          <div className="dojo-surface rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Deal Momentum &amp; Confidence
                </div>
                <div className="text-[11px] text-zinc-500">
                  Real-time buyer receptivity across turns
                </div>
              </div>
              <ScoreRing score={confidence} size={64} strokeWidth={5} label="Conf" />
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1.5">
                <span>Progression Trajectory</span>
                <span className="font-mono text-indigo-500">
                  {confidenceHistory.join(' → ')}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/[0.08]">
                <motion.div
                  className={`h-full rounded-full ${
                    confidence >= 78
                      ? 'bg-emerald-500'
                      : confidence >= 58
                        ? 'bg-indigo-500'
                        : 'bg-rose-500'
                  }`}
                  animate={{ width: `${confidence}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-zinc-200 dark:border-white/[0.06] pt-3">
              <div>
                <div className="text-[10px] text-zinc-500">Buyer Mood</div>
                <div className="mt-0.5 text-xs font-semibold text-zinc-900 dark:text-white">
                  {mood}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Turns</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-white">
                  {repTurnsCount}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Target</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-emerald-500">
                  80+ pts
                </div>
              </div>
            </div>
          </div>

          {/* Scenario Brief & Win Signals */}
          <div className="dojo-surface rounded-2xl p-4">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Mission Objective
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {scenario.objective}
            </p>
            <div className="mt-3 rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Buyer Intelligence
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                {scenario.buyerPersonaNote}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {scenario.keySignals.map((sig) => (
                <span
                  key={sig}
                  className="rounded-lg border border-indigo-500/20 bg-indigo-500/8 px-2 py-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-300"
                >
                  {sig}
                </span>
              ))}
            </div>
          </div>

          {/* Completed Roleplays */}
          <div className="dojo-surface rounded-2xl p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-white">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                Recent Roleplay Drills
              </h3>
              <span className="font-mono text-[10px] text-zinc-400">{history.length} saved</span>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {history.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/60 dark:bg-white/[0.02] px-3 py-2"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {rec.category} · {rec.mood}
                    </div>
                    <div className="truncate text-[10px] text-zinc-500">
                      {rec.completedAt} · {rec.turns} turns · {rec.talkRatioRep}% talk
                    </div>
                  </div>
                  <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {rec.finalScore}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
