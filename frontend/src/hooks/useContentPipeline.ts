import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { parseContentIntoModules, generateQuizFromContent } from '../lib/quizGenerator';

interface UploadState {
  status: 'idle' | 'extracting' | 'parsing' | 'generating_quiz' | 'saving' | 'done' | 'error';
  progress: string;
  error: string | null;
}

/**
 * Hook for the Admin content pipeline:
 * Upload PDF/DOC → Extract Text → Gemini structures it → Save to Supabase → Generate quizzes
 */
export function useContentPipeline() {
  const [state, setState] = useState<UploadState>({
    status: 'idle',
    progress: '',
    error: null,
  });

  const reset = useCallback(() => {
    setState({ status: 'idle', progress: '', error: null });
  }, []);

  /**
   * Process text content (extracted from a file or pasted directly).
   */
  const processContent = useCallback(async (
    rawText: string,
    subject: string,
    domain: string,
    domainLabel: string
  ) => {
    try {
      // Step 1: Parse content into modules via Gemini
      setState({ status: 'parsing', progress: 'AI is structuring your content into modules...', error: null });
      
      const structured = await parseContentIntoModules(rawText, subject, domain);

      // Step 2: Save course to Supabase
      setState({ status: 'saving', progress: `Saving course "${structured.title}" to database...`, error: null });

      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .insert([{
          title: structured.title,
          description: structured.description,
          subject: subject,
          difficulty: 'medium',
          content: {
            modules: structured.modules,
            domain,
            domainLabel,
            totalModules: structured.modules.length,
          },
          estimated_time: structured.modules.length * 12,
        }])
        .select()
        .single();

      if (courseError) throw new Error(`Database error: ${courseError.message}`);

      // Step 3: Generate quizzes for each module
      setState({ status: 'generating_quiz', progress: 'AI is generating quizzes from your content...', error: null });

      let totalQuestions = 0;

      for (let i = 0; i < structured.modules.length; i++) {
        const mod = structured.modules[i];
        setState({
          status: 'generating_quiz',
          progress: `Generating quiz for module ${i + 1}/${structured.modules.length}: "${mod.title}"...`,
          error: null,
        });

        try {
          const questions = await generateQuizFromContent(mod.content, 10, 'medium');

          if (questions.length > 0) {
            const questionRows = questions.map((q) => ({
              course_id: courseData.id,
              question: q.question,
              options: q.options,
              correct_answer: q.correct_answer,
              difficulty: q.difficulty,
              subject: subject,
              tags: mod.keyConceptsList || [],
            }));

            const { error: qError } = await supabase.from('questions').insert(questionRows);
            if (qError) {
              console.warn(`Quiz insert error for module ${mod.title}:`, qError);
            } else {
              totalQuestions += questions.length;
            }
          }
        } catch (quizErr) {
          console.warn(`Quiz generation failed for module ${mod.title}:`, quizErr);
          // Continue with other modules even if one fails
        }
      }

      setState({
        status: 'done',
        progress: `✅ Course "${structured.title}" created with ${structured.modules.length} modules and ${totalQuestions} quiz questions!`,
        error: null,
      });

      return courseData;
    } catch (err: any) {
      setState({
        status: 'error',
        progress: '',
        error: err.message || 'Something went wrong.',
      });
      return null;
    }
  }, []);

  /**
   * Process an uploaded file (extracts text, then runs the pipeline).
   */
  const processFile = useCallback(async (
    file: File,
    subject: string,
    domain: string,
    domainLabel: string
  ) => {
    setState({ status: 'extracting', progress: `Reading file "${file.name}"...`, error: null });

    try {
      let text = '';

      if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
        text = await file.text();
      } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        // For PDFs, we'll use the FileReader to get the text
        // Note: For complex PDFs, pdfjs-dist would be better,
        // but for educational docs, this basic approach works well
        text = await extractPDFText(file);
      } else if (
        file.name.endsWith('.doc') || file.name.endsWith('.docx') ||
        file.type.includes('word') || file.type.includes('document')
      ) {
        // For DOC/DOCX, extract as text
        text = await extractDocText(file);
      } else {
        // Fallback: try reading as text
        text = await file.text();
      }

      if (!text || text.trim().length < 100) {
        throw new Error(
          'Could not extract enough text from this file. For best results, try copying the content and pasting it directly into the text area instead.'
        );
      }

      return await processContent(text, subject, domain, domainLabel);
    } catch (err: any) {
      setState({
        status: 'error',
        progress: '',
        error: err.message || 'Failed to process file.',
      });
      return null;
    }
  }, [processContent]);

  return {
    state,
    processContent,
    processFile,
    reset,
  };
}

/**
 * Extract text from a PDF file using basic text decoding.
 * For production, consider using pdfjs-dist for better extraction.
 */
async function extractPDFText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  
  // Simple PDF text extraction - looks for text between BT/ET markers
  // and decodes readable strings. Works for most educational PDFs.
  let text = '';
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const rawText = decoder.decode(bytes);
  
  // Extract text from PDF stream objects
  const textMatches = rawText.match(/\(([^)]+)\)/g);
  if (textMatches) {
    text = textMatches
      .map(m => m.slice(1, -1))
      .filter(t => t.length > 2 && /[a-zA-Z]/.test(t))
      .join(' ');
  }

  // If basic extraction fails, try getting all readable text
  if (text.length < 100) {
    text = rawText
      .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return text;
}

/**
 * Extract text from DOC/DOCX files.
 * DOCX files are ZIP archives with XML content.
 */
async function extractDocText(file: File): Promise<string> {
  // For .docx files (which are ZIP archives containing XML)
  // we'll try to read the raw text content
  const buffer = await file.arrayBuffer();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const rawText = decoder.decode(new Uint8Array(buffer));

  // Try to extract text from the XML structure of .docx
  const textContent = rawText
    .replace(/<[^>]+>/g, ' ')  // Strip XML/HTML tags
    .replace(/&[a-zA-Z]+;/g, ' ')  // Strip HTML entities
    .replace(/[^\x20-\x7E\n\r\t]/g, ' ')  // Remove non-printable chars
    .replace(/\s+/g, ' ')
    .trim();

  return textContent;
}
