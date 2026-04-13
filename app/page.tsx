import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/ui/Navbar';
import Footer from '@/components/ui/Footer';
import SearchBar from '@/components/hotel/SearchBar';
import { HOTELS } from '@/lib/hotels-data';
import { formatCurrency } from '@/lib/utils';
import { createClient } from '@supabase/supabase-js';
import Script from 'next/script';

async function getLiveData(): Promise<{
  rates: Record<string, number>;
  names: Record<string, string>;
  images: Record<string, string[]>;
  inactiveHotels: Set<string>;
  announcement: { text: string; active: boolean };
  inventory: Record<string, number>;
}> {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const [ratesRes, settingsRes, siteRes, invRes] = await Promise.all([
      supabase.from('room_rates').select('room_id, price'),
      supabase.from('hotel_settings').select('hotel_slug, hotel_name, images, is_active'),
      supabase.from('site_settings').select('key, value').in('key', ['announcement_text', 'announcement_active']),
      supabase.from('room_inventory').select('room_id, total_rooms'),
    ]);

    const rates: Record<string, number> = {};
    ratesRes.data?.forEach((r: { room_id: string; price: number }) => {
      rates[r.room_id] = r.price;
    });

    const names: Record<string, string> = {};
    const images: Record<string, string[]> = {};
    const inactiveHotels = new Set<string>();
    settingsRes.data?.forEach((r: { hotel_slug: string; hotel_name: string; images: string[]; is_active: boolean }) => {
      if (r.hotel_name) names[r.hotel_slug] = r.hotel_name;
      if (r.images && r.images.length > 0) images[r.hotel_slug] = r.images;
      if (r.is_active === false) inactiveHotels.add(r.hotel_slug);
    });

    const announcement = {
      text: siteRes.data?.find(s => s.key === 'announcement_text')?.value || '',
      active: siteRes.data?.find(s => s.key === 'announcement_active')?.value === 'true',
    };

    const inventory: Record<string, number> = {};
    invRes.data?.forEach((r: { room_id: string; total_rooms: number }) => {
      inventory[r.room_id] = r.total_rooms;
    });

    return { rates, names, images, inactiveHotels, announcement, inventory };
  } catch {
    return { rates: {}, names: {}, images: {}, inactiveHotels: new Set(), announcement: { text: '', active: false }, inventory: {} };
  }
}

export default async function HomePage() {
  const { rates, names, images, inactiveHotels, announcement, inventory } = await getLiveData();

  function getStartingPrice(hotelRooms: { id: string; price: number }[]) {
    return Math.min(...hotelRooms.map(r => rates[r.id] ?? r.price));
  }

  const filteredHotels = HOTELS.filter(h => !inactiveHotels.has(h.slug));

  return (
    <div className="min-h-screen animate-slide-down bg-gold-tint font-sans">
      {announcement.active && (
        <div className="bg-gold text-brand-black py-3 px-4 text-center">
          <p className="text-[11px] font-sans font-bold uppercase tracking-[0.2em]">{announcement.text}</p>
        </div>
      )}
      <Navbar />

      {/* Hero */}
      <section className="relative bg-brand-black min-h-[600px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1A1209] to-[#0A0A0A]" />
        
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="w-full max-w-6xl h-px bg-gold/20 mb-72 animate-fade-in-out" />
          <div className="w-full max-w-6xl h-px bg-gold/20 mt-72 animate-fade-in-out" />
        </div>

        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-40 scale-105"
          poster="/images/hero-poster.jpg"
        >
          <source src="/images/hero-video.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-brand-black/70 via-brand-black/20 to-brand-black/90" />
        
        <div className="relative z-10 text-center px-4 w-full max-w-5xl mx-auto">
          <div className="flex items-center justify-center gap-6 mb-8">
            <div className="h-px w-16 bg-gold/60" />
            <span className="text-gold text-[11px] tracking-[0.3em] uppercase font-sans font-medium">
              ESTABLISHED 2021 · PREMIER COLLECTION
            </span>
            <div className="h-px w-16 bg-gold/60" />
          </div>
          <h1 className="font-serif text-4xl md:text-7xl text-white font-normal leading-[1.1] mb-6 tracking-tight">
            Refined Hospitality,<br />
            <em className="text-gold not-italic italic-serif">Southern Soul.</em>
          </h1>
          <p className="text-white/70 text-base md:text-lg mb-12 font-sans tracking-wide max-w-2xl mx-auto leading-relaxed">
            Experience the pinnacle of comfort across Andhra Pradesh and Telangana's most sought-after destinations.
          </p>
          <div className="max-w-4xl mx-auto transform translate-y-4">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="bg-brand-black py-12 border-y border-gold/20">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 md:divide-x md:divide-gold/20">
          {[
            { n: '9', l: 'Properties' },
            { n: '7', l: 'Destinations' },
            { n: '4.1', l: 'Guest Rating' },
            { n: '983', l: 'Verified Reviews' },
          ].map((s) => (
            <div key={s.l} className="text-center px-4 group cursor-default">
              <div className="font-serif text-5xl md:text-6xl text-gold mb-3 transition-transform duration-500 group-hover:scale-110">
                {s.n}
              </div>
              <div className="text-[10px] text-white/50 tracking-[0.2em] uppercase font-sans font-semibold">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* City strip */}
      <section className="bg-white border-b border-gold-border">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-3 md:grid-cols-6 divide-x divide-gold-border">
            {[
              { city: 'Tirupati', count: 'Holy City' },
              { city: 'Nellore', count: 'Coastal Hub' },
              { city: 'Kakinada', count: 'Industrial' },
              { city: 'Vijayawada', count: 'Commercial' },
              { city: 'Hyderabad', count: 'Capital' },
              { city: 'Visakhapatnam', count: 'Beachside' },
            ].map((c) => (
              <div key={c.city} className="text-center py-5 px-2 hover:bg-gold-tint transition-colors duration-300 group">
                <div className="font-serif text-sm text-brand-rich group-hover:text-gold-dark transition-colors">{c.city}</div>
                <div className="text-[9px] text-gold-dark/60 tracking-widest uppercase font-sans mt-1.5">{c.count}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hotel cards */}
      <section id="hotels" className="py-24 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <div className="section-eyebrow mb-4">Curated Stays</div>
          <h2 className="section-title text-4xl md:text-5xl mb-6">Explore Our Signature Collection</h2>
          <div className="w-24 h-0.5 bg-gold mx-auto" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {filteredHotels.map((hotel, index) => {
            const uploadedImages = images[hotel.slug];
            const heroImage = uploadedImages?.[0] || null;
            const minInv = Math.min(...hotel.rooms.map(r => inventory[r.id] ?? 10));
            const showUrgency = minInv > 0 && minInv <= 3;

            return (
              <div key={hotel.id} className="bg-white group overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 border border-gold-border/50 relative reveal-card opacity-0">
                {showUrgency && (
                  <div className="absolute top-0 left-0 z-20 bg-brand-black/90 text-gold px-4 py-2 text-[9px] font-sans font-bold uppercase tracking-[0.2em] border-b border-r border-gold/30">
                    Only {minInv} room{minInv > 1 ? 's' : ''} left
                  </div>
                )}
                <div className="h-64 relative overflow-hidden bg-brand-black group">
                  {heroImage ? (
                    <Image
                      src={heroImage}
                      alt={`${names[hotel.slug] || hotel.name} luxury hotel in ${hotel.city}`}
                      fill
                      priority={index < 3}
                      className="object-cover scale-100 group-hover:scale-110 transition-transform duration-1000"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center w-full h-full px-6 text-center group-hover:bg-brand-rich transition-colors duration-500">
                      <div className="w-12 h-px bg-gold/40 mb-4 group-hover:w-20 transition-all" />
                      <div className="font-serif text-3xl text-gold uppercase tracking-[0.2em]">{hotel.city}</div>
                      <div className="w-12 h-px bg-gold/40 mt-4 group-hover:w-20 transition-all" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-black/80 via-transparent to-brand-black/20 opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
                  
                  <div className="absolute bottom-0 left-0 right-0 p-6 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                    <span className="text-[10px] text-gold font-sans tracking-[0.2em] uppercase font-bold block mb-1">{hotel.city}</span>
                    <h3 className="text-white font-serif text-xl tracking-wide">{names[hotel.slug] || hotel.name}</h3>
                  </div>
                  
                  <div className="absolute top-6 right-6">
                    <span className="text-[9px] bg-gold text-brand-black px-3 py-1.5 font-sans tracking-widest uppercase font-bold shadow-lg">
                      {hotel.badge}
                    </span>
                  </div>
                </div>

                <div className="p-8">
                  <div className="flex flex-wrap gap-2 mb-6">
                    {hotel.highlights.slice(0, 2).map((h) => (
                      <span
                        key={h}
                        className="text-[10px] text-gold-dark border border-gold/30 px-3 py-1 font-sans uppercase tracking-[0.1em]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-gray-500 font-sans mb-8 leading-relaxed line-clamp-2">
                    Experience unparalleled comfort and signature Southern hospitality in the heart of {hotel.city}.
                  </p>
                  <div className="flex justify-between items-center pt-6 border-t border-gold-border/40">
                    <div>
                      <div className="text-[10px] text-gray-400 uppercase tracking-widest font-sans mb-1 font-bold">Rates From</div>
                      <span className="font-serif text-2xl text-brand-rich">
                        {formatCurrency(getStartingPrice(hotel.rooms))}
                      </span>
                    </div>
                    <Link href={`/hotels/${hotel.slug}`} className="btn-black text-[11px] px-6 py-3 hover:bg-gold hover:text-brand-black transition-all duration-300">
                      Discovery
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why book direct */}
      <section id="why-book" className="bg-brand-black py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <div className="text-gold text-[9px] tracking-widest uppercase font-sans mb-2">Why Book Direct</div>
            <div className="font-serif text-white text-2xl">Skip the OTAs. Get More, Pay Less.</div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-white/5">
            {[
              { n: '01', title: 'Instant Confirmation', desc: 'Booking confirmed immediately. Invoice on email and WhatsApp within seconds.' },
              { n: '02', title: 'Best Price Guaranteed', desc: 'No OTA commission. No platform fees. You always pay the lowest rate here.' },
              { n: '03', title: 'Free Cancellation', desc: 'Most properties offer free cancellation till check-in. Full flexibility.' },
              { n: '04', title: 'Direct Support', desc: 'Call or WhatsApp any branch. Real people. Real answers. Always.' },
            ].map((w) => (
              <div key={w.n} className="bg-brand-black p-8">
                <div className="font-serif text-3xl text-gold italic mb-3">{w.n}</div>
                <div className="text-white text-sm font-serif mb-2">{w.title}</div>
                <div className="text-white/40 text-xs font-sans leading-6">{w.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <Script id="home-reveal-script" strategy="afterInteractive">
        {`
          const cards = document.querySelectorAll('.reveal-card');
          const cardObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry, index) => {
              if (entry.isIntersecting) {
                setTimeout(() => {
                  entry.target.style.opacity = '1';
                  entry.target.style.transform = 'translateY(0)';
                  entry.target.style.transition = 'all 0.6s ease-out';
                }, index * 100);
                cardObserver.unobserve(entry.target);
              }
            });
          }, { threshold: 0.1 });
          cards.forEach(card => {
            card.style.transform = 'translateY(30px)';
            cardObserver.observe(card);
          });
        `}
      </Script>
    </div>
  );
}
