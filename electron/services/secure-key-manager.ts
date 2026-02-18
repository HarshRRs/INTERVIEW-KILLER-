/**
 * Secure key management using OS keychain
 * Falls back to encrypted file storage if keytar unavailable
 */

import { safeStorage } from 'electron';
import Store from 'electron-store';
import { logger } from './logger';
import { STORAGE_CONFIG } from '../config/app-config';

// Fallback store for systems without keychain
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fallbackStore: any = new Store({
  name: `${STORAGE_CONFIG.configStoreName}-secure`,
  encryptionKey: getEncryptionKey(),
});

function getEncryptionKey(): string {
  // Use environment variable if available, otherwise generate from machine ID
  if (process.env.ENCRYPTION_KEY) {
    return process.env.ENCRYPTION_KEY;
  }
  
  // Generate a deterministic key based on app path (not ideal but better than hardcoded)
  const crypto = require('crypto');
  const machineKey = process.execPath + process.arch + process.platform;
  return crypto.createHash('sha256').update(machineKey).digest('hex');
}

export class SecureKeyManager {
  private static instance: SecureKeyManager;
  private useNativeEncryption: boolean;

  private constructor() {
    // Check if safeStorage is available (requires Electron 15+)
    this.useNativeEncryption = safeStorage.isEncryptionAvailable();
    logger.info(`SecureKeyManager initialized. Native encryption: ${this.useNativeEncryption}`);
  }

  static getInstance(): SecureKeyManager {
    if (!SecureKeyManager.instance) {
      SecureKeyManager.instance = new SecureKeyManager();
    }
    return SecureKeyManager.instance;
  }

  async setSecret(key: string, value: string): Promise<void> {
    try {
      if (this.useNativeEncryption) {
        const encrypted = safeStorage.encryptString(value);
        fallbackStore.set(key, encrypted.toString('base64'));
      } else {
        // Fallback: store in encrypted electron-store
        fallbackStore.set(key, value);
      }
      logger.debug(`Secret stored: ${key}`);
    } catch (error) {
      logger.error(`Failed to store secret: ${key}`, error);
      throw error;
    }
  }

  async getSecret(key: string): Promise<string | null> {
    try {
      const stored = fallbackStore.get(key);
      if (!stored) return null;

      if (this.useNativeEncryption) {
        const buffer = Buffer.from(stored as string, 'base64');
        return safeStorage.decryptString(buffer);
      } else {
        return stored as string;
      }
    } catch (error) {
      logger.error(`Failed to retrieve secret: ${key}`, error);
      return null;
    }
  }

  async deleteSecret(key: string): Promise<void> {
    try {
      fallbackStore.delete(key);
      logger.debug(`Secret deleted: ${key}`);
    } catch (error) {
      logger.error(`Failed to delete secret: ${key}`, error);
      throw error;
    }
  }

  hasSecret(key: string): boolean {
    return fallbackStore.has(key);
  }
}

export const secureKeyManager = SecureKeyManager.getInstance();
