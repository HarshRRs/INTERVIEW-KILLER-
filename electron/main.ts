/**
 * Interview Copilot - Main Process
 * Production-ready with error handling, logging, and auto-update
 */

import { app, ipcMain } from 'electron';
import {
  createWindow, toggleWindow, showWindow, hideWindow, getWindow, centerWindow, resetWindowPosition,
  getStealthSettings, setStealthSettings, enableStealthMode, disableStealthMode, toggleStealthMode,
  isStealthModeEnabled, setClickThrough, isClickThroughEnabled, setWindowOpacity, getWindowOpacity
} from './window-manager';
import { createTray } from './tray';
import { registerShortcuts, unregisterShortcuts } from './shortcuts';
import { getAudioSources } from './audio-sources';
import { geminiService } from './services/gemini-service';
import { contextManager } from './services/context-manager';
import { sessionManager } from './services/session-manager';
import { startOCRSelection } from './ocr-overlay';
import { logger } from './services/logger';
import { setupGlobalErrorHandlers, wrapIpcHandler } from './services/error-handler';
import { autoUpdateService } from './services/auto-update';
import { speechCoachingService } from './services/speech-coaching';
import { webResearchService } from './services/web-research';
import { APP_CONFIG, AUDIO_CONFIG, isDev } from './config/app-config';
import {
  validateApiKey,
  validateSessionId,
  validateLanguageCode,
  validateQuestionText,
  validateSessionName,
  validateAnswer,
  ValidationError
} from './utils/validation';

// Initialize global error handlers FIRST
setupGlobalErrorHandlers();

// Transcript buffer for AI processing
interface TranscriptEntry {
  timestamp: number;
  text: string;
  isFinal: boolean;
  isQuestion: boolean;
  speaker: 'system' | 'user';
}
const transcriptBuffer: TranscriptEntry[] = [];

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  logger.info('Another instance is already running, quitting');
  app.quit();
} else {
  app.on('second-instance', () => {
    logger.info('Second instance detected, focusing existing window');
    const win = getWindow();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
      win.show();
    } else {
      createWindow();
    }
  });

  // Set app name from config
  app.name = APP_CONFIG.name;

  // Set dev server URL for development
  if (isDev) {
    process.env.VITE_DEV_SERVER_URL = 'http://localhost:5173';
  }

  app.whenReady().then(async () => {
    logger.info(`${APP_CONFIG.name} v${APP_CONFIG.version} starting...`);

    try {
      // Create the main window
      createWindow();
      const mainWindow = getWindow();

      // Set main window reference for session manager
      sessionManager.setMainWindow(mainWindow);

      // Initialize auto-update in production
      if (mainWindow) {
        autoUpdateService.initialize(mainWindow);
      }

      // Create system tray
      createTray();

      // Register global shortcuts
      registerShortcuts();

      // Register all IPC handlers
      registerIpcHandlers();

      // SHOW the window on startup so the user knows it's working
      showWindow();

      logger.info('Application initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize application', error);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    // On Windows, keep app running in tray
    if (process.platform !== 'darwin') {
      logger.debug('All windows closed, keeping app in tray');
    }
  });

  app.on('will-quit', () => {
    logger.info('Application shutting down');
    unregisterShortcuts();
  });

  app.on('activate', () => {
    showWindow();
  });
}

/**
 * Register all IPC handlers with validation and error handling
 */
function registerIpcHandlers(): void {
  // Window control handlers
  ipcMain.handle('window:toggle', wrapIpcHandler('window:toggle', () => {
    toggleWindow();
  }));

  ipcMain.handle('window:show', wrapIpcHandler('window:show', () => {
    showWindow();
  }));

  ipcMain.handle('window:hide', wrapIpcHandler('window:hide', () => {
    hideWindow();
  }));

  ipcMain.handle('window:center', wrapIpcHandler('window:center', () => {
    centerWindow();
  }));

  ipcMain.handle('window:reset-position', wrapIpcHandler('window:reset-position', () => {
    resetWindowPosition();
  }));

  ipcMain.handle('app:version', wrapIpcHandler('app:version', () => {
    return app.getVersion();
  }));

  // Audio IPC handlers
  ipcMain.handle('audio:get-sources', wrapIpcHandler('audio:get-sources', async () => {
    return await getAudioSources();
  }));

  ipcMain.on('audio:transcript-update', (_event, transcript: TranscriptEntry) => {
    try {
      transcriptBuffer.push(transcript);
      // Keep only last 10 minutes
      if (transcriptBuffer.length > AUDIO_CONFIG.transcriptBufferSize) {
        transcriptBuffer.shift();
      }
      // Also add to active session
      sessionManager.addTranscriptEntry(transcript);
      // Feed to speech coaching
      speechCoachingService.processTranscript(transcript.text, transcript.isFinal);
    } catch (error) {
      logger.error('Error processing transcript update', error);
    }
  });

  ipcMain.handle('audio:get-transcript-buffer', wrapIpcHandler('audio:get-transcript-buffer', () => {
    return transcriptBuffer;
  }));

  ipcMain.handle('audio:clear-transcript', wrapIpcHandler('audio:clear-transcript', () => {
    transcriptBuffer.length = 0;
  }));

  // AI IPC handlers with validation
  ipcMain.handle('ai:set-api-key', wrapIpcHandler('ai:set-api-key', async (_event, apiKey: unknown) => {
    try {
      const validatedKey = validateApiKey(apiKey);
      await geminiService.setApiKey(validatedKey);
      return { success: true };
    } catch (error) {
      if (error instanceof ValidationError) {
        return { success: false, error: error.message };
      }
      throw error;
    }
  }));

  ipcMain.handle('ai:get-api-key-status', wrapIpcHandler('ai:get-api-key-status', async () => {
    const hasKey = await geminiService.hasApiKey();
    if (!hasKey) {
      return { configured: false, valid: false };
    }
    const valid = await geminiService.testConnection();
    return { configured: true, valid };
  }));

  ipcMain.handle('ai:clear-api-key', wrapIpcHandler('ai:clear-api-key', async () => {
    await geminiService.clearApiKey();
    return { success: true };
  }));

  // Backend/SaaS configuration
  ipcMain.handle('backend:set-config', wrapIpcHandler('backend:set-config', (_event, backendUrl: unknown, apiKey: unknown) => {
    if (typeof backendUrl === 'string' && typeof apiKey === 'string') {
      geminiService.setBackendConfig(backendUrl, apiKey);
      return { success: true };
    }
    return { success: false, error: 'Invalid configuration' };
  }));

  ipcMain.handle('backend:clear-config', wrapIpcHandler('backend:clear-config', () => {
    geminiService.setBackendConfig('', '');
    return { success: true };
  }));

  ipcMain.handle('ai:upload-resume', wrapIpcHandler('ai:upload-resume', async () => {
    return await contextManager.uploadResume();
  }));

  ipcMain.handle('ai:upload-jd', wrapIpcHandler('ai:upload-jd', async () => {
    return await contextManager.uploadJobDescription();
  }));

  ipcMain.handle('ai:get-context', wrapIpcHandler('ai:get-context', async () => {
    return contextManager.getContext();
  }));

  ipcMain.handle('ai:clear-context', wrapIpcHandler('ai:clear-context', async () => {
    contextManager.clearContext();
    return { success: true };
  }));
  ipcMain.handle('ai:generate-answer', wrapIpcHandler('ai:generate-answer', async (_event, question: unknown, isDeveloperMode?: unknown) => {
    const validatedQuestion = validateQuestionText(question);
    const context = contextManager.getContext();
    const mainWindow = getWindow();

    // Get company research context if available
    let companyResearchContext: string | undefined;
    if (context.jobDescription?.parsed.company) {
      const research = webResearchService.getCachedResearch(context.jobDescription.parsed.company);
      if (research) {
        companyResearchContext = webResearchService.buildResearchContext(research);
      }
    }

    await geminiService.generateAnswer(validatedQuestion, context, mainWindow, companyResearchContext, isDeveloperMode as boolean);
  }));

  ipcMain.handle('ai:clear-history', wrapIpcHandler('ai:clear-history', async () => {
    geminiService.clearHistory();
    return { success: true };
  }));

  ipcMain.handle('ai:get-history', wrapIpcHandler('ai:get-history', async () => {
    return geminiService.getConversationHistory();
  }));

  ipcMain.handle('ai:generate-followups', wrapIpcHandler('ai:generate-followups', async (_event, question: unknown, answer: unknown) => {
    const validatedQuestion = validateQuestionText(question);
    const validatedAnswer = typeof answer === 'string' ? answer : '';
    const context = contextManager.getContext();
    const mainWindow = getWindow();
    await geminiService.generateFollowUps(validatedQuestion, validatedAnswer, context, mainWindow);
  }));

  // OCR IPC handlers
  ipcMain.handle('ocr:start-selection', wrapIpcHandler('ocr:start-selection', async () => {
    await startOCRSelection();
  }));

  // Session IPC handlers with validation
  ipcMain.handle('session:start', wrapIpcHandler('session:start', () => {
    return sessionManager.startSession();
  }));

  ipcMain.handle('session:end', wrapIpcHandler('session:end', () => {
    return sessionManager.endSession();
  }));

  ipcMain.handle('session:save', wrapIpcHandler('session:save', (_event, customName?: unknown) => {
    const validatedName = customName ? validateSessionName(customName) : undefined;
    return sessionManager.saveSession(validatedName);
  }));

  ipcMain.handle('session:discard', wrapIpcHandler('session:discard', () => {
    return sessionManager.discardSession();
  }));

  ipcMain.handle('session:list', wrapIpcHandler('session:list', () => {
    return sessionManager.listSessions();
  }));

  ipcMain.handle('session:load', wrapIpcHandler('session:load', (_event, id: unknown) => {
    const validatedId = validateSessionId(id);
    return sessionManager.loadSession(validatedId);
  }));

  ipcMain.handle('session:delete', wrapIpcHandler('session:delete', (_event, id: unknown) => {
    const validatedId = validateSessionId(id);
    return sessionManager.deleteSession(validatedId);
  }));

  ipcMain.handle('session:rename', wrapIpcHandler('session:rename', (_event, id: unknown, newName: unknown) => {
    const validatedId = validateSessionId(id);
    const validatedName = validateSessionName(newName);
    return sessionManager.renameSession(validatedId, validatedName);
  }));

  ipcMain.handle('session:export', wrapIpcHandler('session:export', (_event, id: unknown) => {
    const validatedId = validateSessionId(id);
    return sessionManager.exportSession(validatedId);
  }));

  ipcMain.handle('session:get-current', wrapIpcHandler('session:get-current', () => {
    return {
      isActive: sessionManager.isSessionActive(),
      duration: sessionManager.getSessionDuration(),
      session: sessionManager.getCurrentSession()
    };
  }));

  ipcMain.handle('session:add-answer', wrapIpcHandler('session:add-answer', (_event, answer: unknown) => {
    const validatedAnswer = validateAnswer(answer);
    sessionManager.addAnswer(validatedAnswer);
    return { success: true };
  }));

  // Language settings IPC handlers
  ipcMain.handle('settings:get-language', wrapIpcHandler('settings:get-language', () => {
    return geminiService.getLanguage();
  }));

  ipcMain.handle('settings:set-language', wrapIpcHandler('settings:set-language', (_event, language: unknown) => {
    const validatedLang = validateLanguageCode(language);
    geminiService.setLanguage(validatedLang as 'en' | 'de' | 'fr' | 'es');
    return { success: true };
  }));

  ipcMain.handle('settings:get-supported-languages', wrapIpcHandler('settings:get-supported-languages', () => {
    return geminiService.getSupportedLanguages();
  }));

  // Auto-update IPC handlers
  ipcMain.handle('update:check', wrapIpcHandler('update:check', async () => {
    await autoUpdateService.checkForUpdates();
  }));

  // Logging IPC handler
  ipcMain.handle('app:get-log-path', wrapIpcHandler('app:get-log-path', () => {
    return logger.getLogPath();
  }));

  // Speech Coaching IPC handlers
  ipcMain.handle('coaching:start', wrapIpcHandler('coaching:start', () => {
    const mainWindow = getWindow();

    // Set up feedback listener
    speechCoachingService.onFeedback((feedback) => {
      mainWindow?.webContents.send('coaching:feedback', feedback);
    });

    // Set up metrics listener
    speechCoachingService.onMetricsUpdate((metrics) => {
      mainWindow?.webContents.send('coaching:metrics', metrics);
    });

    speechCoachingService.start();
    return { success: true };
  }));

  ipcMain.handle('coaching:stop', wrapIpcHandler('coaching:stop', () => {
    const finalMetrics = speechCoachingService.stop();
    speechCoachingService.removeListeners();
    return { success: true, metrics: finalMetrics };
  }));

  ipcMain.handle('coaching:get-metrics', wrapIpcHandler('coaching:get-metrics', () => {
    return speechCoachingService.getMetrics();
  }));

  ipcMain.handle('coaching:is-active', wrapIpcHandler('coaching:is-active', () => {
    return speechCoachingService.isCoachingActive();
  }));

  ipcMain.handle('coaching:set-language', wrapIpcHandler('coaching:set-language', (_event, lang: unknown) => {
    const validatedLang = validateLanguageCode(lang);
    speechCoachingService.setLanguage(validatedLang);
    return { success: true };
  }));

  // Web Research IPC handlers
  ipcMain.handle('research:company', wrapIpcHandler('research:company', async (_event, companyName: unknown) => {
    if (typeof companyName !== 'string' || companyName.trim().length === 0) {
      return { success: false, error: 'Company name is required' };
    }
    try {
      const research = await webResearchService.researchCompany(companyName.trim());
      return { success: true, research };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Research failed' };
    }
  }));

  ipcMain.handle('research:extract-company', wrapIpcHandler('research:extract-company', (_event, jobDescription: unknown) => {
    if (typeof jobDescription !== 'string') {
      return { success: false, company: null };
    }
    const company = webResearchService.extractCompanyFromJD(jobDescription);
    return { success: true, company };
  }));

  ipcMain.handle('research:get-cached', wrapIpcHandler('research:get-cached', (_event, companyName: unknown) => {
    if (typeof companyName !== 'string') {
      return null;
    }
    return webResearchService.getCachedResearch(companyName);
  }));

  ipcMain.handle('research:build-context', wrapIpcHandler('research:build-context', (_event, companyName: unknown) => {
    if (typeof companyName !== 'string') {
      return null;
    }
    const research = webResearchService.getCachedResearch(companyName);
    if (!research) return null;
    return webResearchService.buildResearchContext(research);
  }));

  ipcMain.handle('research:clear-cache', wrapIpcHandler('research:clear-cache', () => {
    webResearchService.clearCache();
    return { success: true };
  }));

  // Stealth Mode IPC handlers
  ipcMain.handle('stealth:get-settings', wrapIpcHandler('stealth:get-settings', () => {
    return getStealthSettings();
  }));

  ipcMain.handle('stealth:set-settings', wrapIpcHandler('stealth:set-settings', (_event, settings: unknown) => {
    if (typeof settings !== 'object' || settings === null) {
      return { success: false, error: 'Invalid settings' };
    }
    const updated = setStealthSettings(settings as Partial<{
      enabled: boolean;
      opacity: number;
      clickThrough: boolean;
      hideFromTaskbar: boolean;
      contentProtection: boolean;
    }>);
    return { success: true, settings: updated };
  }));

  ipcMain.handle('stealth:enable', wrapIpcHandler('stealth:enable', () => {
    enableStealthMode();
    return { success: true, enabled: true };
  }));

  ipcMain.handle('stealth:disable', wrapIpcHandler('stealth:disable', () => {
    disableStealthMode();
    return { success: true, enabled: false };
  }));

  ipcMain.handle('stealth:toggle', wrapIpcHandler('stealth:toggle', () => {
    const enabled = toggleStealthMode();
    return { success: true, enabled };
  }));

  ipcMain.handle('stealth:is-enabled', wrapIpcHandler('stealth:is-enabled', () => {
    return isStealthModeEnabled();
  }));

  ipcMain.handle('stealth:set-opacity', wrapIpcHandler('stealth:set-opacity', (_event, opacity: unknown) => {
    if (typeof opacity !== 'number' || opacity < 0.3 || opacity > 1.0) {
      return { success: false, error: 'Opacity must be between 0.3 and 1.0' };
    }
    setWindowOpacity(opacity);
    return { success: true, opacity };
  }));

  ipcMain.handle('stealth:get-opacity', wrapIpcHandler('stealth:get-opacity', () => {
    return getWindowOpacity();
  }));

  ipcMain.handle('stealth:set-click-through', wrapIpcHandler('stealth:set-click-through', (_event, enabled: unknown) => {
    if (typeof enabled !== 'boolean') {
      return { success: false, error: 'Enabled must be a boolean' };
    }
    setClickThrough(enabled);
    return { success: true, clickThrough: enabled };
  }));

  ipcMain.handle('stealth:is-click-through', wrapIpcHandler('stealth:is-click-through', () => {
    return isClickThroughEnabled();
  }));

  logger.info('All IPC handlers registered');
}
