/**
 * Centralized application configuration
 * All hardcoded values moved here for easy management
 */

import { app } from 'electron';
import * as path from 'path';

// Environment detection
export const isDev = !app.isPackaged;
export const isProduction = app.isPackaged;

// App metadata
export const APP_CONFIG = {
  name: 'Interview Copilot',
  version: app.getVersion(),
  appId: 'com.interview-copilot.app',
} as const;

// Window configuration
export const WINDOW_CONFIG = {
  width: 420,
  height: 680,
  minWidth: 360,
  minHeight: 500,
  defaultX: 50,
  defaultY: 100,
} as const;

// AI configuration
export const AI_CONFIG = {
  model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  maxHistoryLength: 10,
  responseTimeoutMs: 30000,
} as const;

// Audio configuration
export const AUDIO_CONFIG = {
  transcriptBufferSize: 600, // ~10 minutes at 1 entry/sec
  questionDetectionWindowMs: 2000,
} as const;

// Session configuration
export const SESSION_CONFIG = {
  maxSessions: 50,
  autoSaveIntervalMs: 60000, // 60 seconds
} as const;

// OCR configuration
export const OCR_CONFIG = {
  minSelectionSize: 10, // pixels
  workerLangPath: 'https://tessdata.projectnaptha.com/4.0.0',
} as const;

// Keyboard shortcuts
export const SHORTCUTS = {
  toggleOverlay: 'CommandOrControl+Shift+I',
  ocrCapture: 'CommandOrControl+Shift+O',
} as const;

// Storage configuration
export const STORAGE_CONFIG = {
  configStoreName: 'interview-copilot-config',
  sessionStoreName: 'interview-copilot-sessions',
  contextStoreName: 'interview-copilot-context',
} as const;

// Paths
export const PATHS = {
  preload: path.join(__dirname, '../preload.js'),
  icon: path.join(__dirname, '../../public/icon.png'),
  logs: app.getPath('logs'),
  userData: app.getPath('userData'),
} as const;

// Auto-update configuration
export const UPDATE_CONFIG = {
  checkOnStartup: isProduction,
  autoDownload: false,
  autoInstallOnAppQuit: true,
} as const;

// Logging configuration
export const LOG_CONFIG = {
  level: isDev ? 'debug' : 'info',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  maxFiles: 5,
} as const;

// Security configuration
export const SECURITY_CONFIG = {
  maxUploadSizeMB: 10,
  allowedFileTypes: ['.pdf', '.txt', '.doc', '.docx'],
} as const;
