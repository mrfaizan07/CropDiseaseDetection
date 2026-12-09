import dotenv from 'dotenv';
import Groq from 'groq-sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

let groqClient = null;
let geminiClient = null;
let geminiBlockedUntil = 0;

function getGroq() {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
}

function getGemini() {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return geminiClient;
}

const GROQ_MODELS = [
  ...(process.env.GROQ_MODEL ? [process.env.GROQ_MODEL] : []),
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b'
];

export async function generateAIText(prompt, { maxTokens = 650, temperature = 0.65, preferGemini = false } = {}) {
  const tryGemini = async () => {
    if (Date.now() < geminiBlockedUntil) {
      throw new Error('Gemini provider temporarily disabled after auth error');
    }
    const genAI = getGemini();
    if (!genAI) throw new Error('GEMINI_API_KEY not configured');
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      const result = await model.generateContent(prompt);
      return result.response.text().trim();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        geminiBlockedUntil = Date.now() + 5 * 60 * 1000;
      }
      throw err;
    }
  };

  const tryGroq = async () => {
    const groq = getGroq();
    if (!groq) throw new Error('GROQ_API_KEY not configured');

    let lastGroqErr;
    for (const model of GROQ_MODELS) {
      try {
        const isReasoning = model.startsWith('openai/gpt-oss');
        const payload = {
          messages: [{ role: 'user', content: prompt }],
          model,
          temperature,
          max_tokens: isReasoning ? Math.max(maxTokens, 800) : maxTokens,
          ...(isReasoning ? { reasoning_effort: 'low' } : {})
        };
        const response = await groq.chat.completions.create(payload);
        const content = response.choices[0]?.message?.content?.trim();
        if (content) return content;
      } catch (err) {
        lastGroqErr = err;
      }
    }
    throw lastGroqErr || new Error('All Groq models returned empty response');
  };

  const order = preferGemini ? [tryGemini, tryGroq] : [tryGroq, tryGemini];
  let lastErr;
  for (const fn of order) {
    try {
      const text = await fn();
      if (text) return text;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('No AI provider available');
}

export function cleanJsonResponse(raw) {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/```$/g, '').trim();
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/i, '').replace(/```$/g, '').trim();
  }
  return cleaned;
}
