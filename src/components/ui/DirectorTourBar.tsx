import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import type { PageId } from '../../types/letsdojo';

export interface TourStep {
  page: PageId;
  title: string;
  talkingPoint: string;
  actionLabel?: string;
}

export const DIRECTOR_TOUR_STEPS: TourStep[] = [
  {
    page: 'overview',
    title: '0. Executive Command Center',
    talkingPoint:
      'Show 100% call QA coverage vs. 4% manual sampling and unified Human + AI parity across the revenue org.',
  },
  {
    page: 'roleplay',
    title: '1. AI Roleplay Studio (Pre-Call)',
    talkingPoint:
      'Click "Speak Turn" or a tactical quick-play — try the Discount Trap vs. Executive Brevity to show real-time confidence scoring.',
  },
  {
    page: 'scoring',
    title: '2. 100% Call Scoring + ELG Sandbox',
    talkingPoint:
      'Scrub the interactive waveform markers, jump to transcript moments, then open "Free Call-Scoring Link (ELG Mode)" to grade any transcript live.',
  },
  {
    page: 'copilot',
    title: '3. Live Call Copilot HUD (In-Call)',
    talkingPoint:
      'Hit "Stream Live Call" or inject a "Budget Freeze" curveball — click "Use / Deliver Line Live" to watch buyer sentiment shift to Demo Booked.',
  },
  {
    page: 'voice-qa',
    title: '4. AI Voice Agent QA (Parity)',
    talkingPoint:
      'Compare Human AEs vs. AI Voice Agents on the same rubric and push the guardrail patch on the "SOC2 Type III" hallucination alert.',
  },
];

interface DirectorTourBarProps {
  stepIndex: number;
  onStep: (idx: number) => void;
  onClose: () => void;
}

export function DirectorTourBar({ stepIndex, onStep, onClose }: DirectorTourBarProps) {
  const step = DIRECTOR_TOUR_STEPS[stepIndex];
  if (!step) return null;

  return (
    <div className="fixed bottom-5 left-1/2 z-40 w-[min(92vw,680px)] -translate-x-1/2 rounded-2xl border border-indigo-500/35 bg-white/95 dark:bg-[#13131b]/95 p-3.5 shadow-2xl dojo-glass">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                Director Walkthrough · {step.title}
              </span>
              <span className="font-mono text-[10px] text-indigo-500">
                {stepIndex + 1}/{DIRECTOR_TOUR_STEPS.length}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
              {step.talkingPoint}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => onStep(stepIndex - 1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 disabled:opacity-35"
            aria-label="Previous walkthrough step"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={stepIndex >= DIRECTOR_TOUR_STEPS.length - 1}
            onClick={() => onStep(stepIndex + 1)}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-medium text-white disabled:opacity-35"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10"
            aria-label="Exit walkthrough"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
