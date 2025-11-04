// ConversationViewer.tsx
import React, { useEffect, useState } from 'react';

interface ConversationViewerProps {
  candidateId: number;
}

export const ConversationViewer: React.FC<ConversationViewerProps> = ({ candidateId }) => {
  const [conversation, setConversation] = useState<string>('');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversation();
  }, [candidateId]);

  const fetchConversation = async () => {
    try {
      const response = await fetch(`/api/interview/conversation/${candidateId}`);
      const data = await response.json();
      
      if (data.success) {
        setConversation(data.conversation.formatted_text);
        setStats(data.conversation.statistics);
      }
    } catch (error) {
      console.error('Error fetching conversation:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportConversation = async (format: string) => {
    window.open(`/api/interview/export-conversation/${candidateId}?format=${format}`, '_blank');
  };

  if (loading) return <div>Loading conversation...</div>;

  return (
    <div className="conversation-viewer">
      <div className="stats-bar p-4 bg-gray-100 flex justify-between">
        <span>Questions: {stats?.total_questions || 0}</span>
        <span>Answered: {stats?.answered_questions || 0}</span>
        <span>Completion: {stats?.completion_rate || '0%'}</span>
        <span>Avg Response: {stats?.average_response_time || 'N/A'}</span>
      </div>
      
      <div className="conversation-text p-4 bg-white border rounded">
        <pre className="whitespace-pre-wrap font-mono text-sm">{conversation || 'No conversation recorded yet.'}</pre>
      </div>
      
      <div className="export-buttons mt-4 flex gap-2">
        <button onClick={() => exportConversation('text')}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Export as Text
        </button>
        <button
        onClick={() => exportConversation('json')}
        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Export as JSON
        </button>
      </div>
    </div>
  );
};