import { notFound } from 'next/navigation';
import Navbar from '@/components/ui/Navbar';
import Footer from '@/components/ui/Footer';
import BookingForm from '@/components/booking/BookingForm';
import { getHotelBySlug } from '@/lib/hotels-data';
import { createClient } from '@supabase/supabase-js';

async function getRoomAvailability(hotelSlug: string, roomId: string, checkIn: string, checkOut: string) {
  if (!checkIn || !checkOut) return null;
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const [invRes, bookedRes] = await Promise.all([
      supabase.from('room_inventory').select('total_rooms').eq('hotel_slug', hotelSlug).eq('room_id', roomId).single(),
      supabase.from('room_availability').select('rooms_count').eq('hotel_slug', hotelSlug).eq('room_id', roomId).lt('check_in', checkOut).gt('check_out', checkIn),
    ]);
    if (!invRes.data) return null;
    const bookedCount = bookedRes.data?.reduce((sum: number, b: { rooms_count: number }) => sum + (b.rooms_count || 1), 0) || 0;
    const available = Math.max(0, invRes.data.total_rooms - bookedCount);
    return { total: invRes.data.total_rooms, booked: bookedCount, available };
  } catch { return null; }
}

export default async function BookingPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ room?: string; checkIn?: string; checkOut?: string; guests?: string; rooms?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const hotel = getHotelBySlug(slug);
  if (!hotel) notFound();

  const room = hotel.rooms.find((r) => r.id === sp.room) || hotel.rooms[0];
  const checkIn = sp.checkIn || '';
  const checkOut = sp.checkOut || '';
  const guests = sp.guests || '2';
  const requestedRooms = parseInt(sp.rooms || '1') || 1;

  // Fetch live availability
  const availability = await getRoomAvailability(slug, room.id, checkIn, checkOut);
  const maxRooms = availability ? availability.available : 10;
  const roomCount = Math.min(requestedRooms, Math.max(1, maxRooms));

  return (
    <div className="min-h-screen bg-gold-tint">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="flex items-center gap-0 mb-10 max-w-sm">
          {['Select Room', 'Your Details', 'Payment'].map((step, i) => (
            <div key={step} className="flex items-center">
              <div className={`flex items-center justify-center w-7 h-7 text-xs font-sans ${i === 1 ? 'bg-gold text-brand-black' : i < 1 ? 'bg-brand-black text-gold' : 'bg-white border border-gold-border text-gray-400'}`}>
                {i === 0 ? '✓' : i + 1}
              </div>
              <div className={`text-[9px] uppercase tracking-widest font-sans ml-2 mr-4 ${i === 1 ? 'text-gold-dark' : i === 0 ? 'text-brand-rich font-bold' : 'text-gray-400'}`}>{step}</div>
              {i < 2 && <div className="w-6 h-px bg-gold-border mr-4" />}
            </div>
          ))}
        </div>

        {availability && availability.available === 0 ? (
          <div className="bg-white border border-red-200 p-8 text-center">
            <div className="font-serif text-xl text-brand-rich mb-2">Room Not Available</div>
            <p className="text-sm text-gray-500 font-sans mb-4">This room is sold out for your selected dates.</p>
            <a href={`/hotels/${slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`} className="btn-black text-xs px-6 py-3">
              Choose Different Room
            </a>
          </div>
        ) : (
          <>
            {availability && availability.available <= 3 && (
              <div className="bg-orange-50 border border-orange-200 px-4 py-3 mb-6 text-xs text-orange-700 font-sans">
                ⚠️ Only {availability.available} room{availability.available > 1 ? 's' : ''} left for these dates. Complete your booking soon.
              </div>
            )}
            <BookingForm hotel={hotel} room={room} checkIn={checkIn} checkOut={checkOut} guests={guests} roomCount={roomCount} maxRooms={maxRooms} />
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}
