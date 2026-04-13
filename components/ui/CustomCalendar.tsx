'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  selectedDate: string;
  onSelect: (date: string) => void;
  minDate?: string;
  placeholder: string;
}

export default function CustomCalendar({ selectedDate, onSelect, minDate, placeholder }: CalendarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize view date to either the selected date or today
  const [viewDate, setViewDate] = useState(() => {
    const d = selectedDate ? new Date(selectedDate) : new Date();
    // Use 1st of month to avoid overflow when changing months
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Helper to format date as YYYY-MM-DD without timezone shifts
  const toISODate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const days = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    
    const arr = [];
    // Sunday start: firstDay is 0 (Sun), 1 (Mon)...
    for (let i = 0; i < firstDay; i++) {
      arr.push(null);
    }
    for (let i = 1; i <= lastDate; i++) {
      arr.push(i);
    }
    return arr;
  }, [viewDate]);

  const handleDateClick = (day: number) => {
    const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    onSelect(toISODate(d));
    setIsOpen(false);
  };

  const isDateDisabled = (day: number) => {
    const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    d.setHours(0, 0, 0, 0);
    if (minDate && d < new Date(minDate)) return true;
    if (d < today) return true;
    return false;
  };

  const isSelected = (day: number) => {
    if (!selectedDate) return false;
    const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    return toISODate(d) === selectedDate;
  };

  const isTodayDate = (day: number) => {
    const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  };

  const changeMonth = (e: React.MouseEvent, offset: number) => {
    e.stopPropagation();
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  const displayValue = selectedDate ? new Date(selectedDate).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  }) : '';

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative w-full" ref={containerRef}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-sm text-brand-rich bg-transparent outline-none cursor-pointer font-sans font-medium py-0.5 min-h-[20px] flex items-center justify-between"
      >
        <span>{displayValue || <span className="text-gray-400">{placeholder}</span>}</span>
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 z-[200] mt-2 bg-white border border-gold-border shadow-2xl p-4 w-[280px] animate-slide-down origin-top-left">
          <div className="flex items-center justify-between mb-4">
            <button type="button" onClick={(e) => changeMonth(e, -1)} className="text-gold hover:bg-gold-tint p-1 transition-colors">
              <ChevronLeft size={18} />
            </button>
            <div className="font-serif text-sm text-brand-rich font-bold">
              {monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}
            </div>
            <button type="button" onClick={(e) => changeMonth(e, 1)} className="text-gold hover:bg-gold-tint p-1 transition-colors">
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 mb-2 border-b border-gold-border/20 pb-1">
            {['S','M','T','W','T','F','S'].map((d, i) => (
              <div key={i} className="text-[9px] text-gray-400 text-center font-bold uppercase">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-px bg-gold-border/20 border border-gold-border/20">
            {days.map((day, i) => (
              <div key={i} className="aspect-square bg-white flex items-center justify-center">
                {day !== null ? (
                  <button
                    type="button"
                    onClick={() => !isDateDisabled(day) && handleDateClick(day)}
                    disabled={isDateDisabled(day)}
                    className={`
                      w-full h-full text-xs font-sans transition-all flex items-center justify-center
                      ${isDateDisabled(day) ? 'text-gray-200 cursor-not-allowed bg-gray-50' : 'text-brand-rich hover:bg-gold hover:text-white cursor-pointer'}
                      ${isSelected(day) ? '!bg-gold-dark !text-white font-bold' : ''}
                      ${isTodayDate(day) && !isSelected(day) ? 'border border-gold text-gold-dark font-bold' : ''}
                    `}
                  >
                    {day}
                  </button>
                ) : <div className="w-full h-full bg-gray-50/30" />}
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between items-center text-[10px] text-gray-400 font-sans">
            <div className="flex items-center gap-1"><div className="w-2 h-2 border border-gold" /> Today</div>
            <div className="flex items-center gap-1"><div className="w-2 h-2 bg-gold-dark" /> Selected</div>
          </div>
        </div>
      )}
    </div>
  );
}
