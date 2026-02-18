import Tesseract from 'tesseract.js';

class OCRService {
  private worker: Tesseract.Worker | null = null;
  private isInitializing = false;

  async initialize(): Promise<void> {
    if (this.worker || this.isInitializing) return;
    
    this.isInitializing = true;
    try {
      this.worker = await Tesseract.createWorker('eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        }
      });
    } finally {
      this.isInitializing = false;
    }
  }

  async processImage(imageDataURL: string): Promise<string> {
    if (!this.worker) {
      await this.initialize();
    }

    if (!this.worker) {
      throw new Error('Failed to initialize OCR worker');
    }

    try {
      const result = await this.worker.recognize(imageDataURL);
      return result.data.text.trim();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'OCR processing failed';
      throw new Error(errorMessage);
    }
  }

  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
    }
  }
}

export const ocrService = new OCRService();
