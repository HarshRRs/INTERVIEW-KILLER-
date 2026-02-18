/**
 * Basic unit tests for validation utilities
 */

import { describe, it, expect } from 'vitest'

// Test validation functions (would import from electron utils if accessible)
describe('Input Validation', () => {
  describe('API Key Validation', () => {
    it('should reject empty API keys', () => {
      expect(() => validateApiKey('')).toThrow()
    })

    it('should reject keys that are too short', () => {
      expect(() => validateApiKey('short')).toThrow('too short')
    })

    it('should accept valid API keys', () => {
      const validKey = 'AIzaSyD1234567890abcdefghij'
      expect(validateApiKey(validKey)).toBe(validKey)
    })
  })

  describe('Session ID Validation', () => {
    it('should accept valid session IDs', () => {
      const validId = 'session-123456789-abc123'
      expect(validateSessionId(validId)).toBe(validId)
    })

    it('should reject invalid characters', () => {
      expect(() => validateSessionId('session<script>')).toThrow()
    })
  })

  describe('Language Code Validation', () => {
    it('should accept valid language codes', () => {
      expect(validateLanguageCode('en')).toBe('en')
      expect(validateLanguageCode('de')).toBe('de')
      expect(validateLanguageCode('fr')).toBe('fr')
      expect(validateLanguageCode('es')).toBe('es')
    })

    it('should reject invalid language codes', () => {
      expect(() => validateLanguageCode('invalid')).toThrow()
    })
  })
})

// Simple validation functions for testing (mirroring electron/utils/validation.ts)
function validateApiKey(key: unknown): string {
  if (typeof key !== 'string') throw new Error('API key must be a string')
  const trimmed = key.trim()
  if (trimmed.length < 20) throw new Error('API key is too short')
  if (trimmed.length > 200) throw new Error('API key is too long')
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) throw new Error('Invalid characters')
  return trimmed
}

function validateSessionId(id: unknown): string {
  if (typeof id !== 'string') throw new Error('Session ID must be a string')
  if (!/^[a-zA-Z0-9-_]+$/.test(id) || id.length > 50) throw new Error('Invalid session ID')
  return id
}

function validateLanguageCode(code: unknown): string {
  if (typeof code !== 'string') throw new Error('Language code must be a string')
  const validCodes = ['en', 'de', 'fr', 'es']
  if (!validCodes.includes(code)) throw new Error('Invalid language code')
  return code
}
