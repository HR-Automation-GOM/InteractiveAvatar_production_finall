'use client';

import { useState } from 'react';
import InteractiveAvatarWrapper from '@/components/InteractiveAvatar';

export default function DemoAvatarPage() {
  const [showAvatar, setShowAvatar] = useState(false);
  const [demoData, setDemoData] = useState({
    candidateName: 'Demo Candidate',
    position: 'Software Engineer',
    company: 'Tech Company',
    knowledgeBaseId: '',
    token: 'demo_token_123'
  });

  const createDemoKnowledgeBase = async () => {
    try {
      const response = await fetch('/api/create-knowledge-base', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          candidateName: demoData.candidateName,
          position: demoData.position,
          company: demoData.company,
          resumeText: 'Experienced software engineer with 5+ years in full-stack development. Proficient in React, Node.js, Python, and AWS. Led multiple projects and mentored junior developers. Strong problem-solving skills and experience with agile methodologies.',
          jobDescription: 'We are looking for a skilled software engineer to join our team. The ideal candidate should have experience with modern web technologies, cloud platforms, and agile development practices. Must be able to work in a team environment and mentor junior developers.',
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        setDemoData(prev => ({ ...prev, knowledgeBaseId: data.knowledgeBaseId }));
        alert('Demo knowledge base created successfully! Click "Start Demo Interview" to begin.');
      } else {
        alert('Failed to create demo knowledge base: ' + (data.error || 'Unknown error'));
      }
    } catch (err: any) {
      alert('Error creating demo knowledge base: ' + err.message);
    }
  };

  const startDemoInterview = () => {
    if (!demoData.knowledgeBaseId) {
      alert('Please create a demo knowledge base first');
      return;
    }
    setShowAvatar(true);
  };

  if (showAvatar) {
    return (
      <div className="w-full h-screen">
        <InteractiveAvatarWrapper 
          interviewData={demoData}
          onInterviewStart={() => console.log('Demo interview started')}
          onInterviewEnd={() => {
            setShowAvatar(false);
            alert('Demo interview ended');
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">🤖 AI Avatar Interview Demo</h1>
          <p className="text-xl text-gray-600">Test the HeyGen AI avatar with a knowledge base</p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Demo Configuration</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Candidate Name</label>
              <input
                type="text"
                value={demoData.candidateName}
                onChange={(e) => setDemoData(prev => ({ ...prev, candidateName: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Position</label>
              <input
                type="text"
                value={demoData.position}
                onChange={(e) => setDemoData(prev => ({ ...prev, position: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Company</label>
              <input
                type="text"
                value={demoData.company}
                onChange={(e) => setDemoData(prev => ({ ...prev, company: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Knowledge Base ID</label>
              <input
                type="text"
                value={demoData.knowledgeBaseId}
                readOnly
                placeholder="Will be generated automatically"
                className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50"
              />
            </div>
          </div>

          <div className="flex space-x-4">
            <button
              onClick={createDemoKnowledgeBase}
              className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Create Demo Knowledge Base
            </button>
            
            <button
              onClick={startDemoInterview}
              disabled={!demoData.knowledgeBaseId}
              className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Start Demo Interview
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">How It Works</h2>
          
          <div className="space-y-4 text-gray-700">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">1</div>
              <div>
                <h3 className="font-semibold text-gray-900">Create Knowledge Base</h3>
                <p>Click the button above to create a demo knowledge base with sample resume and job description data.</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">2</div>
              <div>
                <h3 className="font-semibold text-gray-900">Start Interview</h3>
                <p>Once the knowledge base is created, click "Start Demo Interview" to launch the AI avatar.</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">3</div>
              <div>
                <h3 className="font-semibold text-gray-900">AI Interview</h3>
                <p>The avatar will ask resume-based questions using the knowledge base context. You can respond verbally or use the debug buttons.</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">4</div>
              <div>
                <h3 className="font-semibold text-gray-900">Debug Tools</h3>
                <p>Use the debug buttons in development mode to manually trigger questions and control the interview flow.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <a
            href="/test-kb"
            className="text-blue-600 hover:text-blue-800 underline font-medium"
          >
            → Test Knowledge Base Creation API
          </a>
        </div>
      </div>
    </div>
  );
}
