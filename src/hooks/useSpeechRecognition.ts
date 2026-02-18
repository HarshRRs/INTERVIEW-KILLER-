import { useState, useEffect, useCallback } from 'react';
import { speechRecognitionService, type SpeechCallback } from '../services/SpeechRecognitionService';
import type { TranscriptEntry } from '../types/audio.d';

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [recentQuestions, setRecentQuestions] = useState<TranscriptEntry[]>([]);
  const [transcriptBuffer, setTranscriptBuffer] = useState<TranscriptEntry[]>([]);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const handleEvent: SpeechCallback = (event, data) => {
      switch (event) {
        case 'listening-started':
          setIsListening(true);
          setError(null);
          break;
        case 'listening-stopped':
          setIsListening(false);
          setInterimTranscript('');
          break;
        case 'transcript': {
          const entry = data as TranscriptEntry;
          setTranscript(prev => prev + ' ' + entry.text);
          setTranscriptBuffer(speechRecognitionService.getTranscriptBuffer());
          setInterimTranscript('');
          break;
        }
        case 'interim':
          setInterimTranscript(data as string);
          break;
        case 'question': {
          setRecentQuestions(speechRecognitionService.getRecentQuestions(5));
          break;
        }
        case 'error':
          setError(data as Error);
          break;
        case 'buffer-cleared':
          setTranscript('');
          setTranscriptBuffer([]);
          setRecentQuestions([]);
          break;
      }
    };

    speechRecognitionService.addListener(handleEvent);
    return () => speechRecognitionService.removeListener(handleEvent);
  }, []);

  const startListening = useCallback(() => {
    setError(null);
    speechRecognitionService.startRecognition();
  }, []);

  const stopListening = useCallback(() => {
    speechRecognitionService.stopRecognition();
  }, []);

  const clearTranscript = useCallback(() => {
    speechRecognitionService.clearBuffer();
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    recentQuestions,
    transcriptBuffer,
    error,
    startListening,
    stopListening,
    clearTranscript
  };
}
