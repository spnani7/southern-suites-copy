import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { verifySession } from '@/lib/auth';
import { sendBookingConfirmationEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const session = verifySession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { bookingId } = await req.json();

    if (!bookingId) {
      return NextResponse.json({ error: 'Missing bookingId' }, { status: 400 });
    }

    const { data: booking, error: fetchError } = await supabaseAdmin
      .from('bookings')
      .select('*')
      .eq('booking_id', bookingId)
      .single();

    if (fetchError || !booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    // Map database fields to the email function requirements
    await sendBookingConfirmationEmail({
      bookingId: booking.booking_id,
      guestName: booking.guest_name,
      guestEmail: booking.guest_email,
      hotelName: booking.hotel_name,
      hotelPhone: booking.hotel_phone || '+91 96181 38686',
      roomName: booking.room_name,
      checkIn: booking.check_in,
      checkOut: booking.check_out,
      nights: booking.nights,
      guests: booking.guests,
      roomPrice: booking.room_price,
      taxes: booking.taxes,
      totalAmount: booking.total_amount,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Resend email error:', err);
    return NextResponse.json({ error: 'Failed to resend email' }, { status: 500 });
  }
}
