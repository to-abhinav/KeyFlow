import React, { useMemo } from 'react';
import type { TypingSession } from '../types';

interface ActivityHeatmapProps {
  sessions: TypingSession[];
  weeks?: number;
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ sessions, weeks = 12 }) => {
  const { columns, activeDays } = useMemo(() => {
    const countsByDay = new Map<string, { count: number; minutes: number }>();
    for (const s of sessions) {
      const d = new Date(s.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const prev = countsByDay.get(key) || { count: 0, minutes: 0 };
      countsByDay.set(key, {
        count: prev.count + 1,
        minutes: prev.minutes + s.durationSec / 60,
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const totalDays = weeks * 7;
    const endDay = new Date(today);
    const startDay = new Date(today);
    startDay.setDate(endDay.getDate() - (totalDays - 1));

    const cols: Array<Array<{ key: string; label: string; count: number; minutes: number; isToday: boolean }>> = [];
    const cursor = new Date(startDay);

    for (let w = 0; w < weeks; w++) {
      const col: Array<{ key: string; label: string; count: number; minutes: number; isToday: boolean }> = [];
      for (let d = 0; d < 7; d++) {
        const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
        const info = countsByDay.get(key) || { count: 0, minutes: 0 };
        col.push({
          key,
          label: cursor.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          count: info.count,
          minutes: Math.round(info.minutes * 10) / 10,
          isToday: cursor.getTime() === today.getTime(),
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      cols.push(col);
    }

    return { columns: cols, activeDays: countsByDay.size };
  }, [sessions, weeks]);

  const getCellOpacity = (count: number) => {
    if (count === 0) return null;
    if (count === 1) return 0.3;
    if (count === 2) return 0.55;
    if (count <= 4) return 0.78;
    return 1;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
        <span>Last {weeks} weeks · {activeDays} active days</span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          {[0, 0.3, 0.55, 0.78, 1].map((op, i) => (
            <span
              key={i}
              className="inline-block h-2.5 w-2.5 rounded-[3px]"
              style={{
                backgroundColor: op === 0 ? 'var(--bg-surface-muted)' : 'var(--accent)',
                opacity: op === 0 ? 1 : op,
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {columns.map((col, wIdx) => (
          <div key={wIdx} className="flex flex-col gap-1.5">
            {col.map((cell) => {
              const op = getCellOpacity(cell.count);
              return (
                <div
                  key={cell.key}
                  title={`${cell.label}: ${cell.count} test${cell.count === 1 ? '' : 's'} (${cell.minutes}m)`}
                  className="h-3.5 w-3.5 rounded-[4px] transition-opacity"
                  style={{
                    backgroundColor: op === null ? 'var(--bg-surface-muted)' : 'var(--accent)',
                    opacity: op === null ? 1 : op,
                    outline: cell.isToday ? '1.5px solid var(--text-primary)' : 'none',
                    outlineOffset: '1px',
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
