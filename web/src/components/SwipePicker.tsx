import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

interface SwipePickerProps {
  values: number[];
  value: number;
  onChange: (value: number) => void;
  formatLabel?: (value: number) => string;
  ariaLabel: string;
  /** 每個刻度寬度（px） */
  itemWidth?: number;
  /** 點選中間數字直接輸入時，是否只允許整數 */
  integer?: boolean;
  /** 選中數字右下角的小字單位（不影響數字置中） */
  activeSuffix?: string;
}

const EPS = 1e-9;

function nearestIndex(values: number[], target: number): number {
  if (values.length === 0 || !Number.isFinite(target)) return 0;
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < values.length; i++) {
    const diff = Math.abs(values[i] - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return best;
}

/**
 * 左右滑動的刻度選擇器：
 * - 手指左右撥動調整數值，放開自動對齊刻度
 * - 選到的數字放大顯示在中間；點一下可直接輸入
 */
export function SwipePicker({
  values,
  value,
  onChange,
  formatLabel = (v) => String(v),
  ariaLabel,
  itemWidth = 56,
  integer = false,
  activeSuffix = '',
}: SwipePickerProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const programmaticRef = useRef(false);
  const userScrollingRef = useRef(false);
  const idleTimerRef = useRef<number | null>(null);
  const lastEmittedRef = useRef<number>(value);
  const mountedRef = useRef(false);
  const [editing, setEditing] = useState(false);

  // 不在刻度上的數值（手動輸入、帶入舊紀錄）插進刻度列，避免顯示成最接近的刻度。
  // 只在非滑動時加入，且刻度規則改變前一直保留，滑動中刻度位置才不會跳動。
  const baseKey = values.slice(0, 3).join(',');
  const extrasRef = useRef<{ key: string; list: number[] }>({ key: baseKey, list: [] });
  if (extrasRef.current.key !== baseKey) {
    extrasRef.current = { key: baseKey, list: [] };
  }
  if (
    !userScrollingRef.current &&
    Number.isFinite(value) &&
    !values.some((v) => Math.abs(v - value) < EPS) &&
    !extrasRef.current.list.some((v) => Math.abs(v - value) < EPS)
  ) {
    extrasRef.current = { key: baseKey, list: [...extrasRef.current.list, value] };
  }
  const extras = extrasRef.current.list;
  const allValues = useMemo(
    () => (extras.length ? [...values, ...extras].sort((a, b) => a - b) : values),
    [values, extras]
  );

  const activeIndex = nearestIndex(allValues, value);

  const scrollToIndex = useCallback(
    (index: number, smooth: boolean) => {
      const el = scrollerRef.current;
      if (!el) return;
      const target = index * itemWidth;
      if (Math.abs(el.scrollLeft - target) < 1) return;
      programmaticRef.current = true;
      el.scrollTo({ left: target, behavior: smooth ? 'smooth' : 'auto' });
    },
    [itemWidth]
  );

  // 外部改變數值（+/- 按鈕、輸入、帶入上次紀錄）時，刻度跟著移動
  useLayoutEffect(() => {
    if (userScrollingRef.current) return;
    lastEmittedRef.current = value;
    scrollToIndex(activeIndex, mountedRef.current);
    mountedRef.current = true;
  }, [activeIndex, value, allValues, scrollToIndex]);

  useEffect(
    () => () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    },
    []
  );

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;

    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      programmaticRef.current = false;
      userScrollingRef.current = false;
    }, 160);

    if (programmaticRef.current) return;

    userScrollingRef.current = true;
    if (editing) setEditing(false);
    const idx = Math.max(
      0,
      Math.min(allValues.length - 1, Math.round(el.scrollLeft / itemWidth))
    );
    const next = allValues[idx];
    if (next !== undefined && next !== lastEmittedRef.current) {
      lastEmittedRef.current = next;
      onChange(next);
    }
  };

  // 手指一碰到就交給使用者控制（中斷進行中的自動捲動）
  const handlePointerDown = () => {
    programmaticRef.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setEditing(true);
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const idx = Math.max(
      0,
      Math.min(allValues.length - 1, activeIndex + (e.key === 'ArrowRight' ? 1 : -1))
    );
    onChange(allValues[idx]);
  };

  const commitEdit = (raw: string) => {
    setEditing(false);
    const n = integer ? parseInt(raw, 10) : parseFloat(raw);
    if (Number.isFinite(n) && n >= 0) onChange(Math.round(n * 100) / 100);
  };

  const sidePad = `calc(50% - ${itemWidth / 2}px)`;
  const editorWidth = itemWidth + 28;

  return (
    <div className="relative min-w-0 flex-1">
      <div
        ref={scrollerRef}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuenow={value}
        aria-valuemin={allValues[0]}
        aria-valuemax={allValues[allValues.length - 1]}
        aria-valuetext={formatLabel(value)}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onTouchStart={handlePointerDown}
        onKeyDown={handleKeyDown}
        className="no-scrollbar relative flex h-14 snap-x snap-mandatory overflow-x-auto overscroll-contain rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-app-accent/40"
        style={{
          maskImage:
            'linear-gradient(to right, transparent, #000 20%, #000 80%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, #000 20%, #000 80%, transparent)',
        }}
      >
        <div aria-hidden className="shrink-0" style={{ width: sidePad }} />
        {allValues.map((v, i) => {
          const distance = Math.abs(i - activeIndex);
          const sizeClass =
            distance === 0
              ? 'text-[34px] font-bold tracking-tight text-app-accent'
              : distance === 1
                ? 'text-[15px] font-semibold text-app-muted'
                : 'text-[13px] font-medium text-app-muted/50';
          return (
            <button
              key={`${v}-${i}`}
              type="button"
              tabIndex={-1}
              onClick={() => (distance === 0 ? setEditing(true) : onChange(v))}
              aria-label={distance === 0 ? `${formatLabel(v)}，點一下直接輸入` : undefined}
              className={`flex shrink-0 snap-center items-end justify-center whitespace-nowrap pb-3 tabular-nums leading-none transition-[font-size,color] duration-150 ${sizeClass}`}
              style={{ width: itemWidth }}
            >
              {distance === 0 && activeSuffix ? (
                <span className="relative inline-block">
                  {formatLabel(v)}
                  <span className="absolute bottom-px left-full ml-[3px] text-[13px] font-semibold tracking-normal">
                    {activeSuffix}
                  </span>
                </span>
              ) : (
                formatLabel(v)
              )}
            </button>
          );
        })}
        <div aria-hidden className="shrink-0" style={{ width: sidePad }} />
      </div>

      {/* 點中間數字：直接輸入 */}
      {editing && (
        <input
          type="number"
          inputMode={integer ? 'numeric' : 'decimal'}
          step="any"
          autoFocus
          defaultValue={Number.isFinite(value) ? value : ''}
          onFocus={(e) => e.target.select()}
          onBlur={(e) => commitEdit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitEdit((e.target as HTMLInputElement).value);
            } else if (e.key === 'Escape') {
              setEditing(false);
            }
          }}
          aria-label={`${ariaLabel}（直接輸入）`}
          className="absolute inset-y-0 left-1/2 z-10 -translate-x-1/2 rounded-2xl bg-app-surface text-center text-[34px] font-bold tracking-tight tabular-nums text-app-accent shadow-ios-sm outline-none ring-2 ring-app-accent/50"
          style={{ width: editorWidth }}
        />
      )}
    </div>
  );
}
