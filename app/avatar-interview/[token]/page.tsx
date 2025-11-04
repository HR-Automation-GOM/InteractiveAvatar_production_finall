// app/avatar-interview/[token]/page.tsx
'use client';

import dynamic from 'next/dynamic';

// Import the InteractiveAvatar component dynamically to avoid SSR issues
const InteractiveAvatar = dynamic(
  () => import('@/components/InteractiveAvatar'),
  { 
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
          <p className="mt-4 text-white">Loading Avatar Interview...</p>
        </div>
      </div>
    )
  }
);

export default function AvatarInterviewPage() {
  return <InteractiveAvatar />;
}