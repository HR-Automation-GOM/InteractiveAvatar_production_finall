// app/api/admin/violations/route.ts
import { NextRequest, NextResponse } from 'next/server';

// Mock data storage - replace with database in production
const mockViolations = [
  {
    id: 'viol_1',
    token: 'int_12345',
    candidateName: 'John Doe',
    position: 'Data Scientist',
    violation: {
      type: 'phone_detected',
      details: 'Mobile phone detected during interview',
      timestamp: new Date().toISOString(),
      detectedObjects: [
        { class: 'cell phone', score: 0.89 }
      ]
    },
    timestamp: new Date().toISOString()
  },
  {
    id: 'viol_2',
    token: 'int_12346',
    candidateName: 'Jane Smith',
    position: 'Software Engineer',
    violation: {
      type: 'multiple_people',
      details: 'Multiple people detected in frame',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      detectedObjects: [
        { class: 'person', score: 0.95 },
        { class: 'person', score: 0.87 }
      ]
    },
    timestamp: new Date(Date.now() - 3600000).toISOString()
  }
];

const mockInterviews = [
  {
    token: 'int_12345',
    candidateName: 'John Doe',
    status: 'terminated' as const,
    violationCount: 1,
    startTime: new Date(Date.now() - 7200000).toISOString(),
    endTime: new Date(Date.now() - 3600000).toISOString(),
    terminationReason: 'Phone detected during interview'
  },
  {
    token: 'int_12346',
    candidateName: 'Jane Smith',
    status: 'active' as const,
    violationCount: 1,
    startTime: new Date(Date.now() - 1800000).toISOString()
  },
  {
    token: 'int_12347',
    candidateName: 'Bob Wilson',
    status: 'completed' as const,
    violationCount: 0,
    startTime: new Date(Date.now() - 10800000).toISOString(),
    endTime: new Date(Date.now() - 7200000).toISOString()
  }
];

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const dateFilter = searchParams.get('date') || 'all';
    const typeFilter = searchParams.get('type') || 'all';

    // In production, query from database with filters
    let violations = [...mockViolations];
    let interviews = [...mockInterviews];

    // Apply date filter
    const now = new Date();
    const filterDate = new Date();
    
    switch (dateFilter) {
      case 'today':
        filterDate.setHours(0, 0, 0, 0);
        violations = violations.filter(v => new Date(v.timestamp) >= filterDate);
        interviews = interviews.filter(i => new Date(i.startTime) >= filterDate);
        break;
      case 'week':
        filterDate.setDate(filterDate.getDate() - 7);
        violations = violations.filter(v => new Date(v.timestamp) >= filterDate);
        interviews = interviews.filter(i => new Date(i.startTime) >= filterDate);
        break;
      case 'month':
        filterDate.setMonth(filterDate.getMonth() - 1);
        violations = violations.filter(v => new Date(v.timestamp) >= filterDate);
        interviews = interviews.filter(i => new Date(i.startTime) >= filterDate);
        break;
    }

    // Apply type filter
    if (typeFilter !== 'all') {
      violations = violations.filter(v => v.violation.type === typeFilter);
    }

    return NextResponse.json({
      violations,
      interviews,
      summary: {
        totalViolations: violations.length,
        totalInterviews: interviews.length,
        activeInterviews: interviews.filter(i => i.status === 'active').length,
        terminatedInterviews: interviews.filter(i => i.status === 'terminated').length,
      }
    });
  } catch (error) {
    console.error('Error fetching violations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch violation data' },
      { status: 500 }
    );
  }
}