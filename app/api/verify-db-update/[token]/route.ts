// ============================================
// FILE: app/api/verify-db-update/[token]/route.ts
// ============================================
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
    
    console.log('🔍 Verifying DB update for:', params.token);

    const response = await fetch(
      `${BACKEND_URL}/api/interview/verify-completion/${params.token}`,
      { method: 'GET' }
    );

    if (!response.ok) {
      return NextResponse.json({
        is_completed: false,
        message: 'Could not verify'
      });
    }

    const data = await response.json();
    
    return NextResponse.json({
      is_completed: data.is_completed || false,
      completed_at: data.completed_at,
      message: 'Verification complete'
    });
    
  } catch (error: any) {
    console.error('DB verification error:', error);
    
    return NextResponse.json({
      is_completed: false,
      message: 'Verification failed'
    });
  }
}