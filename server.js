// server.js or your backend API file
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory storage (replace with database in production)
let interviews = [];

// GET /api/avatar/interview/:token
app.get('/api/avatar/interview/:token', (req, res) => {
  try {
    const { token } = req.params;
    console.log('Fetching interview for token:', token);

    // Find interview by token
    const interview = interviews.find(i => i.token === token);
    
    if (!interview) {
      console.log('Interview not found for token:', token);
      return res.status(404).json({ error: 'Interview not found' });
    }

    // Check if interview is expired
    if (new Date(interview.expiresAt) < new Date()) {
      return res.status(410).json({ error: 'Interview link has expired' });
    }

    // Return interview data
    res.json({
      id: interview.id,
      token: interview.token,
      candidateName: interview.candidateName,
      candidateEmail: interview.candidateEmail,
      position: interview.position,
      company: interview.company,
      status: interview.status || 'active',
      knowledgeBaseId: interview.knowledgeBaseId,
      createdAt: interview.createdAt,
      expiresAt: interview.expiresAt
    });

  } catch (error) {
    console.error('Error fetching interview:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/avatar/interview/:token
app.post('/api/avatar/interview/:token', (req, res) => {
  try {
    const { token } = req.params;
    const { action } = req.body;

    const interview = interviews.find(i => i.token === token);
    
    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    if (action === 'start') {
      interview.status = 'in_progress';
      interview.startedAt = new Date().toISOString();
      res.json({ success: true, status: 'in_progress' });
    } else if (action === 'complete') {
      interview.status = 'completed';
      interview.completedAt = new Date().toISOString();
      interview.transcript = req.body.transcript || [];
      res.json({ success: true, status: 'completed' });
    } else {
      res.status(400).json({ error: 'Invalid action' });
    }

  } catch (error) {
    console.error('Error updating interview:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/save-interview
app.post('/api/save-interview', (req, res) => {
  try {
    const {
      knowledgeBaseId,
      candidateName,
      candidateEmail,
      companyName,
      position,
      questions
    } = req.body;

    // Generate unique token
    const token = crypto.randomBytes(32).toString('base64url');
    
    // Create interview object
    const interview = {
      id: `interview_${Date.now()}`,
      token,
      knowledgeBaseId,
      candidateName,
      candidateEmail,
      company: companyName,
      position,
      questions: questions || [],
      status: 'active',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
    };

    // Save to storage
    interviews.push(interview);

    console.log('Interview saved:', interview);

    res.json({
      token,
      accessToken: 'dummy-access-token', // Replace with actual HeyGen token
      expiresAt: interview.expiresAt
    });

  } catch (error) {
    console.error('Error saving interview:', error);
    res.status(500).json({ error: 'Failed to save interview' });
  }
});

// POST /api/create-knowledge-base
app.post('/api/create-knowledge-base', async (req, res) => {
  try {
    const { candidateName, candidateEmail, companyName, position, jobDescription } = req.body;

    // Here you would call HeyGen API to create knowledge base
    // For now, return a dummy ID
    const knowledgeBaseId = `kb_${Date.now()}`;
    
    console.log('Creating knowledge base:', {
      candidateName,
      position,
      companyName,
      knowledgeBaseId
    });

    res.json({ knowledgeBaseId });

  } catch (error) {
    console.error('Error creating knowledge base:', error);
    res.status(500).json({ error: 'Failed to create knowledge base' });
  }
});

// POST /api/send-interview-email
app.post('/api/send-interview-email', async (req, res) => {
  try {
    const {
      candidateEmail,
      candidateName,
      interviewLink,
      position,
      companyName,
      expiresAt
    } = req.body;

    // Here you would send actual email
    console.log('Sending interview email to:', candidateEmail);
    console.log('Interview link:', interviewLink);

    // For now, just return success
    res.json({ success: true, message: 'Email sent successfully' });

  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

// GET /api/interviews (for debugging)
app.get('/api/interviews', (req, res) => {
  res.json(interviews);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Interview API available at http://localhost:${PORT}/api/avatar/interview/:token`);
});