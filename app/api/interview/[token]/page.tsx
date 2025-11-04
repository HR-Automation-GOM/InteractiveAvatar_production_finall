// app/interview/[token]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import InteractiveAvatar from '@/components/InteractiveAvatar';

interface InterviewData {
  id: string;
  token: string;
  candidateName: string;
  candidateEmail: string;
  position: string;
  company: string;
  knowledgeBaseId: string;
  status: string;
  createdAt: string;
  expiresAt: string;
  resumeLink?: string;
  jobDescription?: string;
}

export default function InterviewPage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;
  
  const [interviewData, setInterviewData] = useState<InterviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [creatingKnowledgeBase, setCreatingKnowledgeBase] = useState(false);
  const [showAvatar, setShowAvatar] = useState(false);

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
      
      const response = await fetch(`/api/get-interview/${token}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      console.log('Response status:', response.status);
      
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
      
      // Check if we need to create a knowledge base
      if (!data.knowledgeBaseId) {
        console.log('No knowledge base ID found, creating one...');
        setCreatingKnowledgeBase(true);
        
        try {
          const kbResponse = await fetch('/api/create-knowledge-base', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              candidateName: data.candidateName,
              position: data.position,
              company: data.company || 'Our Company',
              resumeLink: data.resumeLink || '',
              jobDescription: data.jobDescription || `Interview for ${data.position} position`,
            }),
          });

          if (kbResponse.ok) {
            const kbData = await kbResponse.json();
            data.knowledgeBaseId = kbData.knowledgeBaseId;
            console.log('Knowledge base created:', kbData.knowledgeBaseId);
          } else {
            // Use fallback knowledge base ID
            data.knowledgeBaseId = `kb_fallback_${Date.now()}`;
            console.warn('Using fallback knowledge base ID');
          }
        } catch (kbError) {
          console.error('Error creating knowledge base:', kbError);
          data.knowledgeBaseId = `kb_fallback_${Date.now()}`;
        }
        
        setCreatingKnowledgeBase(false);
      }
      
      setInterviewData(data);
      setError(null);
      setIsReady(true);
      
    } catch (err) {
      console.error('Error fetching interview:', err);
      setError(err instanceof Error ? err.message : 'Failed to load interview');
      setIsReady(false);
    } finally {
      setLoading(false);
    }
  };

  const handleStartInterview = async () => {
    if (!interviewData) return;
    
    try {
      // Update interview status to started
      const statusResponse = await fetch(`/api/get-interview/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' })
      });

      if (!statusResponse.ok) {
        console.warn('Failed to update interview status, continuing anyway...');
      }
      
      // Store complete interview data for avatar component
      const sessionData = {
        candidateName: interviewData.candidateName,
        position: interviewData.position,
        company: interviewData.company || 'Our Company',
        token: interviewData.token,
        knowledgeBaseId: interviewData.knowledgeBaseId,
        candidateEmail: interviewData.candidateEmail,
      };
      
      console.log('Storing session data:', sessionData);
      sessionStorage.setItem('interviewData', JSON.stringify(sessionData));
      
      // Instead of redirecting, show the avatar
      setShowAvatar(true);
      
    } catch (err) {
      console.error('Error starting interview:', err);
      setError('Failed to start interview. Please try again.');
    }
  };

  // If avatar should be shown, render it
  if (showAvatar && interviewData) {
    return <InteractiveAvatar />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">
            {creatingKnowledgeBase ? 'Setting up interview environment...' : 'Loading interview...'}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center">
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
        </div>
      </div>
    );
  }

  if (!interviewData || !isReady) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600">Preparing interview...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              AI Interview Portal
            </h1>
            <p className="text-gray-600">
              Welcome to your interview session
            </p>
          </div>

          {/* Interview Details */}
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Interview Details
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Candidate:</span>
                <span className="font-medium">{interviewData.candidateName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Position:</span>
                <span className="font-medium">{interviewData.position}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Company:</span>
                <span className="font-medium">{interviewData.company || 'Our Company'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span className="font-medium capitalize text-green-600">
                  {interviewData.status === 'active' ? 'Ready to Start' : interviewData.status}
                </span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">
              Before You Begin
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li className="flex items-start">
                <span className="mr-2">✓</span>
                <span>Ensure you have a stable internet connection</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">✓</span>
                <span>Allow camera and microphone access when prompted</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">✓</span>
                <span>Find a quiet, well-lit environment</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">✓</span>
                <span>Have your resume ready for reference</span>
              </li>
            </ul>
          </div>

          {/* Start Button */}
          <div className="text-center">
            <button
              onClick={handleStartInterview}
              disabled={interviewData.status !== 'active'}
              className={`px-8 py-4 text-white text-lg font-semibold rounded-lg transform transition-all duration-200 shadow-lg ${
                interviewData.status === 'active'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:scale-105'
                  : 'bg-gray-400 cursor-not-allowed'
              }`}
            >
              {interviewData.status === 'active' ? 'Start AI Interview' : 'Interview Not Available'}
            </button>
            <p className="mt-4 text-sm text-gray-600">
              Estimated duration: 30-45 minutes
            </p>
          </div>

          {/* Debug Info - Remove in Production */}
          {process.env.NODE_ENV === 'development' && (
            <div className="mt-6 bg-gray-100 rounded-lg p-4 text-xs">
              <p className="font-semibold mb-2">Debug Info:</p>
              <p>Token: {token}</p>
              <p>Knowledge Base ID: {interviewData.knowledgeBaseId}</p>
              <p>Status: {interviewData.status}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}