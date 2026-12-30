import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { computeRecipeAvailability } from '@/lib/recipe-stock';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const restaurantId = searchParams.get('restaurantId') || '';
    if (!restaurantId) {
      return NextResponse.json({ success: false, availability: {} }, { status: 400 });
    }

    const admin = createAdminClient();
    const availability = await computeRecipeAvailability(admin, restaurantId);

    return NextResponse.json({
      success: true,
      availability,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, availability: {}, error: err?.message || 'Failed to check stock availability' },
      { status: 500 }
    );
  }
}
