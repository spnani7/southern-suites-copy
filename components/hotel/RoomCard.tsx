'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { RoomType, Hotel } from '@/lib/hotels-data';
import { formatCurrency, calculateTaxes } from '@/lib/utils';
import { Users, BedDouble, Bath, Maximize2, Minus, Plus } from 'lucide-react';

export default function RoomCard({
  room, hotel, checkIn, checkOut, guests, availability,
}: {
  room: RoomType;
  hotel: Hotel;
  checkIn: string;
  checkOut: string;
  guests: string;
  availability?: { total: number; booked: number; available: number };
}) {
  const router = useRouter();
  const [roomCount, setRoomCount] = useState(1);
  const taxes = calculateTaxes(room.price);
  const roomImages: string[] = (room as RoomType & { images?: string[] }).images || [];
  const mainImage = roomImages[0] || null;

  const maxRooms = availability ? availability.available : 10;
  const isSoldOut = availability ? availability.available === 0 : false;
  const isLimitedAvailability = availability && availability.available > 0 && availability.available <= 3;

  function handleBook() {
    if (isSoldOut) return;
    router.push(`/booking/${hotel.slug}?room=${room.id}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&rooms=${roomCount}`);
  }

  return (
    <div className={`relative border bg-white transition-all duration-500 group font-sans overflow-hidden ${isSoldOut ? 'border-gray-200 opacity-70' : 'border-gold-border hover:border-gold shadow-sm hover:shadow-xl'}`}>
      {/* Animated Gold Line */}
      <div className="absolute top-0 left-0 h-[1px] bg-gold w-0 group-hover:w-full transition-all duration-700 ease-in-out z-10" />

      <div className="grid grid-cols-1 md:grid-cols-3">
        {/* Room image */}
        <div className="h-44 md:h-auto relative overflow-hidden flex items-center justify-center bg-brand-black min-h-[180px]">
          {mainImage ? (
            <Image
              src={mainImage}
              alt={`${hotel.name} - ${room.name} in ${hotel.city}`}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <div className="flex flex-col items-center justify-center w-full h-full px-4 text-center">
              <div className="font-serif text-lg text-gold mb-2">{room.name}</div>
              <div className="w-8 h-px bg-gold/40" />
            </div>
          )}
          {isSoldOut && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-white font-serif text-sm bg-red-600 px-3 py-1">Sold Out</span>
            </div>
          )}
          {isLimitedAvailability && !isSoldOut && (
            <div className="absolute top-2 right-2 bg-orange-500 text-white text-[9px] px-2 py-0.5 font-sans">
              Only {availability!.available} left!
            </div>
          )}
        </div>

        {/* Room details */}
        <div className="p-6 md:col-span-2 flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex items-start justify-between flex-wrap gap-2 mb-4">
              <h3 className="font-serif text-xl text-brand-rich group-hover:text-gold-dark transition-colors duration-300">{room.name}</h3>
              {room.originalPrice && room.originalPrice > room.price && (
                <span className="text-[9px] bg-green-50 text-green-700 border border-green-200 px-2 py-1 font-sans font-bold">
                  SAVE {formatCurrency(room.originalPrice - room.price)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-4 mb-5 text-xs text-gray-500 font-sans">
              <span className="flex items-center gap-1.5"><Maximize2 size={11} className="text-gold" />{room.size}</span>
              <span className="flex items-center gap-1.5"><BedDouble size={11} className="text-gold" />{room.beds}</span>
              <span className="flex items-center gap-1.5"><Bath size={11} className="text-gold" />{room.bathrooms} Bath</span>
              <span className="flex items-center gap-1.5"><Users size={11} className="text-gold" />Max {room.maxGuests} Guests</span>
            </div>

            <div className="flex items-center gap-1.5 mb-4">
              <div className="w-3 h-px bg-gold" />
              <span className="text-[10px] text-gold-dark uppercase tracking-widest font-sans font-bold">{room.view}</span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4">
              {room.amenities.slice(0, 6).map((a) => (
                <span key={a} className="text-[9px] text-gold-dark border border-gold-border/40 px-2 py-1 font-sans font-bold uppercase tracking-wider">{a}</span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4 mt-4 pt-4 border-t border-gold-border/20 relative">
            <div className="transition-transform duration-300 group-hover:scale-105 origin-left">
              {room.originalPrice && room.originalPrice > room.price && (
                <div className="text-xs text-gray-400 font-sans line-through">{formatCurrency(room.originalPrice)}</div>
              )}
              <div className="flex items-baseline gap-1">
                <span className="font-serif text-2xl text-brand-rich">{formatCurrency(room.price * roomCount)}</span>
                <span className="text-xs text-gray-400 font-sans">/night</span>
              </div>
              <div className="text-[10px] text-gray-400 font-sans">+{formatCurrency(taxes * roomCount)} taxes · {roomCount} room{roomCount > 1 ? 's' : ''}</div>
            </div>

            <div className="flex items-center gap-3">
              {!isSoldOut && maxRooms > 1 && (
                <div className="flex items-center gap-2 border border-gold-border/40 px-2 py-1 bg-gold-tint/20">
                  <button onClick={() => setRoomCount(Math.max(1, roomCount - 1))} className="text-gold hover:text-gold-dark">
                    <Minus size={12} />
                  </button>
                  <span className="text-xs font-sans text-brand-rich w-4 text-center font-bold">{roomCount}</span>
                  <button onClick={() => setRoomCount(Math.min(maxRooms, roomCount + 1))} className="text-gold hover:text-gold-dark">
                    <Plus size={12} />
                  </button>
                </div>
              )}

              <div className="relative overflow-hidden h-12">
                <button
                  onClick={handleBook}
                  disabled={isSoldOut}
                  className={`
                    text-xs px-8 h-full transition-all duration-500 font-bold uppercase tracking-widest
                    ${isSoldOut ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'btn-black transform group-hover:translate-y-[-4px] group-hover:bg-gold group-hover:text-brand-black'}
                  `}
                >
                  {isSoldOut ? 'Sold Out' : 'Book Now'}
                </button>
                {!isSoldOut && (
                  <div className="absolute bottom-0 left-0 w-full h-[2px] bg-brand-rich transform translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
