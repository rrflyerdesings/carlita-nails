/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  selectedDate: string | null; // "YYYY-MM-DD"
  onSelectDate: (date: string) => void;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const WEEK_DAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];

export default function Calendar({ selectedDate, onSelectDate }: CalendarProps) {
  // Use local system time context (relative to 2026-07-09)
  const today = new Date(2026, 6, 9); // July 9, 2026
  
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    if (selectedDate) {
      const [y, m, d] = selectedDate.split('-').map(Number);
      return new Date(y, m - 1, 1);
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Days in month
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    const prevMonthDate = new Date(year, month - 1, 1);
    if (prevMonthDate.getFullYear() < today.getFullYear() || 
       (prevMonthDate.getFullYear() === today.getFullYear() && prevMonthDate.getMonth() < today.getMonth())) {
      return;
    }
    setCurrentDate(prevMonthDate);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const selectDay = (day: number) => {
    const paddedMonth = String(month + 1).padStart(2, '0');
    const paddedDay = String(day).padStart(2, '0');
    const dateStr = `${year}-${paddedMonth}-${paddedDay}`;
    onSelectDate(dateStr);
  };

  const isPrevDisabled = year === today.getFullYear() && month === today.getMonth();

  return (
    <div 
      className="w-full bg-white/45 backdrop-blur-md border border-white/20 rounded-[22px] p-4 sm:p-5 shadow-premium select-none" 
      id="elegant-calendar"
    >
      {/* Calendar Header with Navigation */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-base sm:text-lg text-brand-dark tracking-tight">
          {MONTH_NAMES[month]} <span className="text-[#f37b9b] font-extrabold">{year}</span>
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={isPrevDisabled}
            className={`p-2 rounded-full transition-all border ${
              isPrevDisabled
                ? 'opacity-20 border-brand-dark/10 text-brand-dark/30 cursor-not-allowed'
                : 'border-white/20 text-brand-dark/80 bg-white/50 hover:bg-white/80 hover:shadow-sm cursor-pointer active:scale-90'
            }`}
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 rounded-full border border-white/20 text-brand-dark/80 bg-white/50 hover:bg-white/80 hover:shadow-sm cursor-pointer active:scale-90 transition-all"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 text-center mb-2.5">
        {WEEK_DAYS.map(day => (
          <div key={day} className="text-[11px] font-display font-bold text-brand-dark/45 tracking-wider uppercase">
            {day}
          </div>
        ))}
      </div>

      {/* Grid of days */}
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {/* Blank spots for offset */}
        {Array.from({ length: firstDayIndex }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square"></div>
        ))}

        {/* Real days */}
        {Array.from({ length: totalDays }).map((_, i) => {
          const dayNumber = i + 1;
          const cellDate = new Date(year, month, dayNumber);
          
          const isPast = cellDate.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

          const paddedMonth = String(month + 1).padStart(2, '0');
          const paddedDay = String(dayNumber).padStart(2, '0');
          const cellDateStr = `${year}-${paddedMonth}-${paddedDay}`;
          const isSelected = selectedDate === cellDateStr;
          const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === dayNumber;

          return (
            <motion.button
              type="button"
              key={`day-${dayNumber}`}
              disabled={isPast}
              onClick={() => selectDay(dayNumber)}
              whileHover={!isPast ? { scale: 1.05 } : {}}
              whileTap={!isPast ? { scale: 0.93 } : {}}
              className={`aspect-square rounded-full text-xs sm:text-sm font-sans font-medium flex items-center justify-center transition-all relative ${
                isPast
                  ? 'text-brand-dark/20 cursor-not-allowed line-through opacity-30'
                  : isSelected
                    ? 'bg-[#f37b9b] text-white font-bold shadow-[0_4px_12px_rgba(220,151,143,0.45)]'
                    : isToday
                      ? 'border border-[#f37b9b] text-[#f37b9b] font-bold'
                      : 'text-brand-dark hover:bg-brand-pink-light/35 active:scale-95 cursor-pointer'
              }`}
            >
              {dayNumber}
              {isToday && !isSelected && (
                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#f37b9b]"></span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
