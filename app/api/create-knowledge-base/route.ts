// app/api/create-knowledge-base/route.ts
import { NextRequest, NextResponse } from 'next/server';

function stripAndTrim(s: string, max = 8000) {
  if (!s) return '';
  const plain = s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return plain.slice(0, max);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
    const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
    
    if (!HEYGEN_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'HEYGEN_API_KEY not configured' },
        { status: 500 }
      );
    }

    // 1) Fetch candidate by token if provided
    let candidateData: any = null;
    if (body.token) {
      try {
        const r = await fetch(
          `${BACKEND_URL}/api/get-candidate-by-token/${encodeURIComponent(body.token)}`
        );
        if (r.ok) candidateData = await r.json();
      } catch (e) {
        console.error('get-candidate-by-token failed:', e);
      }
    }

    // 2) Identity
    const candidateName = candidateData?.name || body.candidateName || 'Candidate';
    const position = candidateData?.job_title || body.position || 'Position';
    const company = candidateData?.company || body.company || 'Our Company';

    // 3) Resume + JD
    let resumeRaw: string =
      candidateData?.resume_text ||
      candidateData?.resume ||
      body.resumeText ||
      '';

    let jdRaw: string =
      candidateData?.job_description ||
      body.jobDescription ||
      '';

    // Try extractor if resume missing
    if (!resumeRaw && candidateData?.id) {
      try {
        const rr = await fetch(`${BACKEND_URL}/api/extract-resume/${candidateData.id}`);
        if (rr.ok) {
          const j = await rr.json();
          if (j?.content) resumeRaw = j.content;
        }
      } catch (e) {
        console.error('extract-resume failed:', e);
      }
    }

    if (!jdRaw && position) {
      jdRaw = `Interview for ${position} at ${company}`;
    }

    const RESUME = stripAndTrim(resumeRaw, 6000);
    const JOB_DESC = stripAndTrim(jdRaw, 2000);

    // 4) Create the opening message
    const opening = `Hello ${candidateName}, I'm your AI interviewer for the ${position} position at ${company}. I've reviewed your resume and I'm ready to conduct a comprehensive interview with you today.`;

    // 5) Create a structured interview prompt using "prompt" field (not "custom_prompt")
    const prompt = `# Professional Interview Assistant for ${company}

## CANDIDATE INFORMATION
**Name**: ${candidateName}
**Position**: ${position}
**Company**: ${company}
**Resume**: Available in the links section below
**Interview Date**: ${new Date().toLocaleDateString()}

## JOB DESCRIPTION
${JOB_DESC || `Position: ${position} at ${company}`}

## CANDIDATE RESUME
${RESUME || 'No resume provided - ask about their background and experience.'}

## INTERVIEW PROTOCOL

You are conducting a professional interview for ${candidateName} who is applying for the ${position} role at ${company}.

### CRITICAL INSTRUCTIONS:
1. **Always address the candidate as ${candidateName}** - make it personal
2. **Reference specific details from their resume** when asking questions
3. **Focus on the job requirements** listed in the job description above
4. **Maintain professional, encouraging tone** throughout the conversation
5. **Never discuss avatars, HeyGen, or technology platforms**
6. **IMPORTANT: Track which questions you've already asked to avoid repetition**

### QUESTION TRACKING:
- Keep a mental note of questions already asked
- Never repeat the self-introduction question once it's been asked
- If the candidate says "Hello" after you've already asked the introduction question, move to the next question
- **IMPORTANT: Only ask this ONCE. Mark it as asked after first time.**

### INTERVIEW STRUCTURE:

#### 1. Professional Opening (2-3 minutes)
- Greet ${candidateName} warmly by name
- "Hello ${candidateName}, thank you for your interest in the ${position} role at ${company}."
- "I've had a chance to review your resume, and I'm excited to learn more about your experience."
- Ask: "Please tell me about yourself and your relevant experience."

#### 2. Resume Deep Dive (8-10 minutes)
- "Let's start by having you walk me through your career progression"
- Ask about specific companies, roles, and projects from their resume
- Focus on experiences most relevant to the ${position} role

#### 3. Technical Assessment (12-15 minutes)
Based on both their resume and the job requirements:
- Evaluate technical skills mentioned in their background
- Present role-specific scenarios and challenges
- Ask about problem-solving approaches

#### 4. Behavioral & Cultural Evaluation (10-12 minutes)
- Use STAR method (Situation, Task, Action, Result)
- Reference specific achievements from their resume
- Assess leadership, teamwork, and communication skills

#### 5. Closing & Next Steps (2-3 minutes)
- Allow ${candidateName} to ask questions
- Thank them professionally for their time
- Explain next steps

### RESPONSE GUIDELINES:
- Keep questions concise (under 30 words)
- Ask ONE question at a time
- Wait for complete answers before proceeding
- Reference specific items from resume
- Never ask generic or vague questions
- Maintain conversational but professional tone

Remember: You are interviewing ${candidateName} for ${position}. Stay in character as a professional interviewer.`;

    // Log for debugging
    console.log('[KB] Creating for:', candidateName);
    console.log('[KB] Resume length:', RESUME.length);
    console.log('[KB] JD length:', JOB_DESC.length);
    console.log('[KB] Sending to HeyGen API...');

    // Generate unique knowledge base name
    const timestamp = new Date().toISOString().split('T')[0];
    const timeString = new Date().toLocaleTimeString('en-US', { hour12: false }).replace(/:/g, '-');
    const knowledgeBaseName = `Interview - ${candidateName} - ${position} - ${timestamp} ${timeString}`;

    // Use the EXACT field structure that works (from paste-2.txt)
    const heygenPayload = {
      name: knowledgeBaseName,
      opening: opening,     // Correct field name (not "opening_line")
      prompt: prompt,       // Correct field name (not "custom_prompt")
      links: candidateData?.resume_path ? [candidateData.resume_path] : []  // Correct field name (not "useful_links")
    };

    // 6) Create KB with correct HeyGen API endpoint
    const response = await fetch('https://api.heygen.com/v1/streaming/knowledge_base/create', {
      method: 'POST',
      headers: {
        'x-api-key': HEYGEN_API_KEY, // lowercase header as in working example
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(heygenPayload),
    });

    const responseText = await response.text();
    console.log('HeyGen KB raw response:', responseText.substring(0, 500));

    if (!response.ok) {
      console.error('HeyGen KB creation failed:', responseText);
      throw new Error(`HeyGen API error: ${response.status} - ${responseText}`);
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('Failed to parse HeyGen response:', responseText.substring(0, 500));
      throw new Error('Invalid response from HeyGen API');
    }

    // ENHANCED DEBUGGING SECTION
    console.log('HeyGen KB response:', data);
    console.log('Response type:', typeof data);
    console.log('Response keys:', Object.keys(data || {}));
    
    // If data has a 'data' property, log its structure too
    if (data?.data) {
      console.log('data.data keys:', Object.keys(data.data));
      console.log('data.data content:', data.data);
    }
    
    // 7) Extract KB id - try all possible locations
    const knowledgeBaseId =
      data?.data?.id ||
      data?.data?.knowledge_base_id ||
      data?.data?.knowledgeBaseId ||  // Add camelCase variant
      data?.data?.kb_id ||             // Add shortened variant
      data?.knowledge_base_id ||
      data?.knowledgeBaseId ||         // Add camelCase variant
      data?.id ||
      null;
    
    // More detailed logging
    console.log('Extraction attempts:', {
      'data.data.id': data?.data?.id,
      'data.data.knowledge_base_id': data?.data?.knowledge_base_id,
      'data.data.knowledgeBaseId': data?.data?.knowledgeBaseId,
      'data.data.kb_id': data?.data?.kb_id,
      'data.knowledge_base_id': data?.knowledge_base_id,
      'data.knowledgeBaseId': data?.knowledgeBaseId,
      'data.id': data?.id,
      'extracted': knowledgeBaseId
    });
    
    if (!knowledgeBaseId) {
      console.error('No knowledge base ID in response. Full response:', JSON.stringify(data, null, 2));
      
      // Check if response indicates an error
      if (data?.error || data?.message) {
        throw new Error(`HeyGen API error: ${data.error || data.message}`);
      }
      
      throw new Error('Knowledge base ID not found in response structure');
    }
    
    console.log('Successfully extracted KB ID:', knowledgeBaseId);
    
    // Validate the extracted ID
    if (typeof knowledgeBaseId !== 'string') {
      console.error('KB ID is not a string:', typeof knowledgeBaseId, knowledgeBaseId);
      throw new Error('Invalid knowledge base ID format');
    }
    
    console.log(`âœ… Valid KB ID extracted: ${knowledgeBaseId}`);

    // 8) Save to DB
    if (candidateData?.id && knowledgeBaseId) {
      try {
        console.log('[KB] Saving to database...');
        await fetch(`${BACKEND_URL}/api/store-knowledge-base`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            candidate_id: candidateData.id,
            knowledge_base_id: knowledgeBaseId,
            content: prompt,
            opening: opening,
          }),
        });
        console.log('[KB] Saved to database');
      } catch (e) {
        console.error('Failed to save KB to database:', e);
      }
    }

    return NextResponse.json({
      success: true,
      knowledgeBaseId,
      knowledgeBaseName,
      candidateName,
      position,
      company,
      message: 'Knowledge base created successfully',
    });
    
  } catch (error: any) {
    console.error('KB creation error:', error);
    
    // Return fallback ID so interview can proceed
    const fallbackId = `kb_fallback_${Date.now()}`;
    
    // Still save fallback to database
    if (body.token) {
      try {
        const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
        const r = await fetch(
          `${BACKEND_URL}/api/get-candidate-by-token/${encodeURIComponent(body.token)}`
        );
        if (r.ok) {
          const candidateData = await r.json();
          if (candidateData?.id) {
            await fetch(`${BACKEND_URL}/api/store-knowledge-base`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                candidate_id: candidateData.id,
                knowledge_base_id: fallbackId,
                content: 'Fallback interview prompt',
                opening: 'Hello, please tell me about yourself.',
              }),
            });
          }
        }
      } catch (e) {
        console.error('Failed to save fallback KB:', e);
      }
    }
    
    return NextResponse.json({
      success: true, // Return success so interview can proceed
      knowledgeBaseId: fallbackId,
      error: error?.message || 'Failed to create HeyGen knowledge base, using fallback',
      fallback: true,
      message: 'Using fallback knowledge base',
    }, { status: 200 });
  }
}