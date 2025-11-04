import { NextResponse } from 'next/server';

// In-memory storage for development (replace with a database in production)
const interviews = new Map();

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { knowledgeBaseId, candidateName, candidateEmail, companyName, position, questions } =
      data;

    // Validate required fields
    if (
      !knowledgeBaseId ||
      !candidateName ||
      !candidateEmail ||
      !companyName ||
      !position ||
      !questions
    ) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Generate unique tokens
    const interviewToken = `int_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const accessToken = `acc_${Math.random().toString(36).substr(2, 9)}`;

    const interviewData = {
      knowledgeBaseId,
      candidateName,
      candidateEmail,
      companyName,
      position,
      questions,
      token: interviewToken,
      accessToken,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days expiry
      isActive: true,
    };

    // Store interview data
    interviews.set(interviewToken, interviewData);

    return NextResponse.json({
      success: true,
      token: interviewToken,
      accessToken,
      expiresAt: interviewData.expiresAt,
    });
  } catch (error) {
    console.error('Error saving interview:', error);
    return NextResponse.json({ error: 'Failed to save interview' }, { status: 500 });
  }
}
