import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

export interface GeneratedQuestion {
  question: string;
  options: string[];
  correct_answer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
}

/**
 * Generate quiz questions from course content using Gemini AI.
 * 
 * @param content - The educational text content to generate questions from.
 * @param count - Number of questions to generate (default 10).
 * @param difficulty - Target difficulty level.
 * @param context - Optional context (e.g. "revision day 7" for harder questions).
 */
export async function generateQuizFromContent(
  content: string,
  count: number = 10,
  difficulty: 'easy' | 'medium' | 'hard' | 'tricky' = 'medium',
  context?: { isRevision?: boolean; dayNum?: number; previousCorrect?: string[] }
): Promise<GeneratedQuestion[]> {
  if (!apiKey) {
    throw new Error('VITE_GEMINI_API_KEY is not set. Add it to your .env file.');
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  let difficultyInstructions = '';
  
  if (context?.isRevision) {
    const day = context.dayNum || 1;
    if (day <= 1) {
      difficultyInstructions = `
These are DAY 1 REVISION questions. Difficulty: MEDIUM.
- Test direct recall of key concepts.
- Use slight rephrasing so students can't rely on memorized sentences.
- Include 1-2 application-based questions.`;
    } else if (day <= 3) {
      difficultyInstructions = `
These are DAY 3 REVISION questions. Difficulty: HARD.
- Do NOT ask simple recall. Test APPLICATION and ANALYSIS.
- Create tricky distractors that sound correct but have subtle flaws.
- Include "which of the following is NOT true" style questions.
- Mix in scenario-based questions that require applying multiple concepts.`;
    } else {
      difficultyInstructions = `
These are DAY 7 REVISION questions. Difficulty: VERY HARD / TRICKY.
- These must be genuinely challenging. Think competitive exam level.
- Use complex scenarios that combine multiple concepts from the content.
- Distractors must be extremely plausible — only deep understanding reveals the correct answer.
- Include questions that test edge cases, exceptions, and common misconceptions.
- Add "traps" — answers that look obviously correct but are subtly wrong.
- At least 3 questions should require multi-step reasoning.`;
    }

    if (context.previousCorrect && context.previousCorrect.length > 0) {
      difficultyInstructions += `
      
The student previously answered these concepts correctly, so test them at a DEEPER level:
${context.previousCorrect.slice(0, 5).map(c => `- ${c}`).join('\n')}

Create questions that challenge whether they truly understand these, not just memorized them.`;
    }
  } else {
    difficultyInstructions = `
These are POST-LESSON VALIDATION questions. Difficulty: ${difficulty.toUpperCase()}.
- Test whether the student actually read and understood the content.
- Mix of direct recall (40%), comprehension (40%), and application (20%).
- Distractors should be plausible but clearly wrong if student read the material.`;
  }

  const prompt = `You are an expert educational assessment designer for VPREPARE, a premium EdTech platform.

Given the following educational content, generate exactly ${count} multiple-choice quiz questions.

CONTENT:
"""
${content.slice(0, 8000)}
"""

${difficultyInstructions}

RULES:
1. Each question must have exactly 4 options (A, B, C, D).
2. Exactly ONE option must be correct.
3. All questions MUST be based on the provided content — never invent facts.
4. Questions should cover different parts of the content, not cluster on one topic.
5. Write clear, unambiguous questions.
6. The correct answer should be randomly distributed among A, B, C, D positions.

OUTPUT FORMAT (strict JSON array, no markdown, no code fences):
[
  {
    "question": "The question text?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": "The exact text of the correct option",
    "difficulty": "easy|medium|hard",
    "explanation": "Why this is correct (1-2 sentences)"
  }
]

Return ONLY the JSON array. No other text.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  // Parse the JSON, handling potential markdown code fences
  let jsonStr = text;
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  try {
    const parsed: GeneratedQuestion[] = JSON.parse(jsonStr);
    // Validate structure
    return parsed.filter(
      (q) =>
        q.question &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.correct_answer &&
        q.options.includes(q.correct_answer)
    );
  } catch (e) {
    console.error('Failed to parse Gemini quiz response:', e, text);
    throw new Error('AI generated invalid quiz format. Please try again.');
  }
}

/**
 * Parse raw uploaded content into structured course modules using Gemini.
 */
export async function parseContentIntoModules(
  rawText: string,
  subject: string,
  domain: string
): Promise<{
  title: string;
  description: string;
  modules: Array<{
    title: string;
    summary: string;
    content: string;
    keyConceptsList: string[];
  }>;
}> {
  if (!apiKey) {
    throw new Error('VITE_GEMINI_API_KEY is not set.');
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const prompt = `You are an expert curriculum designer for VPREPARE, a premium EdTech platform.

Given the following raw educational text (from a PDF/DOC), structure it into a proper course with modules.

SUBJECT: ${subject}
DOMAIN: ${domain}

RAW CONTENT:
"""
${rawText.slice(0, 15000)}
"""

Create a well-organized course structure with clear module boundaries.

OUTPUT FORMAT (strict JSON, no markdown, no code fences):
{
  "title": "A compelling course title (e.g. 'Advanced Organic Chemistry: Reactions & Mechanisms')",
  "description": "A 2-3 sentence description of what this course covers.",
  "modules": [
    {
      "title": "Module title",
      "summary": "2-3 sentence summary of this module",
      "content": "The full educational content for this module. Preserve key information, formulas, and examples. Format with clear paragraphs.",
      "keyConceptsList": ["Key Concept 1", "Key Concept 2", "Key Concept 3"]
    }
  ]
}

RULES:
- Split the content into 3-8 logical modules.
- Each module should be a self-contained lesson of ~5-15 minutes reading time.
- Preserve ALL factual information — do not drop important details.
- Clean up formatting (remove page numbers, headers, footers, etc.).
- The keyConceptsList should contain 3-6 testable concepts per module.

Return ONLY the JSON object. No other text.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  let jsonStr = text;
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('Failed to parse Gemini content response:', e, text);
    throw new Error('AI failed to structure the content. Please try again.');
  }
}

/**
 * AI Reading Assistant: Simplifies complex words or sentences while reading.
 * Adapts explanation style to the user's education level.
 */
export async function simplifyTextWithAI(
  selectedText: string,
  level: string = 'Intermediate'
): Promise<string> {
  if (!apiKey) throw new Error('API Key missing');

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  let style = 'Explain simply but technically for a collegiate audience.';
  if (level.toLowerCase().includes('school')) {
    style = 'Explain like I am 12 years old using simple analogies and very basic words.';
  } else if (level.toLowerCase().includes('intermediate')) {
    style = 'Explain in simple, clear language appropriate for a high school student.';
  }

  const prompt = `You are a helpful AI tutor for VPREPARE. 
The student is reading a course and didn't understand this specific part:
"${selectedText}"

INSTRUCTION: 
- ${style}
- Keep the explanation under 60 words.
- Focus on making it "click" for them.
- Be encouraging.

Return ONLY the explanation text.`;

  try {
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    console.error('AI Simplification error:', err);
    return "I'm sorry, I couldn't process that explanation right now. Please try a different selection.";
  }
}
