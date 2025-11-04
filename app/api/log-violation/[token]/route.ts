// app/api/log-violation/[token]/route.ts
import { NextRequest, NextResponse } from 'next/server';

// Store violations in memory (use database in production)
const violationLogs = new Map<string, any[]>();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const body = await request.json();

    console.log('=== VIOLATION LOGGED ===');
    console.log('Token:', token);
    console.log('Violation:', body.violation);

    // Get existing violations or create new array
    const existingViolations = violationLogs.get(token) || [];
    
    // Add new violation
    const violationEntry = {
      ...body,
      id: `violation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      token,
      timestamp: new Date().toISOString(),
    };
    
    existingViolations.push(violationEntry);
    violationLogs.set(token, existingViolations);

    // Send notification email to interviewer (optional)
    await sendViolationNotification(token, violationEntry);

    return NextResponse.json({
      success: true,
      violationId: violationEntry.id,
      totalViolations: existingViolations.length,
    });
  } catch (error) {
    console.error('Error logging violation:', error);
    return NextResponse.json(
      { error: 'Failed to log violation' },
      { status: 500 }
    );
  }
}

// Get all violations for an interview
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const violations = violationLogs.get(token) || [];
    
    return NextResponse.json({
      violations,
      count: violations.length,
    });
  } catch (error) {
    console.error('Error fetching violations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch violations' },
      { status: 500 }
    );
  }
}

async function sendViolationNotification(token: string, violation: any) {
  // Implement email notification to interviewer
  console.log('Sending violation notification for token:', token);
  // Add email sending logic here
}
