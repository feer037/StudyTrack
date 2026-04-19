import { useMemo } from 'react';
import { format, eachDayOfInterval, startOfYear, endOfYear, getDay } from 'date-fns';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function intensity(minutes) {
  if (!minutes) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 120) return 3;
  return 4;
}

const colors = [
  'bg-[#1a2235]',
  'bg-indigo-900/60',
  'bg-indigo-700/70',
  'bg-indigo-500/80',
  'bg-indigo-400',
];

export default function Heatmap({ data = {}, year = new Date().getFullYear() }) {
  const { weeks, monthLabels } = useMemo(() => {
    const start = startOfYear(new Date(year, 0, 1));
    const end = endOfYear(new Date(year, 0, 1));
    const days = eachDayOfInterval({ start, end });

    const weekArr = [];
    let week = new Array(getDay(start)).fill(null);

    for (const day of days) {
      const key = format(day, 'yyyy-MM-dd');
      week.push({ date: key, minutes: data[key] || 0 });
      if (getDay(day) === 6) {
        weekArr.push(week);
        week = [];
      }
    }
    if (week.length) weekArr.push(week);

    const labels = [];
    let lastMonth = -1;
    weekArr.forEach((w, wi) => {
      const firstDay = w.find((d) => d);
      if (firstDay) {
        const m = new Date(firstDay.date).getMonth();
        if (m !== lastMonth) {
          labels.push({ month: MONTHS[m], col: wi });
          lastMonth = m;
        }
      }
    });

    return { weeks: weekArr, monthLabels: labels };
  }, [data, year]);

  return (
    <div className="overflow-x-auto">
      <div className="inline-block">
        <div className="relative" style={{ paddingLeft: 28 }}>
          {/* Month labels */}
          <div className="flex mb-1" style={{ paddingLeft: 0 }}>
            {monthLabels.map(({ month, col }) => (
              <div
                key={month + col}
                className="absolute text-[10px] text-gray-500"
                style={{ left: 28 + col * 14 }}
              >
                {month}
              </div>
            ))}
          </div>
          <div style={{ height: 12 }} />

          <div className="flex gap-0.5">
            {/* Day labels */}
            <div className="flex flex-col gap-0.5 mr-1">
              {DAYS.map((d, i) => (
                <div key={d} className="h-3 text-[9px] text-gray-600 flex items-center">
                  {i % 2 === 1 ? d : ''}
                </div>
              ))}
            </div>

            {/* Grid */}
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-0.5">
                {Array.from({ length: 7 }).map((_, di) => {
                  const cell = week[di];
                  if (!cell) return <div key={di} className="w-3 h-3" />;
                  return (
                    <div
                      key={di}
                      className={`w-3 h-3 rounded-[2px] ${colors[intensity(cell.minutes)]} cursor-default`}
                      title={`${cell.date}: ${cell.minutes} min`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3 justify-end">
          <span className="text-[10px] text-gray-500">Less</span>
          {colors.map((c, i) => (
            <div key={i} className={`w-3 h-3 rounded-[2px] ${c}`} />
          ))}
          <span className="text-[10px] text-gray-500">More</span>
        </div>
      </div>
    </div>
  );
}
