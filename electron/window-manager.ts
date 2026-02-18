import { app, BrowserWindow, screen } from 'electron';
import * as path from 'path';
import Store from 'electron-store';
import { logger } from './services/logger';

// GPU switches MUST be called before app is ready
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('disable-gpu-compositing');

let mainWindow: BrowserWindow | null = null;
let isVisible = false;
let stealthMode = false;
let clickThroughEnabled = false;

// Store for stealth settings
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const settingsStore: any = new Store({ name: 'interview-copilot-config' });

export interface StealthSettings {
  enabled: boolean;
  opacity: number;
  clickThrough: boolean;
  hideFromTaskbar: boolean;
  contentProtection: boolean;
}

const DEFAULT_STEALTH: StealthSettings = {
  enabled: false,
  opacity: 0.95,
  clickThrough: false,
  hideFromTaskbar: true,
  contentProtection: true
};

export function createWindow(): BrowserWindow {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth } = primaryDisplay.workAreaSize;
  const windowWidth = 420;
  const windowHeight = 750;

  // Load saved stealth settings
  const stealth = getStealthSettings();

  mainWindow = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    x: screenWidth - windowWidth - 20,
    y: 100,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    skipTaskbar: stealth.hideFromTaskbar,
    resizable: true,
    minimizable: false,
    maximizable: false,
    focusable: true,
    show: false,
    // Windows: 'toolbar' type helps hide from Alt+Tab
    type: process.platform === 'win32' ? 'toolbar' : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged
    }
  });

  // Apply stealth settings
  if (stealth.contentProtection) {
    mainWindow.setContentProtection(true);
  }
  mainWindow.setOpacity(stealth.opacity);

  // Load the app
  if (!app.isPackaged && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    logger.info(`Attempting to load index.html from: ${indexPath}`);

    mainWindow.loadFile(indexPath).catch(err => {
      logger.error('Failed to load index.html via loadFile', err);
      const fileUrl = `file://${indexPath.replace(/\\/g, '/')}`;
      mainWindow?.loadURL(fileUrl);
    });
  }

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    logger.error(`FAILED TO LOAD: ${errorCode} - ${errorDescription}`);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // If stealth mode was enabled, apply it
  if (stealth.enabled) {
    stealthMode = true;
    if (stealth.clickThrough) {
      clickThroughEnabled = true;
    }
  }

  return mainWindow;
}

export function getWindow(): BrowserWindow | null {
  return mainWindow;
}

export function showWindow(): void {
  if (mainWindow) {
    mainWindow.show();
    if (!clickThroughEnabled) {
      mainWindow.setIgnoreMouseEvents(false);
    }
    mainWindow.webContents.send('window:shown');
    isVisible = true;
  }
}

export function hideWindow(): void {
  if (mainWindow) {
    mainWindow.hide();
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
    mainWindow.webContents.send('window:hidden');
    isVisible = false;
  }
}

export function toggleWindow(): void {
  if (isVisible) {
    hideWindow();
  } else {
    showWindow();
  }
}

export function isWindowVisible(): boolean {
  return isVisible;
}

// ==================== STEALTH MODE ====================

export function getStealthSettings(): StealthSettings {
  return settingsStore.get('stealthSettings', DEFAULT_STEALTH) as StealthSettings;
}

export function setStealthSettings(settings: Partial<StealthSettings>): StealthSettings {
  const current = getStealthSettings();
  const updated = { ...current, ...settings };
  settingsStore.set('stealthSettings', updated);
  
  // Apply settings immediately if window exists
  applyStealthSettings(updated);
  
  return updated;
}

function applyStealthSettings(settings: StealthSettings): void {
  if (!mainWindow) return;

  stealthMode = settings.enabled;

  // Opacity
  mainWindow.setOpacity(settings.opacity);

  // Content protection (anti-screen-capture)
  mainWindow.setContentProtection(settings.contentProtection);

  // Click-through mode
  if (settings.clickThrough && isVisible) {
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
    clickThroughEnabled = true;
  } else if (!settings.clickThrough && isVisible) {
    mainWindow.setIgnoreMouseEvents(false);
    clickThroughEnabled = false;
  }

  // Hide from taskbar (requires window recreation for full effect)
  // But we can update skipTaskbar flag
  mainWindow.setSkipTaskbar(settings.hideFromTaskbar);

  logger.info(`Stealth settings applied: ${JSON.stringify(settings)}`);
}

export function enableStealthMode(): void {
  setStealthSettings({
    enabled: true,
    opacity: 0.85,
    clickThrough: false,
    hideFromTaskbar: true,
    contentProtection: true
  });
  logger.info('Stealth mode ENABLED');
}

export function disableStealthMode(): void {
  setStealthSettings({
    enabled: false,
    opacity: 1.0,
    clickThrough: false,
    hideFromTaskbar: true,
    contentProtection: true
  });
  logger.info('Stealth mode DISABLED');
}

export function toggleStealthMode(): boolean {
  if (stealthMode) {
    disableStealthMode();
  } else {
    enableStealthMode();
  }
  return stealthMode;
}

export function isStealthModeEnabled(): boolean {
  return stealthMode;
}

// Click-through toggle (can interact through window)
export function setClickThrough(enabled: boolean): void {
  if (!mainWindow) return;
  
  clickThroughEnabled = enabled;
  
  if (enabled) {
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
  } else {
    mainWindow.setIgnoreMouseEvents(false);
  }
  
  // Save to settings
  setStealthSettings({ clickThrough: enabled });
  
  logger.info(`Click-through mode: ${enabled ? 'ON' : 'OFF'}`);
}

export function isClickThroughEnabled(): boolean {
  return clickThroughEnabled;
}

// Opacity control
export function setWindowOpacity(opacity: number): void {
  if (!mainWindow) return;
  
  const clampedOpacity = Math.max(0.3, Math.min(1.0, opacity));
  mainWindow.setOpacity(clampedOpacity);
  setStealthSettings({ opacity: clampedOpacity });
  
  logger.info(`Window opacity set to: ${clampedOpacity}`);
}

export function getWindowOpacity(): number {
  return getStealthSettings().opacity;
}

// ==================== POSITIONING ====================

export function centerWindow(): void {
  if (!mainWindow) return;

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth } = primaryDisplay.workAreaSize;
  const [windowWidth] = mainWindow.getSize();

  const x = Math.floor((screenWidth / 2) - (windowWidth / 2));
  const y = 20;

  mainWindow.setPosition(x, y);
  logger.info(`Window centered at ${x}, ${y}`);
}

export function resetWindowPosition(): void {
  if (!mainWindow) return;

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth } = primaryDisplay.workAreaSize;
  const [windowWidth] = mainWindow.getSize();

  const x = screenWidth - windowWidth - 20;
  const y = 100;

  mainWindow.setPosition(x, y);
  logger.info('Window position reset to top-right');
}
