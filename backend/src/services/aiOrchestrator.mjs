import crypto from 'crypto';
import fetch from 'node-fetch';
import { geminiModel } from '../config/gemini.mjs';
import { supabaseAdmin } from '../lib/supabase.mjs';

let geminiDisabledUntil = null;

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
export async function generateAI(prompt, unitContext = 'System') {
  // 1. CACHE LOOKUP
  const version = "v1"; // Bump when prompt structure changes drastically
  const hash = crypto.createHash('md5').update(version + prompt).digest('hex');

  try {
    const { data: cached } = await supabaseAdmin
      .from('ai_cache')
      .select('response')
      .eq('hash', hash)
      .single();

    if (cached?.response) {
      console.log(`[Factory] [${unitContext}] ⚡ CACHE HIT (Hash: ${hash.substring(0, 8)})`);
      return cached.response;
    }
  } catch (err) {
    console.warn(`[Factory] [${unitContext}] Cache lookup failed, proceeding to generation.`, err.message);
  }

  // 2. PROVIDER ROUTING
  const providers = [];
  const canUseGemini = !geminiDisabledUntil || Date.now() > geminiDisabledUntil;

  if (canUseGemini) {
    providers.push({ name: "Gemini", fn: generateWithGemini });
  } else {
    const remainingMins = Math.ceil((geminiDisabledUntil - Date.now()) / 60000);
    console.warn(`[Factory] [${unitContext}] ⚠️ Gemini is in cooldown for ${remainingMins}m. Using fallback.`);
  }

  providers.push({ name: "OpenRouter", fn: generateWithOpenRouter });
  providers.push({ name: "Ollama", fn: generateWithOllama });

  // 3. EXECUTION
  for (const provider of providers) {
    try {
      console.log(`[Factory] [${unitContext}] ⚡ Provider: ${provider.name} (Attempting)`);
      const result = await provider.fn(prompt);

      // Validation
      if (!result || result.trim().length < 100) {
        throw new Error("AI returned invalid/empty content (< 100 chars)");
      }

      console.log(`[Factory] [${unitContext}] ✅ Provider: ${provider.name} (Success)`);

      // 4. SAVE TO CACHE (Fire and forget)
      supabaseAdmin.from('ai_cache').insert({
        hash,
        provider: provider.name,
        response: result
      }).then(({ error }) => {
        if (error && error.code !== '23505') { // Ignore unique constraint violations
          console.warn(`[Factory] Failed to cache response:`, error.message);
        }
      });

      return result;
    } catch (err) {
      console.warn(`[Factory] [${unitContext}] ❌ Provider: ${provider.name} (Failed): ${err.message}`);
      
      if (err.message === "RATE_LIMITED" && provider.name === "Gemini") {
        console.error(`[Factory] [${unitContext}] 🔥 GEMINI QUOTA EXHAUSTED: Disabling Gemini for 1 hour.`);
        geminiDisabledUntil = Date.now() + 60 * 60 * 1000; // 1 hour cooldown
      }
    }
  }

  throw new Error("All AI providers failed. Pipeline halted.");
}
