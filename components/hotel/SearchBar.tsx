'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { HOTELS } from '@/lib/hotels-data';
import DateRangePicker from './DateRangePicker';

export default function SearchBar() {
  const router = useRouter();
  const [city, setCity] = useState('all');
  const [hotel, setHotel] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const cities = ['all', ...new Set(HOTELS.map(h => h.city))];
  const filteredHotels = city === 'all' ? HOTELS : HOTELS.filter(h => h.city === city);
  const isSingleHotel = city !== 'all' && filteredHotels.length === 1;

  useEffect(() => {
    if (isSingleHotel) {
      setHotel(filteredHotels[0].slug);
    } else if (city !== 'all') {
      setHotel('');
    }
  }, [city, isSingleHotel]);

  function handleSearch() {
    if (hotel) {
      router.push(`/hotels/${hotel}?checkIn=${checkIn || today}&checkOut=${checkOut || tomorrow}&guests=${guests}`);
    } else {
      const el = document.getElementById('hotels');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <div style={{ position: 'relative', zIndex: 9999, isolation: 'isolate' }} className="w-full max-w-5xl mx-auto">
      <div className="bg-white border border-gold-border shadow-2xl font-sans">
        <div className="grid grid-cols-1 md:grid-cols-5">
          {/* City Filter */}
          <div className="p-4 border-b md:border-b-0 md:border-r border-gold-border text-left">
            <div className="text-[9px] text-gold-dark uppercase tracking-widest font-bold mb-1">Select City</div>
            <select value={city} onChange={(e) => setCity(e.target.value)}
              className="w-full text-sm text-brand-rich bg-transparent outline-none cursor-pointer font-medium appearance-none">
              <option value="all">All Cities</option>
              {cities.filter(c => c !== 'all').sort().map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="text-[10px] text-gray-400 mt-1 uppercase tracking-tight">Location</div>
          </div>

          {/* Property */}
          <div className="p-4 border-b md:border-b-0 md:border-r border-gold-border text-left">
            <div className="text-[9px] text-gold-dark uppercase tracking-widest font-bold mb-1">Property</div>
            {isSingleHotel ? (
              <div className="w-full text-sm text-gold-dark font-bold py-0.5 truncate">
                {filteredHotels[0].name}
              </div>
            ) : (
              <select value={hotel} onChange={(e) => setHotel(e.target.value)}
                className="w-full text-sm text-brand-rich bg-transparent outline-none cursor-pointer font-medium appearance-none">
                <option value="">{city === 'all' ? 'All Properties' : `Multiple Properties`}</option>
                {filteredHotels.map((h) => (<option key={h.id} value={h.slug}>{h.name}</option>))}
              </select>
            )}
            <div className="text-[10px] text-gray-400 mt-1 uppercase tracking-tight">Destination</div>
          </div>

          {/* Date Range Picker */}
          <div className="md:col-span-2 p-4 border-b md:border-b-0 md:border-r border-gold-border text-left">
            <div className="text-[9px] text-gold-dark uppercase tracking-widest font-bold mb-1">Stay Dates</div>
            <DateRangePicker 
              checkIn={checkIn} 
              checkOut={checkOut} 
              onRangeSelect={(start, end) => { setCheckIn(start); setCheckOut(end); }} 
            />
            <div className="text-[10px] text-gray-400 mt-1 uppercase tracking-tight">Check-in — Check-out</div>
          </div>

          {/* Search Button */}
          <div className="flex">
            <button onClick={handleSearch}
              className="w-full bg-gold text-brand-black text-xs tracking-widest uppercase font-bold py-4 hover:bg-brand-black hover:text-gold transition-all duration-500 group">
              Search Rooms
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
