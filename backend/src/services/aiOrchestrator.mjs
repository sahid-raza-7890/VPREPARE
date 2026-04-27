import fetch from 'node-fetch';
import { geminiModel } from '../config/gemini.mjs';

let geminiAvailable = true;

// ===== PROVIDER 1: GEMINI =====
async function generateWithGemini(prompt) {
  try {
    const result = await geminiModel.generateContent(prompt);
    const text = result.response.text();

    if (!text) throw new Error("Empty Gemini response");
    return text;
  } catch (err) {
    const isQuota = err.isQuotaExhausted 
        || err?.status === 429 
        || err?.message?.includes('429') 
        || err?.message?.includes('RESOURCE_EXHAUSTED')
        || err?.message?.includes('quota');

    if (isQuota) {
      throw new Error("RATE_LIMITED");
    }
    throw err;
  }
}

// ===== PROVIDER 2: OPENROUTER (FREE MODELS) =====
async function generateWithOpenRouter(prompt) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:8080", 
      "X-Title": "VPREPARE AI"
    },
    body: JSON.stringify({
      model: "mistralai/mistral-7b-instruct", // free model
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
     const errorText = await res.text();
     throw new Error(`OpenRouter failed: ${res.status} - ${errorText}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty OpenRouter response");
  
  return content;
}

// ===== PROVIDER 3: LOCAL (OLLAMA) =====
async function generateWithOllama(prompt) {
  try {
    const res = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "mistral",
        prompt,
        stream: false,
      }),
    });

    if (!res.ok) throw new Error(`Ollama failed: ${res.status}`);

    const data = await res.json();
    if (!data.response) throw new Error("Empty Ollama response");
    return data.response;
  } catch (err) {
     throw new Error(`Ollama connection failed: ${err.message}`);
  }
}

// ===== MASTER ORCHESTRATOR =====
export async function generateAI(prompt) {
  const providers = [];

  if (geminiAvailable) {
    providers.push({ name: "Gemini", fn: generateWithGemini });
  } else {
    console.warn("⚠️ Gemini is currently disabled due to rate limiting. Skipping to fallback providers.");
  }

  providers.push({ name: "OpenRouter", fn: generateWithOpenRouter });
  providers.push({ name: "Ollama", fn: generateWithOllama });

  for (const provider of providers) {
    try {
      console.log(`⚡ Orchestrator: Trying ${provider.name}...`);
      const result = await provider.fn(prompt);

      if (result) {
        console.log(`✅ Orchestrator: Success via ${provider.name}`);
        return result;
      }
    } catch (err) {
      console.warn(`❌ Orchestrator: ${provider.name} failed:`, err.message);
      
      if (err.message === "RATE_LIMITED" && provider.name === "Gemini") {
        console.error("🔥 GEMINI QUOTA EXHAUSTED: Disabling Gemini for the rest of the session.");
        geminiAvailable = false; 
      }
    }
  }

  throw new Error("All AI providers failed. Pipeline halted.");
}
