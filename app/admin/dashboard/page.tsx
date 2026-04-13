'use client';
import { useEffect, useState } from 'react';
import { HOTELS } from '@/lib/hotels-data';
import { formatCurrency } from '@/lib/utils';
import { Building2, CalendarCheck, IndianRupee, Users, LogOut } from 'lucide-react';

export default function AdminDashboard() {
  const [bookings, setBookings] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/bookings')
      .then(r => r.json())
      .then(data => { setBookings(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const totalRevenue = bookings.reduce((sum, b) => sum + ((b.total_amount as number) || 0), 0);
  const confirmedBookings = bookings.filter(b => b.booking_status === 'confirmed').length;
  const totalGuests = bookings.reduce((sum, b) => sum + ((b.guests as number) || 0), 0);

  // Today calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const checkinsToday = bookings.filter(b => b.check_in === todayStr && b.booking_status === 'confirmed').length;
  const checkoutsToday = bookings.filter(b => b.check_out === todayStr && b.booking_status === 'confirmed').length;
  const revenueToday = bookings
    .filter(b => b.created_at?.toString().startsWith(todayStr) && b.booking_status === 'confirmed')
    .reduce((sum, b) => sum + ((b.total_amount as number) || 0), 0);

  // Chart data calculation
  const getChartData = () => {
    const last6Months: { month: string; year: number; count: number; percent?: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      last6Months.push({
        month: d.toLocaleString('default', { month: 'short' }),
        year: d.getFullYear(),
        count: 0,
      });
    }

    bookings.forEach(b => {
      const date = new Date(b.created_at as string);
      const m = date.toLocaleString('default', { month: 'short' });
      const y = date.getFullYear();
      const entry = last6Months.find(e => e.month === m && e.year === y);
      if (entry) entry.count++;
    });

    const max = Math.max(...last6Months.map(m => m.count), 1);
    return last6Months.map(m => ({ ...m, percent: (m.count / max) * 100 }));
  };

  const chartData = getChartData();

  // Revenue by Property calculation
  const revenueByProperty = HOTELS.map(h => {
    const revenue = bookings
      .filter(b => b.hotel_slug === h.slug && b.booking_status === 'confirmed')
      .reduce((sum, b) => sum + ((b.total_amount as number) || 0), 0);
    return { name: h.name, revenue };
  }).sort((a, b) => b.revenue - a.revenue);

  const maxPropertyRevenue = Math.max(...revenueByProperty.map(p => p.revenue), 1);

  const stats = [
    { label: 'Total Properties', value: HOTELS.length, icon: Building2, color: 'text-gold' },
    { label: 'Total Bookings', value: bookings.length, icon: CalendarCheck, color: 'text-green-500' },
    { label: 'Total Revenue', value: formatCurrency(totalRevenue), icon: IndianRupee, color: 'text-gold' },
    { label: 'Total Guests', value: totalGuests, icon: Users, color: 'text-blue-400' },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-serif text-2xl text-brand-rich">Dashboard</h1>
        <p className="text-xs text-gray-500 font-sans mt-1">Welcome back. Here is your overview.</p>
      </div>

      {/* Today Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {[
          { label: 'Check-ins Today', value: checkinsToday, icon: CalendarCheck },
          { label: 'Check-outs Today', value: checkoutsToday, icon: LogOut },
          { label: 'Revenue Today', value: formatCurrency(revenueToday), icon: IndianRupee },
        ].map((item) => (
          <div key={item.label} className="bg-brand-black p-8 border-t-2 border-gold shadow-2xl group hover:bg-brand-rich transition-all duration-500">
            <div className="flex items-center justify-between mb-6">
              <item.icon size={20} className="text-gold/60 group-hover:text-gold transition-colors" />
              <span className="text-[10px] text-gold/40 uppercase tracking-[0.2em] font-bold">Live Stats</span>
            </div>
            <div className="text-gold font-serif text-4xl mb-2 group-hover:scale-105 transition-transform origin-left">{item.value}</div>
            <div className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-bold">{item.label}</div>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {stats.map(stat => (
          <div key={stat.label} className="bg-white border border-gold-border/30 p-8 shadow-sm hover:-translate-y-2 hover:shadow-xl transition-all duration-500 cursor-default group">
            <stat.icon size={24} className={`${stat.color} mb-6 transition-transform group-hover:scale-110`} />
            <div className="font-serif text-3xl text-brand-rich mb-2">{stat.value}</div>
            <div className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-sans font-bold">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Bookings */}
      <div className="bg-white border border-gold-border/30 shadow-sm overflow-hidden mb-12">
        <div className="px-8 py-6 border-b border-gold-border/30 bg-gold-tint/20 flex items-center justify-between">
          <div className="font-serif text-lg text-brand-rich">Recent Reservations</div>
          <a href="/admin/bookings" className="text-[11px] text-gold font-sans font-bold uppercase tracking-[0.2em] hover:text-brand-black transition-colors">Audit All Stays →</a>
        </div>
        {loading ? (
          <div className="p-8 space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="space-y-3">
                  <div className="w-48 h-4 animate-shimmer" />
                  <div className="w-64 h-3 animate-shimmer" />
                </div>
                <div className="w-24 h-6 animate-shimmer" />
              </div>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-16 text-center text-xs text-gray-400 font-sans tracking-widest uppercase">No occupancy recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-black text-gold text-[10px] uppercase tracking-[0.2em] font-bold font-sans">
                  <th className="px-8 py-4">Guest</th>
                  <th className="px-8 py-4">Property & Room</th>
                  <th className="px-8 py-4">Stay Period</th>
                  <th className="px-8 py-4">Revenue</th>
                  <th className="px-8 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-border/10">
                {bookings.slice(0, 10).map((b, i) => (
                  <tr key={i} className={`${i % 2 === 0 ? 'bg-white' : 'bg-gold-tint/10'} hover:bg-gold-tint/30 transition-colors group cursor-default`}>
                    <td className="px-8 py-5">
                      <div className="text-sm font-sans text-brand-rich font-bold">{b.guest_name as string}</div>
                      <div className="text-[10px] text-gray-400 font-sans">{b.guest_email as string}</div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="text-xs font-serif text-brand-rich">{b.hotel_name as string}</div>
                      <div className="text-[10px] text-gold-dark/60 font-sans font-bold uppercase tracking-widest">{b.room_name as string}</div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="text-xs font-sans text-brand-rich">{b.check_in as string} → {b.check_out as string}</div>
                      <div className="text-[10px] text-gray-400 font-sans font-bold uppercase tracking-widest">{b.nights as number} Nights</div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="font-serif text-sm text-brand-rich">{formatCurrency(b.total_amount as number)}</div>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`text-[10px] px-3 py-1.5 uppercase tracking-[0.1em] font-sans font-bold ${b.booking_status === 'confirmed' ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-yellow-50 text-yellow-600 border border-yellow-100'}`}>
                        {b.booking_status as string}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bookings Chart */}
      <div className="mt-6 bg-brand-black border border-gold-border p-6">
        <div className="font-serif text-sm text-gold mb-8">Bookings Velocity (Last 6 Months)</div>
        <div className="flex items-end justify-between h-48 gap-4 px-2">
          {chartData.map((m, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-3 group">
              <div className="relative w-full flex items-end justify-center h-full bg-white/5">
                <div 
                  className="bg-gold w-full max-w-[32px] transition-all duration-700 ease-out relative"
                  style={{ height: `${m.percent}%` }}
                >
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-gold text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                    {m.count}
                  </div>
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] text-gold font-bold font-sans">{m.count}</div>
                <div className="text-[9px] text-gold/40 uppercase tracking-widest font-sans">{m.month}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Revenue by Property */}
      <div className="mt-6 bg-white border border-gold-border p-6 shadow-sm">
        <div className="font-serif text-sm text-brand-rich mb-6 border-b border-gold-border/30 pb-4">Revenue by Property (Confirmed)</div>
        <div className="space-y-6">
          {revenueByProperty.map((p, i) => (
            <div key={i} className="group">
              <div className="flex justify-between items-center mb-2">
                <div className="text-xs font-sans text-brand-rich font-bold">{p.name}</div>
                <div className="text-xs font-serif text-gold-dark">{formatCurrency(p.revenue)}</div>
              </div>
              <div className="w-full bg-gold-tint/30 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-gold h-full transition-all duration-1000 ease-out group-hover:bg-gold-dark"
                  style={{ width: `${(p.revenue / maxPropertyRevenue) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Properties */}
      <div className="mt-6 bg-white border border-gold-border">
        <div className="px-5 py-4 border-b border-gold-border">
          <div className="font-serif text-sm text-brand-rich">All Properties</div>
        </div>
        <div className="divide-y divide-gold-border">
          {HOTELS.map(hotel => (
            <div key={hotel.id} className="px-5 py-3 flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="text-xs font-sans text-brand-rich font-medium">{hotel.name}</div>
                <div className="text-[10px] text-gray-400 font-sans">{hotel.address}</div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-[10px] text-gray-400 font-sans">{hotel.rooms.length} room type{hotel.rooms.length > 1 ? 's' : ''}</div>
                <div className="text-xs font-sans text-brand-rich">From {formatCurrency(Math.min(...hotel.rooms.map(r => r.price)))}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
