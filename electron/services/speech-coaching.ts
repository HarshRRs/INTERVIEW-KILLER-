/**
 * Speech Coaching Service
 * Real-time analysis for pace, fillers, and confidence feedback
 */

import { logger } from './logger';

// Filler words to detect (42 languages coverage)
const FILLER_WORDS: Record<string, string[]> = {
  // Western European
  en: ['um', 'uh', 'er', 'ah', 'like', 'you know', 'basically', 'actually', 'literally', 'so', 'well', 'right', 'okay', 'i mean'],
  de: ['äh', 'ähm', 'also', 'quasi', 'sozusagen', 'halt', 'irgendwie', 'na ja', 'eigentlich'],
  fr: ['euh', 'ben', 'donc', 'genre', 'voilà', 'quoi', 'en fait', 'bah', 'tu vois'],
  es: ['eh', 'este', 'bueno', 'pues', 'como', 'o sea', 'tipo', 'entonces', 'vale'],
  pt: ['tipo', 'né', 'então', 'assim', 'bem', 'olha', 'sei lá', 'enfim', 'é'],
  it: ['cioè', 'allora', 'tipo', 'praticamente', 'insomma', 'ecco', 'diciamo', 'boh'],
  nl: ['eh', 'nou', 'dus', 'eigenlijk', 'zeg maar', 'weet je', 'ja', 'gewoon'],
  
  // Eastern European
  pl: ['no', 'tego', 'jakby', 'wiesz', 'znaczy', 'w sumie', 'tak', 'nie'],
  ru: ['э', 'ну', 'вот', 'как бы', 'типа', 'короче', 'значит', 'это самое'],
  uk: ['е', 'ну', 'от', 'типу', 'значить', 'коротше', 'ось'],
  cs: ['jako', 'prostě', 'vlastně', 'no', 'takže', 'ehm'],
  ro: ['deci', 'adică', 'păi', 'ăă', 'practic', 'gen'],
  hu: ['hát', 'szóval', 'izé', 'úgymond', 'tehát', 'na'],
  
  // Nordic
  sv: ['typ', 'liksom', 'alltså', 'eh', 'ja', 'asså', 'vadå'],
  no: ['liksom', 'på en måte', 'altså', 'eh', 'ja', 'sant'],
  da: ['øh', 'altså', 'jo', 'sådan', 'ligesom', 'ikk'],
  fi: ['niinku', 'tota', 'siis', 'öö', 'jotenki', 'silleen'],
  
  // Mediterranean & Middle East
  el: ['δηλαδή', 'εε', 'λοιπόν', 'τέλος πάντων', 'ας πούμε'],
  tr: ['yani', 'işte', 'şey', 'hani', 'ee', 'falan'],
  ar: ['يعني', 'آه', 'طيب', 'خلاص', 'فاهم', 'مش كدة'],
  he: ['אה', 'אמ', 'כאילו', 'בעצם', 'נו', 'יאללה'],
  fa: ['یعنی', 'خب', 'آ', 'چیزه', 'مثلا'],
  
  // South Asian
  hi: ['मतलब', 'तो', 'अच्छा', 'हाँ', 'वो', 'ये', 'बस'],
  bn: ['মানে', 'আচ্ছা', 'তো', 'কি বলব', 'এই যে'],
  ta: ['அதாவது', 'சரி', 'அப்படி', 'என்னமோ'],
  te: ['అంటే', 'ఏమో', 'అది', 'సరే'],
  mr: ['म्हणजे', 'असं', 'बरं', 'हो'],
  gu: ['એટલે', 'હા', 'બસ', 'સારું'],
  kn: ['ಅಂದರೆ', 'ಹೌದು', 'ಸರಿ'],
  ml: ['അതായത്', 'ശരി', 'പിന്നെ'],
  pa: ['ਮਤਲਬ', 'ਹਾਂ', 'ਠੀਕ', 'ਬੱਸ'],
  ur: ['یعنی', 'ہاں', 'ٹھیک', 'تو'],
  
  // East Asian
  'zh-CN': ['那个', '然后', '就是', '嗯', '这个', '怎么说'],
  'zh-TW': ['那個', '然後', '就是', '嗯', '這個', '怎麼說'],
  ja: ['えーと', 'あの', 'その', 'なんか', 'まあ', 'ちょっと'],
  ko: ['음', '그', '저', '뭐', '그래서', '있잖아'],
  
  // Southeast Asian
  vi: ['à', 'ừ', 'thì', 'kiểu', 'nói chung', 'đại loại'],
  th: ['อ่า', 'เอ่อ', 'ก็', 'แบบว่า', 'อืม'],
  id: ['eh', 'anu', 'gitu', 'kayak', 'jadi', 'terus'],
  ms: ['eh', 'macam', 'jadi', 'kan', 'tau tak'],
  tl: ['parang', 'ganun', 'kasi', 'di ba', 'ano'],
  
  // African
  sw: ['yaani', 'sasa', 'basi', 'kumbe', 'eee']
};

// Pace thresholds (words per minute)
const PACE_THRESHOLDS = {
  tooSlow: 100,
  slow: 120,
  optimal: 150,
  fast: 180,
  tooFast: 200
};

export interface CoachingFeedback {
  type: 'pace' | 'filler' | 'silence' | 'encouragement';
  severity: 'info' | 'warning' | 'alert';
  message: string;
  detail?: string;
  timestamp: number;
}

export interface SpeechMetrics {
  wordsPerMinute: number;
  totalWords: number;
  totalFillers: number;
  fillerRate: number; // fillers per 100 words
  silenceDuration: number;
  speakingDuration: number;
  confidenceScore: number; // 0-100
  recentFillers: string[];
  paceStatus: 'too_slow' | 'slow' | 'optimal' | 'fast' | 'too_fast';
}

interface SpeechSegment {
  text: string;
  timestamp: number;
  wordCount: number;
}

class SpeechCoachingService {
  private segments: SpeechSegment[] = [];
  private fillerCounts: Map<string, number> = new Map();
  private lastSpeechTime: number = 0;
  private sessionStartTime: number = 0;
  private isActive: boolean = false;
  private language: string = 'en';
  private listeners: ((feedback: CoachingFeedback) => void)[] = [];
  private metricsListeners: ((metrics: SpeechMetrics) => void)[] = [];
  private silenceTimer: NodeJS.Timeout | null = null;
  private analysisInterval: NodeJS.Timeout | null = null;

  start(): void {
    this.reset();
    this.isActive = true;
    this.sessionStartTime = Date.now();
    this.lastSpeechTime = Date.now();
    
    // Analyze metrics every 3 seconds
    this.analysisInterval = setInterval(() => {
      if (this.isActive) {
        this.analyzeAndEmitMetrics();
      }
    }, 3000);

    logger.info('Speech coaching started');
  }

  stop(): SpeechMetrics {
    this.isActive = false;
    
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    
    if (this.analysisInterval) {
      clearInterval(this.analysisInterval);
      this.analysisInterval = null;
    }

    const finalMetrics = this.calculateMetrics();
    logger.info('Speech coaching stopped', { metrics: finalMetrics });
    return finalMetrics;
  }

  reset(): void {
    this.segments = [];
    this.fillerCounts.clear();
    this.lastSpeechTime = 0;
    this.sessionStartTime = 0;
  }

  setLanguage(lang: string): void {
    this.language = lang;
  }

  // Process incoming transcript
  processTranscript(text: string, isFinal: boolean): void {
    if (!this.isActive || !text.trim()) return;

    const now = Date.now();
    const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 0);
    
    // Add segment
    this.segments.push({
      text: text.toLowerCase(),
      timestamp: now,
      wordCount: words.length
    });

    // Keep only last 2 minutes of segments
    const twoMinutesAgo = now - 120000;
    this.segments = this.segments.filter(s => s.timestamp > twoMinutesAgo);

    // Check for fillers only on final transcripts
    if (isFinal) {
      this.detectFillers(text.toLowerCase());
    }

    // Check for long silence
    const silenceDuration = now - this.lastSpeechTime;
    if (silenceDuration > 5000 && this.lastSpeechTime > 0) {
      this.emitFeedback({
        type: 'silence',
        severity: silenceDuration > 10000 ? 'alert' : 'warning',
        message: silenceDuration > 10000 ? 'Long pause detected' : 'Brief pause',
        detail: `${Math.round(silenceDuration / 1000)}s silence`,
        timestamp: now
      });
    }

    this.lastSpeechTime = now;

    // Reset silence timer
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
    }
    this.silenceTimer = setTimeout(() => {
      if (this.isActive) {
        this.emitFeedback({
          type: 'silence',
          severity: 'warning',
          message: 'Keep speaking!',
          detail: 'Pause detected',
          timestamp: Date.now()
        });
      }
    }, 8000);
  }

  private detectFillers(text: string): void {
    const fillers = FILLER_WORDS[this.language] || FILLER_WORDS.en;
    
    for (const filler of fillers) {
      // Use word boundary detection
      const regex = new RegExp(`\\b${filler}\\b`, 'gi');
      const matches = text.match(regex);
      
      if (matches && matches.length > 0) {
        const currentCount = this.fillerCounts.get(filler) || 0;
        this.fillerCounts.set(filler, currentCount + matches.length);

        // Alert on frequent fillers
        if ((currentCount + matches.length) % 3 === 0) {
          this.emitFeedback({
            type: 'filler',
            severity: 'warning',
            message: `Avoid "${filler}"`,
            detail: `Used ${currentCount + matches.length} times`,
            timestamp: Date.now()
          });
        }
      }
    }
  }

  private analyzeAndEmitMetrics(): void {
    const metrics = this.calculateMetrics();
    
    // Emit pace feedback
    if (metrics.paceStatus === 'too_fast') {
      this.emitFeedback({
        type: 'pace',
        severity: 'alert',
        message: 'Slow down!',
        detail: `${metrics.wordsPerMinute} WPM - too fast`,
        timestamp: Date.now()
      });
    } else if (metrics.paceStatus === 'too_slow') {
      this.emitFeedback({
        type: 'pace',
        severity: 'warning',
        message: 'Speed up a bit',
        detail: `${metrics.wordsPerMinute} WPM - too slow`,
        timestamp: Date.now()
      });
    } else if (metrics.paceStatus === 'optimal' && metrics.fillerRate < 2) {
      // Occasional encouragement
      if (Math.random() < 0.2) {
        this.emitFeedback({
          type: 'encouragement',
          severity: 'info',
          message: 'Great pace!',
          detail: 'Keep it up',
          timestamp: Date.now()
        });
      }
    }

    // Emit high filler rate warning
    if (metrics.fillerRate > 5) {
      this.emitFeedback({
        type: 'filler',
        severity: 'alert',
        message: 'Too many fillers!',
        detail: `${metrics.fillerRate.toFixed(1)} per 100 words`,
        timestamp: Date.now()
      });
    }

    // Notify metrics listeners
    for (const listener of this.metricsListeners) {
      listener(metrics);
    }
  }

  private calculateMetrics(): SpeechMetrics {
    const now = Date.now();
    const sessionDuration = (now - this.sessionStartTime) / 1000 / 60; // minutes
    
    // Calculate total words from segments
    const totalWords = this.segments.reduce((sum, s) => sum + s.wordCount, 0);
    
    // Words per minute (use last 60 seconds for accuracy)
    const oneMinuteAgo = now - 60000;
    const recentSegments = this.segments.filter(s => s.timestamp > oneMinuteAgo);
    const recentWords = recentSegments.reduce((sum, s) => sum + s.wordCount, 0);
    const recentDuration = recentSegments.length > 0 
      ? (now - recentSegments[0].timestamp) / 1000 / 60 
      : 1;
    const wpm = recentDuration > 0 ? Math.round(recentWords / recentDuration) : 0;

    // Total fillers
    let totalFillers = 0;
    const recentFillers: string[] = [];
    this.fillerCounts.forEach((count, word) => {
      totalFillers += count;
      if (count > 0) recentFillers.push(`${word} (${count})`);
    });

    // Filler rate (per 100 words)
    const fillerRate = totalWords > 0 ? (totalFillers / totalWords) * 100 : 0;

    // Pace status
    let paceStatus: SpeechMetrics['paceStatus'] = 'optimal';
    if (wpm < PACE_THRESHOLDS.tooSlow) paceStatus = 'too_slow';
    else if (wpm < PACE_THRESHOLDS.slow) paceStatus = 'slow';
    else if (wpm > PACE_THRESHOLDS.tooFast) paceStatus = 'too_fast';
    else if (wpm > PACE_THRESHOLDS.fast) paceStatus = 'fast';

    // Confidence score (higher is better)
    // Based on: good pace, low fillers, consistent speaking
    let confidenceScore = 100;
    if (paceStatus === 'too_fast' || paceStatus === 'too_slow') confidenceScore -= 20;
    else if (paceStatus === 'fast' || paceStatus === 'slow') confidenceScore -= 10;
    confidenceScore -= Math.min(30, fillerRate * 5);
    confidenceScore = Math.max(0, Math.min(100, confidenceScore));

    return {
      wordsPerMinute: wpm,
      totalWords,
      totalFillers,
      fillerRate: Math.round(fillerRate * 10) / 10,
      silenceDuration: 0, // TODO: track actual silence
      speakingDuration: sessionDuration,
      confidenceScore: Math.round(confidenceScore),
      recentFillers: recentFillers.slice(0, 5),
      paceStatus
    };
  }

  // Event emitters
  private emitFeedback(feedback: CoachingFeedback): void {
    for (const listener of this.listeners) {
      listener(feedback);
    }
  }

  onFeedback(callback: (feedback: CoachingFeedback) => void): void {
    this.listeners.push(callback);
  }

  onMetricsUpdate(callback: (metrics: SpeechMetrics) => void): void {
    this.metricsListeners.push(callback);
  }

  removeListeners(): void {
    this.listeners = [];
    this.metricsListeners = [];
  }

  getMetrics(): SpeechMetrics {
    return this.calculateMetrics();
  }

  isCoachingActive(): boolean {
    return this.isActive;
  }
}

export const speechCoachingService = new SpeechCoachingService();
