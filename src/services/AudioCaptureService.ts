type AudioCaptureCallback = (event: string, data?: unknown) => void;

interface AudioCaptureState {
  isCapturing: boolean;
  audioContext: AudioContext | null;
  systemStream: MediaStream | null;
  micStream: MediaStream | null;
  systemAnalyser: AnalyserNode | null;
  micAnalyser: AnalyserNode | null;
  combinedStream: MediaStream | null;
}

class AudioCaptureService {
  private state: AudioCaptureState = {
    isCapturing: false,
    audioContext: null,
    systemStream: null,
    micStream: null,
    systemAnalyser: null,
    micAnalyser: null,
    combinedStream: null
  };

  private listeners: AudioCaptureCallback[] = [];

  addListener(callback: AudioCaptureCallback): void {
    this.listeners.push(callback);
  }

  removeListener(callback: AudioCaptureCallback): void {
    this.listeners = this.listeners.filter(l => l !== callback);
  }

  private emit(event: string, data?: unknown): void {
    this.listeners.forEach(l => l(event, data));
  }

  async startSystemAudioCapture(sourceId: string): Promise<void> {
    try {
      // Get system audio stream using desktopCapturer source
      const constraints: MediaStreamConstraints = {
        audio: {
          // @ts-expect-error - Electron-specific constraint
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: sourceId
          }
        },
        video: {
          // @ts-expect-error - Electron-specific constraint
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: sourceId
          }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // We only need audio, remove video tracks
      stream.getVideoTracks().forEach(track => track.stop());
      
      this.state.systemStream = new MediaStream(stream.getAudioTracks());
      this.emit('system-audio-started');
    } catch (error) {
      console.error('Failed to capture system audio:', error);
      this.emit('error', error);
      throw error;
    }
  }

  async startMicrophoneCapture(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      this.state.micStream = stream;
      this.emit('microphone-started');
    } catch (error) {
      console.error('Failed to capture microphone:', error);
      this.emit('error', error);
      throw error;
    }
  }

  createAudioGraph(): void {
    if (!this.state.systemStream && !this.state.micStream) {
      throw new Error('No audio streams available');
    }

    this.state.audioContext = new AudioContext();
    const ctx = this.state.audioContext;

    const destination = ctx.createMediaStreamDestination();

    // Process system audio if available
    if (this.state.systemStream) {
      const systemSource = ctx.createMediaStreamSource(this.state.systemStream);
      const systemGain = ctx.createGain();
      systemGain.gain.value = 1.0;
      
      this.state.systemAnalyser = ctx.createAnalyser();
      this.state.systemAnalyser.fftSize = 1024;
      
      systemSource.connect(systemGain);
      systemGain.connect(this.state.systemAnalyser);
      this.state.systemAnalyser.connect(destination);
    }

    // Process microphone if available
    if (this.state.micStream) {
      const micSource = ctx.createMediaStreamSource(this.state.micStream);
      const micGain = ctx.createGain();
      micGain.gain.value = 1.0;
      
      this.state.micAnalyser = ctx.createAnalyser();
      this.state.micAnalyser.fftSize = 1024;
      
      micSource.connect(micGain);
      micGain.connect(this.state.micAnalyser);
      this.state.micAnalyser.connect(destination);
    }

    this.state.combinedStream = destination.stream;
    this.state.isCapturing = true;
    this.emit('capture-started');
  }

  async startCapture(sourceId: string, includeMic: boolean = true): Promise<void> {
    try {
      // Start system audio capture
      await this.startSystemAudioCapture(sourceId);
      
      // Start microphone capture if requested
      if (includeMic) {
        try {
          await this.startMicrophoneCapture();
        } catch (micError) {
          console.warn('Microphone capture failed, continuing with system audio only:', micError);
        }
      }

      // Create audio processing graph
      this.createAudioGraph();
    } catch (error) {
      this.stopCapture();
      throw error;
    }
  }

  stopCapture(): void {
    // Stop all tracks
    this.state.systemStream?.getTracks().forEach(track => track.stop());
    this.state.micStream?.getTracks().forEach(track => track.stop());
    
    // Close audio context
    if (this.state.audioContext?.state !== 'closed') {
      this.state.audioContext?.close();
    }

    // Reset state
    this.state = {
      isCapturing: false,
      audioContext: null,
      systemStream: null,
      micStream: null,
      systemAnalyser: null,
      micAnalyser: null,
      combinedStream: null
    };

    this.emit('capture-stopped');
  }

  getAnalyserNode(): AnalyserNode | null {
    // Prefer system analyser for visualization
    return this.state.systemAnalyser || this.state.micAnalyser;
  }

  getMicAnalyserNode(): AnalyserNode | null {
    return this.state.micAnalyser;
  }

  getCombinedStream(): MediaStream | null {
    return this.state.combinedStream;
  }

  isCapturing(): boolean {
    return this.state.isCapturing;
  }
}

// Singleton instance
export const audioCaptureService = new AudioCaptureService();
export type { AudioCaptureCallback };
