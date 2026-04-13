'use client';
import { useEffect, useState } from 'react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Search, Download, Check, X, CheckCircle, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { HOTELS } from '@/lib/hotels-data';
import { calculateNights, calculateTaxes, generateBookingId } from '@/lib/utils';

export default function AdminBookings() {
  const [bookings, setBookings] = useState<Record<string, unknown>[]>([]);
  const [filtered, setFiltered] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [hotelFilter, setHotelFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [showWalkIn, setShowWalkIn] = useState(false);
  const PAGE_SIZE = 50;

  async function updateStatus(bookingId: string, newStatus: string) {
    try {
      const res = await fetch('/api/admin/bookings/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, newStatus }),
      });
      if (res.ok) {
        toast.success(`Booking ${newStatus}`);
        setBookings(prev => prev.map(b => b.booking_id === bookingId ? { ...b, booking_status: newStatus } : b));
      } else {
        toast.error('Failed to update status');
      }
    } catch {
      toast.error('Error updating status');
    }
  }

  async function resendEmail(bookingId: string) {
    try {
      const res = await fetch('/api/admin/bookings/resend-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId }),
      });
      if (res.ok) toast.success('Confirmation email sent');
      else toast.error('Failed to send email');
    } catch { toast.error('Error sending email'); }
  }

  const fetchBookings = () => {
    fetch('/api/admin/bookings')
      .then(r => r.json())
      .then(data => { const d = Array.isArray(data) ? data : []; setBookings(d); setFiltered(d); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    let result = bookings;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(b =>
        (b.guest_name as string).toLowerCase().includes(q) ||
        (b.booking_id as string).toLowerCase().includes(q) ||
        (b.guest_email as string).toLowerCase().includes(q) ||
        (b.guest_phone as string).includes(q)
      );
    }
    if (statusFilter !== 'all') result = result.filter(b => b.booking_status === statusFilter);
    if (hotelFilter !== 'all') result = result.filter(b => b.hotel_slug === hotelFilter);
    setFiltered(result);
    setCurrentPage(1);
  }, [search, statusFilter, hotelFilter, bookings]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hotels = [...new Set(bookings.map(b => b.hotel_slug as string))];

  function exportCSV() {
    const headers = ['Booking ID','Guest','Email','Phone','Hotel','Room','Check-in','Check-out','Nights','Guests','Total','Status','Payment','Created'];
    const rows = filtered.map(b => [
      b.booking_id, b.guest_name, b.guest_email, b.guest_phone,
      b.hotel_name, b.room_name, b.check_in, b.check_out,
      b.nights, b.guests, b.total_amount, b.booking_status,
      b.payment_status, b.created_at,
    ]);
    const csv = [headers, ...rows]
      .map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `bookings-${new Date().toISOString().split('T')[0]}.csv`; a.click();
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="font-serif text-2xl text-brand-rich">All Bookings</h1>
          <p className="text-xs text-gray-500 font-sans mt-1">{filtered.length} bookings found</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowWalkIn(true)} className="bg-gold text-brand-black text-xs py-2.5 px-5 flex items-center gap-2 font-sans font-bold uppercase tracking-widest shadow-lg hover:bg-white transition-all">
            <Plus size={13} /> Add Walk-in
          </button>
          <button onClick={exportCSV} className="btn-black text-xs py-2.5 px-5 flex items-center gap-2 font-sans font-bold uppercase tracking-widest">
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gold-border p-4 mb-5 flex flex-wrap gap-3">
        <div className="flex-1 min-w-48 relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            placeholder="Search by name, ID, email, phone…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gold-border text-sm font-sans outline-none focus:border-gold"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border border-gold-border px-3 py-2.5 text-sm font-sans outline-none focus:border-gold bg-white">
          <option value="all">All Status</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
        <select value={hotelFilter} onChange={e => setHotelFilter(e.target.value)} className="border border-gold-border px-3 py-2.5 text-sm font-sans outline-none focus:border-gold bg-white">
          <option value="all">All Hotels</option>
          {hotels.map(h => <option key={h} value={h}>{h}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-gold-border overflow-x-auto">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-400 font-sans">Loading bookings…</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-400 font-sans">No bookings found</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-brand-black text-left">
                {['Booking ID','Guest','Property','Room','Dates','Amount','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-[9px] text-gold uppercase tracking-widest font-sans whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-border">
              {paginated.map((b) => (
                <tr key={b.id as string} className="hover:bg-gold-tint transition-colors">
                  <td className="px-4 py-3">
                    <div className="text-xs font-mono text-brand-rich">{b.booking_id as string}</div>
                    <div className="text-[9px] text-gray-400 font-sans mt-0.5">{formatDate(b.created_at as string)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-sans text-brand-rich font-bold">{b.guest_name as string}</div>
                    <div className="text-[9px] text-gray-400 font-sans">{b.guest_phone as string}</div>
                    <div className="text-[9px] text-gray-400 font-sans">{b.guest_email as string}</div>
                    {(b.special_requests as string) && (
                      <div className="text-[9px] text-gold-dark italic mt-1 max-w-[150px] truncate" title={b.special_requests as string}>
                        "{b.special_requests as string}"
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-sans text-brand-rich whitespace-nowrap">{b.hotel_name as string}</td>
                  <td className="px-4 py-3 text-xs font-sans text-gray-600">{b.room_name as string}</td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-sans text-brand-rich whitespace-nowrap">{formatDate(b.check_in as string)}</div>
                    <div className="text-[10px] text-gray-400 font-sans">→ {formatDate(b.check_out as string)}</div>
                    <div className="text-[9px] text-gold-dark font-sans">{b.nights as number} night{(b.nights as number) > 1 ? 's' : ''}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm font-serif text-brand-rich">{formatCurrency(b.total_amount as number)}</div>
                    <span className={`text-[9px] font-sans ${b.payment_status === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>
                      {(b.payment_status as string).toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-[9px] font-sans px-2 py-1 ${
                      b.booking_status === 'confirmed' ? 'bg-green-50 text-green-700' :
                      b.booking_status === 'pending' ? 'bg-amber-50 text-amber-700' :
                      b.booking_status === 'cancelled' ? 'bg-red-50 text-red-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {(b.booking_status as string).toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <a href={`/confirmation/${b.booking_id}`} target="_blank" className="text-[10px] text-gold hover:text-gold-dark font-sans font-bold uppercase tracking-widest" title="View Details">
                        View
                      </a>
                      <button onClick={() => resendEmail(b.booking_id as string)} className="text-[10px] text-gray-400 hover:text-gold font-sans font-bold uppercase tracking-widest" title="Resend Email">
                        Resend
                      </button>
                      {b.booking_status === 'pending' && (
                        <>
                          <button onClick={() => updateStatus(b.booking_id as string, 'confirmed')} className="text-green-600 hover:text-green-700 p-1 bg-green-50 rounded" title="Confirm Booking">
                            <Check size={14} />
                          </button>
                          <button onClick={() => updateStatus(b.booking_id as string, 'cancelled')} className="text-red-600 hover:text-red-700 p-1 bg-red-50 rounded" title="Cancel Booking">
                            <X size={14} />
                          </button>
                        </>
                      )}
                      {b.booking_status === 'confirmed' && (
                        <>
                          <button onClick={() => updateStatus(b.booking_id as string, 'completed')} className="text-gold hover:text-gold-dark p-1 bg-gold/10 rounded" title="Complete Stay">
                            <CheckCircle size={14} />
                          </button>
                          <button onClick={() => updateStatus(b.booking_id as string, 'cancelled')} className="text-red-600 hover:text-red-700 p-1 bg-red-50 rounded" title="Cancel Booking">
                            <X size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="text-xs text-gray-500 font-sans">
            Showing {(currentPage - 1) * PAGE_SIZE + 1} to {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} bookings
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 text-[10px] font-sans tracking-widest uppercase transition-colors ${
                currentPage === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-brand-black text-gold hover:bg-brand-rich'
              }`}
            >
              Previous
            </button>
            <div className="flex items-center px-4 text-xs font-sans text-brand-rich">
              Page {currentPage} of {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`px-4 py-2 text-[10px] font-sans tracking-widest uppercase transition-colors ${
                currentPage === totalPages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-brand-black text-gold hover:bg-brand-rich'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showWalkIn && <WalkInModal onClose={() => { setShowWalkIn(false); fetchBookings(); }} />}
    </div>
  );
}

function WalkInModal({ onClose }: { onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [form, setForm] = useState({
    hotelSlug: HOTELS[0].slug,
    roomId: HOTELS[0].rooms[0].id,
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    checkIn: today,
    checkOut: tomorrow,
    guests: '2',
    special: '',
  });

  const selectedHotel = HOTELS.find(h => h.slug === form.hotelSlug)!;
  const selectedRoom = selectedHotel.rooms.find(r => r.id === form.roomId) || selectedHotel.rooms[0];

  const nights = calculateNights(new Date(form.checkIn), new Date(form.checkOut));
  const subtotal = selectedRoom.price * nights;
  const taxes = calculateTaxes(subtotal);
  const total = subtotal + taxes;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.guestName || !form.guestPhone) { toast.error('Name and Phone are required'); return; }
    if (nights < 1) { toast.error('Invalid dates'); return; }

    setLoading(true);
    const bookingId = generateBookingId();

    try {
      const res = await fetch('/api/bookings/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId, hotelId: selectedHotel.id, hotelName: selectedHotel.name, hotelSlug: selectedHotel.slug,
          hotelPhone: selectedHotel.phone, roomId: selectedRoom.id, roomName: selectedRoom.name,
          guestName: form.guestName, guestEmail: form.guestEmail, guestPhone: form.guestPhone,
          checkIn: form.checkIn, checkOut: form.checkOut, nights,
          guests: parseInt(form.guests), roomCount: 1, roomPrice: selectedRoom.price, taxes,
          totalAmount: total, razorpayOrderId: 'MANUAL', razorpayPaymentId: 'WALK_IN',
          specialRequests: form.special,
        }),
      });

      if (res.ok) {
        toast.success('Walk-in booking created');
        onClose();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to create booking');
      }
    } catch {
      toast.error('Error creating booking');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-brand-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl shadow-2xl animate-slide-down">
        <div className="p-6 border-b border-gold-border flex justify-between items-center bg-brand-black">
          <h2 className="font-serif text-xl text-gold">Manual Walk-in Booking</h2>
          <button onClick={onClose} className="text-gold/60 hover:text-gold"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-8 grid grid-cols-2 gap-6">
          <div className="col-span-2 md:col-span-1">
            <label className="text-[10px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Select Property</label>
            <select value={form.hotelSlug} onChange={e => setForm({ ...form, hotelSlug: e.target.value, roomId: HOTELS.find(h => h.slug === e.target.value)!.rooms[0].id })} className="w-full border border-gold-border px-4 py-3 text-sm font-sans outline-none focus:border-gold">
              {HOTELS.map(h => <option key={h.id} value={h.slug}>{h.name}</option>)}
            </select>
          </div>
          <div className="col-span-2 md:col-span-1">
            <label className="text-[10px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Select Room Type</label>
            <select value={form.roomId} onChange={e => setForm({ ...form, roomId: e.target.value })} className="w-full border border-gold-border px-4 py-3 text-sm font-sans outline-none focus:border-gold">
              {selectedHotel.rooms.map(r => <option key={r.id} value={r.id}>{r.name} (₹{r.price})</option>)}
            </select>
          </div>
          <div className="col-span-2 md:col-span-1">
            <label className="text-[10px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Guest Name</label>
            <input value={form.guestName} onChange={e => setForm({ ...form, guestName: e.target.value })} className="w-full border border-gold-border px-4 py-3 text-sm font-sans outline-none focus:border-gold" required />
          </div>
          <div className="col-span-2 md:col-span-1">
            <label className="text-[10px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Guest Phone</label>
            <input value={form.guestPhone} onChange={e => setForm({ ...form, guestPhone: e.target.value })} className="w-full border border-gold-border px-4 py-3 text-sm font-sans outline-none focus:border-gold" required />
          </div>
          <div className="col-span-2">
            <label className="text-[10px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Guest Email</label>
            <input type="email" value={form.guestEmail} onChange={e => setForm({ ...form, guestEmail: e.target.value })} className="w-full border border-gold-border px-4 py-3 text-sm font-sans outline-none focus:border-gold" />
          </div>
          <div className="col-span-1">
            <label className="text-[10px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Check-in</label>
            <input type="date" value={form.checkIn} onChange={e => setForm({ ...form, checkIn: e.target.value })} className="w-full border border-gold-border px-4 py-3 text-sm font-sans outline-none focus:border-gold" />
          </div>
          <div className="col-span-1">
            <label className="text-[10px] text-gold-dark uppercase tracking-widest font-bold block mb-2">Check-out</label>
            <input type="date" value={form.checkOut} onChange={e => setForm({ ...form, checkOut: e.target.value })} className="w-full border border-gold-border px-4 py-3 text-sm font-sans outline-none focus:border-gold" />
          </div>
          <div className="col-span-2 flex items-center justify-between bg-gold-tint p-4 border border-gold-border/30">
            <div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Total Stay Cost</div>
              <div className="font-serif text-2xl text-brand-rich">{formatCurrency(total)}</div>
              <div className="text-[9px] text-gray-400 font-sans">{nights} nights · Incl. GST</div>
            </div>
            <button type="submit" disabled={loading} className="bg-brand-black text-gold px-8 py-4 text-[10px] font-bold uppercase tracking-[0.2em] shadow-xl hover:bg-gold hover:text-brand-black transition-all disabled:opacity-50">
              {loading ? 'Creating...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
