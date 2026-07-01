'use client';

import { useState } from 'react';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
  isBefore,
  startOfToday,
} from 'date-fns';

interface CalendarProps {
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
  /** If provided, only dates in this array (YYYY-MM-DD) are selectable */
  availableDates?: string[];
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Calendar({ selectedDate, onSelectDate, availableDates }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState<Date>(selectedDate ?? new Date());

  const today = startOfToday();
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const isAvailable = (date: Date): boolean => {
    if (isBefore(date, today)) return false;
    if (availableDates) {
      return availableDates.includes(format(date, 'yyyy-MM-dd'));
    }
    return true;
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 w-full max-w-sm">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
          aria-label="Previous month"
        >
          ←
        </button>
        <span className="text-sm font-semibold text-gray-900">
          {format(currentMonth, 'MMMM yyyy')}
        </span>
        <button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
          aria-label="Next month"
        >
          →
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAY_NAMES.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-gray-400 py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day) => {
          const available = isAvailable(day);
          const selected = selectedDate ? isSameDay(day, selectedDate) : false;
          const inMonth = isSameMonth(day, currentMonth);
          const todayMark = isToday(day);

          let cellClass =
            'relative flex items-center justify-center h-9 w-full rounded-xl text-sm font-medium transition-all select-none ';

          if (!inMonth) {
            cellClass += 'text-gray-200 cursor-default';
          } else if (selected) {
            cellClass += 'bg-blue-600 text-white shadow-sm cursor-pointer';
          } else if (available) {
            cellClass +=
              'text-gray-900 cursor-pointer hover:bg-blue-50 hover:text-blue-700 ' +
              (todayMark ? 'ring-2 ring-inset ring-blue-300' : '');
            if (availableDates) {
              cellClass += ' font-semibold text-blue-700 bg-blue-50/60';
            }
          } else {
            cellClass += 'text-gray-300 cursor-not-allowed';
          }

          return (
            <button
              key={day.toISOString()}
              disabled={!available || !inMonth}
              onClick={() => available && inMonth && onSelectDate(day)}
              className={cellClass}
            >
              {format(day, 'd')}
              {todayMark && !selected && (
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-blue-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
