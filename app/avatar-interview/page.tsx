'use client';

import InteractiveAvatarWrapper from '@/components/InteractiveAvatar';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AvatarInterviewPage() {
  const router = useRouter();
  const [hasValidSession, setHasValidSession] = useState(false);

  useEffect(() => {
    // Check if we have valid interview data
    const interviewData = sessionStorage.getItem('interviewData');
    if (!interviewData) {
      // Redirect to home if no interview data
      router.push('/');
      return;
    }

    try {
      const data = JSON.parse(interviewData);
      if (!data.token || !data.knowledgeBaseId) {
        throw new Error('Invalid interview data');
      }
      setHasValidSession(true);
    } catch (error) {
      console.error('Invalid session data:', error);
      router.push('/');
    }
  }, [router]);

  if (!hasValidSession) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-black">
        <div className="text-white">Loading interview session...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen">
      <InteractiveAvatarWrapper />
    </div>
  );
}