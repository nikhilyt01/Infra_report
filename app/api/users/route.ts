import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/mongodb';
import User, { UserRole } from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const VALID_ROLES: UserRole[] = ['user', 'manager', 'admin', 'supervisor'];

async function requireAdmin(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) {
    return {
      error: NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 }),
    };
  }

  let decoded: any;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch {
    return {
      error: NextResponse.json({ success: false, error: 'Invalid or expired token' }, { status: 401 }),
    };
  }

  await connectDB();
  const requester = await User.findById(decoded.userId).select('role isActive');
  if (!requester || !requester.isActive) {
    return {
      error: NextResponse.json({ success: false, error: 'Account not found or inactive' }, { status: 401 }),
    };
  }

  if (requester.role !== 'admin') {
    return {
      error: NextResponse.json({ success: false, error: 'Access denied. Admin only.' }, { status: 403 }),
    };
  }

  return { requester };
}

// GET /api/users - Admin only: list users (without password hashes)
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const users = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(100);

    return NextResponse.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// POST /api/users - Admin only: create a user with validated fields
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const body = await request.json();
    const { name, email, password, role, phone, department, managedAreas, assignedWards, municipalityId, isApproved } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    const assignedRole: UserRole = VALID_ROLES.includes(role) ? role : 'user';
    const normalizedEmail = String(email).trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: assignedRole,
      phone: phone ? String(phone).trim() : undefined,
      department: department ? String(department).trim() : undefined,
      managedAreas: Array.isArray(managedAreas) ? managedAreas : [],
      assignedWards: Array.isArray(assignedWards) ? assignedWards : [],
      municipalityId: municipalityId || undefined,
      isApproved: typeof isApproved === 'boolean' ? isApproved : assignedRole === 'user' || assignedRole === 'admin',
    });

    const safeUser = user.toObject();
    delete (safeUser as any).password;

    return NextResponse.json(
      { success: true, data: safeUser },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create user' },
      { status: 400 }
    );
  }
}
