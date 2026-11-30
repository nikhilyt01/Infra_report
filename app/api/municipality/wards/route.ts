import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/mongodb';
import Municipality from '@/models/Municipality';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const BILASPUR_DEFAULT_WARDS = [
  { wardNumber: 'W-01', wardName: 'Tilak Nagar' },
  { wardNumber: 'W-02', wardName: 'Rajkishore Nagar' },
  { wardNumber: 'W-03', wardName: 'Torwa' },
  { wardNumber: 'W-04', wardName: 'Jarhabhata' },
  { wardNumber: 'W-05', wardName: 'Mangla' },
  { wardNumber: 'W-06', wardName: 'Sarkanda (North)' },
  { wardNumber: 'W-07', wardName: 'Sarkanda (South)' },
  { wardNumber: 'W-08', wardName: 'Dayalband' },
  { wardNumber: 'W-09', wardName: 'Kududand' },
  { wardNumber: 'W-10', wardName: 'Civil Lines' },
  { wardNumber: 'W-11', wardName: 'Nehru Nagar' },
  { wardNumber: 'W-12', wardName: 'Vidya Nagar' },
  { wardNumber: 'W-13', wardName: 'Gol Bazaar' },
  { wardNumber: 'W-14', wardName: 'Masanganj' },
  { wardNumber: 'W-15', wardName: 'Telipara' },
  { wardNumber: 'W-16', wardName: 'Tarbahar' },
  { wardNumber: 'W-17', wardName: 'Railway Colony' },
  { wardNumber: 'W-18', wardName: 'Sirgitti' },
  { wardNumber: 'W-19', wardName: 'Tifra' },
  { wardNumber: 'W-20', wardName: 'Koni' },
  { wardNumber: 'W-21', wardName: 'Ameri' },
  { wardNumber: 'W-22', wardName: 'Sakri' },
  { wardNumber: 'W-23', wardName: 'Mopka' },
  { wardNumber: 'W-24', wardName: 'Lingiyadih' },
  { wardNumber: 'W-25', wardName: 'Uslapur' },
  { wardNumber: 'W-26', wardName: 'Chakarbhatha' },
  { wardNumber: 'W-27', wardName: 'Magarpara' },
  { wardNumber: 'W-28', wardName: 'Tikrapara' },
  { wardNumber: 'W-29', wardName: 'Juna Bilaspur' },
  { wardNumber: 'W-30', wardName: 'Deorikhurd' },
];

/**
 * GET /api/municipality/wards
 * Returns the list of wards for the municipality associated with the logged-in
 * manager (or admin). Used to populate the ward multi-select during supervisor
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
    let municipalityId = searchParams.get('municipalityId') || requester.municipalityId;

    let municipality: any = null;

    if (municipalityId) {
      municipality = await Municipality.findById(municipalityId).select('name wards areas code');
    }

    // Fallback 1: If manager has no municipalityId, try finding Bilaspur or first active municipality
    if (!municipality) {
      municipality = await Municipality.findOne({
        $or: [{ code: 'BMC-CG' }, { name: /Bilaspur/i }, { isActive: true }]
      }).select('name wards areas code');

      // Auto-link this manager to the found municipality
      if (municipality && requester.role === 'manager' && !requester.municipalityId) {
        await User.findByIdAndUpdate(requester._id, { municipalityId: String(municipality._id) });
      }
    }

    // Fallback 2: If NO municipality exists in database yet, auto-seed Bilaspur Municipal Corporation!
    if (!municipality) {
      municipality = await Municipality.create({
        name: 'Bilaspur Municipal Corporation',
        code: 'BMC-CG',
        state: 'Chhattisgarh',
        country: 'India',
        isActive: true,
        areas: BILASPUR_DEFAULT_WARDS.map((w) => w.wardName),
        wards: BILASPUR_DEFAULT_WARDS,
        contactEmail: 'commissioner@bilaspurnagarnigam.gov.in',
        contactPhone: '+91-7752-223344',
      });

      if (requester.role === 'manager' && !requester.municipalityId) {
        await User.findByIdAndUpdate(requester._id, { municipalityId: String(municipality._id) });
      }
    }

    // If municipality exists but has empty wards, populate with defaults
    if (!municipality.wards || municipality.wards.length === 0) {
      if (municipality.areas && municipality.areas.length > 0) {
        municipality.wards = municipality.areas.map((a: string, i: number) => ({
          wardNumber: `W-${String(i + 1).padStart(2, '0')}`,
          wardName: a,
        }));
      } else {
        municipality.wards = BILASPUR_DEFAULT_WARDS;
      }
      await Municipality.findByIdAndUpdate(municipality._id, {
        wards: municipality.wards,
        areas: municipality.wards.map((w: any) => w.wardName),
      });
    }

    const wards = municipality.wards;

    return NextResponse.json({
      success: true,
      municipalityId: municipality._id,
      municipalityName: municipality.name,
      municipalityCode: municipality.code,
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
