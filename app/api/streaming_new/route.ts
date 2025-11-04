// app/api/streaming_new/route.ts - Proxy route for streaming
export async function POST(request: Request) {
  try {
    console.log('🔄 Next.js: Proxying streaming request...');
    
    const body = await request.json();
    
    // Try Flask backend first
    try {
      console.log('🔄 Trying Flask backend streaming endpoint...');
      const flaskResponse = await fetch('http://localhost:5000/api/v1/streaming_new', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (flaskResponse.ok) {
        const result = await flaskResponse.json();
        console.log('✅ Streaming response from Flask backend');
        return NextResponse.json(result);
      } else {
        console.warn('⚠️ Flask streaming failed:', flaskResponse.status);
      }
    } catch (error) {
      console.warn('⚠️ Flask streaming unavailable:', error);
    }

    // Fallback: Direct HeyGen API call
    console.log('🔄 Using Next.js direct HeyGen streaming...');
    
    const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
    
    if (!HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'HeyGen API key not configured' },
        { status: 500 }
      );
    }

    const response = await fetch('https://api.heygen.com/v1/streaming.new', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': HEYGEN_API_KEY,
        'Accept': 'application/json'
      },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Direct HeyGen streaming response');
      return NextResponse.json(result);
    } else {
      const errorText = await response.text();
      console.error('❌ HeyGen streaming error:', errorText);
      return NextResponse.json(
        { error: 'HeyGen streaming failed', details: errorText },
        { status: response.status }
      );
    }

  } catch (error) {
    console.error('❌ Next.js streaming error:', error);
    return NextResponse.json(
      { error: 'Streaming request failed' },
      { status: 500 }
    );
  }
}