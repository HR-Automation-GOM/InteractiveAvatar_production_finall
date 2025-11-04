# Avatar Interview System - Troubleshooting Guide

## 🚨 Critical Issue: Avatar Asking Generic Questions

If your avatar is asking questions like:
- "What do you want to know?"
- "What are you curious about?"
- "How do avatars work?"
- "What specific aspect are you interested in?"

**This means the knowledge base is not properly connected or the avatar is not using it.**

## 🔧 Quick Fixes

### 1. Test Knowledge Base Creation
```bash
# Run the test script
node scripts/test-knowledge-base.js

# Or visit the test page
http://localhost:3000/test-kb
```

### 2. Use Debug Buttons (Development Mode)
- **Send System Message**: Forces avatar to use knowledge base context
- **Test Knowledge Base**: Tests if avatar can access resume/JD data
- **Force Next Question**: Bypasses avatar speaking check

### 3. Check Environment Variables
```bash
# Required
HEYGEN_API_KEY=your_actual_api_key
NEXT_PUBLIC_BASE_API_URL=https://api.heygen.com

# Optional
BACKEND_URL=http://localhost:5000
```

## 🔍 Step-by-Step Diagnosis

### Step 1: Verify Knowledge Base Creation
1. Visit `/test-kb`
2. Click "Create Test Knowledge Base"
3. Check if you get a valid ID (not starting with `kb_fallback_`)
4. Verify the prompt contains critical rules

### Step 2: Check Avatar Initialization
1. Open browser console
2. Look for these log messages:
   - `[Interview] Starting interview with data:`
   - `[Interview] Strong system message sent to ensure knowledge base usage`
   - `[Interview] INIT_INTERVIEW message sent successfully`

### Step 3: Monitor Avatar Behavior
1. Watch for generic questions
2. Check if avatar responds to user input
3. Verify question progression

## 🚫 Common Problems & Solutions

### Problem: Avatar asks generic questions
**Cause**: Knowledge base not connected or avatar not using it
**Solution**: 
1. Use "Send System Message" debug button
2. Check knowledge base ID validity
3. Verify HEYGEN_API_KEY is correct

### Problem: Avatar doesn't hear user
**Cause**: Voice chat not properly initialized
**Solution**:
1. Use "Restart Voice Chat" debug button
2. Check microphone permissions
3. Verify `voiceChatReady` status

### Problem: Avatar doesn't ask follow-up questions
**Cause**: Interview flow broken
**Solution**:
1. Use "Force Next Question" debug button
2. Check if `avatarSpeaking` is false
3. Verify question detection logic

### Problem: Questions not resume-based
**Cause**: Knowledge base context missing
**Solution**:
1. Recreate knowledge base with valid resume/JD
2. Use "Test Knowledge Base" debug button
3. Check prompt generation

## 📋 Debug Checklist

- [ ] Knowledge base created successfully
- [ ] Knowledge base ID is valid (not fallback)
- [ ] Avatar initializes without errors
- [ ] System message sent successfully
- [ ] Voice chat starts properly
- [ ] Avatar asks first question
- [ ] Question is resume-based (not generic)
- [ ] User response is processed
- [ ] Follow-up question is asked
- [ ] Questions reference resume/JD content

## 🧪 Testing Commands

### Manual Testing
```javascript
// In browser console
// Check avatar status
console.log('Avatar Ready:', avatarRef.current);
console.log('Voice Chat Ready:', voiceChatReady);
console.log('Knowledge Base ID:', interviewData?.knowledgeBaseId);

// Force system message
sendMessage('SYSTEM: Test knowledge base connection...');

// Force next question
sendMessage('NEXT_QUESTION');
```

### API Testing
```bash
# Test knowledge base creation
curl -X POST http://localhost:3000/api/create-knowledge-base \
  -H "Content-Type: application/json" \
  -d '{"candidateName":"Test","position":"Engineer","resumeText":"React experience"}'

# Test access token
curl -X POST http://localhost:3000/api/get-access-token
```

## 🔄 Reset Procedures

### Full Reset
1. Clear browser cache and cookies
2. Restart Next.js development server
3. Recreate knowledge base
4. Test with fresh avatar session

### Avatar Reset
1. Use "Restart Voice Chat" debug button
2. Send system message again
3. Force interview restart

### Knowledge Base Reset
1. Delete existing knowledge base
2. Create new one with updated resume/JD
3. Verify prompt contains critical rules

## 📞 Support Information

### Log Locations
- **Browser Console**: Client-side errors and debug info
- **Terminal**: Server-side errors and API logs
- **Network Tab**: API request/response details

### Key Log Messages
```
[Interview] Starting interview with data: { knowledgeBaseId: "...", ... }
[Interview] Strong system message sent to ensure knowledge base usage
[Interview] INIT_INTERVIEW message sent successfully
[Interview] Processing avatar message: [question text]
[Interview] User answered: [answer text]
```

### Error Patterns
- `Missing knowledgeBaseId`: Interview data not loaded
- `Failed to start avatar`: HeyGen API issues
- `Voice chat failed`: Audio permission problems
- `Generic question detected`: Knowledge base not working

## 🎯 Success Indicators

✅ Avatar asks specific resume-based questions
✅ Questions reference candidate's skills and experience
✅ Interview flows naturally from one topic to next
✅ Avatar responds appropriately to user answers
✅ No generic or avatar-related questions
✅ Knowledge base ID is valid and connected

## 🚀 Performance Tips

- Knowledge base creation: 2-5 seconds
- Avatar initialization: 3-8 seconds
- Voice chat startup: 1-3 seconds
- Question processing: 4-second natural delay
- Total startup time: 6-16 seconds

## 🔐 Security Notes

- Never expose HEYGEN_API_KEY in client code
- Validate all interview data inputs
- Sanitize resume and job description content
- Use HTTPS in production
- Implement rate limiting for API endpoints
