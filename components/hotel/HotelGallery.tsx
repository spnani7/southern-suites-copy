'use client';
import { useState, useRef } from 'react';
import Image from 'next/image';
import { Hotel } from '@/lib/hotels-data';
import { X, ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';

export default function HotelGallery({ hotel, liveImages }: { hotel: Hotel; liveImages?: string[] }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const touchStart = useRef<number | null>(null);
  const images = (liveImages && liveImages.length > 0) ? liveImages : hotel.images?.length > 0 ? hotel.images : [];
  const hasImages = images.length > 0;

  const handleNext = () => setLightbox((prev) => (prev !== null ? (prev + 1) % images.length : null));
  const handlePrev = () => setLightbox((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : null));

  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.targetTouches[0].clientX;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart.current - touchEnd;

    if (diff > 50) {
      handleNext();
    } else if (diff < -50) {
      handlePrev();
    }
    touchStart.current = null;
  };

  return (
    <>
      <div className="grid grid-cols-4 gap-1 h-72 md:h-96 bg-brand-black">
        {/* Main image */}
        <div
          className="col-span-2 row-span-2 cursor-pointer relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-brand-rich to-brand-black"
          onClick={() => setLightbox(0)}
        >
          {hasImages ? (
            <Image
              src={images[0]}
              alt={`${hotel.name} - Luxury Hotel in ${hotel.city} - Main Gallery`}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="text-gold/20 font-serif text-6xl">{hotel.shortName[0]}</div>
              <div className="text-[9px] text-white/20 font-sans">No photos yet</div>
            </div>
          )}
          <div className="absolute bottom-3 left-3 text-[9px] text-white/40 font-sans tracking-widest uppercase">Main Photo</div>
          <div className="absolute top-3 left-3 text-[9px] bg-gold text-brand-black px-2 py-1 font-sans tracking-wider uppercase">{hotel.badge}</div>
        </div>

        {/* Side images */}
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="cursor-pointer relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-brand-black to-brand-rich"
            onClick={() => hasImages ? setLightbox(i % images.length) : null}
          >
            {hasImages && images[i] ? (
              <Image
                src={images[i]}
                alt={`${hotel.name} - ${hotel.city} view ${i}`}
                fill
                loading="lazy"
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover"
              />
            ) : (
              <ImageIcon size={16} className="text-gold/10" />
            )}
            {i === 3 && images.length > 5 && (
              <div className="absolute inset-0 bg-brand-black/70 flex items-center justify-center">
                <span className="text-white font-serif text-lg">+{images.length - 4}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox !== null && hasImages && (
        <div 
          className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4 touch-none"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button onClick={() => setLightbox(null)} className="absolute top-4 right-4 text-white/60 hover:text-white z-50">
            <X size={24} />
          </button>
          <button onClick={handlePrev} className="absolute left-4 text-white/60 hover:text-white hidden md:block">
            <ChevronLeft size={32} />
          </button>
          <div className="relative w-full h-full max-w-5xl max-h-[80vh] flex items-center justify-center">
            <Image
              src={images[lightbox]}
              alt={`${hotel.name} - Gallery Full Screen`}
              fill
              className="object-contain pointer-events-none"
              sizes="100vw"
            />
          </div>
          <button onClick={handleNext} className="absolute right-4 text-white/60 hover:text-white hidden md:block">
            <ChevronRight size={32} />
          </button>
          <div className="absolute bottom-4 text-white/40 text-xs font-sans">
            {lightbox + 1} / {images.length} — {hotel.name}
          </div>
          <div className="absolute bottom-10 text-white/20 text-[9px] uppercase tracking-widest md:hidden">
            Swipe left/right to browse
          </div>
        </div>
      )}
    </>
  );
}
