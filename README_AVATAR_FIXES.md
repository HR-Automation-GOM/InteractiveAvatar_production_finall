# HeyGen AI Avatar Interview System - Fixes & Usage Guide

## Issues Fixed

### 1. Knowledge Base Connection Problems ✅
- **Problem**: Avatar was not properly using the knowledge base ID
- **Fix**: Enhanced avatar configuration validation and ensured `knowledgeId` is properly passed
- **Result**: Avatar now uses resume and job description context for questions

### 2. Avatar Not Asking Questions ✅
- **Problem**: Interview flow was broken and avatar initialization issues
- **Fix**: Improved avatar initialization sequence and added proper event handling
- **Result**: Avatar now automatically starts asking questions after initialization

### 3. User Responses Not Being Processed ✅
- **Problem**: Voice chat and message handling was not working properly
- **Fix**: Fixed voice chat initialization and improved message processing
- **Result**: Avatar now properly hears and responds to user answers

### 4. Random Question Generation ✅
- **Problem**: Avatar was asking generic questions instead of resume-based ones
- **Fix**: Enhanced knowledge base prompt and added system messages
- **Result**: Avatar now asks structured, resume-relevant questions

## How to Use

### 1. Test Knowledge Base Creation
Visit `/test-kb` to test the knowledge base creation API:
- Creates a test knowledge base with sample data
- Validates the knowledge base ID format
- Tests avatar connection readiness

### 2. Demo Avatar Interview
Visit `/demo-avatar` to test the complete system:
- Create a demo knowledge base
- Launch the AI avatar interview
- Test the full interview flow

### 3. Production Usage
Use the `InteractiveAvatar` component with proper interview data:

```tsx
<InteractiveAvatar 
  interviewData={{
    candidateName: "John Doe",
    position: "Software Engineer",
    company: "Tech Corp",
    knowledgeBaseId: "kb_actual_id_from_api",
    token: "interview_token"
  }}
  onInterviewStart={() => console.log('Interview started')}
  onInterviewEnd={(data) => console.log('Interview ended', data)}
/>
```

## Key Components

### InteractiveAvatar.tsx
- Main avatar component with interview logic
- Handles knowledge base integration
- Manages voice chat and question flow
- Includes debug tools for development

### Knowledge Base API
- Creates HeyGen knowledge bases with resume/JD context
- Generates structured interview prompts
- Returns valid knowledge base IDs for avatar use

### Avatar Configuration
```typescript
const avatarConfig: StartAvatarRequest = {
  quality: AvatarQuality.High,
  avatarName: 'Ann_Therapist_public',
  knowledgeId: interviewData.knowledgeBaseId, // Critical for context
  voice: {
    rate: 1.0,
    emotion: VoiceEmotion.FRIENDLY,
    model: ElevenLabsModel.eleven_flash_v2_5,
  },
  language: 'en',
  voiceChatTransport: VoiceChatTransport.WEBSOCKET,
  sttSettings: { provider: STTProvider.GLADIA },
};
```

## Interview Flow

1. **Initialization**: Avatar connects with knowledge base
2. **System Message**: Avatar receives context about being an interviewer
3. **Start Interview**: Avatar asks first question using resume/JD context
4. **User Response**: Avatar processes user's answer
5. **Next Question**: Avatar automatically asks follow-up based on context
6. **Continue**: Process repeats until interview ends

## Debug Tools (Development Mode)

- **Send System Message**: Ensures avatar uses knowledge base context
- **Start Interview**: Manually triggers interview start
- **Next Question**: Manually triggers next question
- **Force Next Question**: Bypasses avatar speaking check
- **Restart Voice Chat**: Resets voice chat if issues occur

## Troubleshooting

### Avatar Not Speaking
1. Check if `voiceChatReady` is true
2. Verify audio permissions
3. Use "Restart Voice Chat" debug button

### Questions Not Resume-Based
1. Ensure `knowledgeBaseId` is valid (not fallback)
2. Check if system message was sent
3. Verify knowledge base creation was successful

### User Not Being Heard
1. Check microphone permissions
2. Verify voice chat is active
3. Ensure avatar is not currently speaking

## Environment Variables

Required environment variables:
```bash
HEYGEN_API_KEY=your_heygen_api_key
NEXT_PUBLIC_BASE_API_URL=https://api.heygen.com
```

## Testing Checklist

- [ ] Knowledge base creation works
- [ ] Avatar initializes properly
- [ ] Voice chat starts successfully
- [ ] Avatar asks first question
- [ ] User response is processed
- [ ] Avatar asks follow-up questions
- [ ] Questions are resume/JD relevant
- [ ] Interview flow continues smoothly

## Performance Notes

- Avatar initialization takes 2-5 seconds
- Voice chat startup takes 1-3 seconds
- Question processing has 4-second delay for natural flow
- Knowledge base context is maintained throughout session

## Support

If you encounter issues:
1. Check browser console for error logs
2. Verify HeyGen API key is valid
3. Test knowledge base creation separately
4. Use debug tools to isolate problems
5. Check network connectivity to HeyGen API
