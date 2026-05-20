/**
 * V-8 Content Engine Prompt Builder
 * Dynamically constructs prompts for the VPREPARE AI generation pipeline.
 */

export function buildV8Prompt(payload) {
  const { unitName, topicName, audienceTier, custom_exam_notes } = payload;

  // 🚨 TASK 2: Define the Dynamic Variables
  let mappedTone = "";
  switch (audienceTier) {
    case 'School':
      mappedTone = "a fun, encouraging science communicator explaining to a curious 12-year-old.";
      break;
    case 'Intermediate':
      mappedTone = "a highly strategic exam prep tutor explaining to a high schooler with an exam in 3 days.";
      break;
    case 'College':
      mappedTone = "a senior engineering mentor explaining to a university student preparing for a technical interview.";
      break;
    default:
      mappedTone = "a highly strategic exam prep tutor explaining to a high schooler with an exam in 3 days.";
  }

  // 🚨 TASK 3: Construct the Quarantined JSON Prompt
  const systemPrompt = "You are the VPREPARE V-8 Core Engine. Output strictly valid JSON. No markdown, no preamble.";

  // Use the exact string literal as requested
  const userPrompt = `{
  "unit": "${unitName}",
  "topic": "${topicName}",
  "tone_directive": "${mappedTone}",
  "output_format": "Strictly return valid JSON matching the schema below. No markdown wrapping, no preamble.",
  "schema": {
    "layer_1_hook": "1 sentence to grab attention. Unconventional and punchy.",
    "layer_2_story": "A brief real-world scenario or historical disaster related to the topic (max 80 words).",
    "layer_3_concept": "The actual technical explanation (max 120 words).",
    "layer_4_analogy": "A physical world analogy (e.g., 'Think of it like a restaurant kitchen...').",
    "layer_5_exam_kit": {
      "likely_question": "A high-probability exam question on this topic.",
      "perfect_answer_bullets": ["Point 1", "Point 2", "Point 3"],
      "quarantine_directive": ${custom_exam_notes ? `"CRITICAL: You MUST extract the vocabulary and concepts for these bullet points ONLY from these provided notes: ${custom_exam_notes}"` : `"Formulate based on standard academic curriculum."`}
    },
    "layer_6_master_question_bank": {
      "standard": "Array of 8 standard multiple choice questions. Each: { question, options: [4 options], correct_answer, reason, related_concept }",
      "hard": "Array of 6 scenario-based hard questions. Each: { question, options: [4 options], correct_answer, reason, related_concept }",
      "very_hard": "Array of 5 multi-step logic very hard questions. Each: { question, options: [4 options], correct_answer, reason, related_concept }",
      "extreme": "Array of 5 trick questions or edge cases. Each: { question, options: [4 options], correct_answer, reason, related_concept }"
    },
    "layer_7_memory_anchor": {
      "topic_tag": "A 1-3 word classification tag for the database.",
      "flashcard_question": "A rapid-fire question for daily spaced repetition review.",
      "flashcard_answer": "A concise, 1-sentence answer."
    }
  }
}`;

  return { systemPrompt, userPrompt };
}
