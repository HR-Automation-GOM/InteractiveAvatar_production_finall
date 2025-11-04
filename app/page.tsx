// 5. Main App Component: /app/page.tsx
'use client';

import React, { useState } from 'react';
import InterviewerSetup from '@/components/InterviewerSetup';
import InterviewSuccess from '@/components/InterviewSuccess';

export default function HomePage() {
  const [interviewCreated, setInterviewCreated] = useState(false);
  const [interviewData, setInterviewData] = useState<any>(null);

  const handleInterviewCreated = (data: any) => {
    setInterviewData(data);
    setInterviewCreated(true);
  };

  const handleCreateAnother = () => {
    setInterviewCreated(false);
    setInterviewData(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {!interviewCreated ? (
        <InterviewerSetup onInterviewCreated={handleInterviewCreated} />
      ) : (
        <InterviewSuccess interviewData={interviewData} onCreateAnother={handleCreateAnother} />
      )}
    </div>
  );
}
