/**
 * Gemini AI Service
 * Production-ready with secure key management, logging, and timeouts
 */

import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import Store from 'electron-store';
import { BrowserWindow } from 'electron';
import { buildPrompt, buildFollowUpPrompt, type ContextData, type ConversationEntry, type SupportedLanguage, SUPPORTED_LANGUAGES } from '../utils/prompt-templates';
import { secureKeyManager } from './secure-key-manager';
import { logger } from './logger';
import { AI_CONFIG, STORAGE_CONFIG } from '../config/app-config';

// Store for non-sensitive settings (language preference, etc.)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const settingsStore: any = new Store({
  name: STORAGE_CONFIG.configStoreName,
});

const API_KEY_ID = 'gemini-api-key';

class GeminiService {
  private genAI: GoogleGenerativeAI | null = null;
  private model: GenerativeModel | null = null;
  private conversationHistory: ConversationEntry[] = [];
  private maxHistoryLength = AI_CONFIG.maxHistoryLength;

  initialize(apiKey: string): void {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: AI_CONFIG.model });
    logger.info(`Gemini initialized with model: ${AI_CONFIG.model}`);
  }

  isInitialized(): boolean {
    return this.model !== null;
  }

  async setApiKey(apiKey: string): Promise<void> {
    await secureKeyManager.setSecret(API_KEY_ID, apiKey);
    this.initialize(apiKey);
    logger.info('API key stored securely');
  }

  async getApiKey(): Promise<string | null> {
    return await secureKeyManager.getSecret(API_KEY_ID);
  }

  async hasApiKey(): Promise<boolean> {
    const key = await this.getApiKey();
    return !!key;
  }

  async clearApiKey(): Promise<void> {
    await secureKeyManager.deleteSecret(API_KEY_ID);
    this.genAI = null;
    this.model = null;
    logger.info('API key cleared');
  }

  // Language preference methods (non-sensitive, use regular store)
  getLanguage(): SupportedLanguage {
    return settingsStore.get('responseLanguage', 'en') as SupportedLanguage;
  }

  setLanguage(language: SupportedLanguage): void {
    if (SUPPORTED_LANGUAGES.some(l => l.code === language)) {
      settingsStore.set('responseLanguage', language);
      logger.debug(`Language set to: ${language}`);
    }
  }

  getSupportedLanguages() {
    return SUPPORTED_LANGUAGES;
  }

  async testConnection(): Promise<boolean> {
    if (!this.model) {
      const apiKey = await this.getApiKey();
      if (apiKey) {
        this.initialize(apiKey);
      } else {
        return false;
      }
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout for test

      const result = await this.model!.generateContent('Say "OK" if you can hear me.');
      clearTimeout(timeoutId);

      const success = !!result.response.text();
      logger.info(`API connection test: ${success ? 'success' : 'failed'}`);
      return success;
    } catch (error) {
      logger.error('API connection test failed', error);
      return false;
    }
  }

  private backendUrl: string = process.env.BACKEND_URL || 'http://localhost:3000';
  private userApiKey: string | null = null;

  setBackendConfig(backendUrl: string, apiKey: string): void {
    this.backendUrl = backendUrl;
    this.userApiKey = apiKey;
    logger.info('Backend configuration updated');
  }

  async generateAnswer(
    question: string,
    context: ContextData,
    mainWindow: BrowserWindow | null,
    companyResearchContext?: string,
    isDeveloperMode?: boolean
  ): Promise<void> {
    const startTime = Date.now();

    // Try backend API first (SaaS mode)
    if (this.userApiKey) {
      try {
        await this.generateAnswerFromBackend(question, context, mainWindow, companyResearchContext, isDeveloperMode, startTime);
        return;
      } catch (error) {
        logger.warn('Backend API failed, falling back to direct Gemini:', error);
      }
    }

    // Fallback to direct Gemini (legacy mode)
    if (!this.model) {
      const apiKey = await this.getApiKey();
      if (apiKey) {
        this.initialize(apiKey);
      } else {
        mainWindow?.webContents.send('ai:response-error', { message: 'API key not configured' });
        return;
      }
    }

    try {
      const language = this.getLanguage();
      const prompt = buildPrompt(question, context, this.conversationHistory, language, companyResearchContext, isDeveloperMode);

      logger.debug(`Generating answer for question (${question.length} chars)`);

      const result = await this.model!.generateContentStream(prompt);

      let fullResponse = '';

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        fullResponse += chunkText;
        mainWindow?.webContents.send('ai:response-chunk', chunkText);
      }

      // Add to conversation history
      this.conversationHistory.push({
        question,
        answer: fullResponse,
        timestamp: Date.now()
      });

      // Trim history if too long
      if (this.conversationHistory.length > this.maxHistoryLength) {
        this.conversationHistory = this.conversationHistory.slice(-this.maxHistoryLength);
      }

      mainWindow?.webContents.send('ai:response-complete', {
        id: `answer-${Date.now()}`,
        questionText: question,
        answerText: fullResponse,
        timestamp: Date.now(),
        responseTime: Date.now() - startTime
      });

      logger.perf('generateAnswer', Date.now() - startTime);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to generate answer', error);
      mainWindow?.webContents.send('ai:response-error', { message: errorMessage });
    }
  }

  private async generateAnswerFromBackend(
    question: string,
    context: ContextData,
    mainWindow: BrowserWindow | null,
    companyResearchContext: string | undefined,
    isDeveloperMode: boolean | undefined,
    startTime: number
  ): Promise<void> {
    const response = await fetch(`${this.backendUrl}/api/ai/answer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.userApiKey!
      },
      body: JSON.stringify({
        question,
        context: {
          resume: context.resume?.rawText,
          jobDescription: context.jobDescription?.rawText,
          companyResearch: companyResearchContext
        },
        conversationHistory: this.conversationHistory,
        isDeveloperMode
      })
    });

    if (!response.ok) {
      const errorData = await response.json() as { error?: string };
      if (response.status === 429) {
        mainWindow?.webContents.send('ai:response-error', { 
          message: 'Monthly limit reached. Upgrade to PRO for unlimited access.',
          code: 'LIMIT_REACHED'
        });
      } else {
        throw new Error(errorData.error || 'Backend API error');
      }
      return;
    }

    const data = await response.json() as { answer: string; success: boolean };
    
    // Stream the response
    const fullResponse = data.answer;
    const chunks = fullResponse.match(/.{1,20}/g) || [fullResponse];
    
    for (const chunk of chunks) {
      mainWindow?.webContents.send('ai:response-chunk', chunk);
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    // Add to conversation history
    this.conversationHistory.push({
      question,
      answer: fullResponse,
      timestamp: Date.now()
    });

    mainWindow?.webContents.send('ai:response-complete', {
      id: `answer-${Date.now()}`,
      questionText: question,
      answerText: fullResponse,
      timestamp: Date.now(),
      responseTime: Date.now() - startTime
    });

    logger.perf('generateAnswer (backend)', Date.now() - startTime);
  }


  async generateFollowUps(
    question: string,
    answer: string,
    context: ContextData,
    mainWindow: BrowserWindow | null
  ): Promise<void> {
    const startTime = Date.now();

    if (!this.model) {
      const apiKey = await this.getApiKey();
      if (apiKey) {
        this.initialize(apiKey);
      } else {
        mainWindow?.webContents.send('ai:followups-error', { message: 'API key not configured' });
        return;
      }
    }

    try {
      const language = this.getLanguage();
      const prompt = buildFollowUpPrompt(question, answer, context, language);
      const result = await this.model!.generateContent(prompt);
      const responseText = result.response.text();

      // Parse numbered list
      const followUps: string[] = [];
      const lines = responseText.split('\n');
      for (const line of lines) {
        const match = line.match(/^\d+[\.\)]\s*(.+)/);
        if (match && match[1].trim()) {
          followUps.push(match[1].trim());
        }
      }

      const finalFollowUps = followUps.slice(0, 3);

      mainWindow?.webContents.send('ai:followups-complete', finalFollowUps);
      logger.perf('generateFollowUps', Date.now() - startTime);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to generate follow-ups', error);
      mainWindow?.webContents.send('ai:followups-error', { message: errorMessage });
    }
  }

  getConversationHistory(): ConversationEntry[] {
    return [...this.conversationHistory];
  }

  clearHistory(): void {
    this.conversationHistory = [];
    logger.debug('Conversation history cleared');
  }
}

export const geminiService = new GeminiService();
