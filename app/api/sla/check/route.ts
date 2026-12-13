import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getUserFromToken, syncSlaBreachNotifications } from '@/lib/notifications';

/**
 * POST /api/sla/check
 * Runs a forced SLA breach scan across all active reports and dispatches
 * deduplicated 'sla_breach' alert notifications to matching managers/admins.
 */
export async function POST(request: NextRequest) {
  try {
    const tokenUser = getUserFromToken(request);
    const cronSecret = request.headers.get('x-cron-secret');
    const validCron = Boolean(process.env.CRON_SECRET && cronSecret === process.env.CRON_SECRET);

    if (!tokenUser && !validCron) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    if (tokenUser && !validCron) {
      const liveUser = await User.findById(tokenUser.userId || tokenUser.id).select('role isApproved');
      if (!liveUser || (liveUser.role !== 'manager' && liveUser.role !== 'admin')) {
        return NextResponse.json(
          { success: false, error: 'Access denied. Manager or Admin only.' },
          { status: 403 }
        );
      }
      if (liveUser.role === 'manager' && !liveUser.isApproved) {
        return NextResponse.json(
          { success: false, error: 'Manager account pending approval' },
          { status: 403 }
        );
      }
    }

    const result = await syncSlaBreachNotifications({ force: true });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('SLA check error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to run SLA breach check' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
