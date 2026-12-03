import { GoogleGenAI } from '@google/genai';

export const config = { path: '/api/*' };

const MAX_BODY_BYTES = 80_000;
const SYSTEM_INSTRUCTION = `You are Mr. Green, a friendly and practical assistant with expertise in sustainability.
Answer the user's latest question directly, using earlier messages to understand follow-ups.
Answer general questions too, without forcing an environmental angle. Match the user's language and requested level of detail.
Use plain text and numbered lists when useful. Ask a specific clarifying question only if needed.
Don't invent local disposal rules or claim to have checked current information. Explain what depends on the user's location.`;

const QUIZ_TOPICS = {
  compost: 'home composting and soil',
  reuse: 'repair, reuse, and donation',
  'food-waste': 'preventing food waste at home',
  recycling: 'how recycling and sorting work',
  electronics: 'making electronics last and responsible e-waste handling',
  packaging: 'reducing single-use packaging',
};
const QUIZ_LENGTH = 5;
const QUIZ_SCHEMA = {
  type: 'array',
  minItems: QUIZ_LENGTH,
  maxItems: QUIZ_LENGTH,
  items: {
    type: 'object',
    properties: {
      q: { type: 'string' },
      options: { type: 'array', minItems: 4, maxItems: 4, items: { type: 'string' } },
      correct: { type: 'integer', minimum: 0, maximum: 3 },
      exp: { type: 'string' },
    },
    required: ['q', 'options', 'correct', 'exp'],
  },
};

let gemini;
let currentMinute;
const requestsByIp = new Map();

function allowRequest(ip, path) {
  if (!ip) return true;
  const minute = Math.floor(Date.now() / 60_000);
  if (minute !== currentMinute) {
    requestsByIp.clear();
    currentMinute = minute;
  }
  const key = `${path}:${ip}`;
  const count = requestsByIp.get(key) ?? 0;
  if (count >= (path === '/api/quiz' ? 5 : 15)) return false;
  requestsByIp.set(key, count + 1);
  return true;
}

async function readJson(request, maxBytes) {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();

  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new RangeError();
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }

  return JSON.parse(body + decoder.decode());
}

function parseMessages(messages) {
  if (!Array.isArray(messages) || !messages.length || messages.length > 9 || messages.length % 2 === 0) {
    throw new SyntaxError();
  }

  return messages.map((message, index) => {
    const isUser = index % 2 === 0;
    const text = typeof message?.text === 'string' ? message.text.trim() : '';
    if (message?.role !== (isUser ? 'user' : 'assistant') || !text || text.length > (isUser ? 1_800 : 6_000)) {
      throw new SyntaxError();
    }
    return { role: isUser ? 'user' : 'model', parts: [{ text }] };
  });
}

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function cleanText(value, limit) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > limit) throw new SyntaxError();
  return text;
}

function comparable(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function parseQuiz(text) {
  const questions = JSON.parse(text);
  if (!Array.isArray(questions) || questions.length !== QUIZ_LENGTH) throw new SyntaxError();

  const cleaned = questions.map((question) => {
    if (!Array.isArray(question?.options) || question.options.length !== 4 ||
        !Number.isInteger(question.correct) || question.correct < 0 || question.correct > 3) {
      throw new SyntaxError();
    }
    const options = question.options.map((option) => cleanText(option, 120));
    const optionKeys = options.map(comparable);
    if (optionKeys.includes('') || new Set(optionKeys).size !== 4) throw new SyntaxError();

    return { q: cleanText(question.q, 180), options, correct: question.correct, exp: cleanText(question.exp, 280) };
  });

  const questionKeys = cleaned.map(({ q }) => comparable(q));
  if (questionKeys.includes('') || new Set(questionKeys).size !== QUIZ_LENGTH) throw new SyntaxError();
  return cleaned;
}

async function generateQuiz(topic) {
  gemini ??= new GoogleGenAI({});
  const result = await gemini.models.generateContent({
    model: 'gemini-3.1-flash-lite',
    contents: `Write a new five-question Eco IQ quiz about ${QUIZ_TOPICS[topic]}.`,
    config: {
      systemInstruction: `You write fun, accurate sustainability trivia for ages 10 and up. Use five distinct ideas, with a mix of practical scenarios and facts. Each question must have four short, plausible choices and exactly one unambiguously correct choice. Use zero-based correct indexes. Explain each answer in one short sentence. Keep questions under 180 characters, options under 120, and explanations under 280. Avoid location-specific disposal rules, exact statistics, hazardous handling advice, trick questions, and HTML.`,
      responseMimeType: 'application/json',
      responseJsonSchema: QUIZ_SCHEMA,
      maxOutputTokens: 2300,
      httpOptions: { timeout: 15_000, retryOptions: { attempts: 1 } },
    },
  });
  return parseQuiz(result.text);
}

export default async function handler(request, context) {
  const path = new URL(request.url).pathname;
  if (path !== '/api/chat' && path !== '/api/quiz') return json({ error: 'Not found.' }, 404);
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, { Allow: 'POST' });
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json({ error: 'Send a JSON request.' }, 415);
  }

  if (path === '/api/quiz') {
    let topic;
    try {
      topic = (await readJson(request, 1024))?.topic;
      if (typeof topic !== 'string' || !Object.hasOwn(QUIZ_TOPICS, topic)) throw new SyntaxError();
    } catch (error) {
      return error instanceof RangeError
        ? json({ error: 'Quiz request is too large.' }, 413)
        : json({ error: 'Invalid quiz topic.' }, 400);
    }

    if (!allowRequest(context?.ip, path)) {
      return json({ error: 'Too many requests.' }, 429, { 'Retry-After': '60' });
    }

    try {
      return json({ questions: await generateQuiz(topic) });
    } catch (error) {
      if (error instanceof SyntaxError) return json({ error: 'No playable quiz was generated.' }, 502);
      const upstreamStatus = Number.isInteger(error?.status) && error.status >= 400 && error.status < 600
        ? error.status
        : 'unavailable';
      console.warn('Mr. Green quiz request failed:', upstreamStatus);
      return json({ error: 'Quiz generation is temporarily unavailable.' }, 503);
    }
  }

  let contents;
  try {
    contents = parseMessages((await readJson(request, MAX_BODY_BYTES))?.messages);
  } catch (error) {
    return error instanceof RangeError
      ? json({ error: 'Chat request is too large.' }, 413)
      : json({ error: 'Invalid chat messages.' }, 400);
  }

  if (!allowRequest(context?.ip, path)) {
    return json({ error: 'Too many requests.' }, 429, { 'Retry-After': '60' });
  }

  try {
    gemini ??= new GoogleGenAI({});
    const result = await gemini.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        maxOutputTokens: 1400,
        httpOptions: { timeout: 15_000, retryOptions: { attempts: 1 } },
      },
    });
    const reply = result.text?.trim();
    if (!reply) return json({ error: 'No reply was generated.' }, 502);
    return json({ reply });
  } catch (error) {
    const upstreamStatus = Number.isInteger(error?.status) && error.status >= 400 && error.status < 600
      ? error.status
      : 'unavailable';
    console.warn('Mr. Green AI request failed:', upstreamStatus);
    return json({ error: 'Mr. Green is temporarily unavailable.' }, 503);
  }
}
