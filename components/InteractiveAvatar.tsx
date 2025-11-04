import {
  AvatarQuality,
  StreamingEvents,
  VoiceChatTransport,
  VoiceEmotion,
  StartAvatarRequest,
  STTProvider,
  ElevenLabsModel,
} from '@heygen/streaming-avatar';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useMemoizedFn, useUnmount } from 'ahooks';
import {
  Camera, Mic, MicOff, Video, VideoOff, PhoneOff, MessageSquare,
  Users, Share2, MoreVertical, Clock, Wifi, WifiOff,
  Battery, BatteryLow, Maximize2, Minimize2, Shield, AlertTriangle,
  Volume2, VolumeX
} from 'lucide-react';

import { Button } from './Button';
import { AvatarConfig } from './AvatarConfig';
import { useStreamingAvatarSession } from './logic/useStreamingAvatarSession';
import { AvatarControls } from './AvatarSession/AvatarControls';
import { useVoiceChat } from './logic/useVoiceChat';
import { StreamingAvatarProvider, StreamingAvatarSessionState } from './logic';
import { LoadingIcon } from './Icons';
import { Input } from './Input';
import { Transcript } from './Transcript';
import IntegrityMonitor from './IntegrityMonitor';

import { AVATARS } from '@/app/lib/constants';

// Speech Recognition Interface
interface SpeechRecognitionResult {
  isFinal: boolean;
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResult[][];
  resultIndex: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (event: Event) => void;
  onend: (event: Event) => void;
  onerror: (event: any) => void;
  onresult: (event: SpeechRecognitionEvent) => void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

const DEFAULT_CONFIG: StartAvatarRequest = {
  quality: AvatarQuality.High,
  avatarName: AVATARS[0]?.avatar_id || 'Kristin_public_3_20240108',
  knowledgeId: undefined,
  voice: {
    rate: 1.1,
    emotion: VoiceEmotion.FRIENDLY,
    model: ElevenLabsModel.eleven_flash_v2_5,
  },
  language: 'en',
  voiceChatTransport: VoiceChatTransport.WEBSOCKET,
  sttSettings: {
    provider: STTProvider.DEEPGRAM,
    language: 'en',
    model: 'nova-2',
    smart_format: true,
    punctuate: true,
    profanity_filter: false,
    endpointing: 500,
    interim_results: true,
    diarize: true,
    numerals: true,
  },
};

export interface Message {
  id?: number;
  text: string;
  isUser: boolean;
  timestamp?: Date;
  type?: string;
  level?: string;
}

// Real-time Speech Recognition Hook
const useSpeechRecognition = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const finalTranscriptRef = useRef('');
  
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
      recognitionRef.current = new SpeechRecognition();
      const recognition = recognitionRef.current;
      
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;
      
      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognition.onerror = (event) => {
        setError(event.error);
        setIsListening(false);
      };
      
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscriptValue = '';
        let finalTranscriptValue = finalTranscriptRef.current;
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcriptPart = result[0].transcript;
          
          if ((result as any).isFinal) {
            finalTranscriptValue += transcriptPart + ' ';
          } else {
            interimTranscriptValue += transcriptPart;
          }
        }
        
        finalTranscriptRef.current = finalTranscriptValue;
        setTranscript(finalTranscriptValue);
        setInterimTranscript(interimTranscriptValue);
      };
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);
  
  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      setTranscript('');
      setInterimTranscript('');
      finalTranscriptRef.current = '';
      setError(null);
      recognitionRef.current.start();
    }
  }, [isListening]);
  
  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  }, [isListening]);
  
  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    finalTranscriptRef.current = '';
  }, []);
  
  return {
    transcript,
    interimTranscript,
    isListening,
    error,
    isSupported,
    startListening,
    stopListening,
    resetTranscript
  };
};

function InteractiveAvatar() {
  const { initAvatar, startAvatar, stopAvatar, sessionState, stream, sendMessage } =
    useStreamingAvatarSession();
  const { startVoiceChat, stopVoiceChat, isMuted, toggleMute } = useVoiceChat();

  const [config, setConfig] = useState<StartAvatarRequest>(DEFAULT_CONFIG);
  const [userStream, setUserStream] = useState<MediaStream | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [interviewData, setInterviewData] = useState<any>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [userInteracted, setUserInteracted] = useState(false);

  // Professional Interface States
  const [isProfessionalMode, setIsProfessionalMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [showChat, setShowChat] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [networkQuality] = useState('good');
  const [batteryLevel] = useState(100);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isAvatarAudioEnabled, setIsAvatarAudioEnabled] = useState(false);

  // Voice-to-Text States
  const [showVoiceTranscript, setShowVoiceTranscript] = useState(true);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [voiceTranscriptHistory, setVoiceTranscriptHistory] = useState<Array<{
    timestamp: Date;
    text: string;
    speaker: 'user' | 'avatar';
  }>>([]);

  // Speech Recognition Hook
  const {
    transcript,
    interimTranscript,
    isListening: isSpeechListening,
    error: speechError,
    isSupported: isSpeechSupported,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition();

  // Enhanced Session States
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessionInitialized, setSessionInitialized] = useState(false);
  const [knowledgeBaseReady, setKnowledgeBaseReady] = useState(false);
  const [avatarConnected, setAvatarConnected] = useState(false);
  const [voiceChatReady, setVoiceChatReady] = useState(false);
  const [autoStartAttempted, setAutoStartAttempted] = useState(false);
  const [forceAutoStart, setForceAutoStart] = useState(false);
  
  // Knowledge Base States
  const [knowledgeBaseId, setKnowledgeBaseId] = useState<string | null>(null);
  const [kbSetupComplete, setKbSetupComplete] = useState(false);
  const [configReady, setConfigReady] = useState(false);
  const [kbSetupError, setKbSetupError] = useState<string | null>(null);
  const [kbSetupAttempts, setKbSetupAttempts] = useState(0);
  const [kbCreationInProgress, setKbCreationInProgress] = useState(false);
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [sessionReady, setSessionReady] = useState(false);

  // Enhanced tracking states
  const [trackingEnabled, setTrackingEnabled] = useState(false);
  const [interviewProgress, setInterviewProgress] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState(0);
  const [interviewCompleted, setInterviewCompleted] = useState(false);
  const [linkClickTracked, setLinkClickTracked] = useState(false);
  const [lastActivityTime, setLastActivityTime] = useState<Date | null>(null);
  const [connectionQuality, setConnectionQuality] = useState('good');
  const [recordingChunks, setRecordingChunks] = useState<Blob[]>([]);
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [interviewStatus, setInterviewStatus] = useState<string>('not_started');
  const [trackingDetails, setTrackingDetails] = useState<any>(null);
  
  // Auto-completion tracking states
  const [autoCompletionTimer, setAutoCompletionTimer] = useState<NodeJS.Timeout | null>(null);
  const [silenceTimer, setSilenceTimer] = useState<NodeJS.Timeout | null>(null);
  const [maxDurationTimer, setMaxDurationTimer] = useState<NodeJS.Timeout | null>(null);
  const [lastInteractionTime, setLastInteractionTime] = useState<Date>(new Date());
  const [completionAttempts, setCompletionAttempts] = useState(0);
  const [completionInProgress, setCompletionInProgress] = useState(false);
  const userSpeechTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Add missing minResponseTimerRef
  const minResponseTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Add missing silenceDetectionRef
  const silenceDetectionRef = useRef<NodeJS.Timeout | null>(null);

  // Minimum response time in milliseconds before accepting candidate answer
  const MIN_RESPONSE_TIME_MS = 2000;

  // Speech timeout in milliseconds for user voice input
  const SPEECH_TIMEOUT_MS = 5000; // 5 seconds

  // Silence threshold in milliseconds for user voice input
  const SILENCE_THRESHOLD_MS = 2000; // 2 seconds
  
  // Integrity monitoring states
  const [integritySettings, setIntegritySettings] = useState({
    enabled: true,
    checkInterval: 1000,
    minConfidence: 0.5,
    maxPeopleAllowed: 1,
    prohibitedObjects: ['cell phone', 'book', 'laptop'],
    warningThreshold: 3,
    debugMode: process.env.NODE_ENV === 'development',
    skipFrames: 3,
    detectionTimeout: 800,
    maxRetries: 1,
    autoTerminate: true,
    warningCount: 2,
    retryDelay: 1000,
  });
  const [integrityViolations, setIntegrityViolations] = useState<any[]>([]);
  const [isIntegrityActive, setIsIntegrityActive] = useState(false);
  
  const shouldStartRecordingRef = useRef(false);
  const kbSetupTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const activityTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Refs
  const mediaStream = useRef<HTMLVideoElement>(null);
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const combinedStreamRef = useRef<MediaStream | null>(null);
  const avatarVideoRef = useRef<HTMLVideoElement>(null);
  const lastUploadPromiseRef = useRef<Promise<void> | null>(null);
  const avatarRef = useRef<any>(null);

  // Voice interaction tracking
  const [isListening, setIsListening] = useState(false);
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const questionStartTimeRef = useRef<Date | null>(null);
  const userResponseStartRef = useRef<Date | null>(null);
  const [minResponseTimeElapsed, setMinResponseTimeElapsed] = useState(false);

  // Message buffers using refs - CRITICAL for preventing duplicates
  const avatarMessageBufferRef = useRef<string>('');
  const userMessageBufferRef = useRef<string>('');
  
  // Add tracking state refs to prevent duplicate tracking
  const lastTrackedQuestionRef = useRef<string>('');
  const lastTrackedAnswerRef = useRef<string>('');
  const questionTrackedRef = useRef<boolean>(false);
  const answerTrackedRef = useRef<boolean>(false);

  // DEBUG LOGGING FUNCTION
  const addDebugLog = (message: string) => {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}`;
    console.log('🔍 DEBUG:', logMessage);
    setDebugLogs(prev => [...prev.slice(-20), logMessage]);
  };

  // Voice transcript processing with browser speech recognition
  useEffect(() => {
    if (transcript && transcript.trim() !== '') {
      const newEntry = {
        timestamp: new Date(),
        text: transcript.trim(),
        speaker: 'user' as const
      };
      
      setVoiceTranscriptHistory(prev => {
        const lastEntry = prev[prev.length - 1];
        if (lastEntry && lastEntry.speaker === 'user' && 
            new Date().getTime() - lastEntry.timestamp.getTime() < 2000) {
          // Update the last entry if it's recent
          return [...prev.slice(0, -1), { ...lastEntry, text: transcript.trim() }];
        }
        return [...prev, newEntry];
      });

      // Send to backend for tracking
      if (currentSessionId && isProfessionalMode && trackingEnabled) {
        trackQAEnhanced('answer', transcript.trim(), {
          source: 'browser_speech_recognition',
          is_complete: true
        });
      }
    }
  }, [transcript, currentSessionId, isProfessionalMode, trackingEnabled]);

  const handleVoiceToggle = () => {
    if (isSpeechListening) {
      stopListening();
      setIsVoiceRecording(false);
    } else {
      startListening();
      setIsVoiceRecording(true);
    }
  };

  const clearVoiceTranscript = () => {
    resetTranscript();
    setVoiceTranscriptHistory([]);
  };

  // Track link click when interview starts
  const trackLinkClick = async () => {
    if (!interviewData?.token || linkClickTracked) return;
    
    try {
      const response = await fetch(`/api/interview/track-link-click/${interviewData.token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_agent: navigator.userAgent,
          timestamp: new Date().toISOString()
        })
      });
      
      if (response.ok) {
        setLinkClickTracked(true);
        addDebugLog('Link click tracked successfully');
      }
    } catch (error) {
      addDebugLog(`Failed to track link click: ${error}`);
    }
  };

  // Update interview progress
  const updateInterviewProgress = async () => {
    if (!currentSessionId || !trackingEnabled) return;
    
    const progress = totalQuestions > 0 
      ? Math.min((answeredQuestions / totalQuestions) * 100, 100)
      : interviewProgress;
    
    try {
      const response = await fetch('/api/interview/session/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: currentSessionId,
          progress: progress,
          status: interviewCompleted ? 'completed' : 
                  avatarConnected ? 'in_progress' : 'paused'
        })
      });
      
      if (response.ok) {
        setInterviewProgress(progress);
        setLastActivityTime(new Date());
        addDebugLog(`Progress updated: ${progress.toFixed(1)}%`);
      }
    } catch (error) {
      addDebugLog(`Failed to update progress: ${error}`);
    }
  };

  // Enhanced Q&A tracking - FIXED VERSION
  const trackQAEnhanced = async (type: 'question' | 'answer' | 'system', content: string, metadata?: any) => {
    if (!currentSessionId || !trackingEnabled) return;
    
    // Prevent duplicate tracking
    if (type === 'question') {
      // Check if this question was already tracked
      if (lastTrackedQuestionRef.current === content || questionTrackedRef.current) {
        addDebugLog(`DUPLICATE PREVENTION: Question already tracked: "${content.substring(0, 50)}..."`);
        return;
      }
      lastTrackedQuestionRef.current = content;
      questionTrackedRef.current = true;
      
      // Reset answer tracking state for new question
      answerTrackedRef.current = false;
      lastTrackedAnswerRef.current = '';
    }
    
    if (type === 'answer') {
      // Check if this answer was already tracked
      if (lastTrackedAnswerRef.current === content || answerTrackedRef.current) {
        addDebugLog(`DUPLICATE PREVENTION: Answer already tracked: "${content.substring(0, 50)}..."`);
        return;
      }
      lastTrackedAnswerRef.current = content;
      answerTrackedRef.current = true;
      
      // Reset question tracking state after answer
      questionTrackedRef.current = false;
      lastTrackedQuestionRef.current = '';
    }
    
    // Update last interaction time
    setLastInteractionTime(new Date());
    
    try {
      const response = await fetch('/api/interview/qa/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: currentSessionId,
          interview_token: interviewData?.token,
          type,
          content,
          timestamp: new Date().toISOString(),
          metadata: {
            ...metadata,
            voice_to_text: type === 'answer',
            avatar_speaking: type === 'question',
            is_final: true, // Mark as final to prevent fragment tracking
            tracking_id: `${type}_${Date.now()}` // Unique ID for deduplication
          }
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        addDebugLog(`✅ Q&A tracked: ${type} (${data.answered_questions}/${data.total_questions})`);

        if (data.stats) {
          setTotalQuestions(data.stats.total_questions);
          setAnsweredQuestions(data.stats.answered_questions);
          setInterviewProgress(data.stats.progress_percentage || 0);
          
          // Check if interview should auto-complete
          checkAutoCompletion(data.stats);
        }
      } else {
        const error = await response.text();
        addDebugLog(`⚠️ Q&A tracking failed: ${error}`);
      }
    } catch (error) {
      addDebugLog(`⚠️ Enhanced Q&A tracking error: ${error}`);
    }
  };

  // Check if interview should auto-complete
  const checkAutoCompletion = (stats: any) => {
    const shouldAutoComplete = 
      stats.answered_questions >= stats.total_questions && 
      stats.answered_questions >= 5 && 
      stats.progress_percentage >= 100;
    
    if (shouldAutoComplete && !interviewCompleted && !completionInProgress) {
      addDebugLog('AUTO-COMPLETE: Conditions met, triggering automatic completion');
      handleInterviewComplete();
    }
  };

  // Handle interview completion
  const handleInterviewComplete = async () => {
    if (interviewCompleted || completionInProgress) {
      addDebugLog('Interview already completed or in progress');
      return;
    }
    
    setCompletionInProgress(true);
    
    let token = interviewData?.token;
    if (!token) {
      const urlParts = window.location.pathname.split('/');
      token = urlParts[urlParts.length - 1];
    }
    
    if (!token) {
      addDebugLog('ERROR: No interview token found!');
      addSystemMessage('⚠️ Error: No interview token found', 'error');
      setCompletionInProgress(false);
      return;
    }
    
    addDebugLog(`Completing interview with token: ${token}`);
    setInterviewCompleted(true);
    addSystemMessage('🎉 Completing interview...', 'info');
    
    try {
      if (currentSessionId) {
        await fetch('/api/interview/session/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: currentSessionId,
            progress: 100,
            status: 'completed'
          })
        });
      }
      
      if (isRecording) {
        addDebugLog('Stopping recording...');
        await stopAndUploadRecording();
      }
      
      let completionSuccess = false;
      let retries = 3;
      
      while (!completionSuccess && retries > 0) {
        try {
          const completeResponse = await fetch(`/api/interview/complete/${token}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              session_id: currentSessionId,
              completed_at: new Date().toISOString(),
              total_questions: totalQuestions || answeredQuestions || 10,
              answered_questions: answeredQuestions || 10,
              progress: 100,
              duration: elapsedTime,
              auto_completed: true,
              completion_trigger: 'auto'
            })
          });
          
          const result = await completeResponse.json();
          
          if (completeResponse.ok && result.success) {
            completionSuccess = true;
            addDebugLog(`Interview completed successfully: ${JSON.stringify(result)}`);
            
            localStorage.setItem(`interview_completed_${token}`, JSON.stringify({
              completed_at: new Date().toISOString(),
              session_id: currentSessionId,
              success: true
            }));
          } else {
            throw new Error(result.error || 'Completion failed');
          }
        } catch (error) {
          retries--;
          addDebugLog(`Completion attempt failed, retries left: ${retries}`);
          if (retries > 0) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }
      
      if (!completionSuccess) {
        addDebugLog('Standard completion failed, using force complete...');
        const forceResponse = await fetch(`/api/interview/force-complete/${token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            session_id: currentSessionId,
            force_reason: 'auto_completion_failed'
          })
        });
        
        if (!forceResponse.ok) {
          throw new Error('Force completion also failed');
        }
      }
      
      addSystemMessage('✅ Interview completed successfully!', 'success');
      clearAllTimers();
      
      setTimeout(() => {
        stopAvatar();
      }, 3000);
      
    } catch (error) {
      addDebugLog(`ERROR completing interview: ${error.message}`);
      addSystemMessage('⚠️ There was an issue saving your interview. Please contact support.', 'error');
      
      setTimeout(() => {
        stopAvatar();
      }, 3000);
    } finally {
      setCompletionInProgress(false);
    }
  };

  const ensureInterviewCompletion = async () => {
    if (!interviewData?.token) return;
    
    try {
      const methods = [
        () => fetch(`/api/interview/complete/${interviewData.token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: currentSessionId,
            total_questions: totalQuestions,
            answered_questions: answeredQuestions,
            completion_trigger: 'frontend_ensure'
          })
        }),
        
        () => fetch('/api/interview/realtime-complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: interviewData.token,
            session_id: currentSessionId
          })
        }),
        
        () => fetch(`/api/interview/force-complete/${interviewData.token}`, {
          method: 'POST'
        })
      ];
      
      for (const method of methods) {
        try {
          const response = await method();
          if (response.ok) {
            const data = await response.json();
            if (data.success || data.already_completed) {
              addDebugLog('✅ Interview completion confirmed in database');
              
              const verifyResponse = await fetch(`/api/interview/verify-db-update/${interviewData.token}`);
              if (verifyResponse.ok) {
                const verifyData = await verifyResponse.json();
                if (verifyData.is_completed) {
                  addDebugLog('✅ Database update verified');
                  return true;
                }
              }
            }
          }
        } catch (error) {
          console.error(`Completion method failed:`, error);
        }
      }
      
      return false;
    } catch (error) {
      console.error('Failed to ensure completion:', error);
      return false;
    }
  };

  useEffect(() => {
    if (interviewCompleted && !completionInProgress) {
      ensureInterviewCompletion();
    }
  }, [interviewCompleted]);

  const clearAllTimers = () => {
    if (autoCompletionTimer) {
      clearTimeout(autoCompletionTimer);
      setAutoCompletionTimer(null);
    }
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      setSilenceTimer(null);
    }
    if (maxDurationTimer) {
      clearTimeout(maxDurationTimer);
      setMaxDurationTimer(null);
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (activityTimeoutRef.current) {
      clearTimeout(activityTimeoutRef.current);
      activityTimeoutRef.current = null;
    }
  };

  const setupAutoCompletionTimers = () => {
    clearAllTimers();
    
    const maxDuration = setTimeout(() => {
      if (!interviewCompleted) {
        addDebugLog('AUTO-COMPLETE: Maximum duration reached (45 minutes)');
        handleInterviewComplete();
      }
    }, 45 * 60 * 1000);
    setMaxDurationTimer(maxDuration);
    
    const resetSilenceTimer = () => {
      if (silenceTimer) clearTimeout(silenceTimer);
      const newTimer = setTimeout(() => {
        if (!interviewCompleted) {
          addDebugLog('AUTO-COMPLETE: 10 minutes of inactivity detected');
          handleInterviewComplete();
        }
      }, 10 * 60 * 1000);
      setSilenceTimer(newTimer);
    };
    resetSilenceTimer();
    
    addDebugLog('Auto-completion timers set up');
  };

  useEffect(() => {
    if (avatarConnected && isProfessionalMode && !interviewCompleted) {
      setupAutoCompletionTimers();
    }
    
    return () => {
      clearAllTimers();
    };
  }, [avatarConnected, isProfessionalMode, interviewCompleted]);

  useEffect(() => {
    if (!isProfessionalMode || !interviewData?.token) return;
    
    const handleBeforeUnload = async (e: BeforeUnloadEvent) => {
      if (!interviewCompleted && avatarConnected && currentSessionId) {
        const formData = new FormData();
        formData.append('session_id', currentSessionId);
        formData.append('completed_at', new Date().toISOString());
        formData.append('total_questions', String(totalQuestions || 10));
        formData.append('answered_questions', String(answeredQuestions || 10));
        formData.append('progress', String(100));
        formData.append('duration', String(elapsedTime));
        formData.append('auto_completed', 'true');
        formData.append('completion_trigger', 'page_unload');
        
        navigator.sendBeacon(`/api/interview/complete/${interviewData.token}`, formData);
        
        localStorage.setItem(`interview_pending_${interviewData.token}`, JSON.stringify({
          session_id: currentSessionId,
          completed_at: new Date().toISOString(),
          data: {
            total_questions: totalQuestions,
            answered_questions: answeredQuestions,
            progress: 100,
            duration: elapsedTime
          }
        }));
        
        e.preventDefault();
        e.returnValue = 'Your interview is still in progress. Are you sure you want to leave?';
      }
    };
    
    const handleVisibilityChange = () => {
      if (document.hidden && !interviewCompleted && avatarConnected) {
        addDebugLog('Page visibility changed to hidden - saving interview state');
        
        localStorage.setItem(`interview_state_${interviewData.token}`, JSON.stringify({
          session_id: currentSessionId,
          timestamp: new Date().toISOString(),
          progress: interviewProgress,
          questions: { total: totalQuestions, answered: answeredQuestions },
          duration: elapsedTime
        }));
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isProfessionalMode, interviewData, interviewCompleted, avatarConnected, currentSessionId, totalQuestions, answeredQuestions, elapsedTime, interviewProgress]);

  useEffect(() => {
    if (interviewData?.token) {
      const pendingKey = `interview_pending_${interviewData.token}`;
      const pending = localStorage.getItem(pendingKey);
      
      if (pending) {
        try {
          const pendingData = JSON.parse(pending);
          addDebugLog('Found pending interview completion, processing...');
          
          fetch(`/api/interview/complete/${interviewData.token}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...pendingData.data,
              session_id: pendingData.session_id,
              completed_at: pendingData.completed_at,
              auto_completed: true,
              completion_trigger: 'pending_recovery'
            })
          }).then(() => {
            localStorage.removeItem(pendingKey);
            addDebugLog('Pending interview completion processed');
          });
        } catch (e) {
          console.error('Failed to process pending completion:', e);
        }
      }
    }
  }, [interviewData]);

  const monitorConnectionQuality = () => {
    if (!stream || !avatarRef.current) return;
    
    const videoTracks = stream.getVideoTracks();
    if (videoTracks.length > 0) {
      const settings = videoTracks[0].getSettings();
      const frameRate = settings.frameRate || 0;
      
      if (frameRate > 20) {
        setConnectionQuality('good');
      } else if (frameRate > 10) {
        setConnectionQuality('fair');
      } else {
        setConnectionQuality('poor');
      }
    }
  };

  const handleIntegrityViolation = (violations: any[]) => {
    setIntegrityViolations(prev => [...prev, ...violations]);
    addDebugLog(`Integrity violations detected: ${violations.map(v => v.type).join(', ')}`);
    
    violations.forEach(violation => {
      trackQAEnhanced('system', `Integrity violation: ${violation.details}`, {
        violation_type: violation.type,
        severity: violation.severity,
        confidence: violation.confidence
      });
    });
  };

  const handleIntegrityTermination = async (reason: string) => {
    addDebugLog(`Interview terminated by integrity monitor: ${reason}`);
    
    try {
      await fetch(`/api/interview/terminate/${interviewData?.token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: currentSessionId,
          reason: reason,
          violations: integrityViolations,
          terminated_at: new Date().toISOString()
        })
      });
    } catch (error) {
      addDebugLog(`Failed to notify termination: ${error}`);
    }
    
    stopAvatar();
    stopWebcam();
    if (isRecording) {
      await stopAndUploadRecording();
    }
    
    addSystemMessage('⚠️ Interview terminated due to integrity violation', 'error');
    setTimeout(() => {
      window.location.href = `/interview-terminated?reason=${encodeURIComponent(reason)}`;
    }, 2000);
  };

  useEffect(() => {
    const storedData = sessionStorage.getItem('interviewData');
    addDebugLog('Checking for interview data on mount...');
    
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData);
        addDebugLog(`Interview data loaded: ${JSON.stringify(parsed, null, 2)}`);
        setInterviewData(parsed);
        setIsProfessionalMode(true);
        
        if (parsed.integritySettings) {
          setIntegritySettings(prev => ({
            ...prev,
            ...parsed.integritySettings,
            enabled: true
          }));
          setIsIntegrityActive(true);
          addDebugLog('Integrity monitoring enabled from interview data');
        }
        
        trackLinkClick();
        
        addDebugLog('Starting knowledge base setup...');
        handleKnowledgeBaseSetup(parsed);
        
        kbSetupTimeoutRef.current = setTimeout(() => {
          if (!kbSetupComplete) {
            addDebugLog('KB setup timeout reached - forcing fallback');
            setKbSetupError('Knowledge base setup timeout');
            forceFallbackConfiguration(parsed);
          }
        }, 30000);
        
      } catch (e) {
        console.error('Failed to parse interview data:', e);
        addSystemMessage('⚠️ Failed to load interview data', 'error');
        addDebugLog(`Failed to parse interview data: ${e}`);
        setConfigReady(true);
      }
    } else {
      addDebugLog('No interview data found, using regular mode');
      setConfigReady(true);
    }
  }, []);

  useEffect(() => {
    if (trackingEnabled && avatarConnected && !interviewCompleted) {
      progressIntervalRef.current = setInterval(() => {
        updateInterviewProgress();
        monitorConnectionQuality();
      }, 10000);
      
      return () => {
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
        }
      };
    }
  }, [trackingEnabled, avatarConnected, interviewCompleted]);

  const handleKnowledgeBaseSetup = async (interviewData: any) => {
    try {
      setKbCreationInProgress(true);
      setKbSetupAttempts(prev => prev + 1);
      addSystemMessage('🔄 Setting up knowledge base...', 'info');
      addDebugLog(`KB setup attempt #${kbSetupAttempts + 1}`);
      
      let knowledgeBaseId = interviewData.knowledgeBaseId;
      addDebugLog(`Initial KB ID from session: ${knowledgeBaseId}`);
      
      if (!knowledgeBaseId) {
        addDebugLog('Creating new knowledge base...');
        knowledgeBaseId = await createKnowledgeBase(interviewData);
        addDebugLog(`New KB created with ID: ${knowledgeBaseId}`);
      } else {
        addDebugLog('Verifying existing KB...');
        const isValid = await verifyKnowledgeBase(knowledgeBaseId);
        addDebugLog(`KB verification result: ${isValid}`);
        if (!isValid) {
          addDebugLog('KB invalid, creating new one...');
          knowledgeBaseId = await createKnowledgeBase(interviewData);
          addDebugLog(`Replacement KB created with ID: ${knowledgeBaseId}`);
        }
      }

      if (!knowledgeBaseId) {
        throw new Error('Failed to obtain knowledge base ID');
      }

      addDebugLog(`Setting KB ID in state: ${knowledgeBaseId}`);
      setKnowledgeBaseId(knowledgeBaseId);
      
      const enhancedConfig: StartAvatarRequest = {
        ...DEFAULT_CONFIG,
        knowledgeId: knowledgeBaseId,
        quality: AvatarQuality.High,
        voice: { 
          ...DEFAULT_CONFIG.voice, 
          rate: 1.1, 
          emotion: VoiceEmotion.FRIENDLY 
        },
        prompt: `You are conducting a professional interview for ${interviewData.candidateName} for the ${interviewData.position} position at ${interviewData.company || 'the company'}. 

CRITICAL INSTRUCTIONS:
1. Always use the candidate's name: ${interviewData.candidateName}
2. Ask ONE question at a time and WAIT for complete responses
3. Keep questions concise (under 25 words)
4. Reference specific details from their resume in your knowledge base
5. Maintain a professional, encouraging tone
6. When you receive "INIT_INTERVIEW", start with: "Hello ${interviewData.candidateName}, thank you for your interest in the ${interviewData.position} role. I've reviewed your resume and I'm excited to learn more about your experience. Could you please start by telling me about yourself and what interests you about this position?"

Follow a structured interview flow:
- Opening & self-introduction (3-5 minutes)
- Resume deep dive (8-10 minutes) 
- Technical assessment (10-15 minutes)
- Behavioral questions (8-10 minutes)
- Candidate questions & closing (3-5 minutes)

Remember: Ask questions based on the resume and job description in your knowledge base.`
      };

      addDebugLog(`Enhanced config created with KB ID: ${enhancedConfig.knowledgeId}`);
      
      setConfig(enhancedConfig);
      setKnowledgeBaseReady(true);
      setKbSetupComplete(true);
      setConfigReady(true);
      setKbCreationInProgress(false);
      
      if (kbSetupTimeoutRef.current) {
        clearTimeout(kbSetupTimeoutRef.current);
        kbSetupTimeoutRef.current = null;
      }
      
      const updated = { ...interviewData, knowledgeBaseId };
      sessionStorage.setItem('interviewData', JSON.stringify(updated));
      
      addSystemMessage('✅ Knowledge base connected successfully', 'success');
      addDebugLog('KB setup complete. Ready to start avatar.');
      
    } catch (err: any) {
      console.error('Knowledge base setup failed:', err);
      addDebugLog(`KB setup failed: ${err.message || err}`);
      setKbSetupError(err.message || 'Unknown error');
      setKbCreationInProgress(false);
      
      if (kbSetupAttempts >= 2) {
        addDebugLog('Max KB setup attempts reached, forcing fallback');
        forceFallbackConfiguration(interviewData);
      } else {
        addDebugLog('Retrying KB setup in 3 seconds...');
        setTimeout(() => handleKnowledgeBaseSetup(interviewData), 3000);
      }
    }
  };

  const forceFallbackConfiguration = (interviewData: any) => {
    addDebugLog('Forcing fallback configuration...');
    
    const fallbackConfig: StartAvatarRequest = {
      ...DEFAULT_CONFIG,
      knowledgeId: undefined,
      prompt: `You are an AI interviewer. Conduct a professional interview for ${interviewData.candidateName} for the ${interviewData.position} position at ${interviewData.company}. Ask relevant questions about their background and experience.`
    };
    
    setConfig(fallbackConfig);
    setKnowledgeBaseReady(true);
    setKbSetupComplete(true);
    setConfigReady(true);
    setKbCreationInProgress(false);
    
    if (kbSetupTimeoutRef.current) {
      clearTimeout(kbSetupTimeoutRef.current);
      kbSetupTimeoutRef.current = null;
    }
    
    addSystemMessage('Using fallback interview configuration (no knowledge base)', 'warning');
    addDebugLog('Fallback configuration applied');
  };

  const createKnowledgeBase = async (interviewData: any): Promise<string> => {
    try {
      addSystemMessage('Creating knowledge base...', 'info');
      addDebugLog('Starting KB creation API call...');
      
      const requestPayload = {
        candidateName: interviewData.candidateName,
        position: interviewData.position,
        company: interviewData.company || 'Our Company',
        token: interviewData.token,
        resumeLink: interviewData.resumeLink || '',
        jobDescription: interviewData.jobDescription || `Interview for ${interviewData.position} position`,
      };
      
      addDebugLog(`KB creation payload: ${JSON.stringify(requestPayload, null, 2)}`);
      
      const res = await fetch('/api/create-knowledge-base', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });
      
      addDebugLog(`KB creation API response status: ${res.status}`);
      
      if (!res.ok) {
        const errorText = await res.text();
        addDebugLog(`KB creation API error: ${errorText}`);
        throw new Error(`HTTP ${res.status}: ${errorText}`);
      }
      
      const data = await res.json();
      addDebugLog(`KB creation API response: ${JSON.stringify(data, null, 2)}`);
      
      if (!data.knowledgeBaseId) {
        addDebugLog('No knowledge base ID in response');
        throw new Error('No knowledge base ID returned from API');
      }
      
      addDebugLog(`KB successfully created with ID: ${data.knowledgeBaseId}`);
      addSystemMessage('Knowledge base created successfully', 'success');
      return data.knowledgeBaseId;
    } catch (e: any) {
      console.error('KB creation error:', e);
      addDebugLog(`KB creation error: ${e.message || e}`);
      addSystemMessage('Knowledge base creation failed', 'error');
      throw e;
    }
  };

  const verifyKnowledgeBase = async (kbId: string): Promise<boolean> => {
    try {
      addDebugLog(`Verifying KB ID: ${kbId}`);
      const r = await fetch(`/api/verify-knowledge-base?id=${encodeURIComponent(kbId)}`);
      addDebugLog(`KB verification response status: ${r.status}`);
      
      if (!r.ok) {
        addDebugLog('KB verification failed - API error');
        return false;
      }
      
      const j = await r.json();
      addDebugLog(`KB verification response: ${JSON.stringify(j)}`);
      const isValid = j.success === true;
      addDebugLog(`KB verification result: ${isValid}`);
      return isValid;
    } catch (e) {
      addDebugLog(`KB verification exception: ${e}`);
      return false;
    }
  };

  const retryKbSetup = () => {
    addDebugLog('Manual KB setup retry triggered');
    setKbSetupError(null);
    setKbSetupAttempts(0);
    if (interviewData) {
      handleKnowledgeBaseSetup(interviewData);
    }
  };

  useEffect(() => {
    if (isProfessionalMode && interviewData && !currentSessionId && !sessionInitialized) {
      const newId = `session_${interviewData.candidateId}_${Date.now()}`;
      addDebugLog(`Creating session: ${newId}`);
      setCurrentSessionId(newId);
      sessionStorage.setItem('interview_session_id', newId);
      initializeInterviewSession(newId);
    }
  }, [isProfessionalMode, interviewData, currentSessionId, sessionInitialized]);

  const initializeInterviewSession = async (sid?: string) => {
    try {
      const active = sid || currentSessionId;
      if (!active) throw new Error('No session ID');
      
      addSystemMessage('Initializing interview session...', 'info');
      addDebugLog(`Initializing session: ${active}`);
      
      const res = await fetch('/api/interview/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interview_token: interviewData?.token,
          session_id: active,
          candidate_id: interviewData?.candidateId,
          candidate_name: interviewData?.candidateName,
          position: interviewData?.position,
          company: interviewData?.company,
          recording_config: {
            video_codec: 'vp8', 
            audio_codec: 'opus', 
            video_bitrate: '2000k', 
            audio_bitrate: '128k', 
            resolution: '1920x1080'
          },
          integrity_settings: integritySettings
        })
      });
      
      const data = await res.json();
      if (data.success) {
        const confirmed = data.session_id || active;
        setSessionId(confirmed);
        setCurrentSessionId(confirmed);
        sessionStorage.setItem('interview_session_id', confirmed);
        setSessionInitialized(true);
        setTrackingEnabled(true);
        addDebugLog(`Session initialized: ${confirmed}`);
        addSystemMessage('Interview session ready', 'success');
        shouldStartRecordingRef.current = true;
      } else {
        throw new Error(data.message || 'Session initialization failed');
      }
    } catch (e: any) {
      console.error('Session initialization error:', e);
      addDebugLog(`Session initialization error: ${e.message || e}`);
      const fallback = `fallback_${Date.now()}`;
      setCurrentSessionId(fallback);
      sessionStorage.setItem('interview_session_id', fallback);
      setSessionInitialized(true);
      addSystemMessage('Session initialized with fallback ID', 'warning');
    }
  };

  const trackQA = async (type: 'question' | 'answer' | 'system', content: string, metadata?: any) => {
    let active = currentSessionId || sessionStorage.getItem('interview_session_id') || sessionId;
    if (!active || active === 'null' || active === 'undefined') {
      const emergency = `emergency_${Date.now()}`;
      setCurrentSessionId(emergency);
      sessionStorage.setItem('interview_session_id', emergency);
      active = emergency;
      try { 
        await initializeInterviewSession(emergency); 
      } catch (e) {
        console.error('Emergency session init failed:', e);
      }
    }

    try {
      const payload = {
        session_id: active,
        interview_token: interviewData?.token,
        candidate_id: interviewData?.candidateId,
        candidate_name: interviewData?.candidateName,
        type, 
        content,
        timestamp: new Date().toISOString(),
        metadata: metadata || {}
      };

      addDebugLog(`Tracking ${type}: ${content.substring(0, 50)}`);

      const res = await fetch('/api/interview/qa/track', {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) {
        const txt = await res.text();
        addDebugLog(`Q&A tracking failed: ${txt}`);
        if (txt.includes('not found')) {
          await initializeInterviewSession(active);
        }
      } else {
        addDebugLog(`${type} tracked successfully`);
      }
    } catch (e: any) {
      console.error('Q&A track error:', e);
      addDebugLog(`Q&A track error: ${e.message || e}`);
      addSystemMessage('Failed to save interaction', 'warning');
    }
  };

  const startSessionV2 = useMemoizedFn(async (isVoiceChat: boolean) => {
    try {
      addDebugLog('Starting avatar session...');
      addSystemMessage('Starting avatar session...', 'info');

      addDebugLog(`Readiness check - Professional: ${isProfessionalMode}, ConfigReady: ${configReady}, KBComplete: ${kbSetupComplete}, KBReady: ${knowledgeBaseReady}`);
      
      if (isProfessionalMode && (!configReady || !kbSetupComplete)) {
        addDebugLog('Waiting for config and KB setup...');
        addSystemMessage('Waiting for configuration...', 'info');
        
        let waitCount = 0;
        while ((!configReady || !kbSetupComplete) && waitCount < 30) {
          await new Promise(r => setTimeout(r, 1000));
          waitCount++;
          addDebugLog(`Waiting for setup... attempt ${waitCount}/30`);
        }
        
        if (!configReady || !kbSetupComplete) {
          addDebugLog('Configuration timeout - proceeding with fallback');
          if (isProfessionalMode && interviewData) {
            forceFallbackConfiguration(interviewData);
          }
        }
      }

      if (!userStream) {
        addDebugLog('Starting webcam...');
        await startWebcam();
      }

      if (!currentSessionId || !sessionInitialized) {
        addDebugLog('Initializing session...');
        const newId = `session_${interviewData?.candidateId || Date.now()}_${Date.now()}`;
        setCurrentSessionId(newId);
        sessionStorage.setItem('interview_session_id', newId);
        await initializeInterviewSession(newId);
      }

      addDebugLog('Getting access token...');
      const token = await fetchAccessToken();
      
      const finalConfig = { ...config };
      addDebugLog(`Pre-verification config KB ID: ${finalConfig.knowledgeId}`);
      addDebugLog(`Available KB ID in state: ${knowledgeBaseId}`);
      
      if (isProfessionalMode && knowledgeBaseId && !finalConfig.knowledgeId) {
        addDebugLog(`CRITICAL FIX: Injecting KB ID ${knowledgeBaseId} into config`);
        finalConfig.knowledgeId = knowledgeBaseId;
      }
      
      addDebugLog(`Final config KB ID: ${finalConfig.knowledgeId}`);
      addDebugLog(`Full final config: ${JSON.stringify(finalConfig, null, 2)}`);
      
      if (finalConfig.knowledgeId && !String(finalConfig.knowledgeId).startsWith('kb_fallback')) {
        try { 
          const isValid = await verifyKnowledgeBase(String(finalConfig.knowledgeId));
          addDebugLog(`Final KB verification result: ${isValid}`);
          if (!isValid) {
            addSystemMessage('Knowledge base verification failed', 'warning');
            addDebugLog('KB verification failed - proceeding anyway');
          } else {
            addSystemMessage('Knowledge base verified', 'success');
            addDebugLog('KB verification successful');
          }
        } catch (e) {
          addDebugLog(`KB verification error: ${e}`);
        }
      }

      addDebugLog('Initializing avatar...');
      const avatar = initAvatar(token);
      avatarRef.current = avatar;

      avatar.on(StreamingEvents.STREAM_READY, async () => {
        addDebugLog('Avatar stream ready');
        addSystemMessage('Avatar connected successfully', 'success');
        setAvatarConnected(true);
        setTrackingEnabled(true);
        
        setupAutoCompletionTimers();
        
        if (integritySettings.enabled && isProfessionalMode) {
          setIsIntegrityActive(true);
          addDebugLog('Integrity monitoring activated');
        }
        
        await trackLinkClick();
        await updateInterviewProgress();
        
        setTimeout(() => { 
          enableAudio(); 
        }, 1500);

        shouldStartRecordingRef.current = true;
        tryStartRecording();
        
        if (isProfessionalMode && interviewData) {
          setTimeout(async () => {
            addDebugLog('Sending INIT_INTERVIEW...');
            addSystemMessage('Initializing interview...', 'info');
            sendMessage('INIT_INTERVIEW');
            await trackQAEnhanced('system', 'Interview session initialized and avatar connected');
          }, 3000);
        }
      });

      // COMPLETE FIX FOR AVATAR EVENT HANDLERS
      avatar.on(StreamingEvents.AVATAR_START_TALKING, () => {
        console.log('🎤 [AVATAR EVENT] START_TALKING fired');
        setIsListening(false);
        setIsAvatarSpeaking(true);
        setIsWaitingForResponse(false);
        setMinResponseTimeElapsed(false);
        addDebugLog('Avatar started talking - preparing to capture KB question');
        
        // Stop browser speech recognition when avatar talks
        if (isSpeechListening) {
          stopListening();
          setIsVoiceRecording(false);
        }
        
        // Clear any pending timers
        if (minResponseTimerRef.current) {
          clearTimeout(minResponseTimerRef.current);
          minResponseTimerRef.current = null;
        }
        if (silenceDetectionRef.current) {
          clearTimeout(silenceDetectionRef.current);
          silenceDetectionRef.current = null;
        }
        
        // Clear buffer for new question from knowledge base
        avatarMessageBufferRef.current = '';
        questionTrackedRef.current = false;
        
        // Reset silence timer when avatar talks
        if (silenceTimer) {
          clearTimeout(silenceTimer);
          const newTimer = setTimeout(() => {
            if (!interviewCompleted) {
              addDebugLog('AUTO-COMPLETE: 10 minutes of inactivity detected');
              handleInterviewComplete();
            }
          }, 10 * 60 * 1000);
          setSilenceTimer(newTimer);
        }
      });

      avatar.on(StreamingEvents.AVATAR_TALKING_MESSAGE, (ev: any) => {
        const messageFragment = ev?.detail?.message || ev?.message || '';
        
        console.log('💬 [AVATAR EVENT] TALKING_MESSAGE:', messageFragment);
        
        if (messageFragment && messageFragment.trim()) {
          // Properly accumulate fragments
          if (avatarMessageBufferRef.current && !avatarMessageBufferRef.current.endsWith(' ')) {
            avatarMessageBufferRef.current += ' ';
          }
          avatarMessageBufferRef.current += messageFragment;
          
          // Update UI with partial question
          const partialQuestion = avatarMessageBufferRef.current.trim();
          if (partialQuestion && partialQuestion.length > 5) {
            setCurrentQuestion(partialQuestion);
            
            // Add to voice transcript history for avatar
            const existingIndex = voiceTranscriptHistory.findIndex(
              entry => entry.speaker === 'avatar' && 
              new Date().getTime() - entry.timestamp.getTime() < 5000
            );
            
            if (existingIndex >= 0) {
              setVoiceTranscriptHistory(prev => {
                const updated = [...prev];
                updated[existingIndex].text = partialQuestion;
                return updated;
              });
            } else {
              setVoiceTranscriptHistory(prev => [...prev, {
                timestamp: new Date(),
                text: partialQuestion,
                speaker: 'avatar'
              }]);
            }
            
            // Update or create temporary message in UI
            setMessages(prev => {
              const existingIndex = prev.findIndex(m => m.id === -1 && !m.isUser);
              if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex].text = partialQuestion;
                return updated;
              } else {
                return [...prev, { 
                  id: -1,
                  text: partialQuestion, 
                  isUser: false, 
                  timestamp: new Date() 
                }];
              }
            });
          }
          
          addDebugLog(`Avatar KB fragment: "${messageFragment}"`);
        }
      });

      avatar.on(StreamingEvents.AVATAR_STOP_TALKING, async () => {
        const completeQuestion = avatarMessageBufferRef.current.trim();
        
        console.log('🛑 [AVATAR EVENT] STOP_TALKING fired');
        console.log('📝 Complete question:', completeQuestion);
        console.log('📏 Question length:', completeQuestion.length);
        console.log('🎯 Professional mode:', isProfessionalMode);
        console.log('📊 Tracking enabled:', trackingEnabled);
        
        addDebugLog(`Avatar stopped - Complete KB question: "${completeQuestion}"`);
        
        // Track ALL avatar questions (except INIT)
        if (completeQuestion && 
            completeQuestion.length > 5 && 
            !completeQuestion.includes('INIT_INTERVIEW')) {
          
          // Remove temporary message and add final one
          setMessages(prev => {
            const filtered = prev.filter(m => m.id !== -1);
            return [...filtered, {
              id: Date.now(),
              text: completeQuestion,
              isUser: false,
              timestamp: new Date()
            }];
          });
          
          setCurrentQuestion(completeQuestion);
          questionStartTimeRef.current = new Date();
          setIsListening(true);
          setIsWaitingForResponse(true);
          
          // Start minimum response timer
          minResponseTimerRef.current = setTimeout(() => {
            setMinResponseTimeElapsed(true);
            addDebugLog('Minimum response time elapsed - ready for answer');
          }, MIN_RESPONSE_TIME_MS);
          
          // ALWAYS TRACK THE KB QUESTION
          if (isProfessionalMode && !questionTrackedRef.current) {
            try {
              console.log('🚀 Sending KB question to track API...');
              addDebugLog(`Storing KB question: "${completeQuestion.substring(0, 50)}..."`);
              
              await trackQAEnhanced('question', completeQuestion, {
                source: 'knowledge_base',
                avatar_speaking: true,
                timestamp: new Date().toISOString(),
                is_complete: true,
                is_kb_question: true,
                session_phase: 'avatar_question',
                question_number: answeredQuestions + 1
              });
              
              console.log('✅ KB question tracked successfully');
              addDebugLog('✅ KB question stored successfully');
              questionTrackedRef.current = true;
            } catch (error) {
              console.error('❌ Failed to track KB question:', error);
              addDebugLog(`❌ Failed to store KB question: ${error}`);
            }
          }
          
          // Restart browser speech recognition after avatar stops
          if (isProfessionalMode && !isSpeechListening && isSpeechSupported) {
            setTimeout(() => {
              startListening();
              setIsVoiceRecording(true);
            }, 1000);
          }
        }
        
        // Clear buffer after processing
        avatarMessageBufferRef.current = '';
        setIsAvatarSpeaking(false);
        setIsListening(true);
        addDebugLog('Ready to receive candidate voice response');
      });

      // USER VOICE-TO-TEXT HANDLING
      avatar.on(StreamingEvents.USER_START, () => {
        console.log('🎙️ [USER EVENT] START speaking');
        addDebugLog('📢 User started speaking - voice detection active');
        setIsListening(true);
        setIsUserSpeaking(true);
        setLastActivityTime(new Date());
        userResponseStartRef.current = new Date();
        
        // Clear buffer for new voice response
        userMessageBufferRef.current = '';
        answerTrackedRef.current = false;
        
        // Clear any pending timeouts
        if (userSpeechTimeoutRef.current) {
          clearTimeout(userSpeechTimeoutRef.current);
          userSpeechTimeoutRef.current = null;
        }
        if (silenceDetectionRef.current) {
          clearTimeout(silenceDetectionRef.current);
          silenceDetectionRef.current = null;
        }
        
        // Reset silence timer
        if (silenceTimer) {
          clearTimeout(silenceTimer);
          const newTimer = setTimeout(() => {
            if (!interviewCompleted) {
              addDebugLog('AUTO-COMPLETE: 10 minutes of inactivity detected');
              handleInterviewComplete();
            }
          }, 10 * 60 * 1000);
          setSilenceTimer(newTimer);
        }
      });

      avatar.on(StreamingEvents.USER_TALKING_MESSAGE, (ev: any) => {
        const voiceFragment = ev?.detail?.message || ev?.message || '';
        
        console.log('🗣️ [USER EVENT] TALKING_MESSAGE:', voiceFragment);
        
        if (voiceFragment && voiceFragment.trim()) {
          // Add space between voice fragments if needed
          if (userMessageBufferRef.current && 
              !userMessageBufferRef.current.endsWith(' ') && 
              !voiceFragment.startsWith(' ')) {
            userMessageBufferRef.current += ' ';
          }
          userMessageBufferRef.current += voiceFragment;
          
          addDebugLog(`Voice fragment: "${voiceFragment}"`);
          
          // Update UI with live transcription
          const currentTranscript = userMessageBufferRef.current.trim();
          
          if (currentTranscript.length > 0) {
            setMessages(prev => {
              const existingIndex = prev.findIndex(m => m.id === -2 && m.isUser);
              if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex].text = currentTranscript;
                return updated;
              } else {
                return [...prev, { 
                  id: -2,
                  text: currentTranscript, 
                  isUser: true, 
                  timestamp: new Date(),
                  type: 'voice_transcript'
                }];
              }
            });
          }
          
          // Clear existing silence detection
          if (silenceDetectionRef.current) {
            clearTimeout(silenceDetectionRef.current);
            silenceDetectionRef.current = null;
          }
          
          // Reset timeout for voice completion
          if (userSpeechTimeoutRef.current) {
            clearTimeout(userSpeechTimeoutRef.current);
          }
          
          // Set timeout to detect end of speech
          userSpeechTimeoutRef.current = setTimeout(() => {
            addDebugLog('Voice timeout - checking for completion');
            checkVoiceCompletion();
          }, SPEECH_TIMEOUT_MS);
        }
      });

      avatar.on(StreamingEvents.USER_STOP, async () => {
        console.log('🔇 [USER EVENT] STOP speaking');
        addDebugLog('🔇 USER_STOP event - voice detection ended');
        
        // Clear the main timeout since USER_STOP fired
        if (userSpeechTimeoutRef.current) {
          clearTimeout(userSpeechTimeoutRef.current);
          userSpeechTimeoutRef.current = null;
        }
        
        // Wait for silence threshold before processing
        silenceDetectionRef.current = setTimeout(() => {
          addDebugLog('Silence threshold reached - processing voice response');
          checkVoiceCompletion();
        }, SILENCE_THRESHOLD_MS);
      });

      // Enhanced voice completion check
      const checkVoiceCompletion = async () => {
        const voiceTranscript = userMessageBufferRef.current.trim();
        const responseTime = userResponseStartRef.current 
          ? Date.now() - userResponseStartRef.current.getTime() 
          : 0;
        
        // Validate voice transcript
        const words = voiceTranscript.split(/\s+/).filter(w => w.length > 0);
        const wordCount = words.length;
        
        console.log('📝 Voice validation:', {
          words: wordCount,
          length: voiceTranscript.length,
          time: responseTime
        });
        
        addDebugLog(`Voice check: ${wordCount} words, ${voiceTranscript.length} chars, ${responseTime}ms`);
        
        // Minimum validation for voice responses
        const hasMinimumContent = wordCount >= 1 && voiceTranscript.length >= 3;
        const hasMinimumTime = responseTime >= 1000; // At least 1 second
        
        // If clearly incomplete, wait more
        if (!hasMinimumContent && responseTime < 3000) {
          addDebugLog('Voice response too short - waiting for more');
          
          userSpeechTimeoutRef.current = setTimeout(() => {
            checkVoiceCompletion();
          }, 1500);
          
          return;
        }
        
        await processVoiceResponse();
      };

      // Process completed voice response
      const processVoiceResponse = async () => {
        const completeVoiceResponse = userMessageBufferRef.current.trim();
        
        console.log('✅ Processing voice response:', completeVoiceResponse);
        addDebugLog(`Processing voice response - Length: ${completeVoiceResponse.length}`);
        
        // Clear all timers
        if (minResponseTimerRef.current) {
          clearTimeout(minResponseTimerRef.current);
          minResponseTimerRef.current = null;
        }
        if (silenceDetectionRef.current) {
          clearTimeout(silenceDetectionRef.current);
          silenceDetectionRef.current = null;
        }
        if (userSpeechTimeoutRef.current) {
          clearTimeout(userSpeechTimeoutRef.current);
          userSpeechTimeoutRef.current = null;
        }
        
        if (completeVoiceResponse && 
            completeVoiceResponse.length >= 2 && 
            !answerTrackedRef.current) {
          
          addDebugLog(`✅ Complete voice response: "${completeVoiceResponse}"`);
          
          const responseTime = questionStartTimeRef.current
            ? Date.now() - questionStartTimeRef.current.getTime()
            : 0;
          
          // Update messages with final transcript
          setMessages(prev => {
            const filtered = prev.filter(m => m.id !== -2);
            return [...filtered, {
              id: Date.now(),
              text: completeVoiceResponse,
              isUser: true,
              timestamp: new Date(),
              type: 'voice_response'
            }];
          });
          
          // ALWAYS TRACK THE VOICE TRANSCRIPT
          if (isProfessionalMode && !answerTrackedRef.current) {
            try {
              console.log('🚀 Sending voice transcript to track API...');
              addDebugLog(`Storing voice transcript: "${completeVoiceResponse.substring(0, 50)}..."`);
              
              await trackQAEnhanced('answer', completeVoiceResponse, {
                source: 'voice_to_text',
                response_time_ms: responseTime,
                question: currentQuestion,
                timestamp: new Date().toISOString(),
                is_complete: true,
                is_voice_response: true,
                session_phase: 'candidate_answer',
                answer_number: answeredQuestions,
                word_count: completeVoiceResponse.split(/\s+/).filter(w => w.length > 0).length
              });
              
              console.log('✅ Voice transcript tracked successfully');
              addDebugLog('✅ Voice transcript stored successfully');
              answerTrackedRef.current = true;
            } catch (error) {
              console.error('❌ Failed to track voice transcript:', error);
              addDebugLog(`❌ Failed to store voice transcript: ${error}`);
            }
          }
          
          // // Allow avatar to respond after a brief pause
          // setTimeout(() => {
          //   setIsWaitingForResponse(false);
          //   addDebugLog('Avatar can now ask next question from knowledge base');
          // }, 1000);
        }
        
        // Clear state for next Q&A cycle
        userMessageBufferRef.current = '';
        setCurrentQuestion('');
        questionStartTimeRef.current = null;
        userResponseStartRef.current = null;
        setIsUserSpeaking(false);
        setIsListening(false);
        setMinResponseTimeElapsed(false);
        setIsWaitingForResponse(false);

        addDebugLog('Voice processing complete - ready for next KB question');
      };
            
      avatar.on('stream_message', async (ev: any) => {
        if (ev?.detail?.type === 'system' || ev?.detail?.type === 'info') {
          const systemMessage = ev?.detail?.message || '';
          if (systemMessage && isProfessionalMode) {
            await trackQAEnhanced('system', systemMessage, {
              event_type: ev?.detail?.type,
              timestamp: new Date().toISOString()
            });
          }
        }
      });

      avatar.on('connection_error', (error: any) => {
        addDebugLog(`Avatar connection error: ${error}`);
        addSystemMessage('Avatar connection error', 'error');
        setAvatarConnected(false);
        setConnectionQuality('poor');
        setIsIntegrityActive(false);
        clearAllTimers();
      });

      addDebugLog('Starting avatar with final config...');
      await startAvatar(finalConfig);
      addDebugLog('Avatar started successfully');
      
      if (isVoiceChat) {
        addDebugLog('Starting voice chat...');
        await startVoiceChat();
        setVoiceChatReady(true);
        addSystemMessage('Voice chat enabled', 'success');
      }
      
      if (isProfessionalMode && interviewData) {
        addSystemMessage('Interview session ready - AI interviewer will begin shortly', 'success');
      }
      
    } catch (e: any) {
      console.error('Error starting avatar session:', e);
      addDebugLog(`Avatar session error: ${e.message || e}`);
      addSystemMessage('Failed to start interview. Please refresh and try again.', 'error');
      
      try {
        addDebugLog('Attempting fallback configuration...');
        const fallbackConfig: StartAvatarRequest = { 
          ...DEFAULT_CONFIG, 
          knowledgeId: undefined,
          quality: AvatarQuality.Low 
        };
        await startAvatar(fallbackConfig);
        addSystemMessage('Interview started with fallback configuration', 'warning');
        addDebugLog('Fallback avatar session started');
      } catch (err: any) {
        addDebugLog(`Fallback session failed: ${err.message || err}`);
        addSystemMessage('Unable to start interview session. Please contact support.', 'error');
      }
    }
  });

  // Rest of the component remains the same...
  // [All other useEffects, helper functions continue unchanged]

  useEffect(() => {
    addDebugLog(`Auto-start check #1 - conditions: Professional=${isProfessionalMode}, HasData=${!!interviewData}, State=${sessionState}, KBReady=${knowledgeBaseReady}, SessionInit=${sessionInitialized}, ConfigReady=${configReady}, KBComplete=${kbSetupComplete}, AvatarConnected=${avatarConnected}, AutoAttempted=${autoStartAttempted}`);

    if (isProfessionalMode && 
        interviewData && 
        sessionState === StreamingAvatarSessionState.INACTIVE && 
        knowledgeBaseReady && 
        sessionInitialized &&
        configReady &&
        kbSetupComplete &&
        !avatarConnected &&
        !autoStartAttempted) {
      
      addDebugLog('AUTO-STARTING INTERVIEW SESSION...');
      setAutoStartAttempted(true);
      
      setTimeout(() => {
        addDebugLog('Executing auto-start...');
        startSessionV2(true);
      }, 1000);
    }
  }, [isProfessionalMode, interviewData, sessionState, knowledgeBaseReady, sessionInitialized, avatarConnected, autoStartAttempted, configReady, kbSetupComplete, startSessionV2]);

  useEffect(() => {
    if (isProfessionalMode && interviewData && !autoStartAttempted && configReady) {
      addDebugLog('Auto-start check #2 - Time-based trigger in 10 seconds...');
      
      const timer = setTimeout(() => {
        if (!avatarConnected && sessionState === StreamingAvatarSessionState.INACTIVE) {
          addDebugLog('Time-based auto-start triggered');
          setAutoStartAttempted(true);
          startSessionV2(true);
        }
      }, 10000);
      
      return () => clearTimeout(timer);
    }
  }, [isProfessionalMode, interviewData, autoStartAttempted, avatarConnected, sessionState, configReady, startSessionV2]);

  const startWebcam = async () => {
    try {
      addDebugLog('Requesting camera access...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 1920 }, 
          height: { ideal: 1080 }, 
          facingMode: 'user' 
        },
        audio: { 
          echoCancellation: true, 
          noiseSuppression: true, 
          autoGainControl: true, 
          sampleRate: 44100 
        }
      });
      setUserStream(stream);
      if (isProfessionalMode && userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
      }
      addDebugLog('Camera access granted');
      addSystemMessage('Camera access granted', 'success');
    } catch (err: any) {
      addDebugLog(`Camera error: ${err.message || err}`);
      addSystemMessage('Camera access failed', 'error');
    }
  };

  useEffect(() => {
    if (isProfessionalMode && interviewData && !userStream) {
      addDebugLog('Auto-starting webcam for interview...');
      startWebcam().catch(err => { 
        addDebugLog(`Failed to auto-start webcam: ${err}`); 
      });
    }
  }, [isProfessionalMode, interviewData, userStream]);

  const startRecording = async () => {
    if (!stream || !userStream) {
      addDebugLog('Cannot start recording - no streams available');
      return;
    }
    
    try {
      addDebugLog('Starting recording...');
      
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      
      const combinedStream = new MediaStream();
      
      if (stream.getVideoTracks().length > 0) {
        combinedStream.addTrack(stream.getVideoTracks()[0]);
      }
      
      if (userStream.getAudioTracks().length > 0) {
        combinedStream.addTrack(userStream.getAudioTracks()[0]);
      }
      
      mediaRecorderRef.current = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm;codecs=vp8,opus'
      });
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          setRecordingChunks(prev => [...prev, event.data]);
          addDebugLog(`Recording chunk added: ${event.data.size} bytes`);
        }
      };
      
      mediaRecorderRef.current.onstop = async () => {
        addDebugLog('Recording stopped - processing chunks');
        await uploadRecording();
      };
      
      mediaRecorderRef.current.start(10000);
      setIsRecording(true);
      addDebugLog('Recording started successfully');
      
    } catch (error) {
      addDebugLog(`Recording start failed: ${error}`);
      addSystemMessage('Failed to start recording', 'warning');
    }
  };

  const stopAndUploadRecording = async () => {
    if (mediaRecorderRef.current && isRecording) {
      addDebugLog('Stopping recording...');
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const uploadRecording = async () => {
    if (recordingChunks.length === 0) {
      addDebugLog('No recording chunks to upload');
      return;
    }
    
    try {
      addDebugLog(`Uploading ${recordingChunks.length} recording chunks`);
      
      const blob = new Blob(recordingChunks, { type: 'video/webm' });
      const formData = new FormData();
      formData.append('recording', blob, `interview_${currentSessionId}.webm`);
      formData.append('session_id', currentSessionId || '');
      
      const response = await fetch('/api/interview/recording/upload', {
        method: 'POST',
        body: formData
      });
      
      if (response.ok) {
        addDebugLog('Recording uploaded successfully');
        addSystemMessage('Interview recording saved', 'success');
        setRecordingChunks([]);
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      addDebugLog(`Recording upload failed: ${error}`);
      addSystemMessage('Failed to save recording', 'warning');
    }
  };

  const tryStartRecording = useMemoizedFn(async () => {
    if (isRecording) return;
    if (!shouldStartRecordingRef.current) return;
    const s = stream as MediaStream | null | undefined;
    if (!s || s.getVideoTracks().length === 0) return;
    await startRecording();
  });

  const enableAudio = async () => {
    const target = isProfessionalMode ? avatarVideoRef.current : mediaStream.current;
    if (!target) return;
    
    try { 
      target.muted = false; 
      target.volume = 1.0; 
      await target.play(); 
      
      if (isProfessionalMode) {
        setIsAvatarAudioEnabled(true);
      } else {
        setIsAudioEnabled(true);
      }
      
      addDebugLog('Audio enabled successfully');
      addSystemMessage('Audio enabled', 'success');
    } catch (e) { 
      addDebugLog(`Audio enable failed: ${e}`);
      addSystemMessage('Audio enable failed', 'warning');
    }
  };

  async function fetchAccessToken() {
    addDebugLog('Fetching access token...');
    const res = await fetch('/api/get-access-token', { method: 'POST' });
    if (!res.ok) throw new Error('Access token fetch failed');
    const token = await res.text();
    addDebugLog('Access token obtained');
    return token;
  }

  const addSystemMessage = (text: string, type = 'info') => {
    setMessages(prev => [...prev, { 
      id: Date.now(), 
      text, 
      type: 'system', 
      level: type, 
      timestamp: new Date(), 
      isUser: false 
    }]);
    console.log(`[${type.toUpperCase()}] ${text}`);
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const messageText = chatInput;
    sendMessage(messageText);
    setMessages(prev => [...prev, { 
      id: Date.now(), 
      text: messageText, 
      isUser: true, 
      timestamp: new Date() 
    }]);
    if (isProfessionalMode) {
      await trackQAEnhanced('answer', messageText, { input_method: 'text' });
    }
    setChatInput('');
  };

  const stopWebcam = useMemoizedFn(() => {
    if (userStream) { 
      userStream.getTracks().forEach(t => t.stop()); 
      setUserStream(null); 
    }
  });

  const toggleMuteProfessional = () => {
    if (userVideoRef.current?.srcObject) {
      const tracks = (userVideoRef.current.srcObject as MediaStream).getAudioTracks();
      tracks.forEach(t => (t.enabled = !t.enabled));
    }
  };

  const [isVideoOn, setIsVideoOn] = useState(true);
  const toggleVideoProfessional = () => {
    if (userVideoRef.current?.srcObject) {
      (userVideoRef.current.srcObject as MediaStream).getVideoTracks().forEach(t => (t.enabled = !t.enabled));
      setIsVideoOn(prev => !prev);
    } else {
      setIsVideoOn(prev => !prev);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) { 
      containerRef.current?.requestFullscreen(); 
    } else { 
      document.exitFullscreen(); 
    }
    setIsFullscreen(prev => !prev);
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), secs = s % 60;
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
  };

  const handleEndInterview = async () => {
    if (confirm('Are you sure you want to end the interview?')) {
      addDebugLog('User ended interview');
      await handleInterviewComplete();
      stopAvatar();
      stopWebcam();
      if (isSpeechListening) {
        stopListening();
      }
    }
  };

  useEffect(() => {
    if (!isProfessionalMode) return;
    const timer = setInterval(() => { 
      setElapsedTime(p => p + 1); 
      setCurrentTime(new Date()); 
    }, 1000);
    return () => clearInterval(timer);
  }, [isProfessionalMode]);

  useEffect(() => {
    if (stream) {
      if (isProfessionalMode && avatarVideoRef.current) {
        avatarVideoRef.current.srcObject = stream;
        avatarVideoRef.current.onloadedmetadata = async () => {
          try { 
            avatarVideoRef.current!.muted = false; 
            avatarVideoRef.current!.volume = 1.0; 
            await avatarVideoRef.current!.play(); 
            setIsAvatarAudioEnabled(true);
            addDebugLog('Avatar audio ready');
            addSystemMessage('Avatar audio ready', 'success');
          } catch (e) { 
            avatarVideoRef.current!.muted = true; 
            await avatarVideoRef.current!.play(); 
            addDebugLog('Avatar audio muted (click to enable)');
            addSystemMessage('Avatar audio muted (click to enable)', 'warning');
          }
        };
      } else if (!isProfessionalMode && mediaStream.current) {
        mediaStream.current.srcObject = stream;
        mediaStream.current.onloadedmetadata = async () => {
          try { 
            mediaStream.current!.muted = false; 
            mediaStream.current!.volume = 1.0; 
            await mediaStream.current!.play(); 
            setIsAudioEnabled(true); 
          } catch (e) { 
            mediaStream.current!.muted = true; 
            await mediaStream.current!.play(); 
            if (userInteracted) {
              setTimeout(() => { enableAudio(); }, 500); 
            }
          }
        };
      }
    }
  }, [stream, userInteracted, isProfessionalMode]);

  useEffect(() => { 
    if (userStream && userVideoRef.current) {
      userVideoRef.current.srcObject = userStream; 
    }
  }, [userStream]);

  useEffect(() => {
    const onInteract = () => setUserInteracted(true);
    document.addEventListener('click', onInteract, { once: true });
    document.addEventListener('keydown', onInteract, { once: true });
    return () => {
      document.removeEventListener('click', onInteract);
      document.removeEventListener('keydown', onInteract);
    };
  }, []);

  useUnmount(() => { 
    stopAvatar(); 
    stopWebcam(); 
    if (kbSetupTimeoutRef.current) {
      clearTimeout(kbSetupTimeoutRef.current);
    }
    clearAllTimers();
    if (isRecording) {
      stopAndUploadRecording();
    }
    avatarMessageBufferRef.current = '';
    userMessageBufferRef.current = '';
    
    if (!interviewCompleted && currentSessionId && interviewData?.token) {
      const formData = new FormData();
      formData.append('session_id', currentSessionId);
      formData.append('completed_at', new Date().toISOString());
      formData.append('total_questions', String(totalQuestions || 10));
      formData.append('answered_questions', String(answeredQuestions || 10));
      formData.append('progress', String(interviewProgress || 100));
      formData.append('duration', String(elapsedTime));
      formData.append('auto_completed', 'true');
      formData.append('completion_trigger', 'unmount');
      
      navigator.sendBeacon(`/api/interview/complete/${interviewData.token}`, formData);
    }
  });

  // Professional UI
  if (isProfessionalMode) {
    return (
      <div ref={containerRef} className="h-screen w-full bg-gray-900 flex flex-col overflow-hidden">
        {/* Speech Recognition Support Check */}
        {!isSpeechSupported && (
          <div className="bg-red-600 text-white px-4 py-2 text-sm z-50">
            <span>⚠️ Speech recognition not supported in this browser. Please use Chrome, Edge, or Safari.</span>
          </div>
        )}

        {/* KB Setup Error Banner */}
        {kbSetupError && (
          <div className="bg-red-600 text-white px-4 py-2 text-sm z-50">
            <div className="flex justify-between items-center">
              <span>⚠️ Knowledge Base Error: {kbSetupError}</span>
              <button onClick={retryKbSetup} className="bg-red-800 hover:bg-red-900 px-3 py-1 rounded text-sm font-medium">
                Retry Setup
              </button>
            </div>
          </div>
        )}

        {stream && !isAvatarAudioEnabled && (
          <div className="bg-yellow-600 text-white px-4 py-2 text-sm z-50">
            <div className="flex justify-between items-center">
              <span>Avatar audio is muted. Click to enable AI interviewer's voice.</span>
              <button onClick={enableAudio} className="bg-yellow-800 hover:bg-yellow-900 px-3 py-1 rounded text-sm font-medium">
                Enable Avatar Audio
              </button>
            </div>
          </div>
        )}

        {interviewCompleted && (
          <div className="bg-green-600 text-white px-4 py-2 text-sm z-50">
            <div className="flex items-center justify-center">
              <span>Interview completed successfully! Your responses have been submitted for review.</span>
            </div>
          </div>
        )}

        <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full animate-pulse ${avatarConnected ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
              <span className="text-white text-sm font-medium">AI Interview Session</span>
            </div>
            {isIntegrityActive && (
              <div className="flex items-center space-x-2 text-green-500">
                <Shield className="w-4 h-4" />
                <span className="text-sm">Integrity Active</span>
              </div>
            )}
            {integrityViolations.length > 0 && (
              <div className="flex items-center space-x-2 text-red-500">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">Violations: {integrityViolations.length}</span>
              </div>
            )}
            {kbCreationInProgress && (
              <div className="flex items-center space-x-2 text-blue-500">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-sm">Setting up KB...</span>
              </div>
            )}
            {isListening && (
              <div className="flex items-center space-x-2 text-blue-500">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-sm">Listening</span>
              </div>
            )}
            {/* Voice Recognition Status */}
            {isSpeechSupported && (
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${isSpeechListening ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`}></div>
                <span className="text-sm text-gray-300">
                  {isSpeechListening ? 'Voice Active' : 'Voice Ready'}
                </span>
              </div>
            )}
            {trackingEnabled && !interviewCompleted && (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-300">Progress:</span>
                <div className="w-32 bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${interviewProgress}%` }}
                  />
                </div>
                <span className="text-sm text-gray-300">{interviewProgress.toFixed(0)}%</span>
              </div>
            )}
            {totalQuestions > 0 && (
              <div className="text-sm text-gray-300">
                Questions: {answeredQuestions}/{totalQuestions}
              </div>
            )}
            <div className="flex items-center space-x-2">
              <Wifi className={`w-4 h-4 ${
                connectionQuality === 'good' ? 'text-green-500' : 
                connectionQuality === 'fair' ? 'text-yellow-500' : 'text-red-500'
              }`} />
              <span className="text-sm text-gray-300">{connectionQuality}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="text-white text-sm">
              {formatTime(elapsedTime)}
            </div>
            <div className="text-gray-400 text-sm">
              {currentTime.toLocaleTimeString()}
            </div>
            {isRecording && (
              <div className="flex items-center space-x-1 text-red-500">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-sm">REC</span>
              </div>
            )}
            <div className="flex items-center space-x-1">
              {networkQuality === 'good' ? (
                <Wifi className="w-4 h-4 text-green-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}
              {batteryLevel > 20 ? (
                <Battery className="w-4 h-4 text-green-500" />
              ) : (
                <BatteryLow className="w-4 h-4 text-red-500" />
              )}
            </div>
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex min-w-0">
          {/* Left side - Avatar/Interviewer */}
          <div className="basis-1/2 min-w-0 bg-black relative">
            {stream ? (
              <>
                <video
                  ref={avatarVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 left-4 bg-gray-900 bg-opacity-90 rounded-lg px-3 py-2">
                  <p className="text-white text-sm font-medium">AI Interviewer</p>
                  <p className="text-gray-400 text-xs">{interviewData?.company || 'Company'}</p>
                </div>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center">
                  <LoadingIcon />
                  <p className="text-gray-400 mt-4">Connecting to AI Interviewer...</p>
                  {debugLogs.length > 0 && (
                    <div className="mt-4 max-h-40 overflow-y-auto text-xs text-gray-500 text-left bg-gray-800 p-2 rounded">
                      {debugLogs.slice(-5).map((log, i) => (
                        <div key={i}>{log}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right side - Candidate */}
          <div className="basis-1/2 min-w-0 bg-gray-800 relative">
            {userStream ? (
              <>
                <video
                  ref={userVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {isIntegrityActive && (
                  <IntegrityMonitor
                    videoRef={userVideoRef}
                    token={interviewData?.token || ''}
                    enabled={true}
                    settings={integritySettings}
                    onViolation={handleIntegrityViolation}
                    onTerminate={handleIntegrityTermination}
                  />
                )}
                <div className="absolute bottom-4 left-4 bg-gray-900 bg-opacity-90 rounded-lg px-3 py-2">
                  <p className="text-white text-sm font-medium">{interviewData?.candidateName || 'You'}</p>
                  <p className="text-gray-400 text-xs">{interviewData?.position || 'Candidate'}</p>
                </div>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <VideoOff className="w-12 h-12 mx-auto mb-2" />
                  <p>Camera not available</p>
                </div>
              </div>
            )}
          </div>

          {/* Real-time Voice Transcript Panel */}
          {showVoiceTranscript && (
            <div className="w-96 bg-gray-900 border-l border-gray-700 flex flex-col">
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <h3 className="text-white font-medium">Live Transcript</h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={clearVoiceTranscript}
                    className="text-gray-400 hover:text-white text-sm"
                  >
                    Clear
                  </button>
                  <button
                    onClick={() => setShowVoiceTranscript(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    ×
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-96">
                {/* Transcript History */}
                {voiceTranscriptHistory.map((entry, index) => (
                  <div key={index} className={`p-3 rounded-lg ${
                    entry.speaker === 'user' 
                      ? 'bg-blue-900 bg-opacity-50 ml-4' 
                      : 'bg-green-900 bg-opacity-50 mr-4'
                  }`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-xs font-medium ${
                        entry.speaker === 'user' ? 'text-blue-300' : 'text-green-300'
                      }`}>
                        {entry.speaker === 'user' ? 'You' : 'AI Interviewer'}
                      </span>
                      <span className="text-xs text-gray-400">
                        {entry.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-white text-sm">{entry.text}</p>
                  </div>
                ))}
                
                {/* Current Interim Transcript */}
                {interimTranscript && (
                  <div className="p-3 rounded-lg bg-blue-900 bg-opacity-30 ml-4 border border-blue-500 border-opacity-50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-blue-300">You (speaking...)</span>
                      <div className="flex space-x-1">
                        <div className="w-1 h-1 bg-blue-400 rounded-full animate-pulse"></div>
                        <div className="w-1 h-1 bg-blue-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                        <div className="w-1 h-1 bg-blue-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                      </div>
                    </div>
                    <p className="text-white text-sm italic">{interimTranscript}</p>
                  </div>
                )}

                {/* Speech Error Display */}
                {speechError && (
                  <div className="p-3 rounded-lg bg-red-900 bg-opacity-50 border border-red-500 border-opacity-50">
                    <p className="text-red-300 text-sm">Speech recognition error: {speechError}</p>
                  </div>
                )}
              </div>

              {/* Voice Control Panel */}
              <div className="p-4 border-t border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-300">Voice Recognition</span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    isSpeechListening ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-400'
                  }`}>
                    {isSpeechListening ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                <Button
                  onClick={handleVoiceToggle}
                  className={`w-full ${
                    isSpeechListening 
                      ? 'bg-red-600 hover:bg-red-700' 
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                  disabled={!isSpeechSupported}
                >
                  {isSpeechListening ? (
                    <>
                      <MicOff className="w-4 h-4 mr-2" />
                      Stop Listening
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 mr-2" />
                      Start Listening
                    </>
                  )}
                </Button>

                {!isSpeechSupported && (
                  <p className="text-xs text-red-400 mt-2">
                    Speech recognition not supported in this browser
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Chat panel (if open) */}
          {showChat && (
            <div className="w-80 bg-gray-900 border-l border-gray-700 flex flex-col">
              <div className="p-4 border-b border-gray-700">
                <h3 className="text-white font-medium">Interview Chat</h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <Transcript messages={messages} />
              </div>
              <div className="p-4 border-t border-gray-700">
                <div className="flex space-x-2">
                  <Input
                    value={chatInput}
                    onChange={setChatInput}
                    placeholder="Type a message..."
                    className="flex-1 bg-gray-800 border-gray-700 text-white"
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <Button
                    onClick={handleSendMessage}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Send
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Participants panel (if open) */}
          {showParticipants && (
            <div className="w-80 bg-gray-900 border-l border-gray-700 p-4">
              <h3 className="text-white font-medium mb-4">Participants</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">AI</span>
                  </div>
                  <div>
                    <p className="text-white text-sm">AI Interviewer</p>
                    <p className="text-gray-400 text-xs">Host</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {interviewData?.candidateName?.charAt(0) || 'C'}
                    </span>
                  </div>
                  <div>
                    <p className="text-white text-sm">{interviewData?.candidateName || 'Candidate'}</p>
                    <p className="text-gray-400 text-xs">Participant</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Control bar */}
        <div className="bg-gray-800 border-t border-gray-700 px-4 py-3">
          <div className="flex items-center justify-between max-w-6xl mx-auto">
            <div className="flex items-center space-x-2">
              <Button
                onClick={toggleMuteProfessional}
                className={`p-3 rounded-full ${
                  isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </Button>
              <Button
                onClick={toggleVideoProfessional}
                className={`p-3 rounded-full ${
                  !isVideoOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </Button>
              <Button
                onClick={() => setShowChat(!showChat)}
                className="p-3 rounded-full bg-gray-700 hover:bg-gray-600"
              >
                <MessageSquare className="w-5 h-5" />
              </Button>
              <Button
                onClick={() => setShowParticipants(!showParticipants)}
                className="p-3 rounded-full bg-gray-700 hover:bg-gray-600"
              >
                <Users className="w-5 h-5" />
              </Button>
              <Button
                onClick={() => {}}
                className="p-3 rounded-full bg-gray-700 hover:bg-gray-600"
              >
                <Share2 className="w-5 h-5" />
              </Button>
              <Button
                onClick={toggleFullscreen}
                className="p-3 rounded-full bg-gray-700 hover:bg-gray-600"
              >
                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </Button>
              <Button
                onClick={() => setShowVoiceTranscript(!showVoiceTranscript)}
                className={`p-3 rounded-full ${
                  showVoiceTranscript ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                <Volume2 className="w-5 h-5" />
              </Button>
              <Button
                onClick={handleVoiceToggle}
                className={`p-3 rounded-full ${
                  isSpeechListening 
                    ? 'bg-green-600 hover:bg-green-700' 
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
                disabled={!isSpeechSupported}
              >
                {isSpeechListening ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </Button>
              <Button
                onClick={() => {}}
                className="p-3 rounded-full bg-gray-700 hover:bg-gray-600"
              >
                <MoreVertical className="w-5 h-5" />
              </Button>
            </div>

            <div className="flex items-center space-x-4">
              {/* Voice Status Indicator */}
              {isSpeechSupported && (
                <div className="flex items-center space-x-2 text-sm">
                  <div className={`w-2 h-2 rounded-full ${
                    isSpeechListening ? 'bg-green-500 animate-pulse' : 'bg-gray-500'
                  }`}></div>
                  <span className="text-gray-300">
                    {isSpeechListening ? 'Voice Active' : 'Voice Ready'}
                  </span>
                </div>
              )}

              <Button
                onClick={handleEndInterview}
                className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center space-x-2"
              >
                <PhoneOff className="w-5 h-5" />
                <span>End Interview</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Regular mode UI (non-interview)
  return (
    <div className="w-full h-full flex flex-col bg-black pb-20">
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Avatar pane */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full bg-zinc-900 border-r border-zinc-700">
          {sessionState !== StreamingAvatarSessionState.INACTIVE ? (
            <div className="w-full h-full">
              {stream && (
                <video
                  ref={mediaStream}
                  autoPlay
                  playsInline
                  muted={false}
                  className="w-full h-full object-cover"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              )}
            </div>
          ) : (
            <div className="w-full h-full p-4">
              <AvatarConfig config={config} onConfigChange={setConfig} />
            </div>
          )}
        </div>

        {/* Candidate pane */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full flex items-center justify-center bg-zinc-900 relative">
          {showTranscript ? (
            <Transcript messages={messages} />
          ) : userStream ? (
            <>
              <video ref={userVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            </>
          ) : (
            <div className="flex flex-col gap-2 items-center text-zinc-400">
              <Camera size={40} />
              Your camera is off
            </div>
          )}
        </div>
      </div>

      <div className="w-full h-20 bg-zinc-800 flex flex-row items-center justify-center px-6 border-t border-zinc-700 fixed bottom-0 left-0 right-0 z-50">
        {sessionState === StreamingAvatarSessionState.CONNECTED ? (
          <div className="flex flex-row gap-4 w-full max-w-4xl items-center justify-center">
            <Button
              onClick={() => setShowTranscript(!showTranscript)}
              className="bg-zinc-700 hover:bg-zinc-600 text-white px-4 py-2 rounded-full"
            >
              {showTranscript ? 'Show Video' : 'Show Transcript'}
            </Button>
            <Input
              value={chatInput}
              onChange={setChatInput}
              placeholder="Type your message..."
              className="flex-1 max-w-md"
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            />
            <Button onClick={handleSendMessage} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full">
              Send
            </Button>
            <Button onClick={toggleMute} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-full">
              {isMuted ? 'Unmute' : 'Mute'}
            </Button>
            <Button onClick={stopAvatar} className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded-full">
              End Session
            </Button>
            <AvatarControls />
          </div>
        ) : sessionState === StreamingAvatarSessionState.INACTIVE ? (
          <div className="flex flex-row gap-4">
            <Button 
              onClick={() => startSessionV2(true)} 
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-full"
            >
              Start with Voice
            </Button>
            <Button 
              onClick={() => startSessionV2(false)} 
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full"
            >
              Start Text Only
            </Button>
          </div>
        ) : (
          <LoadingIcon />
        )}
      </div>
    </div>
  );
}

export default function InteractiveAvatarWrapper() {
  return (
    <StreamingAvatarProvider basePath={process.env.NEXT_PUBLIC_BASE_API_URL}>
      <InteractiveAvatar />
    </StreamingAvatarProvider>
  );
}