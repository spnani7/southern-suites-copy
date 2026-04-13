import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { verifySession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  if (!verifySession(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { data, error } = await supabaseAdmin
      .from('hotel_settings')
      .select('*');

    if (error) return NextResponse.json({});

    const result: Record<string, object> = {};
    data?.forEach((row: { hotel_slug: string; hotel_name: string; custom_description: string; announcement: string; images: string | string[] }) => {
      let extra: Record<string, unknown> = {};
      try { extra = JSON.parse(row.announcement || '{}'); } catch {}
      
      let images: string[] = [];
      if (Array.isArray(row.images)) images = row.images;
      else if (typeof row.images === 'string') {
        try { images = JSON.parse(row.images); } catch { images = []; }
      }

      result[row.hotel_slug] = {
        name: row.hotel_name,
        description: row.custom_description,
        images,
        ...extra,
      };
    });
    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch {
    return NextResponse.json({});
  }
}
