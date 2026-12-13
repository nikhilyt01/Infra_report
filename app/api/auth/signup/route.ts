import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import jwt from 'jsonwebtoken';
import { notifySupervisorSignup } from '@/lib/notifications';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const ALLOWED_SIGNUP_ROLES = ['user', 'supervisor', 'manager'] as const;
type AllowedSignupRole = (typeof ALLOWED_SIGNUP_ROLES)[number];

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { name, email, password, role, phone, managedAreas, department, municipalityId } = body;

    // Validation
    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Strict role allowlist: never allow client self-registration as admin
    const normalizedRole = role ? String(role).trim().toLowerCase() : 'user';
    if (!ALLOWED_SIGNUP_ROLES.includes(normalizedRole as AllowedSignupRole)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Self-registration for this role is not permitted. Only citizen, supervisor, or manager accounts can be registered.',
        },
        { status: 403 }
      );
    }
    const assignedRole = normalizedRole as AllowedSignupRole;
    const normalizedEmail = String(email).trim().toLowerCase();

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Generate unique Supervisor code if role is supervisor
    let supervisorCode: string | undefined = undefined;
    if (assignedRole === 'supervisor') {
      supervisorCode = `SUP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    }

    // Create user (only whitelisted fields; managers & supervisors always start unapproved)
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: assignedRole,
      phone: phone ? String(phone).trim() : undefined,
      department: assignedRole === 'supervisor' ? (department || 'General Maintenance') : undefined,
      supervisorCode,
      managedAreas: assignedRole === 'manager' && Array.isArray(managedAreas) ? managedAreas : [],
      municipalityId: municipalityId || undefined,
      isApproved: assignedRole === 'user',
    });

    // Generate JWT token for auto-login
    const token = jwt.sign(
      { 
        userId: user._id, 
        email: user.email, 
        role: user.role,
        isApproved: user.isApproved,
        supervisorCode: user.supervisorCode,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Return user without password
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isApproved: user.isApproved,
      supervisorCode: user.supervisorCode,
      department: user.department,
      phone: user.phone,
      avatar: user.avatar,
    };

    let signupMessage = 'Account created successfully!';
    if (assignedRole === 'manager') {
      signupMessage = 'Account created! Waiting for admin approval to access manager dashboard.';
    } else if (assignedRole === 'supervisor') {
      signupMessage = `Supervisor account created! Your Supervisor ID is ${supervisorCode}. Share this with your municipal manager for approval.`;
      // Dispatch notification to active managers/admins
      notifySupervisorSignup(user._id, user.name, supervisorCode || '', user.municipalityId).catch((err) => {
        console.error('Failed to notify managers of supervisor signup:', err);
      });
    }

    // Create response with token
    const response = NextResponse.json({
      success: true,
      data: {
        user: userResponse,
        token,
      },
      message: signupMessage,
    });

    // Set HTTP-only cookie
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create account' },
      { status: 500 }
    );
  }
}
