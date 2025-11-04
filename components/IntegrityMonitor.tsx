// Enhanced IntegrityMonitor.tsx with Eye Contact and Voice Detection
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AlertTriangle, Shield, Camera, X, Smartphone, Users, Book, Eye, Mic, Volume2, VolumeX } from 'lucide-react';

// Enhanced configuration with new features
const ENHANCED_INTEGRITY_CONFIG = {
  checkInterval: 500,
  minConfidence: 0.4,
  maxPeopleAllowed: 1,
  prohibitedObjects: ['cell phone', 'book', 'laptop', 'tablet', 'notebook', 'remote', 'mouse', 'keyboard'],
  warningThreshold: 3,
  autoTerminate: true,
  debugMode: process.env.NODE_ENV === 'development',
  skipFrames: 2,
  detectionTimeout: 800,
  maxRetries: 3,
  retryDelay: 1000,
  
  // NEW: Eye contact detection settings
  eyeContactSettings: {
    enabled: true,
    checkInterval: 1000,
    minEyeContactDuration: 3000, // 3 seconds minimum
    maxLookAwayDuration: 8000, // 8 seconds maximum
    eyeContactThreshold: 0.6,
    facingForwardThreshold: 0.7,
    warningAfterLookAway: 5000, // Warning after 5 seconds
    terminateAfterLookAway: 15000, // Terminate after 15 seconds
  },
  
  // NEW: Voice detection settings
  voiceSettings: {
    enabled: true,
    proximityRadius: 20, // 20cm radius
    maxVoices: 1,
    voiceActivityThreshold: 0.3,
    multipleVoiceWarningDelay: 2000,
    backgroundNoiseThreshold: 0.2,
    checkInterval: 500,
    minSpeechDuration: 1000, // 1 second minimum
  }
};

interface EnhancedIntegrityMonitorProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  audioRef?: React.RefObject<HTMLAudioElement>;
  token: string;
  onViolation?: (violations: any[]) => void;
  onTerminate?: (reason: string) => void;
  enabled?: boolean;
  apiEndpoint?: string;
}

declare global {
  interface Window {
    cocoSsd: any;
    tf: any;
    blazeface: any;
  }
}

const EnhancedIntegrityMonitor: React.FC<EnhancedIntegrityMonitorProps> = ({ 
  videoRef, 
  audioRef,
  token, 
  onViolation, 
  onTerminate,
  enabled = true,
  apiEndpoint = '/api' 
}) => {
  const [violations, setViolations] = useState<any[]>([]);
  const [warningCount, setWarningCount] = useState(0);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [modelStatus, setModelStatus] = useState<'loading' | 'ready' | 'error' | 'inactive'>('inactive');
  const [lastDetection, setLastDetection] = useState<any>(null);
  const [showWarning, setShowWarning] = useState(false);
  const [debugInfo, setDebugInfo] = useState<any[]>([]);
  const [detectionActive, setDetectionActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'active' | 'blocked' | 'off'>('active');
  const [errorCount, setErrorCount] = useState(0);
  
  // NEW: Eye contact tracking states
  const [eyeContactStatus, setEyeContactStatus] = useState<'good' | 'warning' | 'poor'>('good');
  const [lastEyeContactTime, setLastEyeContactTime] = useState<number>(Date.now());
  const [lookAwayStartTime, setLookAwayStartTime] = useState<number | null>(null);
  const [eyeContactPercentage, setEyeContactPercentage] = useState<number>(100);
  const [faceModel, setFaceModel] = useState<any>(null);
  const [eyeContactViolations, setEyeContactViolations] = useState<number>(0);
  
  // NEW: Voice detection states
  const [voiceDetectionEnabled, setVoiceDetectionEnabled] = useState(false);
  const [activeVoices, setActiveVoices] = useState<number>(0);
  const [voiceViolations, setVoiceViolations] = useState<number>(0);
  const [backgroundNoiseLevel, setBackgroundNoiseLevel] = useState<number>(0);
  const [candidateVoiceActive, setCandidateVoiceActive] = useState(false);
  const [audioAnalyser, setAudioAnalyser] = useState<AnalyserNode | null>(null);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  
  const detectionInterval = useRef<NodeJS.Timeout | null>(null);
  const eyeContactInterval = useRef<NodeJS.Timeout | null>(null);
  const voiceInterval = useRef<NodeJS.Timeout | null>(null);
  const modelRef = useRef<any>(null);
  const faceModelRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastViolationTime = useRef<{ [key: string]: number }>({});
  const frameSkipCounter = useRef(0);
  const consecutiveFailures = useRef(0);
  const retryCount = useRef(0);
  const isUnmounting = useRef(false);
  const eyeContactHistory = useRef<number[]>([]);
  const voiceActivityHistory = useRef<number[]>([]);

  // Enhanced model initialization with face detection
  const initializeModels = useCallback(async (): Promise<any> => {
    if (isUnmounting.current) return null;
    
    setModelStatus('loading');
    
    // Wait for all required scripts
    let attempts = 0;
    const maxAttempts = 20;
    
    while ((!window.cocoSsd || !window.blazeface) && attempts < maxAttempts && !isUnmounting.current) {
      if (attempts % 4 === 0) {
        console.log(`[EnhancedIntegrityMonitor] Loading models... attempt ${attempts + 1}/${maxAttempts}`);
      }
      await new Promise(resolve => setTimeout(resolve, Math.min(500 * Math.pow(1.5, attempts / 4), 3000)));
      attempts++;
    }

    if (!window.cocoSsd || !window.blazeface) {
      console.error('[EnhancedIntegrityMonitor] Required models failed to load');
      setModelStatus('error');
      return null;
    }

    try {
      console.log('[EnhancedIntegrityMonitor] Initializing models...');
      
      // Load object detection model
      const objectModel = await window.cocoSsd.load({
        base: 'lite_mobilenet_v2'
      });
      
      // Load face detection model for eye contact
      const faceModel = await window.blazeface.load();
      
      if (isUnmounting.current) return null;
      
      modelRef.current = objectModel;
      faceModelRef.current = faceModel;
      setFaceModel(faceModel);
      setModelStatus('ready');
      
      console.log('[EnhancedIntegrityMonitor] âœ… All models loaded successfully');
      
      return { objectModel, faceModel };
    } catch (error) {
      console.error('[EnhancedIntegrityMonitor] Failed to load models:', error);
      setModelStatus('error');
      return null;
    }
  }, []);

  // NEW: Eye contact detection function
  const detectEyeContact = useCallback(async (faceModel: any, video: HTMLVideoElement) => {
    if (!faceModel || !video || isUnmounting.current) return null;

    try {
      const predictions = await faceModel.estimateFaces(video);
      
      if (!predictions || predictions.length === 0) {
        return { hasEyeContact: false, reason: 'no_face_detected', confidence: 0 };
      }

      const face = predictions[0]; // Focus on primary face
      
      // Check if face is present and facing forward
      if (!face.landmarks) {
        return { hasEyeContact: false, reason: 'no_landmarks', confidence: face.probability || 0 };
      }

      // Get eye landmarks (simplified approach)
      const leftEye = face.landmarks[0];  // Left eye
      const rightEye = face.landmarks[1]; // Right eye
      const nose = face.landmarks[2];     // Nose tip
      
      if (!leftEye || !rightEye || !nose) {
        return { hasEyeContact: false, reason: 'incomplete_landmarks', confidence: face.probability || 0 };
      }

      // Calculate eye contact metrics
      const eyeDistance = Math.sqrt(
        Math.pow(rightEye[0] - leftEye[0], 2) + 
        Math.pow(rightEye[1] - leftEye[1], 2)
      );
      
      // Check if face is roughly facing forward (simplified)
      const eyeCenter = [(leftEye[0] + rightEye[0]) / 2, (leftEye[1] + rightEye[1]) / 2];
      const noseToEyeCenter = Math.abs(nose[0] - eyeCenter[0]);
      const facingForwardScore = 1 - (noseToEyeCenter / (eyeDistance / 2));
      
      // Simple eye contact estimation (facing camera + reasonable eye position)
      const eyeContactScore = Math.min(
        facingForwardScore,
        face.probability || 0,
        eyeDistance > 10 ? 1 : eyeDistance / 10 // Penalize if eyes too close (looking down)
      );

      const hasGoodEyeContact = eyeContactScore >= ENHANCED_INTEGRITY_CONFIG.eyeContactSettings.eyeContactThreshold;
      
      return {
        hasEyeContact: hasGoodEyeContact,
        eyeContactScore: eyeContactScore,
        facingForwardScore: facingForwardScore,
        confidence: face.probability || 0,
        reason: hasGoodEyeContact ? 'good_eye_contact' : 'poor_eye_contact',
        landmarks: { leftEye, rightEye, nose, eyeCenter }
      };
    } catch (error) {
      console.error('[EnhancedIntegrityMonitor] Eye contact detection error:', error);
      return null;
    }
  }, []);

  // NEW: Voice proximity detection function  
  const initializeVoiceDetection = useCallback(async () => {
    if (!videoRef.current || !videoRef.current.srcObject) return;

    try {
      const stream = videoRef.current.srcObject as MediaStream;
      const audioTracks = stream.getAudioTracks();
      
      if (audioTracks.length === 0) {
        console.warn('[EnhancedIntegrityMonitor] No audio tracks available for voice detection');
        return;
      }

      // Create audio context for analysis
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = context.createAnalyser();
      const source = context.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      
      setAudioContext(context);
      setAudioAnalyser(analyser);
      setVoiceDetectionEnabled(true);
      
      console.log('[EnhancedIntegrityMonitor] âœ… Voice detection initialized');
    } catch (error) {
      console.error('[EnhancedIntegrityMonitor] Voice detection setup failed:', error);
    }
  }, [videoRef]);

  // NEW: Analyze voice activity and proximity
  const analyzeVoiceActivity = useCallback(() => {
    if (!audioAnalyser || !voiceDetectionEnabled) return null;

    const bufferLength = audioAnalyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    audioAnalyser.getByteFrequencyData(dataArray);
    
    // Calculate voice activity levels
    let sum = 0;
    let voiceFrequencyPower = 0;
    
    for (let i = 0; i < bufferLength; i++) {
      sum += dataArray[i];
      // Focus on human voice frequency range (85Hz - 255Hz roughly maps to bins 2-8 in our setup)
      if (i >= 2 && i <= 8) {
        voiceFrequencyPower += dataArray[i];
      }
    }
    
    const averageVolume = sum / bufferLength / 255; // Normalize to 0-1
    const voiceActivity = voiceFrequencyPower / (7 * 255); // Normalize voice frequency power
    
    // Estimate voice proximity (simplified - in reality you'd need more sophisticated spatial audio)
    // We'll use amplitude as a proxy for proximity
    const proximityScore = Math.min(averageVolume * 2, 1); // Boost for closer voices
    
    // Detect multiple voices by analyzing frequency distribution
    const frequencyVariance = calculateFrequencyVariance(dataArray);
    const estimatedVoiceCount = frequencyVariance > 0.3 ? 2 : (voiceActivity > 0.1 ? 1 : 0);
    
    // Update states
    setCandidateVoiceActive(voiceActivity > ENHANCED_INTEGRITY_CONFIG.voiceSettings.voiceActivityThreshold);
    setActiveVoices(estimatedVoiceCount);
    setBackgroundNoiseLevel(averageVolume);
    
    // Track history
    voiceActivityHistory.current.push(voiceActivity);
    if (voiceActivityHistory.current.length > 10) {
      voiceActivityHistory.current.shift();
    }
    
    return {
      voiceActivity,
      proximityScore,
      estimatedVoiceCount,
      backgroundNoise: averageVolume,
      isCandidate: proximityScore > 0.7 && estimatedVoiceCount === 1
    };
  }, [audioAnalyser, voiceDetectionEnabled]);

  // Helper function for voice analysis
  const calculateFrequencyVariance = (dataArray: Uint8Array): number => {
    const values = Array.from(dataArray);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    return Math.sqrt(variance) / 255; // Normalize
  };

  // Enhanced violation checking with new features
  const checkEnhancedViolations = useCallback((predictions: any[], eyeContactData: any, voiceData: any) => {
    const detectedViolations: any[] = [];
    const now = Date.now();
    
    // Existing object and person detection (keep your current logic)
    if (!predictions || predictions.length === 0) {
      const lastPersonCheck = lastViolationTime.current['no_person'] || 0;
      if (now - lastPersonCheck > 3000 && cameraStatus === 'active') {
        detectedViolations.push({
          type: 'no_person',
          count: 0,
          details: 'No person detected in frame',
          confidence: 1.0,
          severity: 'medium',
          timestamp: now
        });
        lastViolationTime.current['no_person'] = now;
      }
      return detectedViolations;
    }
    
    const people = predictions.filter(p => 
      p && p.class === 'person' && p.score >= ENHANCED_INTEGRITY_CONFIG.minConfidence
    );
    
    if (people.length > ENHANCED_INTEGRITY_CONFIG.maxPeopleAllowed) {
      const lastTime = lastViolationTime.current['multiple_people'] || 0;
      if (now - lastTime > 2000) {
        detectedViolations.push({
          type: 'multiple_people',
          count: people.length,
          details: `${people.length} people detected (only 1 allowed)`,
          confidence: Math.max(...people.map(p => p.score)),
          severity: 'high',
          timestamp: now
        });
        lastViolationTime.current['multiple_people'] = now;
      }
    }

    // Check prohibited objects (existing logic)
    const objectMappings = new Map([
      ['cell phone', 'cell phone'],
      ['remote', 'cell phone'],
      ['book', 'book'],
      ['laptop', 'laptop'],
      ['tv', 'laptop'],
      ['tvmonitor', 'laptop'],
    ]);

    for (const prediction of predictions) {
      if (!prediction || prediction.score < ENHANCED_INTEGRITY_CONFIG.minConfidence) continue;
      
      const detectedClass = (prediction.class || '').toLowerCase();
      const mappedObject = objectMappings.get(detectedClass);
      
      if (mappedObject && ENHANCED_INTEGRITY_CONFIG.prohibitedObjects.includes(mappedObject)) {
        const violationKey = `object_${mappedObject}`;
        const lastTime = lastViolationTime.current[violationKey] || 0;
        
        if (now - lastTime > 2000) {
          detectedViolations.push({
            type: 'prohibited_object',
            object: mappedObject,
            detected: detectedClass,
            details: `${mappedObject} detected (not allowed)`,
            confidence: prediction.score,
            bbox: prediction.bbox,
            severity: mappedObject === 'cell phone' ? 'high' : 'medium',
            timestamp: now
          });
          lastViolationTime.current[violationKey] = now;
          break;
        }
      }
    }

    // NEW: Check eye contact violations
    if (ENHANCED_INTEGRITY_CONFIG.eyeContactSettings.enabled && eyeContactData) {
      if (!eyeContactData.hasEyeContact) {
        if (!lookAwayStartTime) {
          setLookAwayStartTime(now);
        } else {
          const lookAwayDuration = now - lookAwayStartTime;
          
          // Warning after 5 seconds of looking away
          if (lookAwayDuration > ENHANCED_INTEGRITY_CONFIG.eyeContactSettings.warningAfterLookAway) {
            const lastTime = lastViolationTime.current['poor_eye_contact'] || 0;
            if (now - lastTime > 3000) {
              detectedViolations.push({
                type: 'poor_eye_contact',
                details: `Looking away for ${Math.round(lookAwayDuration / 1000)} seconds`,
                confidence: 1 - eyeContactData.eyeContactScore,
                severity: lookAwayDuration > 10000 ? 'high' : 'medium',
                timestamp: now,
                duration: lookAwayDuration
              });
              lastViolationTime.current['poor_eye_contact'] = now;
              setEyeContactViolations(prev => prev + 1);
            }
          }
        }
        setEyeContactStatus('poor');
      } else {
        // Good eye contact - reset timer
        if (lookAwayStartTime) {
          setLookAwayStartTime(null);
          setLastEyeContactTime(now);
        }
        setEyeContactStatus('good');
      }
      
      // Calculate eye contact percentage
      eyeContactHistory.current.push(eyeContactData.hasEyeContact ? 1 : 0);
      if (eyeContactHistory.current.length > 30) { // Keep last 30 readings
        eyeContactHistory.current.shift();
      }
      const avgEyeContact = eyeContactHistory.current.reduce((a, b) => a + b, 0) / eyeContactHistory.current.length;
      setEyeContactPercentage(Math.round(avgEyeContact * 100));
    }

    // NEW: Check voice violations
    if (ENHANCED_INTEGRITY_CONFIG.voiceSettings.enabled && voiceData) {
      // Multiple voices detected
      if (voiceData.estimatedVoiceCount > 1) {
        const lastTime = lastViolationTime.current['multiple_voices'] || 0;
        if (now - lastTime > ENHANCED_INTEGRITY_CONFIG.voiceSettings.multipleVoiceWarningDelay) {
          detectedViolations.push({
            type: 'multiple_voices',
            count: voiceData.estimatedVoiceCount,
            details: `${voiceData.estimatedVoiceCount} voices detected (only candidate allowed)`,
            confidence: voiceData.voiceActivity,
            severity: 'high',
            timestamp: now
          });
          lastViolationTime.current['multiple_voices'] = now;
          setVoiceViolations(prev => prev + 1);
        }
      }
      
      // Voice too far (low proximity score)
      if (voiceData.voiceActivity > 0.1 && voiceData.proximityScore < 0.3) {
        const lastTime = lastViolationTime.current['voice_too_far'] || 0;
        if (now - lastTime > 5000) {
          detectedViolations.push({
            type: 'voice_proximity',
            details: 'Voice detected from too far away',
            confidence: 1 - voiceData.proximityScore,
            severity: 'medium',
            timestamp: now
          });
          lastViolationTime.current['voice_too_far'] = now;
        }
      }
    }

    return detectedViolations;
  }, [cameraStatus, lookAwayStartTime]);

  // Enhanced detection loop
  const performEnhancedDetection = useCallback(async () => {
    if (!modelRef.current || !videoRef.current || detectionActive || isUnmounting.current) {
      return null;
    }

    frameSkipCounter.current++;
    if (frameSkipCounter.current % ENHANCED_INTEGRITY_CONFIG.skipFrames !== 0) {
      return null;
    }

    try {
      setDetectionActive(true);
      
      const video = videoRef.current;
      const videoReady = video.readyState >= 2 || 
                        (video.srcObject && (video.srcObject as MediaStream).active);
      
      if (!videoReady) {
        consecutiveFailures.current++;
        if (consecutiveFailures.current > 5) {
          setCameraStatus('off');
        }
        setDetectionActive(false);
        return null;
      }

      // Object detection
      const objectDetections = await modelRef.current.detect(video);
      
      // Eye contact detection
      let eyeContactData = null;
      if (faceModelRef.current) {
        eyeContactData = await detectEyeContact(faceModelRef.current, video);
      }
      
      // Voice analysis
      const voiceData = analyzeVoiceActivity();
      
      consecutiveFailures.current = 0;
      setCameraStatus('active');
      setErrorCount(0);
      
      setDetectionActive(false);
      
      // Debug information
      if (ENHANCED_INTEGRITY_CONFIG.debugMode) {
        const debugData = [
          ...objectDetections.map((p: any) => ({
            class: p.class,
            score: (p.score * 100).toFixed(1) + '%',
            type: 'object'
          })),
          ...(eyeContactData ? [{
            class: 'eye_contact',
            score: ((eyeContactData.eyeContactScore ?? 0) * 100).toFixed(1) + '%',
            type: 'eye_contact'
          }] : []),
          ...(voiceData ? [{
            class: 'voice_activity',
            score: (voiceData.voiceActivity * 100).toFixed(1) + '%',
            type: 'voice'
          }] : [])
        ];
        setDebugInfo(debugData);
      }
      
      return { objectDetections, eyeContactData, voiceData };
    } catch (error) {
      console.error('[EnhancedIntegrityMonitor] Enhanced detection error:', error);
      setDetectionActive(false);
      consecutiveFailures.current++;
      setErrorCount(prev => prev + 1);
      return null;
    }
  }, [detectionActive, errorCount, detectEyeContact, analyzeVoiceActivity]);

  // Enhanced drawing with eye contact and voice visualization
  const drawEnhancedDetections = useCallback((detectionData: any) => {
    if (!canvasRef.current || !videoRef.current || isUnmounting.current || !detectionData) return;
    
    requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const video = videoRef.current;
      
      if (!ctx || !video || !canvas) return;
      
      const videoWidth = video.videoWidth || video.clientWidth;
      const videoHeight = video.videoHeight || video.clientHeight;
      
      if (canvas.width !== videoWidth || canvas.height !== videoHeight) {
        canvas.width = videoWidth;
        canvas.height = videoHeight;
      }
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const { objectDetections, eyeContactData, voiceData } = detectionData;
      
      // Draw object detection boxes (existing logic)
      if (objectDetections) {
        ctx.lineWidth = 3;
        ctx.font = 'bold 14px Arial';
        
        objectDetections.forEach((prediction: any) => {
          if (!prediction || !prediction.bbox) return;
          
          const [x, y, width, height] = prediction.bbox;
          
          if (prediction.class === 'person') {
            ctx.strokeStyle = '#10B981';
          } else if (ENHANCED_INTEGRITY_CONFIG.prohibitedObjects.some(item => 
            (prediction.class || '').toLowerCase().includes(item))) {
            ctx.strokeStyle = '#EF4444';
          } else {
            ctx.strokeStyle = '#6B7280';
          }
          
          ctx.strokeRect(x, y, width, height);
          
          const label = `${prediction.class} ${Math.round(prediction.score * 100)}%`;
          const textWidth = ctx.measureText(label).width;
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fillRect(x, y - 25, textWidth + 10, 25);
          ctx.fillStyle = 'white';
          ctx.fillText(label, x + 5, y - 20);
        });
      }
      
      // NEW: Draw eye contact indicators
      if (eyeContactData && eyeContactData.landmarks) {
        const { leftEye, rightEye, nose } = eyeContactData.landmarks;
        
        // Draw eye landmarks
        ctx.fillStyle = eyeContactData.hasEyeContact ? '#10B981' : '#EF4444';
        ctx.beginPath();
        ctx.arc(leftEye[0], leftEye[1], 3, 0, 2 * Math.PI);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(rightEye[0], rightEye[1], 3, 0, 2 * Math.PI);
        ctx.fill();
        
        // Draw eye contact status
        ctx.fillStyle = eyeContactData.hasEyeContact ? '#10B981' : '#EF4444';
        ctx.font = 'bold 16px Arial';
        const statusText = eyeContactData.hasEyeContact ? 'ðŸ‘ï¸ Good Eye Contact' : 'ðŸ‘ï¸ Poor Eye Contact';
        ctx.fillText(statusText, 10, 30);
        
        // Draw eye contact score
        ctx.fillStyle = 'white';
        ctx.font = '12px Arial';
        ctx.fillText(`Score: ${(eyeContactData.eyeContactScore * 100).toFixed(1)}%`, 10, 50);
      }
      
      // NEW: Draw voice activity indicators
      if (voiceData) {
        const voiceIndicatorY = canvas.height - 80;
        
        // Voice activity bar
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(10, voiceIndicatorY, 200, 60);
        
        // Voice level bar
        const voiceBarWidth = voiceData.voiceActivity * 180;
        ctx.fillStyle = candidateVoiceActive ? '#10B981' : '#6B7280';
        ctx.fillRect(20, voiceIndicatorY + 10, voiceBarWidth, 20);
        
        // Voice count indicator
        ctx.fillStyle = activeVoices <= 1 ? '#10B981' : '#EF4444';
        ctx.font = 'bold 14px Arial';
        ctx.fillText(`ðŸŽ¤ Voices: ${activeVoices}`, 20, voiceIndicatorY + 45);
        
        // Proximity indicator
        ctx.fillStyle = voiceData.proximityScore > 0.7 ? '#10B981' : '#F59E0B';
        ctx.fillText(`ðŸ“ ${voiceData.proximityScore > 0.7 ? 'Near' : 'Far'}`, 120, voiceIndicatorY + 45);
      }
    });
  }, [cameraStatus, candidateVoiceActive, activeVoices]);

  // Enhanced monitoring loop
  const startEnhancedMonitoring = useCallback(async () => {
    if (!enabled || !videoRef?.current || isUnmounting.current) {
      console.log('[EnhancedIntegrityMonitor] Cannot start enhanced monitoring');
      return;
    }

    console.log('[EnhancedIntegrityMonitor] Starting enhanced integrity monitoring...');
    
    // Initialize all models
    const models = await initializeModels();
    if (!models) {
      console.error('[EnhancedIntegrityMonitor] Failed to initialize models');
      return;
    }

    // Initialize voice detection
    await initializeVoiceDetection();

    setIsMonitoring(true);

    // Clear any existing intervals
    if (detectionInterval.current) {
      clearInterval(detectionInterval.current);
    }

    // Main detection loop
    detectionInterval.current = setInterval(async () => {
      if (!modelRef.current || !videoRef.current || isUnmounting.current) return;
      
      try {
        const detectionData = await performEnhancedDetection();
        
        if (detectionData) {
          // Draw enhanced visualizations
          if (ENHANCED_INTEGRITY_CONFIG.debugMode) {
            drawEnhancedDetections(detectionData);
          }
          
          // Check all violations
          const currentViolations = checkEnhancedViolations(
            detectionData.objectDetections,
            detectionData.eyeContactData,
            detectionData.voiceData
          );
          
          if (currentViolations.length > 0) {
            console.log('[EnhancedIntegrityMonitor] Enhanced violations:', currentViolations);
            
            setLastDetection({
              ...detectionData,
              violations: currentViolations,
              timestamp: new Date().toISOString()
            });

            setViolations(prev => [...prev, ...currentViolations]);
            
            // Log violations
            currentViolations.forEach(violation => logViolation(violation));

            // Update warning count
            setWarningCount(prev => {
              const newCount = prev + 1;
              
              setShowWarning(true);
              setTimeout(() => setShowWarning(false), 5000);

              // Check termination
              if (ENHANCED_INTEGRITY_CONFIG.autoTerminate && newCount >= ENHANCED_INTEGRITY_CONFIG.warningThreshold) {
                const terminationReason = currentViolations.map(v => v.details).join(', ');
                handleTermination(`Interview terminated: ${terminationReason}`);
              }

              return newCount;
            });

            if (onViolation) {
              onViolation(currentViolations);
            }
          }
        }
      } catch (error) {
        console.error('[EnhancedIntegrityMonitor] Enhanced loop error:', error);
        setErrorCount(prev => prev + 1);
      }
    }, ENHANCED_INTEGRITY_CONFIG.checkInterval);
  }, [enabled, videoRef, initializeModels, initializeVoiceDetection, performEnhancedDetection, 
      drawEnhancedDetections, checkEnhancedViolations, onViolation]);

  // Enhanced script loading
  const loadEnhancedScripts = useCallback(() => {
    if (isUnmounting.current) return;
    
    console.log('[EnhancedIntegrityMonitor] Loading enhanced AI scripts...');
    
    // Load TensorFlow
    const tfScript = document.createElement('script');
    tfScript.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.11.0/dist/tf.min.js';
    tfScript.async = true;
    
    tfScript.onload = () => {
      console.log('[EnhancedIntegrityMonitor] âœ… TensorFlow loaded');
      
      // Load COCO-SSD
      const cocoScript = document.createElement('script');
      cocoScript.src = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.2/dist/coco-ssd.min.js';
      cocoScript.async = true;
      
      cocoScript.onload = () => {
        console.log('[EnhancedIntegrityMonitor] âœ… COCO-SSD loaded');
        
        // Load BlazeFace for eye contact detection
        const blazefaceScript = document.createElement('script');
        blazefaceScript.src = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/blazeface@0.0.7/dist/blazeface.min.js';
        blazefaceScript.async = true;
        
        blazefaceScript.onload = () => {
          console.log('[EnhancedIntegrityMonitor] âœ… BlazeFace loaded');
          setTimeout(() => initializeModels(), 500);
        };
        
        blazefaceScript.onerror = (error) => {
          console.error('[EnhancedIntegrityMonitor] âŒ BlazeFace loading failed:', error);
          setModelStatus('error');
        };
        
        document.head.appendChild(blazefaceScript);
      };
      
      cocoScript.onerror = (error) => {
        console.error('[EnhancedIntegrityMonitor] âŒ COCO-SSD loading failed:', error);
        setModelStatus('error');
      };
      
      document.head.appendChild(cocoScript);
    };
    
    tfScript.onerror = (error) => {
      console.error('[EnhancedIntegrityMonitor] âŒ TensorFlow loading failed:', error);
      setModelStatus('error');
    };
    
    document.head.appendChild(tfScript);
  }, [initializeModels]);

  // Enhanced violation logging
  const logViolation = useCallback(async (violation: any) => {
    if (isUnmounting.current) return;
    
    console.log('[EnhancedIntegrityMonitor] Logging enhanced violation:', violation);
    
    const enhancedViolationData = {
      ...violation,
      session_info: {
        timestamp: new Date().toISOString(),
        warningCount: warningCount + 1,
        sessionId: token,
        userAgent: navigator.userAgent,
        screenResolution: `${window.screen.width}x${window.screen.height}`
      },
      eye_contact_stats: {
        current_status: eyeContactStatus,
        percentage: eyeContactPercentage,
        violations_count: eyeContactViolations
      },
      voice_stats: {
        active_voices: activeVoices,
        candidate_voice_active: candidateVoiceActive,
        background_noise: backgroundNoiseLevel,
        violations_count: voiceViolations
      }
    };
    
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify(enhancedViolationData)], { type: 'application/json' });
        navigator.sendBeacon(`${apiEndpoint}/log-enhanced-violation/${token}`, blob);
      } else {
        await fetch(`${apiEndpoint}/log-enhanced-violation/${token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(enhancedViolationData),
          keepalive: true
        });
      }
    } catch (error) {
      console.error('[EnhancedIntegrityMonitor] Failed to log enhanced violation:', error);
    }
  }, [token, warningCount, eyeContactStatus, eyeContactPercentage, eyeContactViolations, 
      activeVoices, candidateVoiceActive, backgroundNoiseLevel, voiceViolations, apiEndpoint]);

  // Enhanced termination handler
  const handleTermination = useCallback(async (reason: string) => {
    if (isUnmounting.current) return;
    
    console.log('[EnhancedIntegrityMonitor] Enhanced termination:', reason);
    setIsMonitoring(false);
    
    if (detectionInterval.current) {
      clearInterval(detectionInterval.current);
      detectionInterval.current = null;
    }
    
    const enhancedTerminationData = {
      reason,
      violations: violations.slice(-10),
      eye_contact_summary: {
        average_percentage: eyeContactPercentage,
        total_violations: eyeContactViolations,
        final_status: eyeContactStatus
      },
      voice_summary: {
        total_violations: voiceViolations,
        final_voice_count: activeVoices,
        background_noise_level: backgroundNoiseLevel
      },
      session_summary: {
        total_violations: violations.length,
        timestamp: new Date().toISOString(),
        session_duration: Date.now() - (violations[0]?.timestamp || Date.now())
      }
    };
    
    // Send termination data
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(enhancedTerminationData)], { type: 'application/json' });
      navigator.sendBeacon(`${apiEndpoint}/terminate-enhanced-interview/${token}`, blob);
    }

    if (onTerminate) {
      onTerminate(reason);
    } else {
      setTimeout(() => {
        window.location.href = `/interview-terminated?reason=${encodeURIComponent(reason)}`;
      }, 100);
    }
  }, [token, violations, eyeContactPercentage, eyeContactViolations, voiceViolations, 
      activeVoices, backgroundNoiseLevel, eyeContactStatus, onTerminate, apiEndpoint]);

  // Initialize on mount
  useEffect(() => {
    if (!enabled) return;

    isUnmounting.current = false;
    console.log('[EnhancedIntegrityMonitor] Enhanced component mounted, initializing...');
    loadEnhancedScripts();

    return () => {
      console.log('[EnhancedIntegrityMonitor] Enhanced component unmounting...');
      isUnmounting.current = true;
      
      if (detectionInterval.current) {
        clearInterval(detectionInterval.current);
        detectionInterval.current = null;
      }
      
      if (eyeContactInterval.current) {
        clearInterval(eyeContactInterval.current);
        eyeContactInterval.current = null;
      }
      
      if (voiceInterval.current) {
        clearInterval(voiceInterval.current);
        voiceInterval.current = null;
      }
      
      // Clean up audio context
      if (audioContext) {
        audioContext.close();
      }
      
      setIsMonitoring(false);
      
      // Clean up models
      if (modelRef.current && modelRef.current.dispose) {
        try {
          modelRef.current.dispose();
        } catch (e) {
          console.error('[EnhancedIntegrityMonitor] Error disposing object model:', e);
        }
      }
      
      if (faceModelRef.current && faceModelRef.current.dispose) {
        try {
          faceModelRef.current.dispose();
        } catch (e) {
          console.error('[EnhancedIntegrityMonitor] Error disposing face model:', e);
        }
      }
      
      modelRef.current = null;
      faceModelRef.current = null;
    };
  }, [enabled, loadEnhancedScripts]);

  // Start enhanced monitoring when ready
  useEffect(() => {
    if (modelStatus === 'ready' && enabled && !isMonitoring && !isUnmounting.current) {
      startEnhancedMonitoring();
    }
  }, [modelStatus, enabled, isMonitoring, startEnhancedMonitoring]);

  // Get enhanced status info
  const getEnhancedStatusInfo = () => {
    if (cameraStatus === 'off') return { color: 'bg-red-500', text: 'Camera Off', icon: Camera };
    if (cameraStatus === 'blocked') return { color: 'bg-orange-500', text: 'Camera Blocked', icon: AlertTriangle };
    if (isMonitoring) return { color: 'bg-green-500', text: 'Enhanced Monitoring', icon: Shield };
    if (modelStatus === 'loading') return { color: 'bg-yellow-500', text: 'Loading Models...', icon: Camera };
    if (modelStatus === 'ready') return { color: 'bg-blue-500', text: 'Ready', icon: Shield };
    if (modelStatus === 'error') return { color: 'bg-red-500', text: 'Model Error', icon: AlertTriangle };
    return { color: 'bg-gray-500', text: 'Inactive', icon: Shield };
  };

  const statusInfo = getEnhancedStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <>
      {/* Enhanced Monitoring Status Badge */}
      <div className="absolute top-4 right-4 z-50">
        <div className={`flex items-center gap-2 px-3 py-2 rounded-full ${statusInfo.color} text-white text-sm font-semibold shadow-lg`}>
          <StatusIcon className="w-4 h-4" />
          {statusInfo.text}
          {detectionActive && (
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          )}
          {errorCount > 0 && (
            <span className="text-xs opacity-75">({errorCount})</span>
          )}
        </div>
      </div>

      {/* Enhanced Status Panel */}
      <div className="absolute top-4 left-4 z-50 space-y-2">
        {/* Warning Count */}
        {warningCount > 0 && (
          <div className="bg-yellow-500 text-white px-3 py-2 rounded-lg shadow-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-semibold">
                Warnings: {warningCount}/{ENHANCED_INTEGRITY_CONFIG.warningThreshold}
              </span>
            </div>
          </div>
        )}

        {/* Eye Contact Status */}
        {ENHANCED_INTEGRITY_CONFIG.eyeContactSettings.enabled && (
          <div className={`px-3 py-2 rounded-lg shadow-lg text-white ${
            eyeContactStatus === 'good' ? 'bg-green-600' : 
            eyeContactStatus === 'warning' ? 'bg-yellow-600' : 'bg-red-600'
          }`}>
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              <span className="text-sm font-semibold">
                Eye Contact: {eyeContactPercentage}%
              </span>
            </div>
          </div>
        )}

        {/* Voice Status */}
        {voiceDetectionEnabled && (
          <div className={`px-3 py-2 rounded-lg shadow-lg text-white ${
            activeVoices <= 1 && candidateVoiceActive ? 'bg-green-600' : 
            activeVoices > 1 ? 'bg-red-600' : 'bg-gray-600'
          }`}>
            <div className="flex items-center gap-2">
              {candidateVoiceActive ? <Mic className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span className="text-sm font-semibold">
                Voices: {activeVoices} {candidateVoiceActive ? '(Active)' : '(Silent)'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Enhanced Debug Panel */}
      {ENHANCED_INTEGRITY_CONFIG.debugMode && (
        <div className="absolute bottom-4 left-4 z-50 bg-black bg-opacity-75 text-white p-3 rounded-lg max-w-xs">
          <div className="text-xs font-mono space-y-1">
            <div className="font-bold mb-2">Enhanced Detection Debug:</div>
            
            {/* Object Detection */}
            <div className="text-blue-400">Objects:</div>
            {debugInfo.filter(item => item.type === 'object').map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{item.class}:</span>
                <span>{item.score}</span>
              </div>
            ))}
            
            {/* Eye Contact */}
            {debugInfo.filter(item => item.type === 'eye_contact').length > 0 && (
              <>
                <div className="text-green-400 mt-2">Eye Contact:</div>
                {debugInfo.filter(item => item.type === 'eye_contact').map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{item.class}:</span>
                    <span>{item.score}</span>
                  </div>
                ))}
              </>
            )}
            
            {/* Voice Activity */}
            {debugInfo.filter(item => item.type === 'voice').length > 0 && (
              <>
                <div className="text-purple-400 mt-2">Voice:</div>
                {debugInfo.filter(item => item.type === 'voice').map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{item.class}:</span>
                    <span>{item.score}</span>
                  </div>
                ))}
              </>
            )}
            
            {/* Error Count */}
            {errorCount > 0 && (
              <div className="text-yellow-400 mt-2">Errors: {errorCount}</div>
            )}
          </div>
        </div>
      )}

      {/* Enhanced Detection Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full pointer-events-none"
        style={{ 
          display: ENHANCED_INTEGRITY_CONFIG.debugMode ? 'block' : 'none',
          zIndex: 30,
          opacity: 0.8
        }}
      />

      {/* Enhanced Warning Modal */}
      {showWarning && lastDetection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-2xl animate-bounce">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-red-100 p-3 rounded-full">
                <AlertTriangle className="w-8 h-8 text-red-600 animate-pulse" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">Interview Violation Detected!</h3>
                <p className="text-sm text-gray-600">
                  Warning {warningCount} of {ENHANCED_INTEGRITY_CONFIG.warningThreshold}
                </p>
              </div>
            </div>
            
            <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
              {lastDetection.violations.map((violation: any, idx: number) => (
                <div key={idx} className="bg-red-50 border-l-4 border-red-500 p-3">
                  <div className="flex items-center gap-2">
                    {violation.type === 'poor_eye_contact' && <Eye className="w-5 h-5 text-red-600" />}
                    {violation.type === 'multiple_voices' && <Volume2 className="w-5 h-5 text-red-600" />}
                    {violation.type === 'voice_proximity' && <Mic className="w-5 h-5 text-red-600" />}
                    {violation.type === 'camera_issue' && <Camera className="w-5 h-5 text-red-600" />}
                    {violation.type === 'no_person' && <Users className="w-5 h-5 text-red-600" />}
                    {violation.object === 'cell phone' && <Smartphone className="w-5 h-5 text-red-600" />}
                    {violation.type === 'multiple_people' && <Users className="w-5 h-5 text-red-600" />}
                    {violation.object === 'book' && <Book className="w-5 h-5 text-red-600" />}
                    <div className="flex-1">
                      <p className="text-red-800 font-semibold">{violation.details}</p>
                      {violation.confidence && (
                        <p className="text-red-600 text-sm">
                          Confidence: {Math.round(violation.confidence * 100)}%
                        </p>
                      )}
                      {violation.duration && (
                        <p className="text-red-600 text-sm">
                          Duration: {Math.round(violation.duration / 1000)}s
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-4">
              <p className="text-yellow-800 text-sm font-medium">
                ðŸš¨ {ENHANCED_INTEGRITY_CONFIG.warningThreshold - warningCount} more warning(s) before automatic termination.
              </p>
              <p className="text-yellow-700 text-xs mt-1">
                Please ensure you follow ALL interview guidelines:
                <br />â€¢ Maintain eye contact with the camera
                <br />â€¢ Only one person in frame  
                <br />â€¢ No phones or electronic devices
                <br />â€¢ No books or reference materials
                <br />â€¢ Only your voice should be audible
                <br />â€¢ Keep camera on and uncovered
              </p>
            </div>

            <button
              onClick={() => setShowWarning(false)}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              I Understand - Continue Interview
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default EnhancedIntegrityMonitor;