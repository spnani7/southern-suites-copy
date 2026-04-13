'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Phone } from 'lucide-react';
import BookNowPopup from '@/components/hotel/BookNowPopup';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <nav className="bg-brand-black/80 backdrop-blur-xl border-b border-gold/10 sticky top-0 z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="flex items-center gap-4 group">
              <div className="w-11 h-11 rounded-full border border-gold/40 flex items-center justify-center group-hover:border-gold transition-colors duration-500 bg-white/5">
                <span className="text-gold font-serif text-2xl italic">S</span>
              </div>
              <div>
                <div className="text-white font-serif text-lg tracking-[0.1em] group-hover:text-gold transition-colors">Southern Suites</div>
                <div className="text-gold/40 text-[9px] tracking-[0.2em] uppercase font-sans font-bold">Hotels &amp; Resorts · Excellence since 2021</div>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-12">
              <Link href="/#hotels" className="text-white/70 text-[10px] tracking-[0.25em] uppercase hover:text-gold transition-all font-sans font-bold relative group">
                Our Collection
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-gold transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link href="/#why-book" className="text-white/70 text-[10px] tracking-[0.25em] uppercase hover:text-gold transition-all font-sans font-bold relative group">
                The Experience
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-gold transition-all duration-300 group-hover:w-full"></span>
              </Link>
            </div>

            <div className="hidden md:flex items-center gap-8">
              <a href="https://wa.me/919618138686" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-gold/80 text-[10px] hover:text-gold transition-all font-sans font-bold tracking-widest uppercase">
                <Phone size={14} className="text-gold" />
                <span>Concierge</span>
              </a>
              <button onClick={() => setShowBooking(true)} className="bg-gold text-brand-black text-[10px] px-8 py-3.5 font-sans font-bold tracking-[0.2em] uppercase shadow-[0_0_20px_rgba(201,168,76,0.2)] hover:shadow-[0_0_30px_rgba(201,168,76,0.4)] hover:bg-white transition-all duration-500 animate-pulse-gold">
                Reserve Now
              </button>
            </div>

            <button className="md:hidden text-white/60 hover:text-gold" onClick={() => setOpen(!open)}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden bg-brand-black border-t border-white/10 animate-slide-down">
            <div className="px-4 py-4 space-y-4">
              <Link href="/#hotels" className="block text-white/60 text-xs tracking-widest uppercase font-sans py-2" onClick={() => setOpen(false)}>Our Hotels</Link>
              <Link href="/#why-book" className="block text-white/60 text-xs tracking-widest uppercase font-sans py-2" onClick={() => setOpen(false)}>Why Direct</Link>
              <button onClick={() => { setShowBooking(true); setOpen(false); }} className="block w-full btn-gold text-center text-xs py-3 animate-pulse-gold">Book Now</button>
            </div>
          </div>
        )}
      </nav>

      {showBooking && <BookNowPopup onClose={() => setShowBooking(false)} />}
    </>
  );
}
