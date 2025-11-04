// app/api/terminate-interview/[token]/route.ts
import { NextRequest, NextResponse } from 'next/server';

const terminatedInterviews = new Map<string, any>();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const body = await request.json();

    console.log('=== INTERVIEW TERMINATED ===');
    console.log('Token:', token);
    console.log('Reason:', body.reason);
    console.log('Violations:', body.violations);

    // Store termination details
    const terminationEntry = {
      token,
      reason: body.reason,
      violations: body.violations,
      timestamp: body.timestamp || new Date().toISOString(),
      terminatedAt: new Date().toISOString(),
    };

    terminatedInterviews.set(token, terminationEntry);

    // Update interview status in main storage
    // This would update your database in production
    await updateInterviewStatus(token, 'terminated', body.reason);

    // Send termination notification
    await sendTerminationNotification(token, terminationEntry);

    return NextResponse.json({
      success: true,
      message: 'Interview terminated successfully',
      terminationId: `term_${Date.now()}`,
    });
  } catch (error) {
    console.error('Error terminating interview:', error);
    return NextResponse.json(
      { error: 'Failed to terminate interview' },
      { status: 500 }
    );
  }
}

async function updateInterviewStatus(token: string, status: string, reason: string) {
  // Update interview status in your database
  console.log(`Updating interview ${token} status to ${status}`);
  // Add database update logic here
}

async function sendTerminationNotification(token: string, details: any) {
  // Send email notification about termination
  console.log('Sending termination notification for token:', token);
  // Add email sending logic here
}