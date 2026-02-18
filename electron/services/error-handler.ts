/**
 * Global error handler for uncaught exceptions and unhandled rejections
 * Provides crash recovery and error reporting
 */

import { app, dialog, BrowserWindow } from 'electron';
import { logger } from './logger';

let isHandlingError = false;

export function setupGlobalErrorHandlers(): void {
  // Handle uncaught exceptions in main process
  process.on('uncaughtException', (error: Error) => {
    handleFatalError('Uncaught Exception', error);
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason: unknown) => {
    const error = reason instanceof Error ? reason : new Error(String(reason));
    handleFatalError('Unhandled Rejection', error);
  });

  // Handle Electron-specific errors
  app.on('render-process-gone', (_event, webContents, details) => {
    logger.error('Renderer process crashed', {
      reason: details.reason,
      exitCode: details.exitCode,
    });
    
    if (details.reason === 'crashed') {
      handleRendererCrash(webContents);
    }
  });

  app.on('child-process-gone', (_event, details) => {
    logger.error('Child process gone', {
      type: details.type,
      reason: details.reason,
      exitCode: details.exitCode,
    });
  });

  logger.info('Global error handlers initialized');
}

function handleFatalError(type: string, error: Error): void {
  // Prevent recursive error handling
  if (isHandlingError) {
    console.error('Recursive error during error handling:', error);
    return;
  }
  isHandlingError = true;

  logger.error(`${type}: ${error.message}`, error);

  // Show error dialog to user
  try {
    const focusedWindow = BrowserWindow.getFocusedWindow();
    
    dialog.showMessageBoxSync(focusedWindow || undefined as unknown as BrowserWindow, {
      type: 'error',
      title: 'Application Error',
      message: 'An unexpected error occurred',
      detail: `${error.message}\n\nThe application will attempt to recover. If the problem persists, please restart the app.\n\nError details have been logged.`,
      buttons: ['OK'],
    });
  } catch (dialogError) {
    console.error('Failed to show error dialog:', dialogError);
  }

  isHandlingError = false;

  // For truly fatal errors, quit gracefully
  if (shouldQuitOnError(error)) {
    logger.error('Fatal error - application will quit');
    app.quit();
  }
}

function handleRendererCrash(webContents: Electron.WebContents): void {
  const window = BrowserWindow.fromWebContents(webContents);
  
  if (!window) return;

  const choice = dialog.showMessageBoxSync(window, {
    type: 'error',
    title: 'Window Crashed',
    message: 'This window has crashed',
    detail: 'Would you like to reload the window?',
    buttons: ['Reload', 'Close'],
    defaultId: 0,
  });

  if (choice === 0) {
    webContents.reload();
    logger.info('Renderer reloaded after crash');
  } else {
    window.close();
  }
}

function shouldQuitOnError(error: Error): boolean {
  // Define errors that should force quit
  const fatalPatterns = [
    /ENOSPC/i,           // No space left on device
    /ENOMEM/i,           // Out of memory
    /SQLITE_CORRUPT/i,   // Database corruption
  ];

  return fatalPatterns.some(pattern => pattern.test(error.message));
}

// IPC error wrapper - use this to wrap IPC handlers
export function wrapIpcHandler<T>(
  channel: string,
  handler: (...args: unknown[]) => Promise<T> | T
): (...args: unknown[]) => Promise<T> {
  return async (...args: unknown[]): Promise<T> => {
    const startTime = Date.now();
    try {
      logger.ipc(channel, 'in', args[0]);
      const result = await handler(...args);
      logger.perf(`IPC:${channel}`, Date.now() - startTime);
      return result;
    } catch (error) {
      logger.error(`IPC handler error: ${channel}`, error);
      throw error;
    }
  };
}
