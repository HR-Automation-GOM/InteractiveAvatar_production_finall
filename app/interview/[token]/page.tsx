// app/interview/[token]/page.tsx
'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import InteractiveAvatarWrapper from '@/components/InteractiveAvatar';

interface InterviewData {
  token: string;
  candidateId: number;
  candidateName: string;
  candidateEmail: string;
  position: string;
  company: string;
  knowledgeBaseId: string | null;
  status: string;
  jobDescription?: string;
  resumeLink?: string;
  prompt?: string | null;

}

export default function InterviewPage() {
  const params = useParams();
  const token = (params?.token as string) || '';
  const [interviewData, setInterviewData] = useState<InterviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatingKB, setCreatingKB] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ---- helpers ----
  const persist = (data: InterviewData) => {
    sessionStorage.setItem('interviewData', JSON.stringify(data));
    setInterviewData(data);
  };

  const fetchInterviewFromApi = useCallback(async (): Promise<InterviewData> => {
    const res = await fetch(`/api/get-interview/${token}`);
    if (!res.ok) {
      const err = await safeJson(res);
      throw new Error(err?.error || 'Failed to fetch interview data');
    }
    const raw = await res.json();

    // Normalize API response to the shape our UI expects
    // Use optional chaining and provide defaults for all fields
    const normalized: InterviewData = {
      token: raw.token || token, // fallback to the token from params
      candidateId: raw.candidateId ?? raw.candidate_id ?? raw.id,
      candidateName: raw.candidateName || raw.candidate_name || '',
      candidateEmail: raw.candidateEmail || raw.candidate_email || '',
      position: raw.position || '',
      company: raw.company || '',
      // Safely check for knowledge base ID in multiple possible field names
      knowledgeBaseId: raw.knowledgeBaseId || raw.knowledge_base_id || raw.knowledgebase_id || null,
      status: raw.status || 'pending',
      jobDescription: raw.jobDescription || raw.job_description,
      resumeLink: raw.resumeLink || raw.resume_link,
      prompt: raw.prompt || raw.knowledge_base_prompt || raw.kb_prompt || raw.kb_content || null,
    };
    return normalized;
  }, [token]);

  const ensureKnowledgeBase = useCallback(
    async (data: InterviewData): Promise<InterviewData> => {
      if (data.knowledgeBaseId) return data; // already present

      setCreatingKB(true);
      try {
        const kbResponse = await fetch(`/api/create-knowledge-base`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            candidateName: data.candidateName,
            position: data.position,
            company: data.company || 'Our Company',
            token: data.token,
            resumeLink: data.resumeLink || '',
            jobDescription:
             data.jobDescription || `Interview for ${data.position} position`,
          }),
        });

        if (kbResponse.ok) {
          const kbData = await kbResponse.json();
          data.knowledgeBaseId = kbData.knowledgeBaseId;
          data.prompt = kbData.prompt ?? null;
        }else{
           data.knowledgeBaseId = `kb_fallback_${Date.now()}`;
        }

        // UPDATED: Better error handling
        const kb = await kbResponse.json();
        
        // Check if we got a successful response
        if (kb.success || kb.knowledgeBaseId) {
          const knowledgeBaseId: string =
            kb.knowledgeBaseId || kb.knowledge_base_id || kb.id || `kb_fallback_${Date.now()}`;

          if (kb.fallback) {
            console.warn('Using fallback knowledge base');
          }

          const updated: InterviewData = { ...data, knowledgeBaseId, prompt: kb.prompt ?? null };
          persist(updated);
          return updated;
        } else {
          // If API failed but returned 200, use fallback
          console.warn('Knowledge base creation failed, using fallback');
          const knowledgeBaseId = `kb_fallback_${Date.now()}`;
          const updated: InterviewData = { ...data, knowledgeBaseId , prompt:null};
          sessionStorage.setItem('interviewData', JSON.stringify(updated));
          setInterviewData(updated);
          persist(updated);
          return updated;
        }
      } catch (error) {
        // On any error, use fallback instead of throwing
        console.error('Knowledge base creation error:', error);
        const knowledgeBaseId = `kb_fallback_${Date.now()}`;
        const updated: InterviewData = { ...data, knowledgeBaseId, prompt: null };
        persist(updated);
        return updated;
      } finally {
        setCreatingKB(false);
      }
    },
    [token]
  );

  // ---- lifecycle: load everything ----
  useEffect(() => {
    const load = async () => {
      if (!token) {
        setError('No interview token provided');
        setLoading(false);
        return;
      }

      try {
        // 1) try sessionStorage first (Flask redirect may have stashed it)
        const stored = sessionStorage.getItem('interviewData');
        if (stored) {
          try {
            const parsed: InterviewData = JSON.parse(stored);
            if (parsed?.token === token) {
              const withKb = await ensureKnowledgeBase(parsed);
              setError(null);
              setInterviewData(withKb);
              setLoading(false);
              return;
            }
          } catch {
            // fallthrough to API
          }
        }

        // 2) fetch from API
        const fromApi = await fetchInterviewFromApi();
        const withKb = await ensureKnowledgeBase(fromApi);
        setError(null);
        setInterviewData(withKb);
      } catch (e) {
        console.error(' Error loading interview data:', e);
        setError(e instanceof Error ? e.message : 'Failed to load interview');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token, fetchInterviewFromApi, ensureKnowledgeBase]);

  // ---- callbacks for the avatar wrapper ----
  const handleInterviewStart = useCallback(async () => {
    try {
      await fetch(`/api/get-interview/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
      });
      // purely best-effort
    } catch {
      /* no-op */
    }
  }, [token]);

  const handleInterviewEnd = useCallback(
    async (payload?: { transcript?: string }) => {
      try {
        await fetch(`/api/get-interview/${token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'complete',
            transcript: payload?.transcript ?? '',
          }),
        });
      } catch {
        /* no-op */
      } finally {
        sessionStorage.removeItem('interviewData');
        window.location.href = '/interview/thank-you';
      }
    },
    [token]
  );

  // ---- UI states ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-xl">Loading your interview...</p>
          <p className="text-sm text-blue-200 mt-2">Token: {token}</p>
        </div>
      </div>
    );
  }

  if (error || !interviewData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 to-pink-900 flex items-center justify-center">
        <div className="text-white text-center max-w-md">
          <h1 className="text-2xl font-bold mb-4"> Interview Error</h1>
          <p className="text-lg mb-4">{error || 'Interview not found'}</p>
          <p className="text-sm text-red-200">Token: {token}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-purple-900 text-white p-4 border-b border-gray-700">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold"> AI Interview</h1>
            <p className="text-sm text-blue-200">
              {interviewData.candidateName} • {interviewData.position} @ {interviewData.company}
            </p>
            <p className="text-xs text-blue-300 mt-1">
              {creatingKB ? 'Creating knowledge base…' : interviewData.knowledgeBaseId ? `KB: ${interviewData.knowledgeBaseId}` : 'KB not set'}
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm text-green-400">● Live</div>
            <div className="text-xs text-gray-300">Token: {token.slice(0, 8)}...</div>
          </div>
        </div>
      </div>

      {/* Avatar */}
      <div className="h-[calc(100vh-80px)]">
        <InteractiveAvatarWrapper
          interviewData={interviewData}
          onInterviewStart={handleInterviewStart}
          onInterviewEnd={handleInterviewEnd}
        />
      </div>
    </div>
  );
}

// --- utils ---
async function safeJson(res: Response): Promise<any | null> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}