import { BrowserWindow, screen, desktopCapturer } from 'electron';
import { ocrService } from './services/ocr-service';
import { getWindow } from './window-manager';

let overlayWindow: BrowserWindow | null = null;

const OVERLAY_HTML = `
<!DOCTYPE html>
<html>
<head>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.3);
      cursor: crosshair;
      overflow: hidden;
      user-select: none;
    }
    #selection {
      position: absolute;
      border: 2px solid #00ff41;
      background: rgba(0, 255, 65, 0.1);
      box-shadow: 0 0 10px rgba(0, 255, 65, 0.5);
      display: none;
    }
    #instructions {
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      color: #00ff41;
      padding: 10px 20px;
      border-radius: 8px;
      font-family: system-ui, sans-serif;
      font-size: 14px;
      border: 1px solid rgba(0, 255, 65, 0.5);
    }
  </style>
</head>
<body>
  <div id="instructions">Drag to select region - ESC to cancel</div>
  <div id="selection"></div>
  <script>
    const selection = document.getElementById('selection');
    let isSelecting = false;
    let startX = 0, startY = 0;

    document.addEventListener('mousedown', (e) => {
      isSelecting = true;
      startX = e.clientX;
      startY = e.clientY;
      selection.style.left = startX + 'px';
      selection.style.top = startY + 'px';
      selection.style.width = '0px';
      selection.style.height = '0px';
      selection.style.display = 'block';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isSelecting) return;
      const currentX = e.clientX;
      const currentY = e.clientY;
      
      const x = Math.min(startX, currentX);
      const y = Math.min(startY, currentY);
      const width = Math.abs(currentX - startX);
      const height = Math.abs(currentY - startY);
      
      selection.style.left = x + 'px';
      selection.style.top = y + 'px';
      selection.style.width = width + 'px';
      selection.style.height = height + 'px';
    });

    document.addEventListener('mouseup', (e) => {
      if (!isSelecting) return;
      isSelecting = false;
      
      const rect = selection.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        // Send message to main process via console (captured by main)
        console.log('OCR_SELECTION:' + JSON.stringify({
          x: Math.round(rect.left),
          y: Math.round(rect.top),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        }));
      } else {
        console.log('OCR_CANCELLED');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        console.log('OCR_CANCELLED');
      }
    });
  </script>
</body>
</html>
`;

export async function startOCRSelection(): Promise<void> {
  if (overlayWindow) {
    overlayWindow.close();
    overlayWindow = null;
  }

  // Get primary display bounds
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.bounds;

  // Create fullscreen transparent window
  overlayWindow = new BrowserWindow({
    x: 0,
    y: 0,
    width,
    height,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    fullscreen: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Listen for console messages from the overlay
  overlayWindow.webContents.on('console-message', async (_event, _level, message) => {
    if (message.startsWith('OCR_SELECTION:')) {
      const rectJson = message.replace('OCR_SELECTION:', '');
      try {
        const rect = JSON.parse(rectJson);
        await handleSelectionComplete(rect);
      } catch (e) {
        console.error('Failed to parse OCR selection:', e);
      }
    } else if (message === 'OCR_CANCELLED') {
      handleSelectionCancelled();
    }
  });

  // Load the HTML
  overlayWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(OVERLAY_HTML)}`);

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

export function closeOCROverlay(): void {
  if (overlayWindow) {
    overlayWindow.close();
    overlayWindow = null;
  }
}

async function handleSelectionComplete(rect: { x: number; y: number; width: number; height: number }): Promise<void> {
  closeOCROverlay();
  
  const mainWindow = getWindow();
  
  try {
    // Small delay to ensure overlay is fully closed
    await new Promise(resolve => setTimeout(resolve, 100));

    // Capture the screen
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: screen.getPrimaryDisplay().workAreaSize
    });

    if (sources.length === 0) {
      mainWindow?.webContents.send('ocr:error', { message: 'Failed to capture screen' });
      return;
    }

    // Get the screen thumbnail
    const thumbnail = sources[0].thumbnail;
    
    // Crop to selection (using NativeImage)
    const cropped = thumbnail.crop({
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    });

    const imageDataURL = cropped.toDataURL();

    // Process with OCR
    mainWindow?.webContents.send('ocr:processing');
    const extractedText = await ocrService.processImage(imageDataURL);
    
    if (extractedText) {
      mainWindow?.webContents.send('ocr:text-extracted', { text: extractedText });
    } else {
      mainWindow?.webContents.send('ocr:error', { message: 'No text detected in selection' });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'OCR processing failed';
    mainWindow?.webContents.send('ocr:error', { message: errorMessage });
  }
}

function handleSelectionCancelled(): void {
  closeOCROverlay();
  const mainWindow = getWindow();
  mainWindow?.webContents.send('ocr:cancelled');
}
