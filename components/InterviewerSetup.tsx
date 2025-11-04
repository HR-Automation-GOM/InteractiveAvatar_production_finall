// 6. Updated InterviewerSetup Component: /components/InterviewerSetup.tsx
'use client';

import React, { useState } from 'react';
import { Send } from 'lucide-react';

interface InterviewerSetupProps {
  onInterviewCreated: (data: any) => void;
}

export default function InterviewerSetup({ onInterviewCreated }: InterviewerSetupProps) {
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [position, setPosition] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Step 1: Create knowledge base
      const kbResponse = await fetch('/api/create-knowledge-base', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName,
          candidateEmail,
          companyName,
          position,
          jobDescription,
        }),
      });

      if (!kbResponse.ok) throw new Error('Failed to create knowledge base');

      const { knowledgeBaseId } = await kbResponse.json();

      // Step 2: Save interview
      const saveResponse = await fetch('/api/save-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          knowledgeBaseId,
          candidateName,
          candidateEmail,
          companyName,
          position,
          questions: [
            `Tell me about yourself and your experience relevant to the ${position} role.`,
            `Why are you interested in working at ${companyName}?`,
            'What are your greatest strengths?',
            'Where do you see yourself in 5 years?',
            'Do you have any questions for us?',
          ],
        }),
      });

      if (!saveResponse.ok) throw new Error('Failed to save interview');

      const { token, accessToken, expiresAt } = await saveResponse.json();

      // Generate interview link
      const interviewLink = `${window.location.origin}/secure-interview/${token}`;

      // Step 3: Send email
      await fetch('/api/send-interview-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateEmail,
          candidateName,
          interviewLink,
          position,
          companyName,
          expiresAt,
        }),
      });

      // Notify parent component
      onInterviewCreated({
        candidateName,
        candidateEmail,
        companyName,
        position,
        interviewLink,
        token,
        knowledgeBaseId,
      });
    } catch (error) {
      console.error('Error creating interview:', error);
      alert('Failed to create interview. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    userSelect: 'text' as const,
    backgorundColor: 'white',
    color: '#000',
    WebkitUserSelect: 'text' as const,
    MozUserSelect: 'text' as const,
    msUserSelect: 'text' as const,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white shadow-xl rounded-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
            <h1 className="text-2xl font-bold text-white">AI Interview Setup</h1>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Candidate Name
                </label>
                <input
                  type="text"
                  required
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  style={inputStyle}
                  placeholder="Enter candidate name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Candidate Email
                </label>
                <input
                  type="email"
                  required
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  style={inputStyle}
                  placeholder="Enter canidate email"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  style={inputStyle}
                  placeholder="Enter company name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Position</label>
                <input
                  type="text"
                  required
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  style={inputStyle}
                  placeholder="Enter position"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job Description
              </label>
              <textarea
                required
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                style={inputStyle}
                placeholder="Enter job Description"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-md font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isSubmitting ? 'Creating Interview...' : 'Create Interview & Send Email'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
