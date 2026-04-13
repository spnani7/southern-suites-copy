'use client';
import { useEffect, useState } from 'react';
import { formatCurrency, formatDate, getWhatsAppMessage } from '@/lib/utils';
import { CheckCircle, Download, Phone, MessageCircle, AlertTriangle, XCircle, PartyPopper, Heart, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function ConfirmationClient({ bookingId }: { bookingId: string }) {
  const [booking, setBooking] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    fetch(`/api/bookings/${bookingId}`)
      .then((r) => r.json())
      .then((data) => { 
        setBooking(data); 
        setLoading(false);
        if (data && data.booking_status !== 'cancelled') {
          setTimeout(() => setShowAnimation(true), 500);
        }
      })
      .catch(() => setLoading(false));
  }, [bookingId]);

  async function handleCancel() {
    if (!confirm('Are you sure you want to cancel this booking? This action cannot be undone.')) return;
    
    setCancelling(true);
    try {
      const res = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId }),
      });
      if (res.ok) {
        toast.success('Booking cancelled successfully');
        setBooking(prev => prev ? { ...prev, booking_status: 'cancelled' } : null);
      } else {
        toast.error('Failed to cancel booking. Please contact the hotel.');
      }
    } catch {
      toast.error('An error occurred. Please try again.');
    } finally {
      setCancelling(false);
    }
  }

  function addToCalendar() {
    if (!booking) return;
    const start = (booking.check_in as string).replace(/-/g, '');
    const end = (booking.check_out as string).replace(/-/g, '');
    const title = encodeURIComponent(`Stay at ${booking.hotel_name}`);
    const details = encodeURIComponent(`Booking ID: ${booking.booking_id}\nRoom: ${booking.room_name}`);
    const location = encodeURIComponent(booking.hotel_name as string);
    const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}&sf=true&output=xml`;
    window.open(url, '_blank');
  }

  async function downloadInvoice() {
    if (!booking) return;
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF();
    const now = new Date();
    const invoiceDate = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const invoiceNumber = `INV-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}-${(booking.booking_id as string).slice(-6).toUpperCase()}`;

    // Premium Header
    doc.setFillColor(10, 10, 10);
    doc.rect(0, 0, 210, 50, 'F');
    
    doc.setTextColor(201, 168, 76);
    doc.setFont('times', 'italic');
    doc.setFontSize(28);
    doc.text('Southern Suites', 105, 22, { align: 'center' });
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150, 130, 90);
    doc.text('LUXURY HOTELS & RESORTS  ·  EXCELLENCE SINCE 2021', 105, 32, { align: 'center' });
    
    doc.setDrawColor(201, 168, 76);
    doc.setLineWidth(0.5);
    doc.line(80, 38, 130, 38);

    // Invoice Info Box
    doc.setFillColor(249, 245, 237);
    doc.rect(0, 50, 210, 30, 'F');
    
    doc.setTextColor(10, 10, 10);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE TO:', 20, 62);
    doc.setFont('helvetica', 'normal');
    doc.text(booking.guest_name as string, 20, 68);
    doc.text(booking.guest_email as string, 20, 73);

    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE NO:', 140, 62);
    doc.text('DATE:', 140, 68);
    doc.text('STATUS:', 140, 73);
    
    doc.setFont('helvetica', 'normal');
    doc.text(invoiceNumber, 170, 62);
    doc.text(invoiceDate, 170, 68);
    doc.setTextColor(20, 120, 20);
    doc.text('PAID & CONFIRMED', 170, 73);

    // Property Details
    doc.setTextColor(10, 10, 10);
    doc.setFontSize(11);
    doc.setFont('times', 'bold');
    doc.text('Reservation Details', 20, 95);
    
    doc.setDrawColor(232, 224, 204);
    doc.line(20, 98, 190, 98);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Property:', 20, 108);
    doc.text('Address:', 20, 114);
    
    doc.setFont('helvetica', 'normal');
    doc.text(booking.hotel_name as string, 45, 108);
    const splitAddress = doc.splitTextToSize('Southern Suites Corporate Office, Plot 42, Luxury Row, Jubilee Hills, Hyderabad, Telangana 500033', 140);
    doc.text(splitAddress, 45, 114);

    // Stay Info Table
    autoTable(doc, {
      startY: 125,
      head: [['Room Type', 'Check-in', 'Check-out', 'Nights', 'Guests']],
      body: [[
        booking.room_name as string,
        formatDate(booking.check_in as string),
        formatDate(booking.check_out as string),
        booking.nights as string,
        booking.guests as string
      ]],
      headStyles: { fillColor: [10, 10, 10], textColor: [201, 168, 76], fontSize: 9, font: 'helvetica', fontStyle: 'bold' },
      bodyStyles: { fontSize: 9, font: 'helvetica', textColor: [26, 18, 9] },
      theme: 'grid',
      styles: { lineColor: [232, 224, 204], lineWidth: 0.1 }
    });

    // Financial Table
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [['Description', 'Rate', 'Quantity', 'Amount']],
      body: [
        ['Accommodation Charges', formatCurrency(booking.room_price as number), `${booking.nights} Night(s)`, formatCurrency((booking.room_price as number) * (booking.nights as number))],
        ['Goods & Services Tax (12% GST)', '', '', formatCurrency(booking.taxes as number)],
        [{ content: 'Total Amount Paid', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } }, { content: formatCurrency(booking.total_amount as number), styles: { fontStyle: 'bold', fillColor: [249, 245, 237] } }],
      ],
      headStyles: { fillColor: [10, 10, 10], textColor: [201, 168, 76], fontSize: 9 },
      columnStyles: { 3: { halign: 'right' } },
      theme: 'striped'
    });

    const finalY = (doc as any).lastAutoTable.finalY + 20;

    // Terms & Conditions
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Terms & Conditions:', 20, finalY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text([
      '• Standard Check-in time is 12:00 PM and Check-out time is 11:00 AM.',
      '• Complimentary Free Cancellation is available until the time of check-in.',
      '• Please carry a valid Government ID proof (Aadhar/Voter ID/Passport) for all guests.',
      '• Rights of admission are reserved with the hotel management.'
    ], 20, finalY + 6);

    // Thank You Message
    doc.setFont('times', 'italic');
    doc.setFontSize(12);
    doc.setTextColor(201, 168, 76);
    doc.text('Thank you for choosing Southern Suites. We look forward to welcoming you.', 105, finalY + 35, { align: 'center' });

    // Footer
    doc.setFillColor(10, 10, 10);
    doc.rect(0, 277, 210, 20, 'F');
    doc.setTextColor(150, 130, 90);
    doc.setFontSize(7);
    doc.text('www.southernsuites.com  |  Support: +91 96181 38686  |  reservations@southernsuites.com', 105, 288, { align: 'center' });

    doc.save(`Invoice-${booking.booking_id}.pdf`);
  }

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="font-serif text-brand-rich text-lg">Loading your booking…</div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-20 bg-white border border-gold-border p-10">
        <div className="font-serif text-brand-rich text-xl mb-2">Booking Not Found</div>
        <p className="text-sm text-gray-500 font-sans">Please check your booking ID or contact us directly.</p>
      </div>
    );
  }

  const waMsg = getWhatsAppMessage({
    bookingId: booking.booking_id as string,
    guestName: booking.guest_name as string,
    hotelName: booking.hotel_name as string,
    roomName: booking.room_name as string,
    checkIn: booking.check_in as string,
    checkOut: booking.check_out as string,
    nights: booking.nights as number,
    totalAmount: booking.total_amount as number,
  });

  return (
    <div className="space-y-10 animate-slide-down">
      {/* Status banner */}
      {(booking.booking_status as string) === 'cancelled' ? (
        <div className="bg-red-50 border border-red-200 p-12 text-center shadow-lg">
          <XCircle className="text-red-500 mx-auto mb-6" size={56} />
          <h1 className="font-serif text-3xl text-red-900 mb-3 tracking-wide">Reservation Cancelled</h1>
          <p className="text-red-700/70 text-base font-sans mb-8 max-w-lg mx-auto leading-relaxed">This reservation has been successfully cancelled. The refund, if applicable, will be processed according to our cancellation policy.</p>
          <div className="inline-block bg-white border border-red-200 px-10 py-4 shadow-sm">
            <div className="text-[10px] text-red-900/60 uppercase tracking-[0.2em] font-sans font-bold mb-2">Booking ID</div>
            <div className="font-serif text-2xl text-red-900">{booking.booking_id as string}</div>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden bg-brand-black p-16 text-center shadow-2xl border-t-4 border-gold">
          {/* Animated Background Icons */}
          <div className={`absolute top-10 left-10 text-gold/10 transition-all duration-1000 ${showAnimation ? 'opacity-100 scale-110 rotate-12' : 'opacity-0 scale-50'}`}>
            <PartyPopper size={120} />
          </div>
          <div className={`absolute bottom-10 right-10 text-gold/10 transition-all duration-1000 ${showAnimation ? 'opacity-100 scale-110 -rotate-12' : 'opacity-0 scale-50'}`}>
            <Heart size={120} />
          </div>

          <div className="relative z-10">
            <div className={`mb-8 inline-flex items-center justify-center w-20 h-20 rounded-full bg-gold/10 border border-gold/30 transition-all duration-1000 ${showAnimation ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}`}>
              <CheckCircle className="text-gold" size={40} />
            </div>
            <h1 className="font-serif text-4xl text-white mb-4 tracking-tight">Your Stay is Confirmed!</h1>
            <p className="text-white/60 text-lg font-sans mb-10 max-w-xl mx-auto leading-relaxed">Welcome to Southern Suites. We are delighted to host you for an unforgettable stay experience.</p>
            
            <div className="inline-block bg-gold px-12 py-5 shadow-[0_0_50px_rgba(201,168,76,0.2)]">
              <div className="text-[10px] text-brand-black/60 uppercase tracking-[0.3em] font-sans font-bold mb-2">Booking Reference</div>
              <div className="font-serif text-3xl text-brand-black tracking-widest">{booking.booking_id as string}</div>
            </div>
          </div>
        </div>
      )}

      {/* Details Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white border border-gold-border/30 p-10 shadow-sm">
            <div className="section-eyebrow mb-10 flex items-center gap-4">
              <div className="w-8 h-px bg-gold" />
              Reservation Overview
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-10 gap-x-12">
              <div className="space-y-6">
                <div className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-bold font-sans">Stay Information</div>
                <div className="space-y-4">
                  {[
                    ['Property', booking.hotel_name as string],
                    ['Room Type', booking.room_name as string],
                    ['Guest Name', booking.guest_name as string],
                    ['Total Guests', `${booking.guests as number} Person(s)`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-gold-border/20 pb-4">
                      <span className="text-xs text-gray-400 uppercase tracking-widest font-sans">{k}</span>
                      <span className="text-sm text-brand-rich font-medium font-serif">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <div className="text-[10px] text-gold-dark/60 uppercase tracking-[0.2em] font-bold font-sans">Schedule</div>
                <div className="space-y-4">
                  {[
                    ['Check-in Date', formatDate(booking.check_in as string)],
                    ['Check-out Date', formatDate(booking.check_out as string)],
                    ['Stay Duration', `${booking.nights as number} Night(s)`],
                    ['Arrival Time', '12:00 PM onwards'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-gold-border/20 pb-4">
                      <span className="text-xs text-gray-400 uppercase tracking-widest font-sans">{k}</span>
                      <span className="text-sm text-brand-rich font-medium font-serif">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Payment Card */}
          <div className="bg-gold-tint/20 border border-gold-border/40 p-10">
            <div className="section-eyebrow mb-8 flex items-center gap-4">
              <div className="w-8 h-px bg-gold" />
              Financial Summary
            </div>
            <div className="space-y-4 max-w-md">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-sans">Accommodation Fee ({booking.nights as number} nights)</span>
                <span className="text-brand-rich font-serif">{formatCurrency((booking.room_price as number) * (booking.nights as number))}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-sans">GST (12% Goods & Services Tax)</span>
                <span className="text-brand-rich font-serif">{formatCurrency(booking.taxes as number)}</span>
              </div>
              <div className="flex justify-between items-end pt-6 border-t border-gold/20">
                <span className="text-[10px] text-gold-dark uppercase tracking-[0.2em] font-bold font-sans">Grand Total Paid</span>
                <span className="text-3xl text-brand-rich font-serif">{formatCurrency(booking.total_amount as number)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-6">
          <div className="bg-brand-black p-8 shadow-xl">
            <h4 className="text-white font-serif text-lg mb-6">Concierge Support</h4>
            <div className="space-y-6">
              <div className="bg-white/5 border border-white/10 p-5 group hover:border-gold/40 transition-colors">
                <p className="text-white/40 text-[9px] uppercase tracking-widest font-bold mb-3">Direct Property Line</p>
                <a href={`tel:${booking.hotel_phone as string}`} className="flex items-center gap-3 text-gold text-lg hover:text-white transition-colors">
                  <Phone size={18} />
                  <span className="font-serif tracking-widest">{booking.hotel_phone as string}</span>
                </a>
              </div>
              <div className="bg-white/5 border border-white/10 p-5 group hover:border-gold/40 transition-colors">
                <p className="text-white/40 text-[9px] uppercase tracking-widest font-bold mb-3">WhatsApp Assistance</p>
                <a href={`https://wa.me/919618138686?text=${waMsg}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gold text-sm hover:text-white transition-colors uppercase tracking-[0.1em] font-bold">
                  <MessageCircle size={18} />
                  Connect Instantly
                </a>
              </div>
            </div>
          </div>

          <div className="p-8 border border-gold-border/40 space-y-4">
            <style jsx global>{`
              @media print {
                nav, .concierge-support, button, a, footer, .no-print { display: none !important; }
                body { background: white !important; }
                .print-only { display: block !important; }
                .main-container { width: 100% !important; margin: 0 !important; padding: 0 !important; }
              }
            `}</style>
            
            <div className="grid grid-cols-2 gap-4">
              <button onClick={downloadInvoice} className="bg-brand-black text-gold py-4 text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-gold hover:text-brand-black transition-all flex items-center justify-center gap-3">
                <Download size={16} /> Invoice
              </button>

              <button onClick={() => window.print()} className="border border-gold-border text-gold-dark py-4 text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-gold-tint transition-all flex items-center justify-center gap-3">
                <Printer size={16} /> Print
              </button>
            </div>

            <button onClick={addToCalendar} className="w-full border border-gold-border text-gold-dark py-4 text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-gold-tint transition-all flex items-center justify-center gap-3">
              Add to Calendar
            </button>
            
            {(booking.booking_status as string) !== 'cancelled' && (
              <div className="space-y-4 pt-4">
                <button 
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="w-full border border-red-200 text-red-600 py-4 text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-red-50 transition-all disabled:opacity-50"
                >
                  {cancelling ? 'Processing...' : 'Request Cancellation'}
                </button>
                
                <div className="bg-gold-tint/30 border border-gold-border/20 p-6 text-center">
                  <p className="text-[10px] text-gold-dark uppercase tracking-widest font-bold mb-3">Modify Reservation</p>
                  <p className="text-[11px] text-gray-500 font-sans mb-4">To modify your stay dates or room type, please contact our central concierge.</p>
                  <div className="flex flex-col gap-2">
                    <a href={`tel:${booking.hotel_phone as string}`} className="text-xs font-bold text-brand-rich hover:text-gold transition-colors">Call: {booking.hotel_phone as string}</a>
                    <a href="https://wa.me/919618138686" target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-gold hover:text-gold-dark transition-colors">WhatsApp: +91 96181 38686</a>
                  </div>
                </div>
              </div>
            )}
            
            <Link href="/" className="block w-full text-center py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-400 hover:text-gold transition-colors">
              Return to Gallery
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
