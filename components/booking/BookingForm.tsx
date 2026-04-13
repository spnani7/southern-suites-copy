'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Hotel, RoomType } from '@/lib/hotels-data';
import { formatCurrency, calculateNights, calculateTaxes, generateBookingId } from '@/lib/utils';
import { Shield, CheckCircle, Minus, Plus, Loader2, Zap } from 'lucide-react';
import DateRangePicker from '@/components/hotel/DateRangePicker';

declare global {
  interface Window { Razorpay: new (options: object) => { open: () => void }; }
}

export default function BookingForm({ hotel, room, checkIn, checkOut, guests, roomCount: initialRoomCount, maxRooms }: {
  hotel: Hotel;
  room: RoomType;
  checkIn: string;
  checkOut: string;
  guests: string;
  roomCount?: number;
  maxRooms?: number;
}) {
  const router = useRouter();
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [roomCount, setRoomCount] = useState(initialRoomCount || 1);
  const maxAllowed = maxRooms ?? 10;

  const [form, setForm] = useState({
    name: '', email: '', phone: '', special: '',
    checkIn: checkIn || today,
    checkOut: checkOut || tomorrow,
    guests: guests || '2',
  });

  const nights = calculateNights(new Date(form.checkIn), new Date(form.checkOut));
  const roomPrice = room.price;
  const subtotal = roomPrice * nights * roomCount;
  const taxes = calculateTaxes(subtotal);
  const total = subtotal + taxes;

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleRangeChange(start: string, end: string) {
    setForm(prev => ({ ...prev, checkIn: start, checkOut: end }));
    if (start && end && end <= start) {
      setError('Check-out must be after check-in');
    } else {
      setError('');
    }
  }

  async function handleBooking() {
    if (error) { toast.error(error); return; }
    if (!form.name || !form.email || !form.phone) { toast.error('Please fill all required fields'); return; }
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, ''))) { toast.error('Enter a valid 10-digit phone number'); return; }
    if (!/\S+@\S+\.\S+/.test(form.email)) { toast.error('Enter a valid email address'); return; }
    if (nights < 1) { toast.error('Check-out must be after check-in'); return; }

    setLoading(true);
    const bookingId = generateBookingId();

    try {
      const orderRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: total, bookingId }),
      });
      const orderData = await orderRes.json();

      if (!orderData.orderId) {
        await confirmBooking(bookingId, 'DEMO_ORDER', 'DEMO_PAYMENT');
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      document.body.appendChild(script);
      script.onload = () => {
        const rzp = new window.Razorpay({
          key: orderData.keyId,
          amount: total * 100,
          currency: 'INR',
          name: 'Hotel Southern Suites',
          description: `${hotel.name} — ${room.name} × ${roomCount}`,
          order_id: orderData.orderId,
          prefill: { name: form.name, email: form.email, contact: form.phone },
          theme: { color: '#C9A84C' },
          handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string }) => {
            await confirmBooking(bookingId, response.razorpay_order_id, response.razorpay_payment_id);
          },
          modal: { ondismiss: () => { setLoading(false); toast.error('Payment cancelled'); } },
        });
        rzp.open();
      };
    } catch {
      toast.error('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  async function confirmBooking(bookingId: string, orderId: string, paymentId: string) {
    try {
      const res = await fetch('/api/bookings/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId, hotelId: hotel.id, hotelName: hotel.name, hotelSlug: hotel.slug,
          hotelPhone: hotel.phone, roomId: room.id, roomName: room.name,
          guestName: form.name, guestEmail: form.email, guestPhone: form.phone,
          checkIn: form.checkIn, checkOut: form.checkOut, nights,
          guests: parseInt(form.guests), roomCount, roomPrice, taxes,
          totalAmount: total, razorpayOrderId: orderId, razorpayPaymentId: paymentId,
          specialRequests: form.special,
        }),
      });

      if (res.ok) {
        toast.success('Booking confirmed!');
        router.push(`/confirmation/${bookingId}`);
      } else {
        const err = await res.json();
        toast.error(err.error || 'Booking failed. Please contact us directly.');
        setLoading(false);
      }
    } catch {
      toast.error('Error saving booking. Please contact hotel directly.');
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 font-sans">
      <style jsx global>{`
        .input-underline {
          position: relative;
        }
        .input-underline::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 0;
          height: 1px;
          background: #C9A84C;
          transition: width 0.3s ease;
        }
        .input-underline:focus-within::after {
          width: 100%;
        }
        @keyframes sectionFadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-section {
          opacity: 0;
          animation: sectionFadeIn 0.5s ease-out forwards;
        }
      `}</style>
      <div className="lg:col-span-2 space-y-8">
        <div className="bg-white border border-gold-border/30 p-8 shadow-sm animate-section">
          <div className="section-eyebrow mb-8 flex items-center gap-3">
            <div className="w-6 h-px bg-gold" />
            Guest Information
          </div>
          <fieldset disabled={loading} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="group input-underline">
              <label className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-sans font-bold block mb-2 group-focus-within:text-gold transition-colors">Full Name *</label>
              <input name="name" value={form.name} onChange={handleChange} placeholder="As per Identity Proof" 
                className="w-full bg-gold-tint/20 border-b border-gold-border/40 px-5 py-4 text-sm text-brand-rich focus:outline-none transition-all duration-300" />
            </div>
            <div className="group input-underline">
              <label className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-sans font-bold block mb-2 group-focus-within:text-gold transition-colors">Email Address *</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="For Booking Confirmation" 
                className="w-full bg-gold-tint/20 border-b border-gold-border/40 px-5 py-4 text-sm text-brand-rich focus:outline-none transition-all duration-300" />
            </div>
            <div className="group input-underline">
              <label className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-sans font-bold block mb-2 group-focus-within:text-gold transition-colors">Phone Number *</label>
              <input name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="WhatsApp Contact Preferred" 
                className="w-full bg-gold-tint/20 border-b border-gold-border/40 px-5 py-4 text-sm text-brand-rich focus:outline-none transition-all duration-300" />
            </div>
            <div className="group">
              <label className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-sans font-bold block mb-2 group-focus-within:text-gold transition-colors">Number of Guests</label>
              <select name="guests" value={form.guests} onChange={handleChange} 
                className="w-full bg-gold-tint/20 border border-gold-border/40 px-5 py-4 text-sm text-brand-rich focus:outline-none focus:border-gold transition-all duration-300 appearance-none bg-transparent cursor-pointer">
                {[1,2,3,4,5,6].map((n) => <option key={n} value={n.toString()}>{n} {n>1?'Guests':'Guest'}</option>)}
              </select>
            </div>
          </fieldset>
          <div className="mt-6 group input-underline">
            <label className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-sans font-bold block mb-2 group-focus-within:text-gold transition-colors">Special Requests (Optional)</label>
            <textarea name="special" value={form.special} onChange={handleChange} placeholder="Preference for bed type, arrival time, or special occasions..." rows={3} disabled={loading}
              className="w-full bg-gold-tint/20 border-b border-gold-border/40 px-5 py-4 text-sm text-brand-rich focus:outline-none transition-all duration-300 resize-none" />
          </div>
        </div>

        <div className="bg-white border border-gold-border/30 p-8 shadow-sm animate-section [animation-delay:0.2s]">
          <div className="section-eyebrow mb-8 flex items-center gap-3">
            <div className="w-6 h-px bg-gold" />
            Duration of Stay
          </div>
          <div className="w-full bg-gold-tint/20 border border-gold-border/40 px-5 py-4">
            <DateRangePicker 
              checkIn={form.checkIn} 
              checkOut={form.checkOut} 
              onRangeSelect={handleRangeChange} 
            />
          </div>
          {error && <div className="text-gold text-[10px] font-sans font-bold mt-2 uppercase tracking-widest">{error}</div>}
        </div>

        <div className="bg-white border border-gold-border/30 p-8 shadow-sm animate-section [animation-delay:0.4s]">
          <div className="section-eyebrow mb-4">Booking Policies</div>
          <div className="space-y-2 text-xs text-gray-600 font-sans leading-6">
            <div className="flex items-start gap-2"><CheckCircle size={13} className="text-green-500 mt-0.5 flex-shrink-0" /><span>Free cancellation till check-in for most rooms</span></div>
            <div className="flex items-start gap-2"><CheckCircle size={13} className="text-green-500 mt-0.5 flex-shrink-0" /><span>Confirmation sent to your email and WhatsApp immediately</span></div>
            <div className="flex items-start gap-2"><CheckCircle size={13} className="text-green-500 mt-0.5 flex-shrink-0" /><span>No extra platform fees — you book direct</span></div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-1 space-y-6">
        <div className="bg-brand-black p-8 shadow-2xl border-t-4 border-gold">
          <div className="section-eyebrow text-gold/60 mb-8 tracking-[0.3em]">Reservation Summary</div>
          
          <div className="mb-8 pb-8 border-b border-white/10">
            <h4 className="font-serif text-white text-xl mb-2">{hotel.name}</h4>
            <p className="text-gold/80 text-[10px] tracking-widest uppercase font-bold">{room.name}</p>
            <p className="text-white/30 text-[10px] font-sans mt-1">{room.size} · {room.view}</p>
          </div>

          <div className="mb-8 pb-8 border-b border-white/10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-sans uppercase tracking-widest text-white/40">Number of Rooms</span>
              <div className="flex items-center gap-3 border border-gold/30 px-3 py-1 bg-white/5">
                <button disabled={loading} onClick={() => setRoomCount(Math.max(1, roomCount - 1))} className="text-gold hover:text-white transition-colors"><Minus size={14} /></button>
                <span className="text-sm font-sans text-white w-6 text-center">{roomCount}</span>
                <button disabled={loading || roomCount >= maxAllowed} onClick={() => setRoomCount(Math.min(maxAllowed, roomCount + 1))}
                  className="text-gold hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
                  <Plus size={14} />
                </button>
              </div>
            </div>
            {maxRooms !== undefined && (
              <div className={`text-[10px] font-sans text-right ${maxAllowed <= 3 ? 'text-gold' : 'text-white/30'}`}>
                {maxAllowed === 0 ? 'No rooms available' : `Inventory: ${maxAllowed} room${maxAllowed !== 1 ? 's' : ''} available`}
              </div>
            )}
          </div>

          <div className="space-y-4 mb-8">
            <div className="flex justify-between text-[11px] font-sans uppercase tracking-widest"><span className="text-white/40">Stay Duration</span><span className="text-white">{nights} Night{nights > 1 ? 's' : ''}</span></div>
            <div className="flex justify-between text-[11px] font-sans uppercase tracking-widest"><span className="text-white/40">Guests</span><span className="text-white">{form.guests} Person(s)</span></div>
          </div>

          <div className="pt-8 border-t border-white/10 space-y-3">
            <div className="flex justify-between text-[11px] font-sans uppercase tracking-widest text-white/60">
              <span>{formatCurrency(roomPrice)} × {nights} × {roomCount}</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[11px] font-sans uppercase tracking-widest text-white/60">
              <span>GST (12%)</span>
              <span>{formatCurrency(taxes)}</span>
            </div>
            <div className="flex justify-between items-end pt-6">
              <span className="text-gold text-[10px] tracking-widest uppercase font-bold">Amount Payable</span>
              <span className="text-white font-serif text-3xl">{formatCurrency(total)}</span>
            </div>
          </div>

          <button onClick={handleBooking} disabled={loading || maxAllowed === 0}
            className="w-full bg-gold text-brand-black py-5 text-[11px] font-bold uppercase tracking-[0.3em] hover:bg-white transition-all duration-500 shadow-xl disabled:opacity-50 flex items-center justify-center gap-3 mt-8">
            {loading ? (
              <><Loader2 className="animate-spin text-brand-black" size={16} /> Processing...</>
            ) : maxAllowed === 0 ? (
              'Room Unavailable'
            ) : (
              `Pay ${formatCurrency(total)} Securely`
            )}
          </button>
          
          <div className="mt-4 text-center">
            <p className="text-[9px] text-white/30 uppercase tracking-[0.2em]">Accepts UPI Cards Net Banking Wallets</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 font-sans uppercase tracking-widest">
          <Shield size={11} className="text-gold/50" /><span>Secured by Razorpay · 256-bit SSL</span>
        </div>
      </div>
    </div>
  );
}
