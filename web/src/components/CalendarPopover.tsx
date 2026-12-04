import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getTodayStr } from '../utils/date';

interface CalendarPopoverProps {
  value: string; // YYYY-MM-DD
  markedDates?: Set<string>;
  onSelect: (date: string) => void;
  onClose?: () => void;
}

export function CalendarPopover({
  value,
  markedDates,
  onSelect,
  onClose,
}: CalendarPopoverProps) {
  const today = getTodayStr();
  const initialDate = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : today;
  const [viewYear, setViewYear] = useState(() => Number(initialDate.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(initialDate.slice(5, 7)) - 1); // 0-indexed

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const list: ({ date: string; day: number } | null)[] = Array.from(
      { length: startWeekday },
      () => null
    );

    const mm = String(viewMonth + 1).padStart(2, '0');
    for (let d = 1; d <= daysInMonth; d++) {
      const dd = String(d).padStart(2, '0');
      list.push({
        date: `${viewYear}-${mm}-${dd}`,
        day: d,
      });
    }
    return list;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handlePick = (date: string) => {
    onSelect(date);
    onClose?.();
  };

  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="mt-2 rounded-card border border-app-line bg-app-surface p-3.5 shadow-ios">
      {/* 月份切換列 */}
      <div className="mb-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={goPrevMonth}
          className="t-btn flex h-8 w-8 items-center justify-center rounded-full bg-app-bg text-app-ink"
          aria-label="上個月"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="text-sm font-bold text-app-ink tabular-nums">
          {viewYear} 年 {viewMonth + 1} 月
        </div>

        <button
          type="button"
          onClick={goNextMonth}
          className="t-btn flex h-8 w-8 items-center justify-center rounded-full bg-app-bg text-app-ink"
          aria-label="下個月"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* 星期標頭 */}
      <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-app-muted">
        {weekdays.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      {/* 日期網格 */}
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty_${idx}`} />;

          const isSelected = cell.date === value;
          const isToday = cell.date === today;
          const hasWorkout = markedDates?.has(cell.date);

          let btnStyle = 'text-app-ink hover:bg-app-bg';
          if (isSelected) {
            btnStyle = 'bg-app-accent text-app-accent-ink font-bold shadow-ios-sm';
          } else if (isToday) {
            btnStyle = 'bg-app-bg text-app-accent font-bold ring-1 ring-app-accent/40';
          }

          return (
            <div key={cell.date} className="flex justify-center">
              <button
                type="button"
                onClick={() => handlePick(cell.date)}
                className={`t-btn relative flex h-8 w-8 flex-col items-center justify-center rounded-full text-xs tabular-nums ${btnStyle}`}
              >
                <span>{cell.day}</span>
                {hasWorkout && !isSelected && (
                  <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-app-success" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* 底部快捷列 */}
      <div className="mt-2.5 flex items-center justify-between border-t border-app-line pt-2">
        <button
          type="button"
          onClick={() => handlePick(today)}
          className="text-xs font-semibold text-app-accent hover:underline"
        >
          回到今天
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-app-muted hover:text-app-ink"
          >
            收合月曆
          </button>
        )}
      </div>
    </div>
  );
}
