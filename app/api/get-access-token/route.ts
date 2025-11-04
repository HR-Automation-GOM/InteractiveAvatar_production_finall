// app/api/get-access-token/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
    
    if (!HEYGEN_API_KEY) {
      console.error('❌ HEYGEN_API_KEY not found in environment variables');
      return NextResponse.json(
        { error: 'HeyGen API key not configured' }, 
        { status: 500 }
      );
    }

    console.log('🔑 Requesting HeyGen access token...');

    // Call HeyGen token creation API
    const response = await fetch('https://api.heygen.com/v1/streaming.create_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Api-Key': HEYGEN_API_KEY,
      },
      timeout: 10000
    } as RequestInit);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ HeyGen token error:', errorText);
      return NextResponse.json(
        { error: 'Failed to get token', details: errorText }, 
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('📦 HeyGen response:', data);

    // Extract token from response
    const token = data.data?.token || data.token || data.access_token;
    
    if (!token) {
      console.error('❌ No token in HeyGen response:', data);
      return NextResponse.json(
        { error: 'No token in response' }, 
        { status: 500 }
      );
    }

    console.log('✅ Token obtained successfully');

    // Return the token as plain text (as expected by HeyGen SDK)
    return new Response(token, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
      },
    });

  } catch (error) {
    console.error('❌ Token error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get access token' }, 
      { status: 500 }
    );
  }
}

// Also support GET method for testing
export async function GET(request: NextRequest) {
  return POST(request);
}