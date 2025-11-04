// app/interview-terminated/page.tsx
'use client';

import { useSearchParams } from 'next/navigation';
import { AlertTriangle, Home, FileText } from 'lucide-react';

export default function InterviewTerminatedPage() {
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason') || 'Unknown violation';

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-xl overflow-hidden">
        <div className="bg-red-600 p-6 text-center">
          <AlertTriangle className="w-16 h-16 text-white mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white">Interview Terminated</h1>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h2 className="font-semibold text-red-900 mb-2">Termination Reason:</h2>
            <p className="text-red-700">{reason}</p>
          </div>
          
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-900 mb-2">Interview Guidelines Violated</h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• Only one person should be present during the interview</li>
              <li>• No mobile phones or electronic devices allowed</li>
              <li>• No books or reference materials permitted</li>
              <li>• Maintain professional conduct throughout</li>
            </ul>
          </div>
          
          <div className="text-center text-gray-600 text-sm">
            <p>This termination has been logged and reported.</p>
            <p className="mt-2">If you believe this was an error, please contact the interviewer.</p>
          </div>
          
          <div className="flex gap-3 pt-4">
            <button
              onClick={() => window.location.href = '/'}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              Home
            </button>
            <button
              onClick={() => window.location.href = '/guidelines'}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              View Guidelines
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}