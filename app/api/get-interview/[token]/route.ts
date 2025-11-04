// app/api/get-interview/[token]/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> } // params is now a Promise in Next.js 15
) {
  const { token } = await params; // await params before destructuring
  try {
    const flaskResponse = await fetch(`http://localhost:5000/api/get-interview/${token}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!flaskResponse.ok) {
      const err = await safeJson(flaskResponse);
      return NextResponse.json(
        { error: err?.error || 'Interview not found' },
        { status: flaskResponse.status }
      );
    }

    const data = await flaskResponse.json();

    // Safely access attributes with fallbacks
    const interviewData = {
      token,
      candidateId: data.candidateId ?? data.candidate_id ?? data.id ?? null,
      candidateName: data.candidateName ?? data.candidate_name ?? data.name ?? 'Candidate',
      candidateEmail: data.candidateEmail ?? data.candidate_email ?? data.email ?? '',
      position: data.position ?? data.job_title ?? 'Interview',
      company: data.company ?? data.company_name ?? 'Our Company',
      knowledgeBaseId: data.knowledgeBaseId ?? 
                      data.knowledge_base_id ?? 
                      data.knowledgebase_id ?? 
                      data.interview_kb_id ?? 
                      null,
      status: data.status ?? 'active',
      jobDescription: data.jobDescription ?? data.job_description ?? `Interview for ${data.position ?? 'the'} position`,
      resumeLink: data.resumeLink ?? data.resume_link ?? data.resume_path ?? null,
    };

    return NextResponse.json(interviewData);
  } catch (error) {
    console.error('Error in get-interview route:', error);
    return NextResponse.json(
      { error: 'Interview not found', message: 'Could not retrieve interview data' },
      { status: 404 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> } // params is now a Promise
) {
  const { token } = await params; // await params before destructuring
  try {
    const body = await request.json();

    // Forward to Flask (use the same endpoint you GET from)
    const flaskResponse = await fetch(`http://localhost:5000/api/get-interview/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!flaskResponse.ok) {
      const err = await safeJson(flaskResponse);
      return NextResponse.json(
        err ?? { error: 'Failed to update interview' },
        { status: flaskResponse.status }
      );
    }

    const result = await flaskResponse.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating interview:', error);
    return NextResponse.json({ error: 'Failed to update interview' }, { status: 500 });
  }
}

async function safeJson(res: Response): Promise<any | null> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}