import { Tray, Menu, nativeImage, app } from 'electron';
import * as path from 'path';
import { toggleWindow, isWindowVisible } from './window-manager';

let tray: Tray | null = null;

export function createTray(): Tray {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'icon.png')
    : path.join(__dirname, '../public/icon.png');

  let icon = nativeImage.createFromPath(iconPath);
  
  // Resize for Windows (16x16)
  if (process.platform === 'win32') {
    icon = icon.resize({ width: 16, height: 16 });
  }

  tray = new Tray(icon);
  tray.setToolTip('Interview Copilot - Press Ctrl+Shift+I');

  updateTrayMenu();

  tray.on('click', () => {
    toggleWindow();
    updateTrayMenu();
  });

  return tray;
}

export function updateTrayMenu(): void {
  if (!tray) return;

  const visible = isWindowVisible();
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: visible ? 'Hide Overlay' : 'Show Overlay',
      click: () => {
        toggleWindow();
        updateTrayMenu();
      }
    },
    { type: 'separator' },
    {
      label: 'Settings',
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Quit Interview Copilot',
      click: () => {
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
}

export function getTray(): Tray | null {
  return tray;
}
