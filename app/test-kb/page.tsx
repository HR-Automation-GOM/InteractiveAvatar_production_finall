'use client';

import { useState } from 'react';

export default function TestKnowledgeBasePage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const testKnowledgeBase = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/create-knowledge-base', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          candidateName: 'Test Candidate',
          position: 'Software Engineer',
          company: 'Tech Corp',
          resumeText: 'Experienced software engineer with 5+ years in full-stack development. Proficient in React, Node.js, Python, and AWS. Led multiple projects and mentored junior developers.',
          jobDescription: 'We are looking for a skilled software engineer to join our team. The ideal candidate should have experience with modern web technologies, cloud platforms, and agile development practices.',
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        setResult(data);
        // Store the knowledge base ID for testing
        sessionStorage.setItem('testKnowledgeBaseId', data.knowledgeBaseId);
      } else {
        setError(data.error || 'Failed to create knowledge base');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const testAvatarConnection = async () => {
    if (!result?.knowledgeBaseId) {
      setError('Please create a knowledge base first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Test the knowledge base ID format
      const kbId = result.knowledgeBaseId;
      const isValid = kbId && kbId.length >= 10 && !kbId.startsWith('kb_fallback_');
      
      if (isValid) {
        setResult(prev => ({ ...prev, avatarReady: true, kbValid: true }));
      } else {
        setError('Knowledge base ID appears to be invalid or fallback');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to test avatar connection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Knowledge Base Test</h1>
        
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Knowledge Base Creation</h2>
          
          <button
            onClick={testKnowledgeBase}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create Test Knowledge Base'}
          </button>

          {result && (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">Knowledge Base Created Successfully!</h3>
              <div className="space-y-2 text-sm">
                <p><strong>ID:</strong> <code className="bg-green-100 px-2 py-1 rounded">{result.knowledgeBaseId}</code></p>
                <p><strong>Status:</strong> <span className="text-green-600">{result.success ? 'Success' : 'Failed'}</span></p>
                <p><strong>Message:</strong> {result.message}</p>
                {result.kbValid && (
                  <p className="text-green-700 font-semibold">✓ Knowledge Base ID is valid for avatar connection</p>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <h3 className="font-semibold text-red-800 mb-2">Error</h3>
              <p className="text-red-700">{error}</p>
            </div>
          )}
        </div>

        {result?.knowledgeBaseId && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Test Avatar Connection</h2>
            
            <button
              onClick={testAvatarConnection}
              disabled={loading}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Testing...' : 'Test Avatar Connection'}
            </button>

            {result.avatarReady && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="font-semibold text-blue-800 mb-2">Avatar Connection Test</h3>
                <div className="space-y-2 text-sm">
                  <p className="text-blue-700">✓ Knowledge base is ready for avatar connection</p>
                  <p className="text-blue-700">✓ You can now test the avatar interview</p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Next Steps</h2>
          <div className="space-y-3 text-sm text-gray-700">
            <p>1. Create a knowledge base using the button above</p>
            <p>2. Test the avatar connection</p>
            <p>3. Use the knowledge base ID in your interview component</p>
            <p>4. The avatar should now ask resume-based questions</p>
          </div>
          
          {result?.knowledgeBaseId && (
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Copy Knowledge Base ID</h3>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={result.knowledgeBaseId}
                  readOnly
                  className="flex-1 p-2 border border-gray-300 rounded bg-white"
                />
                <button
                  onClick={() => navigator.clipboard.writeText(result.knowledgeBaseId)}
                  className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
                >
                  Copy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
