/**
 * Context Manager
 * Handles resume and job description uploads with secure storage
 */

import Store from 'electron-store';
import { dialog } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from './logger';
import { STORAGE_CONFIG, SECURITY_CONFIG } from '../config/app-config';

// PDF parsing - dynamic import to handle potential issues
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pdfParse: any = null;

async function loadPdfParser() {
  if (!pdfParse) {
    try {
      const module = await import('pdf-parse');
      pdfParse = module.default;
    } catch {
      logger.warn('pdf-parse not available, PDF upload will extract limited text');
    }
  }
  return pdfParse;
}

export interface ResumeData {
  rawText: string;
  fileName: string;
  uploadedAt: number;
  parsed: {
    name?: string;
    email?: string;
    skills: string[];
  };
}

export interface JobDescriptionData {
  rawText: string;
  fileName: string;
  uploadedAt: number;
  parsed: {
    title?: string;
    company?: string;
    requirements: string[];
  };
}

export interface ContextData {
  resume: ResumeData | null;
  jobDescription: JobDescriptionData | null;
}

// Use store without hardcoded encryption
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const store: any = new Store({
  name: STORAGE_CONFIG.contextStoreName,
});

class ContextManager {
  async uploadResume(): Promise<ResumeData | null> {
    const result = await dialog.showOpenDialog({
      title: 'Select Resume',
      filters: [
        { name: 'Documents', extensions: ['pdf', 'txt'] }
      ],
      properties: ['openFile']
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    const filePath = result.filePaths[0];
    const fileName = path.basename(filePath);
    
    // Validate file size
    const stats = fs.statSync(filePath);
    const maxBytes = SECURITY_CONFIG.maxUploadSizeMB * 1024 * 1024;
    if (stats.size > maxBytes) {
      logger.warn(`Resume file too large: ${stats.size} bytes (max: ${maxBytes})`);
      throw new Error(`File too large. Maximum size: ${SECURITY_CONFIG.maxUploadSizeMB}MB`);
    }

    logger.info(`Uploading resume: ${fileName}`);
    const ext = path.extname(filePath).toLowerCase();

    let rawText = '';

    if (ext === '.pdf') {
      const parser = await loadPdfParser();
      if (parser) {
        const buffer = fs.readFileSync(filePath);
        const pdfData = await parser(buffer);
        rawText = pdfData.text;
      } else {
        throw new Error('PDF parsing not available');
      }
    } else {
      rawText = fs.readFileSync(filePath, 'utf-8');
    }

    const resumeData: ResumeData = {
      rawText,
      fileName,
      uploadedAt: Date.now(),
      parsed: this.parseResume(rawText)
    };

    store.set('resume', resumeData);
    return resumeData;
  }

  async uploadJobDescription(): Promise<JobDescriptionData | null> {
    const result = await dialog.showOpenDialog({
      title: 'Select Job Description',
      filters: [
        { name: 'Documents', extensions: ['pdf', 'txt'] }
      ],
      properties: ['openFile']
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    const filePath = result.filePaths[0];
    const fileName = path.basename(filePath);
    const ext = path.extname(filePath).toLowerCase();

    let rawText = '';

    if (ext === '.pdf') {
      const parser = await loadPdfParser();
      if (parser) {
        const buffer = fs.readFileSync(filePath);
        const pdfData = await parser(buffer);
        rawText = pdfData.text;
      } else {
        throw new Error('PDF parsing not available');
      }
    } else {
      rawText = fs.readFileSync(filePath, 'utf-8');
    }

    const jdData: JobDescriptionData = {
      rawText,
      fileName,
      uploadedAt: Date.now(),
      parsed: this.parseJobDescription(rawText)
    };

    store.set('jobDescription', jdData);
    return jdData;
  }

  private parseResume(text: string): ResumeData['parsed'] {
    // Extract email
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
    const email = emailMatch ? emailMatch[0] : undefined;

    // Extract name (first line often contains name)
    const lines = text.split('\n').filter(l => l.trim());
    const name = lines[0]?.trim();

    // Extract skills (look for common skill patterns)
    const skillPatterns = [
      /skills?:?\s*([^\n]+)/i,
      /technical skills?:?\s*([^\n]+)/i,
      /technologies?:?\s*([^\n]+)/i
    ];
    
    const skills: string[] = [];
    for (const pattern of skillPatterns) {
      const match = text.match(pattern);
      if (match) {
        const skillList = match[1].split(/[,;|]/).map(s => s.trim()).filter(s => s);
        skills.push(...skillList);
      }
    }

    return { name, email, skills: [...new Set(skills)].slice(0, 20) };
  }

  private parseJobDescription(text: string): JobDescriptionData['parsed'] {
    // Extract job title (look for common patterns)
    const titlePatterns = [
      /job title:?\s*([^\n]+)/i,
      /position:?\s*([^\n]+)/i,
      /role:?\s*([^\n]+)/i
    ];
    
    let title: string | undefined;
    for (const pattern of titlePatterns) {
      const match = text.match(pattern);
      if (match) {
        title = match[1].trim();
        break;
      }
    }
    
    // If no explicit title, use first line
    if (!title) {
      const lines = text.split('\n').filter(l => l.trim());
      title = lines[0]?.trim();
    }

    // Extract company name
    const companyPatterns = [
      /company:?\s*([^\n]+)/i,
      /at\s+([A-Z][A-Za-z\s]+(?:Inc|LLC|Corp|Ltd)?)/,
      /([A-Z][A-Za-z]+)\s+is (?:hiring|looking|seeking)/i
    ];
    
    let company: string | undefined;
    for (const pattern of companyPatterns) {
      const match = text.match(pattern);
      if (match) {
        company = match[1].trim();
        break;
      }
    }

    // Extract requirements
    const requirementPatterns = [
      /requirements?:?\s*([\s\S]*?)(?=responsibilities|qualifications|$)/i,
      /qualifications?:?\s*([\s\S]*?)(?=responsibilities|requirements|$)/i
    ];
    
    const requirements: string[] = [];
    for (const pattern of requirementPatterns) {
      const match = text.match(pattern);
      if (match) {
        const reqText = match[1];
        const bullets = reqText.split(/[\n•\-\*]/).map(r => r.trim()).filter(r => r.length > 10);
        requirements.push(...bullets.slice(0, 10));
        break;
      }
    }

    return { title, company, requirements };
  }

  getContext(): ContextData {
    return {
      resume: store.get('resume', null) as ResumeData | null,
      jobDescription: store.get('jobDescription', null) as JobDescriptionData | null
    };
  }

  clearContext(): void {
    store.delete('resume');
    store.delete('jobDescription');
  }

  hasResume(): boolean {
    return !!store.get('resume');
  }

  hasJobDescription(): boolean {
    return !!store.get('jobDescription');
  }
}

export const contextManager = new ContextManager();
