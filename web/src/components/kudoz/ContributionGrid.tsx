"use client";

import { useMemo, useState } from "react";

interface ContributionGridProps {
  transactions: { created_at: string }[];
}

export function ContributionGrid({ transactions }: ContributionGridProps) {
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number; x: number; y: number } | null>(null);

  const { grid, maxCount } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Build 12 weeks x 7 days = 84 cells
    const days: { date: Date; dateStr: string }[] = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      days.push({
        date: d,
        dateStr: d.toISOString().split("T")[0],
      });
    }

    // Count transactions per day
    const countMap = new Map<string, number>();
    for (const tx of transactions) {
      const key = new Date(tx.created_at).toISOString().split("T")[0];
      countMap.set(key, (countMap.get(key) || 0) + 1);
    }

    let max = 0;
    const gridData = days.map((day) => {
      const count = countMap.get(day.dateStr) || 0;
      if (count > max) max = count;
      return { ...day, count };
    });

    return { grid: gridData, maxCount: max || 1 };
  }, [transactions]);

  function heatLevel(count: number): number {
    if (count === 0) return 0;
    const ratio = count / maxCount;
    if (ratio <= 0.25) return 1;
    if (ratio <= 0.5) return 2;
    if (ratio <= 0.75) return 3;
    return 4;
  }

  return (
    <div className="relative">
      <div
        className="grid gap-[3px]"
        style={{
          gridTemplateRows: "repeat(7, 1fr)",
          gridAutoFlow: "column",
          gridAutoColumns: "1fr",
        }}
      >
        {grid.map((day) => (
          <div
            key={day.dateStr}
            className={`heat-${heatLevel(day.count)} w-full aspect-square rounded-sm cursor-default transition-transform hover:scale-125`}
            onMouseEnter={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setHoveredDay({
                date: day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                count: day.count,
                x: rect.left + rect.width / 2,
                y: rect.top,
              });
            }}
            onMouseLeave={() => setHoveredDay(null)}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-1.5 mt-3 justify-end text-xs text-muted-foreground">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <div key={level} className={`heat-${level} w-3 h-3 rounded-sm`} />
        ))}
        <span>More</span>
      </div>

      {/* Tooltip */}
      {hoveredDay && (
        <div
          className="fixed z-50 pointer-events-none px-2 py-1 rounded-md bg-kudoz-espresso text-white text-xs font-mono"
          style={{
            left: hoveredDay.x,
            top: hoveredDay.y - 32,
            transform: "translateX(-50%)",
          }}
        >
          {hoveredDay.date}: {hoveredDay.count} kudoz
        </div>
      )}
    </div>
  );
}
