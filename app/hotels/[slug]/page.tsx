import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Navbar from '@/components/ui/Navbar';
import Footer from '@/components/ui/Footer';
import HotelGallery from '@/components/hotel/HotelGallery';
import RoomList from '@/components/hotel/RoomList';
import HotelSidebar from '@/components/hotel/HotelSidebar';
import { getHotelBySlug, HOTELS, Hotel, RoomType } from '@/lib/hotels-data';
import { MapPin, Phone, Star, Clock, ChevronRight, Wifi, Tv, Wind, Car, Coffee, Utensils, Droplets, Shield, Shirt, Zap } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import Script from 'next/script';

const AMENITY_ICONS: Record<string, any> = {
  'Free WiFi': Wifi,
  'WiFi': Wifi,
  'Wi-Fi': Wifi,
  'Smart TV': Tv,
  'TV': Tv,
  'Air Conditioning': Wind,
  'AC': Wind,
  'Free Parking': Car,
  'Parking': Car,
  'Coffee Maker': Coffee,
  'Coffee Machine': Coffee,
  'Tea/Coffee': Coffee,
  'Restaurant': Utensils,
  'Dining': Utensils,
  'Hot and Cold Water': Droplets,
  'CCTV': Shield,
  '24h Security': Shield,
  'Security': Shield,
  'Telephone': Phone,
  'Laundry': Shirt,
  'Power Backup': Zap,
};

function AmenityIcon({ name }: { name: string }) {
  const Icon = AMENITY_ICONS[name] || Star;
  return (
    <div className="flex flex-col items-center justify-center p-6 bg-gold-tint/30 border border-gold-border/40 group hover:border-gold hover:bg-white transition-all duration-300">
      <Icon size={24} className="text-gold mb-3 transition-transform group-hover:scale-110" />
      <span className="text-[10px] font-sans text-brand-rich uppercase tracking-widest text-center font-bold">{name}</span>
    </div>
  );
}

async function getHotelLiveData(slug: string, checkIn: string, checkOut: string) {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const [settingsRes, ratesRes, invRes, bookedRes] = await Promise.all([
      supabase.from('hotel_settings').select('*').eq('hotel_slug', slug).single(),
      supabase.from('room_rates').select('*'),
      supabase.from('room_inventory').select('room_id, total_rooms').eq('hotel_slug', slug),
      checkIn && checkOut
        ? supabase.from('room_availability').select('room_id, rooms_count').eq('hotel_slug', slug).lt('check_in', checkOut).gt('check_out', checkIn)
        : Promise.resolve({ data: [] }),
    ]);

    let overrides: Record<string, unknown> = {};
    if (settingsRes.data) {
      let extra: Record<string, unknown> = {};
      try { extra = JSON.parse(settingsRes.data.announcement || '{}'); } catch {}
      overrides = { name: settingsRes.data.hotel_name, description: settingsRes.data.custom_description, images: settingsRes.data.images || [], ...extra };
    }

    const rates: Record<string, { price: number; original_price: number }> = {};
    ratesRes.data?.forEach((r: { room_id: string; price: number; original_price: number }) => { rates[r.room_id] = r; });

    const bookedCount: Record<string, number> = {};
    (bookedRes as { data: { room_id: string; rooms_count: number }[] | null }).data?.forEach((b) => {
      bookedCount[b.room_id] = (bookedCount[b.room_id] || 0) + (b.rooms_count || 1);
    });

    const availability: Record<string, { total: number; booked: number; available: number }> = {};
    invRes.data?.forEach((inv: { room_id: string; total_rooms: number }) => {
      const booked = bookedCount[inv.room_id] || 0;
      availability[inv.room_id] = { total: inv.total_rooms, booked, available: Math.max(0, inv.total_rooms - booked) };
    });

    return { overrides, rates, availability };
  } catch { return { overrides: {}, rates: {}, availability: {} }; }
}

function mergeHotelData(hotel: Hotel, overrides: Record<string, unknown>, rates: Record<string, { price: number; original_price: number }>): Hotel {
  const baseRooms: RoomType[] = (overrides.rooms as RoomType[] | undefined) || hotel.rooms;
  const mergedRooms = baseRooms.map((r: RoomType) =>
    rates[r.id] ? { ...r, price: rates[r.id].price, originalPrice: rates[r.id].original_price } : r
  );
  return {
    ...hotel,
    name: (overrides.name as string) || hotel.name,
    description: (overrides.description as string) || hotel.description,
    longDescription: (overrides.description as string) || hotel.longDescription,
    phone: (overrides.phone as string) || hotel.phone,
    mapsLink: (overrides.maps_link as string) || hotel.mapsLink,
    amenities: (overrides.amenities as string[]) || hotel.amenities,
    highlights: (overrides.highlights as string[]) || hotel.highlights,
    rooms: mergedRooms,
  };
}

export async function generateStaticParams() {
  return HOTELS.map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hotel = getHotelBySlug(slug);
  if (!hotel) return {};
  
  const title = `${hotel.name} - ${hotel.city} - Book Direct - Best Price`;
  const description = hotel.longDescription.slice(0, 160);
  
  return { 
    title, 
    description,
    openGraph: {
      title,
      description,
      images: hotel.images?.[0] ? [{ url: hotel.images[0] }] : [],
    }
  };
}

export default async function HotelPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const hotelBase = getHotelBySlug(slug);
  if (!hotelBase) notFound();

  const checkIn = sp.checkIn || '';
  const checkOut = sp.checkOut || '';
  const guests = sp.guests || '2';

  const { overrides, rates, availability } = await getHotelLiveData(slug, checkIn, checkOut);
  const hotel = mergeHotelData(hotelBase!, overrides, rates);
  const liveImages = (overrides.images as string[]) || [];

  const minPrice = Math.min(...hotel.rooms.map(r => r.price));
  const maxPrice = Math.max(...hotel.rooms.map(r => r.price));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    'name': hotel.name,
    'description': hotel.longDescription,
    'image': liveImages[0] || hotel.images[0],
    'address': {
      '@type': 'PostalAddress',
      'streetAddress': hotel.address,
      'addressLocality': hotel.city,
      'addressRegion': hotel.city.includes('Hyderabad') ? 'Telangana' : 'Andhra Pradesh',
      'addressCountry': 'IN'
    },
    'telephone': hotel.phone,
    'url': `https://southernsuites.com/hotels/${hotel.slug}`,
    'starRating': {
      '@type': 'Rating',
      'ratingValue': hotel.rating
    },
    'aggregateRating': {
      '@type': 'AggregateRating',
      'ratingValue': hotel.rating,
      'reviewCount': hotel.reviews
    },
    'priceRange': `INR ${minPrice} - ${maxPrice}`
  };

  return (
    <div className="min-h-screen bg-white font-sans">
      <Script
        id="hotel-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <div className="bg-gold-tint border-b border-gold-border">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2 text-xs font-sans text-gray-400">
          <Link href="/" className="hover:text-gold transition-colors">Home</Link>
          <ChevronRight size={12} />
          <Link href="/#hotels" className="hover:text-gold transition-colors">Hotels</Link>
          <ChevronRight size={12} />
          <span className="text-brand-rich">{hotel.name}</span>
        </div>
      </div>
      <HotelGallery hotel={hotel} liveImages={liveImages} />
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            <div>
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div>
                  <span className="text-[9px] bg-gold text-brand-black px-3 py-1 uppercase tracking-widest font-sans font-bold">{hotel.badge}</span>
                  <h1 className="font-serif text-3xl text-brand-rich mt-3 mb-2">{hotel.name}</h1>
                  <div className="flex items-center gap-2 text-sm text-gray-500 font-sans">
                    <MapPin size={13} className="text-gold" /><span>{hotel.address}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-brand-black px-4 py-2">
                  <Star size={14} className="text-gold fill-gold" />
                  <span className="text-gold font-serif text-lg">{hotel.rating}</span>
                  <span className="text-white/40 text-xs font-sans">({hotel.reviews} reviews)</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 mt-5 pt-5 border-t border-gold-border">
                <div className="flex items-center gap-2 text-xs text-gray-500 font-sans font-medium"><Clock size={13} className="text-gold" />Check-in: {hotel.checkIn}</div>
                <div className="flex items-center gap-2 text-xs text-gray-500 font-sans font-medium"><Clock size={13} className="text-gold" />Check-out: {hotel.checkOut}</div>
                <div className="flex items-center gap-2 text-xs text-gray-500 font-sans font-medium">
                  <Phone size={13} className="text-gold" />
                  <a href={`tel:${hotel.phone}`} className="hover:text-gold transition-colors">{hotel.phone}</a>
                </div>
              </div>
            </div>
            <div>
              <div className="section-eyebrow">About This Property</div>
              <p className="text-sm text-gray-600 font-sans leading-7">{hotel.longDescription}</p>
            </div>
            <div>
              <div className="section-eyebrow mb-6">Property Highlights</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                {hotel.highlights.map((h) => (
                  <div key={h} className="flex items-center gap-4 text-sm font-sans text-brand-rich border-l-2 border-gold bg-gold-tint/20 px-6 py-4 shadow-sm group hover:bg-gold-tint/40 transition-colors">
                    <div className="w-2 h-2 bg-gold rotate-45 flex-shrink-0 group-hover:scale-125 transition-transform" />
                    <span className="font-medium tracking-wide">{h}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="section-eyebrow mb-6">Exquisite Amenities</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {hotel.amenities.map((a) => (
                  <AmenityIcon key={a} name={a} />
                ))}
              </div>
            </div>

            <div>
              <div className="section-eyebrow mb-8">Guest Experiences</div>
              <div className="bg-gold-tint/20 border border-gold-border/40 p-8 lg:p-12">
                <div className="flex items-center gap-6 mb-10">
                  <div className="text-center">
                    <div className="text-5xl font-serif text-brand-rich mb-1">{hotel.rating}</div>
                    <div className="flex justify-center text-gold mb-1">
                      <Star size={14} className="fill-gold" />
                      <Star size={14} className="fill-gold" />
                      <Star size={14} className="fill-gold" />
                      <Star size={14} className="fill-gold" />
                      <Star size={14} className="fill-gold" />
                    </div>
                    <div className="text-[10px] text-gray-400 font-sans uppercase tracking-widest font-bold">{hotel.reviews} Verified Reviews</div>
                  </div>
                  <div className="h-20 w-px bg-gold-border/40" />
                  <div className="flex-1 space-y-2">
                    {[5,4,3,2,1].map(star => (
                      <div key={star} className="flex items-center gap-3">
                        <span className="text-[10px] text-gray-400 w-3 font-bold">{star}</span>
                        <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden">
                          <div className="bg-gold h-full" style={{ width: star === 5 ? '85%' : star === 4 ? '12%' : '1%' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white p-6 border-l-2 border-gold shadow-sm">
                    <div className="flex text-gold mb-3"><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /></div>
                    <p className="text-sm text-brand-rich font-serif italic mb-4">"Exceptional hospitality and stunning property. The staff went above and beyond to make our stay comfortable. Highly recommend the suite rooms!"</p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gold-tint flex items-center justify-center text-gold font-bold text-xs">AS</div>
                      <div className="text-[10px] font-sans uppercase tracking-widest text-gray-500 font-bold">Ananya Sharma · 2 days ago</div>
                    </div>
                  </div>
                  <div className="bg-white p-6 border-l-2 border-gold shadow-sm">
                    <div className="flex text-gold mb-3"><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /><Star size={12} className="fill-gold" /></div>
                    <p className="text-sm text-brand-rich font-serif italic mb-4">"Best luxury experience in the city. The breakfast spread was amazing and the pool area is very well maintained. Perfect for family vacations."</p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gold-tint flex items-center justify-center text-gold font-bold text-xs">RV</div>
                      <div className="text-[10px] font-sans uppercase tracking-widest text-gray-500 font-bold">Rahul Verma · 1 week ago</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div id="rooms">
              <div className="section-eyebrow">Available Rooms</div>
              <div className="text-[10px] font-sans text-gray-400 mb-5 font-bold uppercase tracking-tight">
                {checkIn && checkOut ? `Availability for ${checkIn} → ${checkOut}` : 'Select dates above to check live availability.'}
              </div>
              <RoomList
                rooms={hotel.rooms}
                hotel={hotel}
                checkIn={checkIn}
                checkOut={checkOut}
                guests={guests}
                availability={availability}
              />
            </div>
            <div>
              <div className="section-eyebrow">Location</div>
              <div className="border border-gold-border overflow-hidden mt-3">
                <iframe src={`https://maps.google.com/maps?q=${encodeURIComponent(hotel.address)}&output=embed`}
                  width="100%" height="300" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              </div>
              <a href={hotel.mapsLink} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-3 text-xs text-gold font-sans hover:text-gold-dark transition-colors font-bold uppercase tracking-widest">
                <MapPin size={12} />Open in Google Maps →
              </a>
            </div>
          </div>
          <div className="lg:col-span-1">
            <HotelSidebar hotel={hotel} checkIn={checkIn} checkOut={checkOut} guests={guests} />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
