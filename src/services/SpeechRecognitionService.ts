import type { TranscriptEntry, SpeechRecognition, SpeechRecognitionEvent } from '../types/audio.d';

type SpeechCallback = (event: string, data?: unknown) => void;

class SpeechRecognitionService {
  private recognition: SpeechRecognition | null = null;
  private listeners: SpeechCallback[] = [];
  private transcriptBuffer: TranscriptEntry[] = [];
  private isListening: boolean = false;
  private maxBufferSize: number = 600; // ~10 minutes at 1 entry/sec

  addListener(callback: SpeechCallback): void {
    this.listeners.push(callback);
  }

  removeListener(callback: SpeechCallback): void {
    this.listeners = this.listeners.filter(l => l !== callback);
  }

  private emit(event: string, data?: unknown): void {
    this.listeners.forEach(l => l(event, data));
  }

  private detectQuestion(text: string): boolean {
    const trimmed = text.trim();
    
    // Ends with question mark
    if (trimmed.endsWith('?')) return true;
    
    // Starts with question words
    const questionStarters = [
      'what', 'why', 'how', 'when', 'where', 'who',
      'which', 'can you', 'could you', 'would you',
      'do you', 'have you', 'tell me', 'explain',
      'describe', 'walk me through', 'give me an example'
    ];
    
    const lower = trimmed.toLowerCase();
    return questionStarters.some(word => lower.startsWith(word));
  }

  startRecognition(): void {
    if (this.isListening) return;

    const SpeechRecognitionAPI = window.webkitSpeechRecognition || window.SpeechRecognition;
    
    if (!SpeechRecognitionAPI) {
      this.emit('error', new Error('Speech recognition not supported'));
      return;
    }

    this.recognition = new SpeechRecognitionAPI();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';
    this.recognition.maxAlternatives = 1;

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;

        if (result.isFinal) {
          const entry: TranscriptEntry = {
            timestamp: Date.now(),
            text: transcript,
            isFinal: true,
            isQuestion: this.detectQuestion(transcript),
            speaker: 'system' // Default to system, can be enhanced with speaker detection
          };

          this.transcriptBuffer.push(entry);
          
          // Maintain buffer size
          if (this.transcriptBuffer.length > this.maxBufferSize) {
            this.transcriptBuffer.shift();
          }

          // Send to main process
          window.electronAPI?.sendTranscriptUpdate(entry);

          this.emit('transcript', entry);

          if (entry.isQuestion) {
            this.emit('question', entry);
          }
        } else {
          this.emit('interim', transcript);
        }
      }
    };

    this.recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      this.emit('error', event);

      // Auto-restart on recoverable errors
      if (event.error === 'network' || event.error === 'aborted') {
        setTimeout(() => {
          if (this.isListening) {
            this.recognition?.start();
          }
        }, 1000);
      }
    };

    this.recognition.onend = () => {
      // Auto-restart if still supposed to be listening
      if (this.isListening) {
        try {
          this.recognition?.start();
        } catch (e) {
          console.warn('Failed to restart recognition:', e);
        }
      }
    };

    this.recognition.onspeechstart = () => {
      this.emit('speech-start');
    };

    this.recognition.onspeechend = () => {
      this.emit('speech-end');
    };

    try {
      this.recognition.start();
      this.isListening = true;
      this.emit('listening-started');
    } catch (error) {
      console.error('Failed to start recognition:', error);
      this.emit('error', error);
    }
  }

  stopRecognition(): void {
    if (!this.isListening) return;

    this.isListening = false;
    
    try {
      this.recognition?.stop();
    } catch (e) {
      console.warn('Error stopping recognition:', e);
    }
    
    this.recognition = null;
    this.emit('listening-stopped');
  }

  getTranscriptBuffer(): TranscriptEntry[] {
    return [...this.transcriptBuffer];
  }

  getRecentQuestions(count: number = 5): TranscriptEntry[] {
    return this.transcriptBuffer
      .filter(entry => entry.isQuestion)
      .slice(-count);
  }

  clearBuffer(): void {
    this.transcriptBuffer = [];
    window.electronAPI?.clearTranscript();
    this.emit('buffer-cleared');
  }

  getIsListening(): boolean {
    return this.isListening;
  }
}

// Singleton instance
export const speechRecognitionService = new SpeechRecognitionService();
export type { SpeechCallback };
