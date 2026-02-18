/**
 * Input validation utilities for IPC handlers
 * Prevents injection attacks and invalid data
 */

import { SECURITY_CONFIG } from '../config/app-config';
import { SUPPORTED_LANGUAGES } from './prompt-templates';
import * as path from 'path';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// API key validation
export function validateApiKey(key: unknown): string {
  if (typeof key !== 'string') {
    throw new ValidationError('API key must be a string');
  }
  
  const trimmed = key.trim();
  
  if (trimmed.length < 20) {
    throw new ValidationError('API key is too short');
  }
  
  if (trimmed.length > 200) {
    throw new ValidationError('API key is too long');
  }
  
  // Basic format check for Gemini API keys
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    throw new ValidationError('API key contains invalid characters');
  }
  
  return trimmed;
}

// Session ID validation
export function validateSessionId(id: unknown): string {
  if (typeof id !== 'string') {
    throw new ValidationError('Session ID must be a string');
  }
  
  // UUID-like format
  if (!/^[a-zA-Z0-9-_]+$/.test(id) || id.length > 50) {
    throw new ValidationError('Invalid session ID format');
  }
  
  return id;
}

// Language code validation
export function validateLanguageCode(code: unknown): string {
  if (typeof code !== 'string') {
    throw new ValidationError('Language code must be a string');
  }
  
  const validCodes = SUPPORTED_LANGUAGES.map(l => l.code);
  if (!validCodes.includes(code as typeof validCodes[number])) {
    throw new ValidationError(`Invalid language code. Must be one of the 42 supported languages.`);
  }
  
  return code;
}

// Question text validation
export function validateQuestionText(text: unknown): string {
  if (typeof text !== 'string') {
    throw new ValidationError('Question must be a string');
  }
  
  const trimmed = text.trim();
  
  if (trimmed.length === 0) {
    throw new ValidationError('Question cannot be empty');
  }
  
  if (trimmed.length > 10000) {
    throw new ValidationError('Question is too long (max 10000 characters)');
  }
  
  return trimmed;
}

// File path validation
export function validateFilePath(filePath: unknown): string {
  if (typeof filePath !== 'string') {
    throw new ValidationError('File path must be a string');
  }
  
  // Check for path traversal attacks
  const normalized = path.normalize(filePath);
  if (normalized.includes('..')) {
    throw new ValidationError('Invalid file path');
  }
  
  // Check allowed extensions
  const ext = path.extname(filePath).toLowerCase();
  const allowedTypes = SECURITY_CONFIG.allowedFileTypes as readonly string[];
  if (!allowedTypes.includes(ext)) {
    throw new ValidationError(`File type not allowed. Allowed types: ${SECURITY_CONFIG.allowedFileTypes.join(', ')}`);
  }
  
  return normalized;
}

// File size validation (in bytes)
export function validateFileSize(size: number): void {
  const maxBytes = SECURITY_CONFIG.maxUploadSizeMB * 1024 * 1024;
  
  if (size > maxBytes) {
    throw new ValidationError(`File too large. Maximum size: ${SECURITY_CONFIG.maxUploadSizeMB}MB`);
  }
}

// Session name validation
export function validateSessionName(name: unknown): string {
  if (typeof name !== 'string') {
    throw new ValidationError('Session name must be a string');
  }
  
  const trimmed = name.trim();
  
  if (trimmed.length === 0) {
    throw new ValidationError('Session name cannot be empty');
  }
  
  if (trimmed.length > 100) {
    throw new ValidationError('Session name is too long (max 100 characters)');
  }
  
  // Sanitize: remove potentially dangerous characters
  return trimmed.replace(/[<>:"/\\|?*]/g, '');
}

// Answer object validation
export function validateAnswer(answer: unknown): { id: string; questionText: string; answerText: string; timestamp: number } {
  if (!answer || typeof answer !== 'object') {
    throw new ValidationError('Answer must be an object');
  }
  
  const obj = answer as Record<string, unknown>;
  
  if (typeof obj.id !== 'string' || obj.id.length === 0) {
    throw new ValidationError('Answer ID is required');
  }
  
  if (typeof obj.questionText !== 'string') {
    throw new ValidationError('Question text is required');
  }
  
  if (typeof obj.answerText !== 'string') {
    throw new ValidationError('Answer text is required');
  }
  
  if (typeof obj.timestamp !== 'number' || obj.timestamp < 0) {
    throw new ValidationError('Valid timestamp is required');
  }
  
  return {
    id: obj.id,
    questionText: obj.questionText,
    answerText: obj.answerText,
    timestamp: obj.timestamp,
  };
}
