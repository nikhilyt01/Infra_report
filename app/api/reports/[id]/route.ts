import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import Report from '@/models/Report';
import User from '@/models/User';
import ReportHistory, { ActionType } from '@/models/ReportHistory';
import { validateStatusTransition } from '@/lib/reportLifecycle';
import {
  haversineDistanceMeters,
  isValidCoordinates,
  MAX_RESOLUTION_DISTANCE_METERS,
} from '@/lib/geo';
import { 
  notifyReportResolved, 
  notifyReportAssigned, 
  notifyReportUnassigned 
} from '@/lib/notifications';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Helper to get user from token
function getUserFromToken(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) return null;
    return jwt.verify(token, JWT_SECRET) as any;
  } catch {
    return null;
  }
}

// GET /api/reports/[id] - Get report by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    
    const report = await Report.findById(id)
      .populate({ path: 'reportedBy', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'assignedTo', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'assignedBy', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'approvedBy', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'initiatedBy', select: 'name email avatar', strictPopulate: false });
    
    if (!report) {
      return NextResponse.json(
        { success: false, error: 'Report not found' },
        { status: 404 }
      );
    }
    
    // Increment view count
    await Report.findByIdAndUpdate(id, { $inc: { viewCount: 1 } });

    // Viewing stays public, but if the caller happens to be signed in we tell
    // them whether they've already upvoted, so the button renders correctly on
    // a fresh page load. The voter list itself stays server-side.
    const viewer = getUserFromToken(request);
    const reportObj: any = report.toObject();
    const upvoted = viewer
      ? (reportObj.upvotedBy || []).includes(String(viewer.userId))
      : false;
    delete reportObj.upvotedBy;

    // Fallback: If assignedBy and approvedBy are null on legacy report documents,
    // look up the managing officer who assigned or approved it from the audit history.
    if (!reportObj.assignedBy && !reportObj.approvedBy) {
      const lastManagerAction = await ReportHistory.findOne({
        reportId: id,
        actorRole: { $in: ['manager', 'admin'] },
      }).sort({ createdAt: -1 });

      if (lastManagerAction && lastManagerAction.actorName) {
        reportObj.assignedBy = {
          _id: lastManagerAction.actorId,
          name: lastManagerAction.actorName,
        };
      }
    }

    // Fallback: Backfill resolutionImages / resolutionNote from ReportHistory for legacy resolved/closed reports
    if (
      ['resolved', 'closed'].includes(reportObj.status) &&
      (!Array.isArray(reportObj.resolutionImages) || reportObj.resolutionImages.length === 0)
    ) {
      const resolutionHistory = await ReportHistory.findOne({
        reportId: id,
        resolutionImages: { $exists: true, $ne: [] },
        $or: [{ toStatus: 'resolved' }, { actionType: 'resolved' }],
      }).sort({ createdAt: -1 });

      if (resolutionHistory?.resolutionImages?.length) {
        reportObj.resolutionImages = resolutionHistory.resolutionImages;
        if (!reportObj.resolutionNote && resolutionHistory.note) {
          reportObj.resolutionNote = resolutionHistory.note;
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: { ...reportObj, upvoted },
    });
  } catch (error: any) {
    console.error('Error fetching report:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch report' },
      { status: 500 }
    );
  }
}

// PATCH /api/reports/[id] - Update report (managers, admins, and assigned supervisors)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // The global middleware skips /api entirely, so this route has to gate
    // itself — otherwise anyone could change any report's status or priority.
    const tokenUser = getUserFromToken(request);
    if (!tokenUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await connectDB();

    // Always fetch the LIVE user record from DB so stale JWT tokens
    // (e.g. role changed from 'user' to 'supervisor' directly in DB)
    // don't cause false 403s.
    const liveUser = await User.findById(tokenUser.userId).select('name email role isApproved supervisorCode department');
    if (!liveUser) {
      return NextResponse.json(
        { success: false, error: 'User account not found' },
        { status: 401 }
      );
    }

    const userRole = liveUser.role;
    const userIsApproved = liveUser.isApproved;

    const { id } = await params;
    const body = await request.json();

    const report = await Report.findById(id);

    if (!report) {
      return NextResponse.json(
        { success: false, error: 'Report not found' },
        { status: 404 }
      );
    }

    // Citizen Resolution Sign-off:
    // If the original reporter is reviewing a 'resolved' report, allow them to
    // either Confirm & Close ('closed') or Dispute & Re-open ('in_progress')
    const isReporter = String(report.reportedBy || '') === String(liveUser._id);
    const isCitizenFeedbackAction =
      isReporter &&
      report.status === 'resolved' &&
      (body.status === 'closed' || (body.status === 'in_progress' && (body.isCitizenDispute || Boolean(body.reason || body.note))));

    if (!isCitizenFeedbackAction && userRole !== 'manager' && userRole !== 'admin' && userRole !== 'supervisor') {
      return NextResponse.json(
        { success: false, error: 'Only managers, admins, and supervisors can update reports' },
        { status: 403 }
      );
    }
    if (!isCitizenFeedbackAction && (userRole === 'manager' || userRole === 'supervisor') && !userIsApproved) {
      return NextResponse.json(
        { success: false, error: `Your ${userRole} account is pending approval` },
        { status: 403 }
      );
    }

    // Build a unified user object for the rest of the handler
    const user = {
      userId: tokenUser.userId,
      email: liveUser.email,
      role: userRole,
      isApproved: userIsApproved,
    };

    // Enforce supervisor permissions: supervisors can only update tickets assigned to them
    if (user.role === 'supervisor') {
      if (String(report.assignedTo || '') !== String(user.userId)) {
        return NextResponse.json(
          { success: false, error: 'Access denied. You can only act on reports assigned to you.' },
          { status: 403 }
        );
      }
      // Supervisors cannot reassign or change priority, but CAN reject and resolve
      if (body.assignedTo !== undefined || body.priority !== undefined) {
        return NextResponse.json(
          { success: false, error: 'Supervisors cannot reassign reports or change priority.' },
          { status: 403 }
        );
      }
    }

    // Retrieve full actor details from DB
    const dbUser = await User.findById(user.userId).select('name email role');
    const actorId = String(user.userId);
    const actorName = dbUser?.name || user.email || 'Municipal Staff';
    const actorRole = dbUser?.role || user.role;
    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      undefined;

    const updates: any = {};

    // 1. Status Transition & Validation
    if (body.status !== undefined && body.status !== report.status) {
      const resImages: string[] = Array.isArray(body.resolutionImages)
        ? body.resolutionImages.filter((img: any) => typeof img === 'string' && img.trim().length > 0)
        : [];

      const transitionValidation = validateStatusTransition(report.status, body.status, {
        note: body.note || body.resolutionNote,
        reason: body.reason,
        resolutionImages: resImages,
        userRole: actorRole,
        isCitizenDispute: isCitizenFeedbackAction && body.status === 'in_progress',
      } as any);

      if (!transitionValidation.valid) {
        return NextResponse.json(
          { success: false, error: transitionValidation.error || 'Invalid status transition' },
          { status: transitionValidation.statusCode || 400 }
        );
      }

      // Server-side 500m GPS geofence verification when resolving a report
      if (body.status === 'resolved') {
        const coords = report.location?.coordinates;
        const hasValidReportLocation =
          Array.isArray(coords) &&
          coords.length === 2 &&
          isValidCoordinates(coords[1], coords[0]) &&
          (coords[0] !== 0 || coords[1] !== 0);

        if (hasValidReportLocation) {
          const resolverLat = Number(body.resolverLocation?.lat);
          const resolverLng = Number(body.resolverLocation?.lng);

          if (!body.resolverLocation || !isValidCoordinates(resolverLat, resolverLng)) {
            return NextResponse.json(
              {
                success: false,
                error: 'Live GPS coordinates are required on the server to verify proximity before resolving.',
              },
              { status: 400 }
            );
          }

          const distanceMeters = haversineDistanceMeters(
            resolverLat,
            resolverLng,
            coords[1],
            coords[0]
          );

          if (distanceMeters > MAX_RESOLUTION_DISTANCE_METERS) {
            return NextResponse.json(
              {
                success: false,
                error: `GPS verification failed: You are ${Math.round(distanceMeters)} m away from the reported site. You must be within ${MAX_RESOLUTION_DISTANCE_METERS} m to resolve this report.`,
              },
              { status: 403 }
            );
          }
        }
      }

      let noteText = (body.note || body.reason || body.resolutionNote || '').trim();
      if (isCitizenFeedbackAction) {
        if (body.status === 'closed') {
          noteText = noteText || 'Citizen verified repair and approved closure.';
        } else if (body.status === 'in_progress') {
          noteText = `Citizen disputed resolution: ${noteText || 'Repair reported incomplete or defective.'}`;
        }
      }

      let actionType: ActionType = 'status_changed';
      if (body.status === 'resolved') {
        actionType = 'resolved';
      } else if (body.status === 'closed') {
        actionType = 'closed';
      } else if (transitionValidation.isReopen) {
        actionType = 'reopened';
      }

      // Create immutable history entry for the status change
      await ReportHistory.create({
        reportId: String(report._id),
        fromStatus: report.status,
        toStatus: body.status,
        note: noteText || undefined,
        resolutionImages: resImages,
        actorId,
        actorName,
        actorRole,
        actionType,
        performedBy: actorId,
        previousValue: report.status,
        newValue: body.status,
        comment: noteText || undefined,
        timestamp: new Date(),
        ipAddress,
      });

      updates.status = body.status;

      if (noteText) {
        updates.latestStatusNote = noteText;
      }

      if (body.status === 'resolved') {
        updates.resolvedAt = new Date();
        updates.resolutionImages = resImages;
        if (noteText) {
          updates.resolutionNote = noteText;
        }
      }

      if (body.status === 'in_progress' && !report.initiatedBy) {
        updates.initiatedBy = actorId;
        updates.initiatedAt = new Date();
      }
    }

    // 2. Assignment Handling
    if (body.assignedTo !== undefined && String(body.assignedTo || '') !== String(report.assignedTo || '')) {
      let assigneeName = 'Unassigned';
      if (body.assignedTo) {
        const assignee = await User.findById(body.assignedTo).select('name email role');
        assigneeName = assignee?.name || 'Staff Member';
      }

      const assignNote = (
        body.assignmentNote ||
        body.note ||
        (body.assignedTo ? `Assigned report to ${assigneeName}` : 'Report unassigned')
      ).trim();

      await ReportHistory.create({
        reportId: String(report._id),
        fromStatus: updates.status || report.status,
        toStatus: updates.status || report.status,
        note: assignNote,
        resolutionImages: [],
        actorId,
        actorName,
        actorRole,
        actionType: report.assignedTo ? 'reassigned' : 'assigned',
        performedBy: actorId,
        previousValue: report.assignedTo ? String(report.assignedTo) : undefined,
        newValue: body.assignedTo ? String(body.assignedTo) : undefined,
        comment: assignNote,
        timestamp: new Date(),
        ipAddress,
      });

      updates.assignedTo = body.assignedTo || null;
      updates.assignedBy = actorId;
      updates.assignedAt = new Date();

      // Send real-time notification to the newly assigned supervisor
      if (body.assignedTo) {
        await notifyReportAssigned({
          reportId: report._id,
          reportTitle: report.title,
          category: report.category,
          area: report.area || report.address,
          supervisorId: body.assignedTo,
          managerName: actorName,
        });
      }

      // If the report was reassigned away from a previous supervisor, notify them
      if (report.assignedTo && String(report.assignedTo) !== String(body.assignedTo)) {
        await notifyReportUnassigned({
          reportId: report._id,
          reportTitle: report.title,
          supervisorId: report.assignedTo,
          managerName: actorName,
        });
      }
    }

    // 3. Priority changes
    if (body.priority !== undefined && body.priority !== report.priority) {
      updates.priority = body.priority;

      await ReportHistory.create({
        reportId: String(report._id),
        fromStatus: updates.status || report.status,
        toStatus: updates.status || report.status,
        note: `Priority changed from ${report.priority} to ${body.priority}`,
        resolutionImages: [],
        actorId,
        actorName,
        actorRole,
        actionType: 'priority_changed',
        performedBy: actorId,
        previousValue: report.priority,
        newValue: body.priority,
        comment: `Priority updated to ${body.priority}`,
        timestamp: new Date(),
        ipAddress,
      });
    }

    // 4. Initial Approval tracking
    if (body.approvedBy !== undefined && !report.approvedBy) {
      updates.approvedBy = actorId;
      updates.approvedAt = new Date();
    }

    // 5. Estimated resolution date
    if (body.estimatedResolutionDate !== undefined) {
      updates.estimatedResolutionDate = body.estimatedResolutionDate;
    }

    const updatedReport = await Report.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate({ path: 'reportedBy', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'assignedTo', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'assignedBy', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'approvedBy', select: 'name email avatar', strictPopulate: false })
      .populate({ path: 'initiatedBy', select: 'name email avatar', strictPopulate: false });

    // Trigger notifications if report was just resolved
    if (body.status === 'resolved' && report.status !== 'resolved') {
      notifyReportResolved(id, actorId, actorName).catch((err) => {
        console.error('Failed to dispatch report resolved notifications:', err);
      });
    }

    return NextResponse.json({
      success: true,
      data: updatedReport,
      message: 'Report updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating report:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update report' },
      { status: 500 }
    );
  }
}

// DELETE /api/reports/[id] - Delete report (admins only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Destructive and irreversible, so it's restricted to admins. No UI calls
    // this today; it was previously reachable by anyone.
    const user = getUserFromToken(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Only admins can delete reports' },
        { status: 403 }
      );
    }

    await connectDB();
    const { id } = await params;

    const report = await Report.findByIdAndDelete(id);
    
    if (!report) {
      return NextResponse.json(
        { success: false, error: 'Report not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Report deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting report:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete report' },
      { status: 500 }
    );
  }
}
