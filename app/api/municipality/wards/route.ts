import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/mongodb';
import Municipality from '@/models/Municipality';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * GET /api/municipality/wards
 * Returns the list of wards for the municipality associated with the logged-in
 * manager (or admin).  Used to populate the ward multi-select during supervisor
 * approval.
 *
 * Also accepts ?municipalityId=<id> to fetch wards for a specific municipality.
 */
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    await connectDB();

    const requester = await User.findById(decoded.userId).select('role municipalityId isApproved');
    if (!requester || (requester.role !== 'manager' && requester.role !== 'admin')) {
      return NextResponse.json({ success: false, error: 'Access denied. Manager or Admin only.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const municipalityId = searchParams.get('municipalityId') || requester.municipalityId;

    if (!municipalityId) {
      // No municipality linked — return an empty list so the UI can still render
      return NextResponse.json({ success: true, data: [], wards: [] });
    }

    const municipality = await Municipality.findById(municipalityId).select('name wards areas');
    if (!municipality) {
      return NextResponse.json({ success: false, error: 'Municipality not found' }, { status: 404 });
    }

    // Prefer the structured wards list; fall back to legacy `areas` strings
    const wards =
      municipality.wards && municipality.wards.length > 0
        ? municipality.wards
        : (municipality.areas || []).map((a: string, i: number) => ({
            wardNumber: `W-${String(i + 1).padStart(2, '0')}`,
            wardName: a,
          }));

    return NextResponse.json({
      success: true,
      municipalityName: municipality.name,
      data: wards,
      wards,
    });
  } catch (error: any) {
    console.error('Get municipality wards error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch wards' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/municipality/wards
 * Admin only: set/replace the full ward list for a municipality.
 * Body: { municipalityId: string, wards: { wardNumber: string, wardName: string }[] }
 */
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    await connectDB();

    const requester = await User.findById(decoded.userId).select('role');
    if (!requester || requester.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Access denied. Admin only.' }, { status: 403 });
    }

    const body = await request.json();
    const { municipalityId, wards } = body;

    if (!municipalityId || !Array.isArray(wards)) {
      return NextResponse.json(
        { success: false, error: 'municipalityId and wards[] are required' },
        { status: 400 }
      );
    }

    const municipality = await Municipality.findByIdAndUpdate(
      municipalityId,
      { $set: { wards } },
      { new: true }
    );

    if (!municipality) {
      return NextResponse.json({ success: false, error: 'Municipality not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Ward list updated for ${municipality.name}`,
      data: municipality.wards,
    });
  } catch (error: any) {
    console.error('Set municipality wards error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update wards' },
      { status: 500 }
    );
  }
}
