import { globalShortcut } from 'electron';
import { toggleWindow } from './window-manager';
import { updateTrayMenu } from './tray';
import { startOCRSelection } from './ocr-overlay';

const TOGGLE_SHORTCUT = 'CommandOrControl+Shift+I';
const OCR_SHORTCUT = 'CommandOrControl+Shift+O';

export function registerShortcuts(): boolean {
  const toggleRegistered = globalShortcut.register(TOGGLE_SHORTCUT, () => {
    toggleWindow();
    updateTrayMenu();
  });

  if (!toggleRegistered) {
    console.error(`Failed to register global shortcut: ${TOGGLE_SHORTCUT}`);
    return false;
  }

  const ocrRegistered = globalShortcut.register(OCR_SHORTCUT, () => {
    startOCRSelection();
  });

  if (!ocrRegistered) {
    console.error(`Failed to register global shortcut: ${OCR_SHORTCUT}`);
  }

  console.log(`Global shortcuts registered: ${TOGGLE_SHORTCUT}, ${OCR_SHORTCUT}`);
  return true;
}

export function unregisterShortcuts(): void {
  globalShortcut.unregisterAll();
}

export function isShortcutRegistered(): boolean {
  return globalShortcut.isRegistered(TOGGLE_SHORTCUT);
}
