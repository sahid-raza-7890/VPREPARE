import multer from 'multer';
import { createRequire } from 'module';
import { generateAI, generateAdminContent } from '../services/aiOrchestrator.mjs';
import { GoogleGenerativeAI } from '@google/generative-ai';

const require = createRequire(import.meta.url);
const pdf = require('pdf-parse');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

export function registerCurriculumRoutes({ app, authGuard }) {
  app.post('/api/curriculum/extract', authGuard, upload.single('document'), async (req, res) => {
    try {
      console.log("📥 Extraction request received");

      let fullText = "";
      let originalName = "Raw Text Input";

      // 1. RAW TEXT MODE
      if (req.body?.rawText) {
        fullText = req.body.rawText;
      } 
      // 2. FILE UPLOAD MODE
      else if (req.file) {
        const { originalname, mimetype, buffer } = req.file;
        originalName = originalname;

        if (mimetype === 'application/pdf') {
          console.log("📄 [PDF] Parsing with pdf-parse...");
          try {
            const pdfData = await pdf(buffer);
            fullText = pdfData.text;
          } catch (pdfError) {
            fullText = ""; 
          }
        } 
        
        if (!fullText && mimetype.startsWith('image/')) {
          try {
            console.log(`✂️ [Image OCR] Extracting text via direct Gemini Vision API...`);
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const visionModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            const result = await visionModel.generateContent([
              "Extract ALL text from this image as a continuous string of text. Return only the text.",
              { inlineData: { data: buffer.toString('base64'), mimeType: mimetype } }
            ]);
            fullText = result.response.text();
            console.log("✅ [Image OCR] Extraction complete.");
          } catch (ocrErr) {
            console.error('❌ [Image OCR] ERROR:', ocrErr);
            return res.status(400).json({ error: "Failed to extract text from image." });
          }
        }
      }

      const safeText = fullText.slice(0, 30000);
      if (!safeText || safeText.trim().length < 20) {
        return res.status(400).json({ error: "Source material is too short or unreadable." });
      }

      // 4. NUCLEAR FEW-SHOT PROMPT
      const systemPrompt = `
You are an elite Curriculum Architect for a hardcore educational platform. 
Your objective is to convert the user's raw text or document into a highly structured JSON blueprint.

CRITICAL DIRECTIVE - ZERO DATA LOSS & ZERO CLUMPING:
1. You MUST preserve ALL granular details. 
2. ABSOLUTE RULE: Maximum ONE specific concept per topic. 
3. If the raw text contains a comma-separated list (e.g., "I2C, SPI, CAN"), YOU MUST SPLIT THEM into completely separate topic nodes. 
4. DO NOT use commas to list multiple concepts in a single 'topic_title'.

EXAMPLE OF BAD, REJECTED OUTPUT (CLUMPING):
{
  "topic_number": "3.1",
  "topic_title": "Onboard interfaces: I2C, SPI, CAN",
  "lai_dimension": "E"
}

EXAMPLE OF PERFECT, ACCEPTED OUTPUT (EXPLODED):
{
  "topic_number": "3.1",
  "topic_title": "Onboard interfaces: I2C",
  "lai_dimension": "E"
},
{
  "topic_number": "3.2",
  "topic_title": "Onboard interfaces: SPI",
  "lai_dimension": "E"
},
{
  "topic_number": "3.3",
  "topic_title": "Onboard interfaces: CAN",
  "lai_dimension": "E"
}

Return ONLY a valid JSON object matching this exact structure:
{
  "course_title": "string",
  "difficulty_level": "Intermediate",
  "modules": [
    {
      "module_number": 1,
      "module_title": "string",
      "module_summary": "string",
      "topics": [
        {
          "topic_number": "1.1",
          "topic_title": "string (ONE concept only)",
          "lai_dimension": "string",
          "learning_objective": "string",
          "content_extraction_instruction": "string"
        }
      ]
    }
  ]
}
`;

      const userPrompt = `
SUBJECT: ${req.body.subject || 'Unknown'}
FILENAME: ${originalName}

SOURCE TEXT:
${safeText}
`;

      console.log("🚀 Routing back through internal AI Orchestrator (Restoring stable connection)...");
      let responseText = "";
      
      try {
        // Restoring the Orchestrator call which inherently knows your API configuration
        const { content } = await generateAdminContent('syllabus_extraction', `${systemPrompt}\n\n${userPrompt}`);
        responseText = content;
        console.log("📦 AI raw response preview:", responseText?.slice(0, 300));
      } catch (err) {
        console.error("❌ Orchestrator Error:", err.message);
        return res.status(503).json({ error: "The AI system is temporarily busy or reloading. Please wait 10 seconds and try again." });
      }
      
      // 5. Parse JSON safely
      let extractionResults;
      try {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        const cleaned = jsonMatch ? jsonMatch[0].replace(/```json|```/g, '').trim() : responseText.replace(/```json|```/g, '').trim();
        extractionResults = JSON.parse(cleaned);
      } catch (parseError) {
        console.error("❌ JSON PARSE ERROR");
        return res.status(500).json({ error: "AI returned invalid JSON format. Please try again." });
      }

      console.log("✅ Extraction successful");

      // 6. RETURN extraction results
      return res.status(200).json({ 
        success: true, 
        syllabus: {
          course_title: extractionResults.course_title || req.body.subject || originalName.replace(/\.[^/.]+$/, ""),
          difficulty_level: extractionResults.difficulty_level || "Intermediate",
          modules: extractionResults.modules || []
        }, 
        units: extractionResults.modules || [],
        fullText: fullText
      });

    } catch (error) {
      console.error("❌ RAW EXTRACTION ERROR:", error);
      return res.status(500).json({ error: error.message || "Extraction failed" });
    }
  });
}
