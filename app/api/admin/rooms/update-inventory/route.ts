import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { verifySession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const session = verifySession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { roomId, hotelSlug, totalRooms, isActive } = await req.json();

  if (session.role === 'manager' && session.hotel_slug !== hotelSlug) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  try {
    const { error } = await supabaseAdmin
      .from('room_inventory')
      .upsert({ 
        room_id: roomId, 
        hotel_slug: hotelSlug, 
        total_rooms: totalRooms, 
        is_active: isActive !== undefined ? isActive : true,
        updated_at: new Date().toISOString() 
      }, { onConflict: 'room_id' });
    if (error) return NextResponse.json({ error: 'Failed' }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
