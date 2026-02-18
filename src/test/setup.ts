// Test setup file
import { vi } from 'vitest'

// Mock Electron APIs
const mockElectronAPI = {
  toggleWindow: vi.fn(),
  showWindow: vi.fn(),
  hideWindow: vi.fn(),
  onWindowShown: vi.fn(),
  onWindowHidden: vi.fn(),
  removeWindowShownListener: vi.fn(),
  removeWindowHiddenListener: vi.fn(),
  getPlatform: vi.fn(() => 'win32'),
  getVersion: vi.fn(() => Promise.resolve('1.0.0')),
  getAudioSources: vi.fn(() => Promise.resolve([])),
  sendTranscriptUpdate: vi.fn(),
  getTranscriptBuffer: vi.fn(() => Promise.resolve([])),
  clearTranscript: vi.fn(() => Promise.resolve()),
  setApiKey: vi.fn(() => Promise.resolve({ success: true })),
  getApiKeyStatus: vi.fn(() => Promise.resolve({ configured: false, valid: false })),
  clearApiKey: vi.fn(() => Promise.resolve({ success: true })),
  getLanguage: vi.fn(() => Promise.resolve('en')),
  setLanguage: vi.fn(() => Promise.resolve({ success: true })),
  getSupportedLanguages: vi.fn(() => Promise.resolve([
    { code: 'en', name: 'English', nativeName: 'English', aiInstruction: 'Respond in English.' }
  ]))
}

// Set up global window.electronAPI mock
Object.defineProperty(window, 'electronAPI', {
  value: mockElectronAPI,
  writable: true
})
