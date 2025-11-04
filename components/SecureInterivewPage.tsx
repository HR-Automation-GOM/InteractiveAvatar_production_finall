import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface Question {
  id: number;
  question: string;
  type: string;
  order: number;
}

interface Interview {
  id: string;
  token: string;
  candidateName: string;
  position: string;
  company: string;
  status: string;
  questions: Question[];
  answers?:any[];
  currentQuestionIndex: number;
}

const SecureInterviewPage = () => {
  const [interview, setInterview] = useState<Interview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const params = useParams();
  const token = params?.token as string;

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
      setLoading(true);

      const response = await fetch(`/api/get-interview/${token}`);
      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch interview');
      }

      const data = await response.json();
      console.log('Interview data:', data);

      setInterview(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching interview:', err);
      setError(err instanceof Error ? err.message : 'Failed to load interview');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!interview || !currentAnswer.trim()) return;

    try {
      const response = await fetch(`/api/get-interview/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'submit_response',
          questionId: interview.questions[interview.currentQuestionIndex].id,
          response: currentAnswer,
        }),
      });

      if (response.ok) {
        setCurrentAnswer('');
        // Refresh interview data
        fetchInterviewData();
      }
    } catch (err) {
      console.error('Error submitting answer:', err);
    }
  };

  const startInterview = async () => {
    try {
      await fetch(`/api/get-interview/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'start_interview',
        }),
      });
      fetchInterviewData();
    } catch (err) {
      console.error('Error starting interview:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading interview...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-red-400 text-xl">Error: {error}</div>
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Interview not found</div>
      </div>
    );
  }

  const currentQuestion = interview.questions[interview.currentQuestionIndex];
  const isLastQuestion = interview.currentQuestionIndex >= interview.questions.length - 1;

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 p-6 border-b border-gray-700">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold">
            Interview for {interview.position} at {interview.company}
          </h1>
          <p className="text-gray-300 mt-2">
            Candidate: {interview.candidateName} | Status: {interview.status}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-6">
        {interview.status === 'active' && (
          <div className="text-center mb-8">
            <h2 className="text-xl mb-4">Welcome to your AI-powered interview!</h2>
            <button
              onClick={startInterview}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-lg"
            >
              Start Interview
            </button>
          </div>
        )}

        {interview.status === 'in_progress' && currentQuestion && (
          <div className="space-y-6">
            {/* Progress */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-gray-400 mb-2">
                <span>
                  Question {interview.currentQuestionIndex + 1} of {interview.questions.length}
                </span>
                <span>
                  {Math.round(
                    ((interview.currentQuestionIndex + 1) / interview.questions.length) * 100
                  )}
                  % Complete
                </span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${((interview.currentQuestionIndex + 1) / interview.questions.length) * 100}%`,
                  }}
                ></div>
              </div>
            </div>

            {/* Question */}
            <div className="bg-gray-800 p-6 rounded-lg">
              <div className="mb-4">
                <span className="inline-block bg-blue-600 text-xs px-2 py-1 rounded">
                  {currentQuestion.type.toUpperCase()}
                </span>
              </div>
              <h3 className="text-xl font-semibold mb-4">{currentQuestion.question}</h3>

              {/* Answer Input */}
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your answer here..."
                className="w-full h-32 p-4 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              />

              {/* Submit Button */}
              <div className="mt-4 flex justify-between">
                <div className="text-sm text-gray-400">{currentAnswer.length} characters</div>
                <button
                  onClick={submitAnswer}
                  disabled={!currentAnswer.trim()}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg"
                >
                  {isLastQuestion ? 'Finish Interview' : 'Next Question'}
                </button>
              </div>
            </div>

            {/* Previous Answers */}
            {interview.answers && interview.answers.length > 0 && (
              <div className="mt-8">
                <h4 className="text-lg font-semibold mb-4">Previous Answers</h4>
                <div className="space-y-4">
                  {interview.answers.map((response: any, index: number) => (
                    <div key={index} className="bg-gray-800 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-2">
                        Question {response.questionId}
                      </div>
                      <p className="text-gray-200">{response.response}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {interview.status === 'completed' && (
          <div className="text-center">
            <h2 className="text-2xl font-bold text-green-400 mb-4">Interview Completed!</h2>
            <p className="text-gray-300">
              Thank you for completing the interview. Your responses have been recorded.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SecureInterviewPage;
