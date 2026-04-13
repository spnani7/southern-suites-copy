'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Hotel } from '@/lib/hotels-data';
import DateRangePicker from './DateRangePicker';

export default function HotelSidebar({ hotel, checkIn: initialCheckIn, checkOut: initialCheckOut, guests: initialGuests }: {
  hotel: Hotel;
  checkIn: string;
  checkOut: string;
  guests: string;
}) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(initialCheckIn || '');
  const [checkOut, setCheckOut] = useState(initialCheckOut || '');
  const [guests, setGuests] = useState(initialGuests || '2');

  function handleCheckAvailability() {
    const el = document.getElementById('rooms');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      const header = el.querySelector('.section-eyebrow');
      if (header) {
        header.animate([
          { backgroundColor: 'transparent' },
          { backgroundColor: '#C9A84C' },
          { backgroundColor: 'transparent' }
        ], { duration: 1000, easing: 'ease-out' });
      }
    } else {
      router.push(`/hotels/${hotel.slug}#rooms?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`);
    }
  }

  return (
    <div className="relative bg-white border border-gold-border p-8 shadow-sm sticky top-24 font-sans">
      <div className="section-eyebrow mb-6">Reservation</div>
      
      <div className="space-y-6">
        <div>
          <label className="text-[9px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Check-in — Check-out</label>
          <div className="border border-gold-border/40 p-3">
            <DateRangePicker 
              checkIn={checkIn} 
              checkOut={checkOut} 
              onRangeSelect={(start, end) => { setCheckIn(start); setCheckOut(end); }}
              align="right"
            />
          </div>
        </div>

        <div>
          <label className="text-[9px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Guests</label>
          <select value={guests} onChange={(e) => setGuests(e.target.value)}
            className="w-full bg-transparent border border-gold-border/40 p-3 text-sm text-brand-rich outline-none font-medium appearance-none cursor-pointer">
            {[1,2,3,4,5,6].map(n => <option key={n} value={n.toString()}>{n} Guest{n > 1 ? 's' : ''}</option>)}
          </select>
        </div>

        <button onClick={handleCheckAvailability}
          className="w-full btn-black py-4 text-[11px] font-bold mt-4 hover:bg-gold hover:text-brand-black transition-all">
          Check Availability
        </button>
      </div>

      <div className="mt-8 pt-8 border-t border-gold-border/20 text-center">
        <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-4">Best Rate Guarantee</p>
        <div className="flex justify-center gap-4">
          <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
          <div className="w-2 h-2 rounded-full bg-gold animate-pulse [animation-delay:0.2s]" />
          <div className="w-2 h-2 rounded-full bg-gold animate-pulse [animation-delay:0.4s]" />
        </div>
      </div>
    </div>
  );
}
