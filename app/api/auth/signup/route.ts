import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import jwt from 'jsonwebtoken';
import { notifySupervisorSignup } from '@/lib/notifications';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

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

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Generate unique Supervisor code if role is supervisor
    let supervisorCode: string | undefined = undefined;
    if (role === 'supervisor') {
      supervisorCode = `SUP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user',
      phone,
      department: role === 'supervisor' ? (department || 'General Maintenance') : undefined,
      supervisorCode,
      managedAreas: role === 'manager' ? managedAreas : [],
      municipalityId: municipalityId || undefined,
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
    if (role === 'manager') {
      signupMessage = 'Account created! Waiting for admin approval to access manager dashboard.';
    } else if (role === 'supervisor') {
      signupMessage = `Supervisor account created! Your Supervisor ID is ${supervisorCode}. Share this with your municipal manager for approval.`;
      // Dispatch notification to active managers/admins
      notifySupervisorSignup(user._id, user.name, supervisorCode, user.municipalityId).catch((err) => {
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
