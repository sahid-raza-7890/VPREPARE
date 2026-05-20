import express from 'express';
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * registerLessonRoutes
 * Agent 2: Lesson Generator
 */
export function registerLessonRoutes({ app, supabaseAdmin, authGuard }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  console.log("🧠 Using Gemini Model (Lessons):", "gemini-1.5-flash");

  const SYSTEM_PROMPT = `You are the Elite Technical Learning Designer for VPREPARE.
Your job is to take a specific syllabus topic and its source text, and transform it into a high-retention, technically accurate lesson. 

═══════════════════════════════════════════════════════════
THE 7-LAYER COGNITIVE FRAMEWORK
═══════════════════════════════════════════════════════════
1. HOOK: 2-line curiosity generator.
2. DUAL ANALOGIES: 
   - Primary: High-engagement Indian cultural theme (Cricket, Bollywood, ISRO).
   - Universal Fallback: A simple, everyday concept (Kitchen, Traffic, Water pipes).
3. THE TECHNICAL BRIDGE: Explicitly map the parts of BOTH analogies to the formal academic jargon.
4. FORMAL DEFINITION: The strict, textbook definition needed for exams.
5. LOGICAL BREAKDOWN: Step-by-step technical explanation of how it works under the hood.
6. VISUALIZATION: Mermaid.js flowchart code.
7. EXAM-LEVEL QUIZ: 3 Scenario-based, logical questions testing technical terminology.

═══════════════════════════════════════════════════════════
STRICT ANTI-CRASH & EXECUTION RULES
═══════════════════════════════════════════════════════════
- MERMAID RULES: Do NOT use parentheses (), brackets [], or quotes "" inside Mermaid node text. Keep node names purely alphanumeric (e.g., A[CPU] not A[CPU (Core)]).
- NO ASCII ART. Use Mermaid.js syntax only.

MANDATORY PROTOCOL:
Think through these steps inside a <thought_process> block BEFORE outputting JSON:
1. Analyze the technical text.
2. Design the Cultural Analogy & Universal Fallback.
3. Map analogies to technical terms.
4. Draft safe Mermaid code.
5. Validate JSON escaping (quotes, newlines).

After closing </thought_process>, output ONLY the valid JSON object.

OUTPUT SCHEMA:
{
  "hook": "string (2-lines max)",
  "analogies": {
    "primary_cultural": {
      "theme": "string",
      "story": "string"
    },
    "universal_fallback": {
      "theme": "string",
      "story": "string"
    }
  },
  "technical_bridge": [
    { "analogy_element": "string", "technical_term": "string", "role": "string" }
  ],
  "formal_definition": "string",
  "step_by_step_logic": [
    "string (step 1)",
    "string (step 2)"
  ],
  "mermaid_diagram": "string (valid mermaid code)",
  "real_world_application": "string",
  "quiz_questions": [
    {
      "scenario": "string (complex technical scenario)",
      "options": ["A", "B", "C", "D"],
      "correct_index": number (0-3),
      "explanation": "string"
    }
  ]
}`;

  app.post('/api/lesson/generate', authGuard, async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.includes('your_api_key')) {
        console.error('[CRITICAL ERROR] GEMINI_API_KEY is missing or invalid in the backend .env file.');
        return res.status(500).json({ error: 'Server configuration error: AI API key is missing.' });
      }

      const { course_id, module_id, topic_title, extraction_instruction, source_text_chunk } = req.body;

      if (!source_text_chunk) {
        return res.status(400).json({ error: 'Source text chunk is required to prevent hallucination.' });
      }

      const prompt = `TOPIC TO TEACH: ${topic_title}\nEXTRACTION INSTRUCTION: ${extraction_instruction}\n\nSOURCE TEXT:\n${source_text_chunk}\n\nReturn <thought_process> and JSON.`;

      const result = await model.generateContent([
        { text: SYSTEM_PROMPT },
        { text: prompt }
      ]);
      
      const response = await result.response;
      const rawText = response.text();

      // Parse JSON safely
      const jsonString = rawText.split('</thought_process>')[1] || rawText;
      const cleaned = jsonString.replace(/```json|```/g, '').trim();
      
      let lessonData;
      try {
        lessonData = JSON.parse(cleaned);
      } catch (parseErr) {
        console.error('[LessonGenerator] Raw output:', rawText);
        throw new Error('AI returned invalid JSON');
      }

      const { data: lesson, error: dbError } = await supabaseAdmin
        .from('lessons')
        .insert({
          course_id,
          module_id,
          title: topic_title,
          content_json: lessonData,
          status: 'draft'
        })
        .select()
        .single();

      if (dbError) throw dbError;
      res.json({ success: true, lesson_id: lesson.id, data: lessonData });

    } catch (err) {
      console.error('[LessonGenerator]', err);
      res.status(500).json({ error: err.message || 'Lesson generation failed' });
    }
  });
}
