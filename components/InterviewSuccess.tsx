import React, { useState } from 'react';
import { CheckCircle, Copy, Mail, ExternalLink } from 'lucide-react';

interface InterviewSuccessProps {
  interviewData: any;
  onCreateAnother: () => void;
}

export default function InterviewSuccess({
  interviewData,
  onCreateAnother,
}: InterviewSuccessProps) {
  const [copied, setCopied] = useState(false);

  if (!interviewData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">No interview data available</p>
          <button
            onClick={onCreateAnother}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Create New Interview
          </button>
        </div>
      </div>
    );
  }

  const handleCopy = async () => {
    try{
      await navigator.clipboard.writeText(interviewData.interviewLink);       
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy text to clipboard', error);
      alert('Failed to copy interview link. please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white shadow-xl rounded-lg overflow-hidden">
          <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-8 text-center">
            <CheckCircle className="w-16 h-16 text-white mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-white">Interview Created Successfully!</h1>
            <p className="text-green-100 mt-2">The interview link has been sent to the candidate</p>
          </div>

          <div className="p-6 space-y-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h2 className="text-lg font-semibold mb-3 flex items-center">
                <Mail className="w-5 h-5 mr-2 text-blue-600" />
                Interview Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600">Candidate:</span>
                  <p className="font-medium">{interviewData.candidateName}</p>
                </div>
                <div>
                  <span className="text-gray-600">Email:</span>
                  <p className="font-medium">{interviewData.candidateEmail}</p>
                </div>
                <div>
                  <span className="text-gray-600">Position:</span>
                  <p className="font-medium">{interviewData.position}</p>
                </div>
                <div>
                  <span className="text-gray-600">Company:</span>
                  <p className="font-medium">{interviewData.companyName}</p>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-blue-900 mb-2">Interview Link</h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={interviewData.interviewLink}
                  className="flex-1 px-3 py-2 bg-white border border-blue-200 rounded-md text-sm font-mono"
                />
                <button
                  onClick={handleCopy}
                  className={`px-4 py-2 rounded-md text-white font-medium transition-all ${
                    copied ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Technical Details</h3>
              <div className="space-y-1 text-xs font-mono">
                <p>
                  Knowledge Base ID:{' '}
                  <span className="text-blue-600">{interviewData.knowledgeBaseId}</span>
                </p>
                <p>
                  Interview Token: <span className="text-blue-600">{interviewData.token}</span>
                </p>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-yellow-900 mb-2">What Happens Next?</h3>
              <ul className="space-y-2 text-sm text-yellow-800">
                <li className="flex items-start">
                  <span className="text-yellow-600 mr-2">✓</span>
                  An email has been sent to {interviewData.candidateName} with the interview link
                </li>
                <li className="flex items-start">
                  <span className="text-yellow-600 mr-2">✓</span>
                  The candidate can click the link to start their AI-powered interview
                </li>
                <li className="flex items-start">
                  <span className="text-yellow-600 mr-2">✓</span>
                  The interview will be conducted by the HeyGen AI avatar
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => alert('Preview: ' + interviewData.interviewLink)}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 transition-colors flex items-center justify-center"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Preview Interview
              </button>
              <button
                onClick={onCreateAnother}
                className="flex-1 px-6 py-3 bg-gray-600 text-white rounded-md font-medium hover:bg-gray-700 transition-colors"
              >
                Create Another Interview
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
