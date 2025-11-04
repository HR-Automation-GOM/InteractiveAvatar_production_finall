// 4. API Route: /app/api/send-interview-email/route.ts
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { candidateEmail, candidateName, interviewLink, position, companyName, expiresAt } =
      await request.json();

    // Here you would send the actual email using a service like SendGrid, AWS SES, etc.
    console.log('Sending email to:', candidateEmail);
    console.log('Interview link:', interviewLink);

    // For demo purposes, just log the email content
    const emailContent = `
      Dear ${candidateName},
      
      You've been invited to an AI-powered interview for the ${position} position at ${companyName}.
      
      Please click the link below to start your interview:
      ${interviewLink}
      
      This link will expire on ${new Date(expiresAt).toLocaleDateString()}.
      
      Best regards,
      ${companyName} HR Team
    `;

    console.log('Email content:', emailContent);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error sending email:', error);
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }
}
