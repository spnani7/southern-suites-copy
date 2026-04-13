import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { verifySession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = verifySession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let query = supabaseAdmin
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (session.role === 'branch_manager' && session.hotel_slug !== 'all') {
      query = query.eq('hotel_slug', session.hotel_slug);
    }

    const { data, error } = await query;

    if (error) throw error;
    return NextResponse.json(data || [], {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err) {
    console.error('Admin bookings fetch error:', err);
    return NextResponse.json([], { status: 500 });
  }
}
