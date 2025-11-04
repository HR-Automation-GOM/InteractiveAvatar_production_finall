const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const avatarAPI = {
  healthCheck: async () => {
    const response = await fetch(`${API_BASE_URL}/api/health`);
    return response.json();
  },

  sendMessage: async (message) => {
    const response = await fetch(`${API_BASE_URL}/api/avatar/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message }),
    });
    return response.json();
  },

  getCandidates: async () => {
    const response = await fetch(`${API_BASE_URL}/api/candidates`);
    return response.json();
  }
};