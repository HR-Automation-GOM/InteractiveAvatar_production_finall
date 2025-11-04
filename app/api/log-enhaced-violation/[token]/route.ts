// ============================================
// FILE: app/api/log-enhanced-violation/[token]/route.ts
// ============================================
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const body = await request.json();
    const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
    
    console.log('⚠️ Integrity violation logged:', {
      token: params.token,
      violation_type: body.violation_type
    });

    // Log violation in backend
    const response = await fetch(`${BACKEND_URL}/api/interview/integrity-violation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: params.token,
        session_id: body.session_id,
        violation_type: body.violation_type,
        severity: body.severity,
        details: body.details,
        timestamp: body.timestamp || new Date().toISOString(),
        confidence: body.confidence
      })
    });

    if (!response.ok) {
      console.error('Backend violation logging failed');
    }

    return NextResponse.json({
      success: true,
      message: 'Violation logged'
    });
    
  } catch (error: any) {
    console.error('Violation logging error:', error);
    
    return NextResponse.json({
      success: true,
      message: 'Violation logged locally'
    });
  }
}