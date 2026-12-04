import { useEffect } from 'react';
import { Pause, Play, Plus, RotateCcw, Timer, X } from 'lucide-react';

interface RestTimerBarProps {
  secondsLeft: number;
  totalSeconds: number;
  running: boolean;
  onTick: () => void;
  onToggle: () => void;
  onAddSeconds: (delta: number) => void;
  onReset: () => void;
  onClose: () => void;
}

export function RestTimerBar({
  secondsLeft,
  totalSeconds,
  running,
  onTick,
  onToggle,
  onAddSeconds,
  onReset,
  onClose,
}: RestTimerBarProps) {
  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const id = window.setInterval(onTick, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft, onTick]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct =
    totalSeconds > 0
      ? Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100))
      : 0;
  const isDone = secondsLeft === 0;

  return (
    <div className="fixed bottom-24 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 overflow-hidden rounded-card bg-app-surface shadow-2xl ring-1 ring-app-line">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isDone
                ? 'bg-app-success text-app-success-ink'
                : 'bg-app-accent-soft text-app-accent'
            }`}
          >
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-app-muted">
              {isDone ? '休息結束，準備下一組！' : '組間休息倒數'}
            </div>
            <div className="tabular-nums text-xl font-bold tracking-tight text-app-ink">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddSeconds(15)}
            className="t-btn flex h-9 items-center gap-0.5 rounded-full bg-app-bg px-3 text-xs font-semibold text-app-ink"
          >
            <Plus className="h-3.5 w-3.5" />
            15s
          </button>
          <button
            type="button"
            onClick={onToggle}
            className="t-btn flex h-9 w-9 items-center justify-center rounded-full bg-app-accent text-app-accent-ink"
            aria-label={running ? '暫停' : '繼續'}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="t-btn flex h-9 w-9 items-center justify-center rounded-full bg-app-bg text-app-ink"
            aria-label="重設"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="t-btn flex h-9 w-9 items-center justify-center rounded-full bg-app-bg text-app-muted"
            aria-label="關閉計時器"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="h-1 w-full bg-app-subtle">
        <div
          className="h-full bg-app-accent transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
