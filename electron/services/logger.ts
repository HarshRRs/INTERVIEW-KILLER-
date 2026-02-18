/**
 * Centralized logging service using electron-log
 * Provides structured logging with file persistence and rotation
 */

import log from 'electron-log';
import { app } from 'electron';
import * as path from 'path';

// Configure log file location
log.transports.file.resolvePathFn = () => {
  return path.join(app.getPath('logs'), 'interview-copilot.log');
};

// Configure file transport
log.transports.file.maxSize = 10 * 1024 * 1024; // 10MB
log.transports.file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}] {text}';

// Configure console transport
log.transports.console.format = '[{h}:{i}:{s}] [{level}] {text}';

// Set log level based on environment
log.transports.file.level = app.isPackaged ? 'info' : 'debug';
log.transports.console.level = app.isPackaged ? 'warn' : 'debug';

// Catch errors from file transport
try {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (log.transports.file as any).on?.('error', (error: Error) => {
    console.error('Logger file transport error:', error);
  });
} catch {
  // Ignore if event listener not supported
}

// Export logger interface
export const logger = {
  debug: (message: string, ...args: unknown[]) => {
    log.debug(message, ...args);
  },
  
  info: (message: string, ...args: unknown[]) => {
    log.info(message, ...args);
  },
  
  warn: (message: string, ...args: unknown[]) => {
    log.warn(message, ...args);
  },
  
  error: (message: string, error?: unknown, ...args: unknown[]) => {
    if (error instanceof Error) {
      log.error(message, error.message, error.stack, ...args);
    } else {
      log.error(message, error, ...args);
    }
  },

  // IPC operation logging
  ipc: (channel: string, direction: 'in' | 'out', data?: unknown) => {
    log.debug(`IPC [${direction.toUpperCase()}] ${channel}`, data ? JSON.stringify(data).slice(0, 200) : '');
  },

  // Performance logging
  perf: (operation: string, durationMs: number) => {
    const level = durationMs > 1000 ? 'warn' : 'debug';
    log[level](`PERF: ${operation} took ${durationMs}ms`);
  },

  // Get log file path for user support
  getLogPath: () => {
    return path.join(app.getPath('logs'), 'interview-copilot.log');
  }
};

// Also export as default for easy importing
export default logger;
