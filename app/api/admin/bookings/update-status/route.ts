import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { verifySession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const session = verifySession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { bookingId, newStatus } = await req.json();

    if (!bookingId || !newStatus) {
      return NextResponse.json({ error: 'Missing bookingId or newStatus' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('bookings')
      .update({ booking_status: newStatus })
      .eq('booking_id', bookingId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Update status error:', err);
    return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
  }
}
