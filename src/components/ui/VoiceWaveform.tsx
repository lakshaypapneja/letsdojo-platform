import { useEffect, useState } from 'react';

interface VoiceWaveformProps {
  active: boolean;
  speaker: 'buyer' | 'rep' | 'ai' | 'idle';
  bars?: number;
  height?: number;
}

export function VoiceWaveform({
  active,
  speaker,
  bars = 36,
  height = 44,
}: VoiceWaveformProps) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 1000);
    }, 95);
    return () => window.clearInterval(id);
  }, [active]);

  const barColor =
    speaker === 'rep'
      ? 'bg-emerald-500'
      : speaker === 'ai'
        ? 'bg-cyan-400'
        : speaker === 'buyer'
          ? 'bg-indigo-500'
          : 'bg-zinc-300 dark:bg-zinc-700';

  return (
    <div
      className="flex items-center justify-center gap-[3px] w-full overflow-hidden"
      style={{ height }}
      aria-hidden="true"
    >
      {Array.from({ length: bars }, (_, idx) => {
        const centerDist = Math.abs(idx - bars / 2) / (bars / 2);
        const envelope = 1 - centerDist * 0.62;
        const rawWave = active
          ? Math.abs(Math.sin(tick * 0.45 + idx * 0.55) * Math.cos(tick * 0.2 + idx * 0.25))
          : 0.14 + (idx % 4) * 0.04;
        const pct = active
          ? Math.max(16, Math.min(96, Math.round((0.18 + rawWave * 0.82) * envelope * 100)))
          : Math.round(rawWave * envelope * 100);

        return (
          <span
            key={idx}
            className={`w-[3px] rounded-full transition-all duration-100 ${barColor} ${
              active ? 'opacity-90' : 'opacity-45'
            }`}
            style={{ height: `${pct}%` }}
          />
        );
      })}
    </div>
  );
}
