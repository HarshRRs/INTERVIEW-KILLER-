import type { ContextData } from '../services/context-manager';

export interface ConversationEntry {
  question: string;
  answer: string;
  timestamp: number;
}

// 42 languages for global market coverage
export type SupportedLanguage =
  | 'en' | 'de' | 'fr' | 'es' | 'pt' | 'it' | 'nl' | 'pl' | 'ru' | 'uk'
  | 'cs' | 'ro' | 'hu' | 'sv' | 'no' | 'da' | 'fi' | 'el' | 'tr' | 'ar'
  | 'he' | 'fa' | 'hi' | 'bn' | 'ta' | 'te' | 'mr' | 'gu' | 'kn' | 'ml'
  | 'pa' | 'ur' | 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'vi' | 'th' | 'id' | 'ms'
  | 'tl' | 'sw';

export interface LanguageConfig {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  aiInstruction: string;
  region?: string;
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  // Western European
  { code: 'en', name: 'English', nativeName: 'English', aiInstruction: 'Respond in English.', region: 'Western Europe' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', aiInstruction: 'Antworte auf Deutsch.', region: 'Western Europe' },
  { code: 'fr', name: 'French', nativeName: 'Français', aiInstruction: 'Réponds en français.', region: 'Western Europe' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', aiInstruction: 'Responde en español.', region: 'Western Europe' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', aiInstruction: 'Responda em português.', region: 'Western Europe' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', aiInstruction: 'Rispondi in italiano.', region: 'Western Europe' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', aiInstruction: 'Antwoord in het Nederlands.', region: 'Western Europe' },

  // Eastern European
  { code: 'pl', name: 'Polish', nativeName: 'Polski', aiInstruction: 'Odpowiedz po polsku.', region: 'Eastern Europe' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', aiInstruction: 'Отвечай на русском языке.', region: 'Eastern Europe' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', aiInstruction: 'Відповідай українською мовою.', region: 'Eastern Europe' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', aiInstruction: 'Odpověz česky.', region: 'Eastern Europe' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', aiInstruction: 'Răspunde în română.', region: 'Eastern Europe' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', aiInstruction: 'Válaszolj magyarul.', region: 'Eastern Europe' },

  // Nordic
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', aiInstruction: 'Svara på svenska.', region: 'Nordic' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', aiInstruction: 'Svar på norsk.', region: 'Nordic' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', aiInstruction: 'Svar på dansk.', region: 'Nordic' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', aiInstruction: 'Vastaa suomeksi.', region: 'Nordic' },

  // Mediterranean & Middle East
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', aiInstruction: 'Απάντησε στα ελληνικά.', region: 'Mediterranean' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', aiInstruction: 'Türkçe cevap ver.', region: 'Middle East' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', aiInstruction: 'أجب بالعربية.', region: 'Middle East' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', aiInstruction: 'ענה בעברית.', region: 'Middle East' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', aiInstruction: 'به فارسی پاسخ بده.', region: 'Middle East' },

  // South Asian
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', aiInstruction: 'हिंदी में जवाब दें।', region: 'South Asia' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', aiInstruction: 'বাংলায় উত্তর দিন।', region: 'South Asia' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', aiInstruction: 'தமிழில் பதிலளிக்கவும்.', region: 'South Asia' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', aiInstruction: 'తెలుగులో సమాధానం ఇవ్వండి.', region: 'South Asia' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', aiInstruction: 'मराठीत उत्तर द्या.', region: 'South Asia' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', aiInstruction: 'ગુજરાતીમાં જવાબ આપો.', region: 'South Asia' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', aiInstruction: 'ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರಿಸಿ.', region: 'South Asia' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', aiInstruction: 'മലയാളത്തിൽ മറുപടി നൽകുക.', region: 'South Asia' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', aiInstruction: 'ਪੰਜਾਬੀ ਵਿੱਚ ਜਵਾਬ ਦਿਓ।', region: 'South Asia' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', aiInstruction: 'اردو میں جواب دیں۔', region: 'South Asia' },

  // East Asian
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', aiInstruction: '请用简体中文回答。', region: 'East Asia' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', aiInstruction: '請用繁體中文回答。', region: 'East Asia' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', aiInstruction: '日本語で回答してください。', region: 'East Asia' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', aiInstruction: '한국어로 대답해 주세요.', region: 'East Asia' },

  // Southeast Asian
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', aiInstruction: 'Trả lời bằng tiếng Việt.', region: 'Southeast Asia' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', aiInstruction: 'ตอบเป็นภาษาไทย', region: 'Southeast Asia' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', aiInstruction: 'Jawab dalam Bahasa Indonesia.', region: 'Southeast Asia' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', aiInstruction: 'Jawab dalam Bahasa Melayu.', region: 'Southeast Asia' },
  { code: 'tl', name: 'Filipino', nativeName: 'Filipino', aiInstruction: 'Sumagot sa Filipino.', region: 'Southeast Asia' },

  // African
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', aiInstruction: 'Jibu kwa Kiswahili.', region: 'Africa' }
];

export type { ContextData };

export function buildPrompt(
  question: string,
  context: ContextData,
  conversationHistory: ConversationEntry[],
  language: SupportedLanguage = 'en',
  companyResearchContext?: string,
  isDeveloperMode?: boolean
): string {
  const parts: string[] = [];

  // Get language instruction
  const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];

  // System instruction
  if (isDeveloperMode) {
    parts.push(`You are a world-class Senior Software Engineer and Algorithms Specialist assisting a candidate in a high-stakes technical coding interview.`);
  } else {
    parts.push(`You are an elite interview coach helping a candidate answer interview questions effectively.`);
  }
  parts.push('');

  // Candidate context
  if (context.resume) {
    const resume = context.resume;
    parts.push('=== CANDIDATE PROFILE ===');
    if (resume.parsed.name) {
      parts.push(`Name: ${resume.parsed.name}`);
    }
    if (resume.parsed.skills.length > 0) {
      parts.push(`Key Skills: ${resume.parsed.skills.slice(0, 10).join(', ')}`);
    }
    parts.push('');
    parts.push('Resume Summary:');
    // Take first 1500 chars of resume for context
    parts.push(resume.rawText.substring(0, 1500));
    parts.push('');
  }

  // Job context
  if (context.jobDescription) {
    const jd = context.jobDescription;
    parts.push('=== JOB DETAILS ===');
    if (jd.parsed.title) {
      parts.push(`Position: ${jd.parsed.title}`);
    }
    if (jd.parsed.company) {
      parts.push(`Company: ${jd.parsed.company}`);
    }
    if (jd.parsed.requirements.length > 0) {
      parts.push('Key Requirements:');
      jd.parsed.requirements.slice(0, 5).forEach(req => {
        parts.push(`- ${req}`);
      });
    }
    parts.push('');
  }

  // Company research context
  if (companyResearchContext) {
    parts.push(companyResearchContext);
    parts.push('');
  }

  // Conversation history
  if (conversationHistory.length > 0) {
    parts.push('=== RECENT CONVERSATION ===');
    const recentHistory = conversationHistory.slice(-3);
    recentHistory.forEach(entry => {
      parts.push(`Q: ${entry.question}`);
      parts.push(`A: ${entry.answer}`);
      parts.push('');
    });
  }

  // Current question
  parts.push('=== CURRENT QUESTION ===');
  parts.push(question);
  parts.push('');

  if (isDeveloperMode) {
    parts.push('=== DEVELOPER MODE INSTRUCTIONS ===');
    parts.push('1. Provide a highly optimized, clean, and commented code solution.');
    parts.push('2. Use Markdown code blocks with appropriate language tags for ALL code.');
    parts.push('3. Include a "Complexity Analysis" section with Big O notation for Time and Space.');
    parts.push('4. Briefly explain the intuition or approach behind the solution.');
    parts.push('5. Mention at least 2 critical edge cases (e.g., empty input, large constraints) to handle.');
    parts.push('6. Focus strictly on correctness, performance, and best practices.');
  } else {
    parts.push('=== INSTRUCTIONS ===');
    parts.push('1. Answer concisely (75-100 words maximum)');
    parts.push('2. For behavioral questions, use the STAR method (Situation, Task, Action, Result)');
    if (context.resume) {
      parts.push('3. Reference specific projects or experiences from the resume when relevant');
    }
    parts.push('4. Use a professional, confident, and natural tone');
    parts.push('5. Avoid generic answers - be specific and personal');
    if (context.jobDescription) {
      parts.push('6. Align your answer with the job requirements when possible');
    }
    if (companyResearchContext) {
      parts.push('7. Reference company-specific details when relevant to show knowledge');
    }
  }

  const lastIndex = isDeveloperMode ? 7 : (companyResearchContext ? 8 : context.jobDescription ? 7 : 6);
  parts.push(`${lastIndex}. ${langConfig.aiInstruction}`);
  parts.push('');
  parts.push(isDeveloperMode ? 'Provide your technical solution now:' : 'Provide your answer now:');

  return parts.join('\n');
}

export function buildFollowUpPrompt(
  lastQuestion: string,
  lastAnswer: string,
  context: ContextData,
  language: SupportedLanguage = 'en'
): string {
  const parts: string[] = [];

  // Get language instruction
  const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];

  parts.push('Based on this interview Q&A exchange:');
  parts.push('');
  parts.push(`Question: ${lastQuestion}`);
  parts.push(`Answer: ${lastAnswer}`);
  parts.push('');

  if (context.jobDescription?.parsed.title) {
    parts.push(`This is for a ${context.jobDescription.parsed.title} position.`);
  }

  parts.push('');
  parts.push('Suggest exactly 3 likely follow-up questions the interviewer might ask next.');
  parts.push('Format each question on a new line, numbered 1-3.');
  parts.push('Make them specific and relevant to the conversation so far.');
  parts.push(`${langConfig.aiInstruction}`);

  return parts.join('\n');
}
