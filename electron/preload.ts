import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Window control
  toggleWindow: () => ipcRenderer.invoke('window:toggle'),
  showWindow: () => ipcRenderer.invoke('window:show'),
  hideWindow: () => ipcRenderer.invoke('window:hide'),
  centerWindow: () => ipcRenderer.invoke('window:center'),
  resetWindowPosition: () => ipcRenderer.invoke('window:reset-position'),

  // Window state listeners
  onWindowShown: (callback: () => void) => {
    ipcRenderer.on('window:shown', callback);
  },
  onWindowHidden: (callback: () => void) => {
    ipcRenderer.on('window:hidden', callback);
  },

  // Remove listeners
  removeWindowShownListener: () => {
    ipcRenderer.removeAllListeners('window:shown');
  },
  removeWindowHiddenListener: () => {
    ipcRenderer.removeAllListeners('window:hidden');
  },

  // System info
  getPlatform: () => process.platform,
  getVersion: () => ipcRenderer.invoke('app:version'),

  // Audio capture
  getAudioSources: () => ipcRenderer.invoke('audio:get-sources'),
  sendTranscriptUpdate: (transcript: {
    timestamp: number;
    text: string;
    isFinal: boolean;
    isQuestion: boolean;
    speaker: 'system' | 'user';
  }) => ipcRenderer.send('audio:transcript-update', transcript),
  getTranscriptBuffer: () => ipcRenderer.invoke('audio:get-transcript-buffer'),
  clearTranscript: () => ipcRenderer.invoke('audio:clear-transcript'),

  // AI APIs
  setApiKey: (apiKey: string) => ipcRenderer.invoke('ai:set-api-key', apiKey),
  getApiKeyStatus: () => ipcRenderer.invoke('ai:get-api-key-status'),
  clearApiKey: () => ipcRenderer.invoke('ai:clear-api-key'),
  uploadResume: () => ipcRenderer.invoke('ai:upload-resume'),
  uploadJobDescription: () => ipcRenderer.invoke('ai:upload-jd'),
  getContext: () => ipcRenderer.invoke('ai:get-context'),
  clearContext: () => ipcRenderer.invoke('ai:clear-context'),
  generateAnswer: (question: string, isDeveloperMode?: boolean) => ipcRenderer.invoke('ai:generate-answer', question, isDeveloperMode),
  clearAIHistory: () => ipcRenderer.invoke('ai:clear-history'),
  getAIHistory: () => ipcRenderer.invoke('ai:get-history'),

  // AI response listeners
  onResponseChunk: (callback: (chunk: string) => void) => {
    ipcRenderer.on('ai:response-chunk', (_event, chunk) => callback(chunk));
  },
  onResponseComplete: (callback: (answer: { id: string; questionText: string; answerText: string; timestamp: number }) => void) => {
    ipcRenderer.on('ai:response-complete', (_event, answer) => callback(answer));
  },
  onResponseError: (callback: (error: { message: string }) => void) => {
    ipcRenderer.on('ai:response-error', (_event, error) => callback(error));
  },
  removeAIListeners: () => {
    ipcRenderer.removeAllListeners('ai:response-chunk');
    ipcRenderer.removeAllListeners('ai:response-complete');
    ipcRenderer.removeAllListeners('ai:response-error');
  },

  // Follow-up APIs
  generateFollowUps: (question: string, answer: string) => ipcRenderer.invoke('ai:generate-followups', question, answer),
  onFollowUpsComplete: (callback: (followUps: string[]) => void) => {
    ipcRenderer.on('ai:followups-complete', (_event, followUps) => callback(followUps));
  },
  onFollowUpsError: (callback: (error: { message: string }) => void) => {
    ipcRenderer.on('ai:followups-error', (_event, error) => callback(error));
  },
  removeFollowUpListeners: () => {
    ipcRenderer.removeAllListeners('ai:followups-complete');
    ipcRenderer.removeAllListeners('ai:followups-error');
  },

  // OCR APIs
  startOCRSelection: () => ipcRenderer.invoke('ocr:start-selection'),
  onOCRProcessing: (callback: () => void) => {
    ipcRenderer.on('ocr:processing', callback);
  },
  onOCRTextExtracted: (callback: (data: { text: string }) => void) => {
    ipcRenderer.on('ocr:text-extracted', (_event, data) => callback(data));
  },
  onOCRCancelled: (callback: () => void) => {
    ipcRenderer.on('ocr:cancelled', callback);
  },
  onOCRError: (callback: (error: { message: string }) => void) => {
    ipcRenderer.on('ocr:error', (_event, error) => callback(error));
  },
  removeOCRListeners: () => {
    ipcRenderer.removeAllListeners('ocr:processing');
    ipcRenderer.removeAllListeners('ocr:text-extracted');
    ipcRenderer.removeAllListeners('ocr:cancelled');
    ipcRenderer.removeAllListeners('ocr:error');
  },

  // Session APIs
  startSession: () => ipcRenderer.invoke('session:start'),
  endSession: () => ipcRenderer.invoke('session:end'),
  saveSession: (customName?: string) => ipcRenderer.invoke('session:save', customName),
  discardSession: () => ipcRenderer.invoke('session:discard'),
  listSessions: () => ipcRenderer.invoke('session:list'),
  loadSession: (id: string) => ipcRenderer.invoke('session:load', id),
  deleteSession: (id: string) => ipcRenderer.invoke('session:delete', id),
  renameSession: (id: string, newName: string) => ipcRenderer.invoke('session:rename', id, newName),
  exportSession: (id: string) => ipcRenderer.invoke('session:export', id),
  getCurrentSession: () => ipcRenderer.invoke('session:get-current'),
  addAnswerToSession: (answer: { id: string; questionText: string; answerText: string; timestamp: number }) =>
    ipcRenderer.invoke('session:add-answer', answer),
  onSessionAutoSaved: (callback: (data: { sessionId: string }) => void) => {
    ipcRenderer.on('session:auto-saved', (_event, data) => callback(data));
  },
  removeSessionListeners: () => {
    ipcRenderer.removeAllListeners('session:auto-saved');
  },

  // Language settings APIs
  getLanguage: () => ipcRenderer.invoke('settings:get-language'),
  setLanguage: (language: string) => ipcRenderer.invoke('settings:set-language', language),
  getSupportedLanguages: () => ipcRenderer.invoke('settings:get-supported-languages'),

  // Speech Coaching APIs
  startCoaching: () => ipcRenderer.invoke('coaching:start'),
  stopCoaching: () => ipcRenderer.invoke('coaching:stop'),
  getCoachingMetrics: () => ipcRenderer.invoke('coaching:get-metrics'),
  isCoachingActive: () => ipcRenderer.invoke('coaching:is-active'),
  setCoachingLanguage: (lang: string) => ipcRenderer.invoke('coaching:set-language', lang),
  onCoachingFeedback: (callback: (feedback: {
    type: 'pace' | 'filler' | 'silence' | 'encouragement';
    severity: 'info' | 'warning' | 'alert';
    message: string;
    detail?: string;
    timestamp: number;
  }) => void) => {
    ipcRenderer.on('coaching:feedback', (_event, feedback) => callback(feedback));
  },
  onCoachingMetrics: (callback: (metrics: {
    wordsPerMinute: number;
    totalWords: number;
    totalFillers: number;
    fillerRate: number;
    confidenceScore: number;
    recentFillers: string[];
    paceStatus: string;
  }) => void) => {
    ipcRenderer.on('coaching:metrics', (_event, metrics) => callback(metrics));
  },
  removeCoachingListeners: () => {
    ipcRenderer.removeAllListeners('coaching:feedback');
    ipcRenderer.removeAllListeners('coaching:metrics');
  },

  // Web Research APIs
  researchCompany: (companyName: string) => ipcRenderer.invoke('research:company', companyName),
  extractCompanyFromJD: (jobDescription: string) => ipcRenderer.invoke('research:extract-company', jobDescription),
  getCachedResearch: (companyName: string) => ipcRenderer.invoke('research:get-cached', companyName),
  buildResearchContext: (companyName: string) => ipcRenderer.invoke('research:build-context', companyName),
  clearResearchCache: () => ipcRenderer.invoke('research:clear-cache'),

  // Stealth Mode APIs
  getStealthSettings: () => ipcRenderer.invoke('stealth:get-settings'),
  setStealthSettings: (settings: {
    enabled?: boolean;
    opacity?: number;
    clickThrough?: boolean;
    hideFromTaskbar?: boolean;
    contentProtection?: boolean;
  }) => ipcRenderer.invoke('stealth:set-settings', settings),
  enableStealthMode: () => ipcRenderer.invoke('stealth:enable'),
  disableStealthMode: () => ipcRenderer.invoke('stealth:disable'),
  toggleStealthMode: () => ipcRenderer.invoke('stealth:toggle'),
  isStealthEnabled: () => ipcRenderer.invoke('stealth:is-enabled'),
  setStealthOpacity: (opacity: number) => ipcRenderer.invoke('stealth:set-opacity', opacity),
  getStealthOpacity: () => ipcRenderer.invoke('stealth:get-opacity'),
  setClickThrough: (enabled: boolean) => ipcRenderer.invoke('stealth:set-click-through', enabled),
  isClickThroughEnabled: () => ipcRenderer.invoke('stealth:is-click-through'),

  // Backend/SaaS APIs
  setBackendConfig: (backendUrl: string, apiKey: string) => ipcRenderer.invoke('backend:set-config', backendUrl, apiKey),
  clearBackendConfig: () => ipcRenderer.invoke('backend:clear-config')
});
