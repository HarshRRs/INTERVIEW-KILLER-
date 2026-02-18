/**
 * Auto-update service using electron-updater
 * Handles checking, downloading, and installing updates
 */

import { autoUpdater, UpdateInfo, ProgressInfo } from 'electron-updater';
import { BrowserWindow, dialog } from 'electron';
import { logger } from './logger';
import { UPDATE_CONFIG, isProduction } from '../config/app-config';

class AutoUpdateService {
  private mainWindow: BrowserWindow | null = null;
  private isChecking = false;

  initialize(mainWindow: BrowserWindow): void {
    this.mainWindow = mainWindow;

    // Configure auto-updater
    autoUpdater.autoDownload = UPDATE_CONFIG.autoDownload;
    autoUpdater.autoInstallOnAppQuit = UPDATE_CONFIG.autoInstallOnAppQuit;

    // Set up event handlers
    this.setupEventHandlers();

    // Check for updates on startup in production
    if (UPDATE_CONFIG.checkOnStartup && isProduction) {
      setTimeout(() => this.checkForUpdates(), 5000); // Delay to allow app to initialize
    }

    logger.info('Auto-update service initialized');
  }

  private setupEventHandlers(): void {
    autoUpdater.on('checking-for-update', () => {
      logger.info('Checking for updates...');
      this.sendToRenderer('update:checking');
    });

    autoUpdater.on('update-available', (info: UpdateInfo) => {
      logger.info(`Update available: ${info.version}`);
      this.sendToRenderer('update:available', info);
      this.promptForDownload(info);
    });

    autoUpdater.on('update-not-available', (info: UpdateInfo) => {
      logger.info('No updates available');
      this.sendToRenderer('update:not-available', info);
    });

    autoUpdater.on('download-progress', (progress: ProgressInfo) => {
      logger.debug(`Download progress: ${progress.percent.toFixed(1)}%`);
      this.sendToRenderer('update:progress', progress);
    });

    autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
      logger.info(`Update downloaded: ${info.version}`);
      this.sendToRenderer('update:downloaded', info);
      this.promptForInstall(info);
    });

    autoUpdater.on('error', (error: Error) => {
      logger.error('Auto-update error', error);
      this.sendToRenderer('update:error', { message: error.message });
    });
  }

  async checkForUpdates(): Promise<void> {
    if (this.isChecking) {
      logger.debug('Update check already in progress');
      return;
    }

    this.isChecking = true;
    try {
      await autoUpdater.checkForUpdates();
    } catch (error) {
      logger.error('Failed to check for updates', error);
    } finally {
      this.isChecking = false;
    }
  }

  private async promptForDownload(info: UpdateInfo): Promise<void> {
    if (!this.mainWindow) return;

    const result = await dialog.showMessageBox(this.mainWindow, {
      type: 'info',
      title: 'Update Available',
      message: `A new version (${info.version}) is available`,
      detail: 'Would you like to download and install it now?',
      buttons: ['Download Now', 'Later'],
      defaultId: 0,
    });

    if (result.response === 0) {
      autoUpdater.downloadUpdate();
    }
  }

  private async promptForInstall(info: UpdateInfo): Promise<void> {
    if (!this.mainWindow) return;

    const result = await dialog.showMessageBox(this.mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: `Version ${info.version} has been downloaded`,
      detail: 'The update will be installed when you restart the application.',
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
    });

    if (result.response === 0) {
      autoUpdater.quitAndInstall();
    }
  }

  private sendToRenderer(channel: string, data?: unknown): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data);
    }
  }
}

export const autoUpdateService = new AutoUpdateService();
