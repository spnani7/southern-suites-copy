import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { verifySession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const session = verifySession(req);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const query = supabaseAdmin.from('room_inventory').select('room_id, total_rooms, is_active');

    if (session.role === 'manager' && session.hotel_slug !== 'all') {
      query.eq('hotel_slug', session.hotel_slug);
    }

    const { data } = await query;
    const inventory: Record<string, { total: number; isActive: boolean }> = {};
    data?.forEach((r: { room_id: string; total_rooms: number; is_active: boolean }) => { 
      inventory[r.room_id] = { total: r.total_rooms, isActive: r.is_active }; 
    });
    return NextResponse.json({ inventory });
  } catch {
    return NextResponse.json({ inventory: {} });
  }
}
