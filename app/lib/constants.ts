// app/lib/constants.ts - Updated with your project's avatars
export const AVATARS = [
  {
    avatar_id: 'Ann_Therapist_public',
    name: 'Ann Therapist',
    description: 'Professional therapist avatar for counseling interviews'
  },
  {
    avatar_id: 'Shawn_Therapist_public',
    name: 'Shawn Therapist',
    description: 'Professional male therapist avatar'
  },
  {
    avatar_id: 'Bryan_FitnessCoach_public',
    name: 'Bryan Fitness Coach',
    description: 'Fitness coach avatar for health and wellness interviews'
  },
  {
    avatar_id: 'Dexter_Doctor_Standing2_public',
    name: 'Dexter Doctor Standing',
    description: 'Medical professional avatar in standing position'
  },
  {
    avatar_id: 'Elenora_IT_Sitting_public',
    name: 'Elenora Tech Expert',
    description: 'IT professional avatar in sitting position'
  },
];

// Your STT Language List
export const STT_LANGUAGE_LIST = [
  { label: 'Bulgarian', value: 'bg', key: 'bg' },
  { label: 'Chinese', value: 'zh', key: 'zh' },
  { label: 'Czech', value: 'cs', key: 'cs' },
  { label: 'Danish', value: 'da', key: 'da' },
  { label: 'Dutch', value: 'nl', key: 'nl' },
  { label: 'English', value: 'en', key: 'en' },
  { label: 'Finnish', value: 'fi', key: 'fi' },
  { label: 'French', value: 'fr', key: 'fr' },
  { label: 'German', value: 'de', key: 'de' },
  { label: 'Greek', value: 'el', key: 'el' },
  { label: 'Hindi', value: 'hi', key: 'hi' },
  { label: 'Hungarian', value: 'hu', key: 'hu' },
  { label: 'Indonesian', value: 'id', key: 'id' },
  { label: 'Italian', value: 'it', key: 'it' },
  { label: 'Japanese', value: 'ja', key: 'ja' },
  { label: 'Korean', value: 'ko', key: 'ko' },
  { label: 'Malay', value: 'ms', key: 'ms' },
  { label: 'Norwegian', value: 'no', key: 'no' },
  { label: 'Polish', value: 'pl', key: 'pl' },
  { label: 'Portuguese', value: 'pt', key: 'pt' },
  { label: 'Romanian', value: 'ro', key: 'ro' },
  { label: 'Russian', value: 'ru', key: 'ru' },
  { label: 'Slovak', value: 'sk', key: 'sk' },
  { label: 'Spanish', value: 'es', key: 'es' },
  { label: 'Swedish', value: 'sv', key: 'sv' },
  { label: 'Turkish', value: 'tr', key: 'tr' },
  { label: 'Ukrainian', value: 'uk', key: 'uk' },
  { label: 'Vietnamese', value: 'vi', key: 'vi' },
];

// Backup list of your working avatar IDs
export const WORKING_AVATAR_IDS = [
  'Ann_Therapist_public',
  'Shawn_Therapist_public',
  'Bryan_FitnessCoach_public',
  'Dexter_Doctor_Standing2_public',
  'Elenora_IT_Sitting_public'
];

// Default avatar to use (most reliable from your list)
export const DEFAULT_AVATAR_ID = 'Ann_Therapist_public';

// Avatar quality options
export const AVATAR_QUALITY_OPTIONS = [
  { value: 'low', label: 'Low (Faster)' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High (Better Quality)' }
];

// Voice emotion options
export const VOICE_EMOTIONS = [
  { value: 'EXCITED', label: 'Excited' },
  { value: 'FRIENDLY', label: 'Friendly' },
  { value: 'SERIOUS', label: 'Serious' },
  { value: 'SOOTHING', label: 'Soothing' }
];

// Language options (simplified from your STT list)
export const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'hi', label: 'Hindi' },
  { value: 'ru', label: 'Russian' }
];

// Interview configuration
export const INTERVIEW_CONFIG = {
  greetingDelay: 3000, // 3 seconds
  maxRetries: 3,
  cameraRequired: true,
  voiceChatEnabled: true,
  transcriptEnabled: true
};

// API endpoints
export const API_ENDPOINTS = {
  getAccessToken: '/api/get-access-token',
  createKnowledgeBase: '/api/create-knowledge-base',
  saveInterview: '/api/save-interview',
  sendInterviewEmail: '/api/send-interview-email'
};

// Error messages
export const ERROR_MESSAGES = {
  cameraNotAllowed: 'Camera access denied. Please allow camera permissions and refresh the page.',
  cameraNotFound: 'No camera found on this device.',
  avatarInitFailed: 'Failed to initialize avatar. Please check your connection.',
  tokenFetchFailed: 'Failed to get access token. Please try again.',
  connectionLost: 'Connection lost. Please refresh the page.',
  knowledgeBaseFailed: 'Knowledge base setup failed. Interview will continue without it.',
  voiceChatFailed: 'Voice chat failed to start. You can still use text chat.'
};

// Success messages
export const SUCCESS_MESSAGES = {
  avatarConnected: 'Avatar connected successfully!',
  interviewStarted: 'Interview started successfully!',
  webcamStarted: 'Camera access granted.',
  tokenObtained: 'Authentication successful.'
};

// Avatar role mapping for interview context
export const AVATAR_ROLES = {
  'Ann_Therapist_public': {
    role: 'therapist',
    specialization: 'Mental Health & Counseling',
    greeting: 'Hello! I\'m here to conduct your counseling interview today.'
  },
  'Shawn_Therapist_public': {
    role: 'therapist', 
    specialization: 'Therapy & Psychology',
    greeting: 'Welcome! I\'m excited to discuss your background in therapy.'
  },
  'Bryan_FitnessCoach_public': {
    role: 'fitness_coach',
    specialization: 'Health & Fitness Coaching',
    greeting: 'Hi there! Ready to talk about your fitness and wellness experience?'
  },
  'Dexter_Doctor_Standing2_public': {
    role: 'doctor',
    specialization: 'Medical Professional',
    greeting: 'Good day! I\'ll be conducting your medical professional interview.'
  },
  'Elenora_IT_Sitting_public': {
    role: 'tech_expert',
    specialization: 'Information Technology',
    greeting: 'Hello! Let\'s dive into your technical background and experience.'
  }
};

// Interview question templates based on avatar roles
export const ROLE_BASED_QUESTIONS = {
  therapist: [
    'Tell me about your experience in counseling and therapy.',
    'How do you handle difficult client situations?',
    'What therapeutic approaches do you specialize in?',
    'Describe a challenging case and how you handled it.',
    'How do you maintain professional boundaries with clients?'
  ],
  fitness_coach: [
    'What\'s your experience in fitness coaching and training?',
    'How do you motivate clients who are struggling with their fitness goals?',
    'Tell me about your certification and training background.',
    'How do you design personalized workout programs?',
    'What\'s your approach to nutrition counseling?'
  ],
  doctor: [
    'Tell me about your medical background and specializations.',
    'How do you handle high-pressure medical situations?',
    'Describe your experience with patient care.',
    'What medical technologies are you familiar with?',
    'How do you stay updated with medical advancements?'
  ],
  tech_expert: [
    'Tell me about your technical background and expertise.',
    'What programming languages and technologies do you work with?',
    'How do you approach problem-solving in technical projects?',
    'Describe a challenging technical project you\'ve worked on.',
    'How do you stay updated with the latest technology trends?'
  ]
};