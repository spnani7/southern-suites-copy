'use client';

import { useState, useMemo } from 'react';
import { RoomType, Hotel } from '@/lib/hotels-data';
import RoomCard from './RoomCard';
import { Filter, ChevronDown } from 'lucide-react';

interface RoomListProps {
  rooms: RoomType[];
  hotel: Hotel;
  checkIn: string;
  checkOut: string;
  guests: string;
  availability: Record<string, { total: number; booked: number; available: number }>;
}

type SortOption = 'all' | 'price-low' | 'price-high' | 'guests';

export default function RoomList({ rooms, hotel, checkIn, checkOut, guests, availability }: RoomListProps) {
  const [sortBy, setSortBy] = useState<SortOption>('all');

  const sortedRooms = useMemo(() => {
    const r = [...rooms];
    if (sortBy === 'price-low') return r.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-high') return r.sort((a, b) => b.price - a.price);
    if (sortBy === 'guests') return r.sort((a, b) => b.maxGuests - a.maxGuests);
    return r;
  }, [rooms, sortBy]);

  const filterOptions: { label: string; value: SortOption }[] = [
    { label: 'All Rooms', value: 'all' },
    { label: 'Price: Low to High', value: 'price-low' },
    { label: 'Price: High to Low', value: 'price-high' },
    { label: 'By Guests', value: 'guests' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gold-border/30 pb-4">
        <div className="flex items-center gap-2 text-xs font-sans text-gray-500 uppercase tracking-widest">
          <Filter size={14} className="text-gold" />
          <span>Sort & Filter</span>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={`text-[10px] px-4 py-2 font-bold uppercase tracking-widest transition-all border ${
                sortBy === opt.value
                  ? 'bg-brand-black text-gold border-brand-black'
                  : 'bg-white text-gray-400 border-gold-border/40 hover:border-gold'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        {sortedRooms.map((room) => (
          <RoomCard
            key={room.id}
            room={room}
            hotel={hotel}
            checkIn={checkIn}
            checkOut={checkOut}
            guests={guests}
            availability={availability[room.id]}
          />
        ))}
      </div>
    </div>
  );
}
