// app/secure-interview/[token]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface InterviewData {
  id: string;
  token: string;
  candidateName: string;
  candidateEmail: string;
  position: string;
  company: string;
  status: string;
  createdAt: string;
  expiresAt: string;
  knowledgeBaseId?: string;
}

export default function SecureInterviewPage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;
  
  const [interviewData, setInterviewData] = useState<InterviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<any>({});

  useEffect(() => {
    if (!token) {
      setError('No interview token provided');
      setLoading(false);
      return;
    }

    fetchInterviewData();
  }, [token]);

  const fetchInterviewData = async () => {
    try {
      console.log('Fetching interview data for token:', token);
      setDebugInfo(prev => ({ ...prev, token }));
      
      // First try the avatar endpoint
      const response = await fetch(`http://localhost:5000/api/avatar/interview/${token}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      console.log('Response status:', response.status);
      setDebugInfo(prev => ({ ...prev, status: response.status }));
      
      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 404) {
          throw new Error('Interview not found. Please check your link.');
        } else if (response.status === 410) {
          throw new Error('Interview link has expired.');
        }
        throw new Error(errorData.error || 'Failed to load interview');
      }

      const data = await response.json();
      console.log('Interview data received:', data);
      setDebugInfo(prev => ({ ...prev, data }));
      
      setInterviewData(data);
      setError(null);
      
    } catch (err) {
      console.error('Error fetching interview:', err);
      setError(err instanceof Error ? err.message : 'Failed to load interview');
    } finally {
      setLoading(false);
    }
  };

  const handleStartInterview = async () => {
    if (!interviewData) return;
    
    try {
      // Update interview status to started
      await fetch(`http://localhost:5000/api/avatar/interview/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' })
      });
      
      // Store interview data for avatar component - CRITICAL!
      sessionStorage.setItem('interviewData', JSON.stringify({
        candidateName: interviewData.candidateName,
        position: interviewData.position,
        company: interviewData.company,
        token: interviewData.token,
        knowledgeBaseId: interviewData.knowledgeBaseId
      }));
      
      // Redirect to the avatar interview page
      router.push(`/avatar-interview/${token}`);
      
    } catch (err) {
      console.error('Error starting interview:', err);
      setError('Failed to start interview. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading interview...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center px-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md text-center">
          <div className="text-red-500 text-5xl mb-4"></div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Interview Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button 
            onClick={() => router.push('/')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Return Home
          </button>
          
          {/* Debug info for development */}
          {process.env.NODE_ENV === 'development' && (
            <details className="mt-4 text-left">
              <summary className="cursor-pointer text-sm text-gray-500">Debug Info</summary>
              <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify(debugInfo, null, 2)}
              </pre>
            </details>
          )}
        </div>
      </div>
    );
  }

  if (!interviewData) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600">No interview data available</p>
      </div>
    );
  }

  // Render the actual interview page UI matching the screenshot
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-2xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800">AI Interview Portal</h1>
        </div>

        {/* Interview Details */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <div className="space-y-3">
            <div className="flex items-center">
              <span className="text-gray-600 mr-2"></span>
              <span className="font-medium">Candidate:</span>
              <span className="ml-2 text-gray-800">{interviewData.candidateName}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 mr-2"></span>
              <span className="font-medium">Position:</span>
              <span className="ml-2 text-gray-800">{interviewData.position}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 mr-2"></span>
              <span className="font-medium">Company:</span>
              <span className="ml-2 text-gray-800">{interviewData.company}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 mr-2"></span>
              <span className="font-medium text-green-600">Interview Link Active & Ready</span>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3 flex items-center">
            <span className="mr-2"></span>
            Before Starting Your Interview:
          </h3>
          <ul className="space-y-2 text-blue-800 ml-6">
            <li className="flex items-start">
              <span className="mr-2"></span>
              <span><strong>Internet:</strong> Ensure stable connection</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2"></span>
              <span><strong>Camera & Mic:</strong> Test and allow permissions</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2"></span>
              <span><strong>Environment:</strong> Find a quiet, well-lit space</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2"></span>
              <span><strong>Materials:</strong> Have your resume ready</span>
            </li>
          </ul>
        </div>

        {/* Additional Info */}
        <div className="text-center mb-6">
          <p className="text-gray-600 mb-2">
            <span className="mr-2"></span>
            <strong>Duration:</strong> 30-45 minutes
          </p>
          <p className="text-gray-600">
            <span className="mr-2"></span>
            <strong>Format:</strong> AI-powered video interview
          </p>
        </div>

        {/* Start Button */}
        <div className="text-center">
          <button
            onClick={handleStartInterview}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-semibold rounded-lg hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg flex items-center justify-center mx-auto"
          >
            <span className="mr-2"></span>
            Start AI Interview
          </button>
        </div>

        {/* Debug Info Box */}
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-6 bg-yellow-50 rounded-lg p-4 text-sm">
            <h4 className="font-semibold text-yellow-900 mb-2">Debug Information:</h4>
            <div className="space-y-1 text-yellow-800 font-mono text-xs">
              <p>Token: {token.substring(0, 20)}...</p>
              <p>Candidate ID: {interviewData.id}</p>
              <p>Server Time: {new Date().toISOString()}</p>
              <p>Status: Route Working </p>
              <p>Interview Token Set:  Yes</p>
            </div>
          </div>
        )}

        {/* Help Section */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
             Need help? Contact our support team
          </p>
          <a href="#" className="text-sm text-blue-600 hover:text-blue-700">
             Link Status: Active
          </a>
        </div>
      </div>
    </div>
  );
}