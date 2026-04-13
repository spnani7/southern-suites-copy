'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

interface DateRangePickerProps {
  checkIn: string;
  checkOut: string;
  onRangeSelect: (start: string, end: string) => void;
  placeholder?: string;
  align?: 'left' | 'right';
}

export default function DateRangePicker({ checkIn, checkOut, onRangeSelect, placeholder, align = 'left' }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const [mounted, setMounted] = useState(false);
  
  const [baseDate, setBaseDate] = useState(() => {
    const d = checkIn ? new Date(checkIn) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toISODate = (d: Date) => {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const parseDate = (s: string) => {
    if (!s) return null;
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const startDate = useMemo(() => parseDate(checkIn), [checkIn]);
  const endDate = useMemo(() => parseDate(checkOut), [checkOut]);

  const generateMonthData = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= lastDate; i++) days.push(new Date(year, month, i));
    return { days, monthName: date.toLocaleString('default', { month: 'long' }), year };
  };

  const leftMonth = useMemo(() => generateMonthData(baseDate), [baseDate]);
  const rightMonth = useMemo(() => generateMonthData(new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 1)), [baseDate]);

  const handleDateClick = (date: Date) => {
    date.setHours(0, 0, 0, 0);
    if (date < today) return;

    if (!startDate || (startDate && endDate)) {
      onRangeSelect(toISODate(date), '');
    } else {
      if (date < startDate) {
        onRangeSelect(toISODate(date), '');
      } else if (date.getTime() === startDate.getTime()) {
        // do nothing
      } else {
        onRangeSelect(toISODate(startDate), toISODate(date));
        setIsOpen(false);
      }
    }
  };

  const isSelected = (date: Date) => {
    const iso = toISODate(date);
    return iso === checkIn || iso === checkOut;
  };

  const isInRange = (date: Date) => {
    if (!startDate || !endDate) return false;
    return date > startDate && date < endDate;
  };

  const isPast = (date: Date) => {
    date.setHours(0, 0, 0, 0);
    return date < today;
  };

  const isToday = (date: Date) => {
    date.setHours(0, 0, 0, 0);
    return date.getTime() === today.getTime();
  };

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition, true);
    }
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        // If clicking outside, check if the click was inside the portal
        const portal = document.getElementById('ss-calendar-portal');
        if (portal && portal.contains(e.target as Node)) return;
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const formatDateLabel = (s: string) => {
    if (!s) return null;
    return new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };

  const calendarContent = isOpen && mounted && (
    <div 
      id="ss-calendar-portal"
      className="fixed z-[999999] shadow-2xl p-4 md:p-6 w-[calc(100vw-2rem)] max-w-[100vw] md:w-[650px] animate-slide-down origin-top"
      style={{ 
        backgroundColor: '#FFFFFF', 
        border: '1px solid #E8E0CC',
        top: triggerRef.current ? triggerRef.current.getBoundingClientRect().bottom + 8 : 0,
        left: align === 'left' 
          ? (triggerRef.current ? Math.min(triggerRef.current.getBoundingClientRect().left, window.innerWidth - (window.innerWidth < 768 ? window.innerWidth - 16 : 650)) : 0)
          : (triggerRef.current ? triggerRef.current.getBoundingClientRect().right - (window.innerWidth < 768 ? (window.innerWidth - 32) : 650) : 0)
      }}
    >
      <div className="flex flex-col md:flex-row gap-8">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <button type="button" onClick={(e) => { e.stopPropagation(); setBaseDate(new Date(baseDate.getFullYear(), baseDate.getMonth() - 1, 1)) }} className="text-gold hover:bg-gold-tint p-1">
              <ChevronLeft size={20} />
            </button>
            <div className="font-serif text-sm font-bold text-brand-rich uppercase tracking-widest" style={{ color: '#0A0A0A' }}>{leftMonth.monthName} {leftMonth.year}</div>
            <div className="w-8 md:hidden">
              <button type="button" onClick={(e) => { e.stopPropagation(); setBaseDate(new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 1)) }} className="text-gold hover:bg-gold-tint p-1">
                <ChevronRight size={20} />
              </button>
            </div>
            <div className="hidden md:block w-8" />
          </div>
          <MonthGrid days={leftMonth.days} handleDateClick={handleDateClick} isSelected={isSelected} isInRange={isInRange} isPast={isPast} isToday={isToday} />
        </div>

        <div className="hidden md:flex flex-col flex-1">
          <div className="flex items-center justify-between mb-4">
            <div className="w-8" />
            <div className="font-serif text-sm font-bold text-brand-rich uppercase tracking-widest" style={{ color: '#0A0A0A' }}>{rightMonth.monthName} {rightMonth.year}</div>
            <button type="button" onClick={(e) => { e.stopPropagation(); setBaseDate(new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 1)) }} className="text-gold hover:bg-gold-tint p-1">
              <ChevronRight size={20} />
            </button>
          </div>
          <MonthGrid days={rightMonth.days} handleDateClick={handleDateClick} isSelected={isSelected} isInRange={isInRange} isPast={isPast} isToday={isToday} />
        </div>
      </div>

      <div className="mt-6 pt-4 border-t flex justify-between items-center text-[10px] text-gray-400 uppercase tracking-widest font-bold" style={{ borderTopColor: '#E8E0CC33' }}>
        <div className="flex gap-4">
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-gold" /> Selected</div>
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5" style={{ backgroundColor: '#F9F5ED' }} /> In Range</div>
        </div>
        <button type="button" onClick={(e) => { e.stopPropagation(); onRangeSelect('', ''); setIsOpen(false); }} className="text-gold hover:text-gold-dark">Clear Dates</button>
      </div>
    </div>
  );

  return (
    <div className="relative w-full font-sans" ref={containerRef}>
      <div 
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between cursor-pointer group"
      >
        <div className="flex-1">
          {checkIn ? (
            <div className="text-sm font-medium text-brand-rich">
              {formatDateLabel(checkIn)} — {formatDateLabel(checkOut) || 'Select Check-out'}
            </div>
          ) : (
            <span className="text-gray-400 text-sm">{placeholder || 'Select Dates'}</span>
          )}
        </div>
        <Calendar size={14} className="text-gold/50 group-hover:text-gold transition-colors" />
      </div>

      {isOpen && mounted && createPortal(calendarContent, document.body)}
    </div>
  );
}

function MonthGrid({ days, handleDateClick, isSelected, isInRange, isPast, isToday }: any) {
  return (
    <div className="grid grid-cols-7 text-center">
      {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
        <div key={d} className="text-[10px] font-bold text-gray-400 mb-2">{d}</div>
      ))}
      {days.map((date: Date | null, i: number) => (
        <div key={i} className="aspect-square p-0.5">
          {date ? (
            <button
              type="button"
              disabled={isPast(date)}
              onClick={(e) => { e.stopPropagation(); handleDateClick(date); }}
              style={{ 
                color: isPast(date) ? '#E5E7EB' : isSelected(date) ? '#FFFFFF' : '#0A0A0A',
                backgroundColor: isSelected(date) ? '#C9A84C' : isInRange(date) ? '#F9F5ED' : 'transparent',
                border: isToday(date) && !isSelected(date) ? '2px solid #C9A84C' : 'none'
              }}
              className={`
                w-full h-full text-xs transition-all flex items-center justify-center
                ${isPast(date) ? 'cursor-not-allowed' : 'hover:bg-gold-tint cursor-pointer'}
                ${isSelected(date) ? 'font-bold' : ''}
              `}
            >
              {date.getDate()}
            </button>
          ) : <div className="w-full h-full" />}
        </div>
      ))}
    </div>
  );
}
