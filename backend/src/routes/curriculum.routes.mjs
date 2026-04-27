import multer from 'multer';
import { createRequire } from 'module';
import { geminiModel } from '../config/gemini.mjs';

const require = createRequire(import.meta.url);
const pdf = require('pdf-parse');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

/**
 * Retry helper for Gemini API with enhanced logging
 */
const withRetry = async (fn, maxRetries = 3, baseDelay = 2000) => {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await fn();
    } catch (error) {
      attempt++;
      console.warn(`⚠️ Retry ${attempt}/${maxRetries}`, {
        message: error.message,
        status: error?.response?.status,
      });
      if (attempt >= maxRetries) throw error;
      await new Promise((res) => setTimeout(res, baseDelay * attempt));
    }
  }
};

export function registerCurriculumRoutes({ app, authGuard }) {
  const model = geminiModel;

  app.post('/api/curriculum/extract', authGuard, upload.single('document'), async (req, res) => {
    try {
      console.log("📥 Extraction request received");

      let fullText = "";
      let originalName = "Raw Text Input";

      // 1. ✅ PRIORITY: RAW TEXT MODE (JSON body)
      if (req.body?.rawText) {
        console.log("📝 Raw text mode detected");
        fullText = req.body.rawText;
        console.log("📏 Raw text length:", fullText.length);
        if (!fullText || !fullText.trim()) {
          return res.status(400).json({ error: "Raw text is empty or invalid" });
        }
      } 
      // 2. ✅ FALLBACK: FILE UPLOAD MODE
      else if (req.file) {
        console.log("📄 File upload mode detected");
        const { originalname, mimetype, buffer } = req.file;
        originalName = originalname;

        if (mimetype === 'application/pdf') {
          try {
            console.log(`✂️ [PDF Parse] Starting text extraction...`);
            const pdfData = await pdf(buffer);
            fullText = pdfData.text;
            console.log("📏 Extracted PDF text length:", fullText.length);

            // 🔥 Scanned PDF Fallback (Fix 2)
            if (!fullText || fullText.trim().length < 50) {
              console.warn("⚠️ PDF appears to be scanned (no selectable text).");
              return res.status(400).json({ 
                error: "This PDF appears to be a scanned image with no selectable text. Please use 'Paste Text' mode or upload a text-based PDF." 
              });
            }
          } catch (pdfErr) {
            console.error('❌ [PDF Parse] ERROR:', pdfErr);
            return res.status(400).json({ error: "Failed to parse PDF file." });
          }
        } else if (mimetype.startsWith('image/')) {
          try {
            console.log(`✂️ [Image OCR] Extracting text via Gemini...`);
            const ocrResult = await model.generateContent([
              "Extract ALL text from this image as a continuous string of text. Do not summarize. Just return the raw text content.",
              { inlineData: { mimeType: mimetype, data: buffer.toString('base64') } }
            ]);
            fullText = (await ocrResult.response).text();
            console.log("📏 Extracted Image text length:", fullText.length);
          } catch (ocrErr) {
            console.error('❌ [Image OCR] ERROR:', ocrErr);
            return res.status(400).json({ error: "Failed to extract text from image." });
          }
        }
      }
      // 3. ❌ NO INPUT PROVIDED
      else {
        console.error("❌ No input provided");
        return res.status(400).json({ error: "No file or rawText provided" });
      }

      const safeText = fullText.slice(0, 30000); // adjust as needed
      if (!safeText || safeText.trim().length < 20) {
        console.error("❌ Prompt text too short or empty after slicing");
        return res.status(400).json({ error: "Source material is too short or unreadable." });
      }

      // 4. GEMINI CALL
      console.log("🧠 Preparing Gemini prompt...");
      const prompt = `
You are a curriculum parser. Extract syllabus into JSON structure ONLY.

Format:
[
  {
    "module_number": 1,
    "module_title": "Module Name",
    "module_summary": "Brief description",
    "topics": [
      {
        "topic_number": "1.1",
        "topic_title": "Topic Name",
        "lai_dimension": "E",
        "learning_objective": "What student will learn",
        "source_page_range": "e.g. 1-5",
        "content_extraction_instruction": "How to extract this"
      }
    ]
  }
]

STRICT RULES:
- Output ONLY valid JSON
- NO explanations
- NO markdown
- NO extra text
- Use 'module_number' and 'module_title' for top level

SUBJECT: ${req.body.subject || 'Unknown'}
FILENAME: ${originalName}

Text:
${safeText}
`;

      console.log("🚀 Sending request to Gemini...");
      const result = await withRetry(() => model.generateContent(prompt));
      const aiResponse = await result.response;
      const responseText = aiResponse.text();
      
      console.log("📦 Gemini raw response preview:", responseText?.slice(0, 300));

      // 5. Parse JSON safely
      let modules;
      try {
        const jsonMatch = responseText.match(/\[[\s\S]*\]/);
        const cleaned = jsonMatch ? jsonMatch[0].replace(/```json|```/g, '').trim() : responseText.replace(/```json|```/g, '').trim();
        modules = JSON.parse(cleaned);
      } catch (parseError) {
        console.error("❌ JSON PARSE ERROR");
        console.error("Raw Gemini Output:", responseText);
        return res.status(500).json({
          error: "AI returned invalid JSON format. Please try again.",
          raw: process.env.NODE_ENV === 'development' ? responseText : undefined
        });
      }

      console.log("✅ Extraction successful");

      // 6. RETURN extraction results
      return res.status(200).json({ 
        success: true, 
        syllabus: {
          course_title: req.body.subject || originalName.replace(/\.[^/.]+$/, ""),
          difficulty_level: "Intermediate",
          modules: modules
        }, 
        units: modules, // Including both for maximum compatibility
        fullText: fullText
      });

    } catch (error) {
      console.error("❌ RAW EXTRACTION ERROR:", error);
      console.error("❌ ERROR DETAILS:", {
        message: error.message,
        stack: error.stack,
        status: error?.response?.status,
        data: error?.response?.data,
      });

      const statusCode = error?.response?.status || error?.status || 500;
      const message = error?.response?.data?.error || error?.message || "Extraction failed";

      return res.status(statusCode).json({ 
        error: message,
        debug: { status: statusCode }
      });
    }
  });
}
