// app/api/test-knowledge-base/route.ts
// Utility to test if knowledge base is working properly

import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { knowledgeBaseId } = await request.json();
    
    if (!knowledgeBaseId) {
      return NextResponse.json(
        { error: 'Knowledge base ID is required' },
        { status: 400 }
      );
    }
    
    const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
    
    if (!HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'HEYGEN_API_KEY not configured' },
        { status: 500 }
      );
    }
    
    console.log('Testing knowledge base:', knowledgeBaseId);
    
    // Test 1: Check if it's a fallback ID
    if (knowledgeBaseId.startsWith('kb_fallback_')) {
      return NextResponse.json({
        success: false,
        isValid: false,
        reason: 'This is a fallback ID, not a real HeyGen knowledge base',
        recommendation: 'Create a new knowledge base with proper HeyGen API call'
      });
    }
    
    // Test 2: Try to query the knowledge base
    try {
      const testResponse = await fetch(
        'https://api.heygen.com/v1/streaming/knowledge_base/query',
        {
          method: 'POST',
          headers: {
            'X-Api-Key': HEYGEN_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            knowledge_base_id: knowledgeBaseId,
            query: 'What is the candidate name and position?'
          })
        }
      );
      
      if (testResponse.ok) {
        const data = await testResponse.json();
        
        return NextResponse.json({
          success: true,
          isValid: true,
          testResult: data,
          message: 'Knowledge base is valid and responding'
        });
      } else {
        const errorText = await testResponse.text();
        
        return NextResponse.json({
          success: false,
          isValid: false,
          error: errorText,
          recommendation: 'Knowledge base exists but may not be properly configured'
        });
      }
    } catch (queryError: any) {
      console.error('Query test failed:', queryError);
    }
    
    // Test 3: Try to get knowledge base info
    try {
      const infoResponse = await fetch(
        `https://api.heygen.com/v1/streaming/knowledge_base/${knowledgeBaseId}`,
        {
          method: 'GET',
          headers: {
            'X-Api-Key': HEYGEN_API_KEY,
          }
        }
      );
      
      if (infoResponse.ok) {
        const info = await infoResponse.json();
        
        return NextResponse.json({
          success: true,
          isValid: true,
          info,
          message: 'Knowledge base found and accessible'
        });
      } else if (infoResponse.status === 404) {
        return NextResponse.json({
          success: false,
          isValid: false,
          reason: 'Knowledge base not found in HeyGen',
          recommendation: 'Create a new knowledge base'
        });
      }
    } catch (infoError: any) {
      console.error('Info retrieval failed:', infoError);
    }
    
    // If all tests fail
    return NextResponse.json({
      success: false,
      isValid: false,
      reason: 'Could not verify knowledge base',
      recommendation: 'Check HeyGen API key and knowledge base ID'
    });
    
  } catch (error: any) {
    console.error('Test error:', error);
    return NextResponse.json(
      { error: error.message || 'Test failed' },
      { status: 500 }
    );
  }
}

// Debug endpoint to list all knowledge bases
export async function GET(request: NextRequest) {
  try {
    const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
    
    if (!HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'HEYGEN_API_KEY not configured' },
        { status: 500 }
      );
    }
    
    // Try to list knowledge bases (if API supports it)
    const response = await fetch(
      'https://api.heygen.com/v1/streaming/knowledge_base',
      {
        method: 'GET',
        headers: {
          'X-Api-Key': HEYGEN_API_KEY,
        }
      }
    );
    
    if (response.ok) {
      const data = await response.json();
      return NextResponse.json({
        success: true,
        knowledgeBases: data
      });
    } else {
      const errorText = await response.text();
      return NextResponse.json({
        success: false,
        error: errorText,
        message: 'Could not list knowledge bases'
      });
    }
    
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to list knowledge bases' },
      { status: 500 }
    );
  }
}