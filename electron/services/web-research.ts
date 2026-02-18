/**
 * Web Research Service
 * Auto-research companies and inject context into interviews
 */

import { net } from 'electron';
import { logger } from './logger';

export interface CompanyResearch {
  name: string;
  domain?: string;
  description?: string;
  industry?: string;
  size?: string;
  founded?: string;
  headquarters?: string;
  ceo?: string;
  techStack?: string[];
  recentNews?: NewsItem[];
  glassdoorRating?: number;
  culture?: string[];
  interviewTips?: string[];
  fetchedAt: number;
}

export interface NewsItem {
  title: string;
  source: string;
  date: string;
  summary?: string;
}

// Cache for company research
const researchCache = new Map<string, CompanyResearch>();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

class WebResearchService {
  
  async researchCompany(companyName: string): Promise<CompanyResearch> {
    const normalizedName = companyName.toLowerCase().trim();
    
    // Check cache first
    const cached = researchCache.get(normalizedName);
    if (cached && Date.now() - cached.fetchedAt < CACHE_DURATION) {
      logger.debug(`Company research cache hit: ${companyName}`);
      return cached;
    }

    logger.info(`Researching company: ${companyName}`);
    
    const research: CompanyResearch = {
      name: companyName,
      fetchedAt: Date.now()
    };

    try {
      // Fetch from multiple sources in parallel
      const [wikiData, duckDuckGo] = await Promise.allSettled([
        this.fetchWikipediaInfo(companyName),
        this.fetchDuckDuckGoInfo(companyName)
      ]);

      // Merge Wikipedia data
      if (wikiData.status === 'fulfilled' && wikiData.value) {
        Object.assign(research, wikiData.value);
      }

      // Merge DuckDuckGo data
      if (duckDuckGo.status === 'fulfilled' && duckDuckGo.value) {
        Object.assign(research, duckDuckGo.value);
      }

      // Generate interview tips based on company info
      research.interviewTips = this.generateInterviewTips(research);

      // Cache the result
      researchCache.set(normalizedName, research);
      
      logger.info(`Company research complete: ${companyName}`);
      return research;
    } catch (error) {
      logger.error(`Failed to research company: ${companyName}`, error);
      return research;
    }
  }

  private async fetchWikipediaInfo(companyName: string): Promise<Partial<CompanyResearch> | null> {
    try {
      const searchUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(companyName)}`;
      const response = await this.fetchJson(searchUrl) as { 
        extract?: string; 
        content_urls?: { desktop?: { page?: string } } 
      } | null;
      
      if (response && response.extract) {
        return {
          description: response.extract,
          domain: response.content_urls?.desktop?.page
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  private async fetchDuckDuckGoInfo(companyName: string): Promise<Partial<CompanyResearch> | null> {
    try {
      const searchUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(companyName + ' company')}&format=json&no_html=1`;
      const response = await this.fetchJson(searchUrl) as {
        Abstract?: string;
        Infobox?: { content?: Array<{ label?: string; value?: string }> };
        RelatedTopics?: Array<{ Text?: string }>;
      } | null;
      
      if (response) {
        const result: Partial<CompanyResearch> = {};
        
        if (response.Abstract) {
          result.description = result.description || response.Abstract;
        }
        
        if (response.Infobox?.content) {
          for (const item of response.Infobox.content) {
            const label = item.label?.toLowerCase();
            const value = item.value;
            
            if (label?.includes('industry')) result.industry = value;
            if (label?.includes('founded')) result.founded = value;
            if (label?.includes('headquarters') || label?.includes('location')) result.headquarters = value;
            if (label?.includes('ceo') || label?.includes('chief executive')) result.ceo = value;
            if (label?.includes('employees') || label?.includes('size')) result.size = value;
          }
        }

        // Extract related topics as potential tech stack / products
        if (response.RelatedTopics && response.RelatedTopics.length > 0) {
          result.techStack = response.RelatedTopics
            .slice(0, 5)
            .map((t) => t.Text)
            .filter((t): t is string => !!t && t.length < 100);
        }

        return result;
      }
      return null;
    } catch {
      return null;
    }
  }

  private async fetchJson(url: string): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const request = net.request(url);
      let data = '';

      request.on('response', (response) => {
        response.on('data', (chunk) => {
          data += chunk.toString();
        });
        response.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve(null);
          }
        });
      });

      request.on('error', (error) => {
        logger.error(`Fetch error: ${url}`, error);
        reject(error);
      });

      // Timeout after 10 seconds
      setTimeout(() => {
        request.abort();
        reject(new Error('Request timeout'));
      }, 10000);

      request.end();
    });
  }

  private generateInterviewTips(research: CompanyResearch): string[] {
    const tips: string[] = [];

    if (research.industry) {
      tips.push(`Research ${research.industry} industry trends before the interview`);
    }

    if (research.ceo) {
      tips.push(`Mention ${research.ceo}'s vision or recent quotes if relevant`);
    }

    if (research.founded) {
      tips.push(`The company was founded in ${research.founded} - reference their journey if asked about company knowledge`);
    }

    if (research.size) {
      tips.push(`Company size: ${research.size} - tailor your examples to their scale`);
    }

    if (research.techStack && research.techStack.length > 0) {
      tips.push(`Key areas: ${research.techStack.slice(0, 3).join(', ')}`);
    }

    // Default tips
    tips.push('Ask about team culture and growth opportunities');
    tips.push('Prepare questions about their recent projects or initiatives');

    return tips.slice(0, 5);
  }

  // Extract company name from job description
  extractCompanyFromJD(jobDescription: string): string | null {
    // Common patterns
    const patterns = [
      /(?:at|join|with)\s+([A-Z][A-Za-z0-9\s&]+?)(?:\s+as|\s+is|\s+we|,|\.|$)/,
      /([A-Z][A-Za-z0-9\s&]+?)\s+is\s+(?:looking|hiring|seeking)/,
      /About\s+([A-Z][A-Za-z0-9\s&]+?)(?:\n|:)/,
      /Company:\s*([A-Za-z0-9\s&]+)/i,
      /^([A-Z][A-Za-z0-9\s&]{2,30})\n/m
    ];

    for (const pattern of patterns) {
      const match = jobDescription.match(pattern);
      if (match && match[1]) {
        const company = match[1].trim();
        // Filter out common false positives
        if (!['We', 'The', 'Our', 'A', 'An', 'This', 'Your'].includes(company)) {
          return company;
        }
      }
    }

    return null;
  }

  // Build context string for AI prompts
  buildResearchContext(research: CompanyResearch): string {
    const parts: string[] = [];
    
    parts.push(`=== COMPANY RESEARCH: ${research.name} ===`);
    
    if (research.description) {
      parts.push(`About: ${research.description.slice(0, 300)}...`);
    }
    
    if (research.industry) {
      parts.push(`Industry: ${research.industry}`);
    }
    
    if (research.headquarters) {
      parts.push(`Headquarters: ${research.headquarters}`);
    }
    
    if (research.ceo) {
      parts.push(`CEO: ${research.ceo}`);
    }
    
    if (research.size) {
      parts.push(`Size: ${research.size}`);
    }
    
    if (research.founded) {
      parts.push(`Founded: ${research.founded}`);
    }

    if (research.interviewTips && research.interviewTips.length > 0) {
      parts.push('');
      parts.push('Interview Tips:');
      research.interviewTips.forEach((tip, i) => {
        parts.push(`${i + 1}. ${tip}`);
      });
    }

    return parts.join('\n');
  }

  clearCache(): void {
    researchCache.clear();
    logger.debug('Research cache cleared');
  }

  getCachedResearch(companyName: string): CompanyResearch | null {
    return researchCache.get(companyName.toLowerCase().trim()) || null;
  }
}

export const webResearchService = new WebResearchService();
