import fetch from 'node-fetch';

// 🚨 TASK 1: Implement the AI_CONFIG Dictionary
const AI_CONFIG = {  
  heavy:    { provider: 'google',     model: 'gemini-2.5-pro' },
  medium:   { provider: 'google',     model: 'gemini-2.5-flash' },
  fast:     { provider: 'groq',       model: 'llama-3.3-70b-versatile' },
  diagram:  { provider: 'openrouter', model: 'deepseek/deepseek-r1:free' },
  fallback: { provider: 'ollama',     model: 'qwen2.5-coder:1.5b' }
};

// 🚨 TASK 2: Build the Provider Clients
export const metrics = {
  geminiRequests: 0,
  groqRequests: 0,
  openrouterRequests: 0,
  ollamaRequests: 0,
  cacheHits: 0, // Heuristic for local fallback or future caching
  totalLatency: 0
};

export const providerHealth = {
  google: { status: 'healthy', failures: [], responseTimes: [] },
  groq: { status: 'healthy', failures: [], responseTimes: [] },
  openrouter: { status: 'healthy', failures: [], responseTimes: [] },
  ollama: { status: 'healthy', failures: [], responseTimes: [] }
};

const PROVIDERS = {
  google: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    apiKey: process.env.GEMINI_API_KEY,
    async call(model, prompt, fileData = null) {
      const startTime = Date.now();
      try {
        const url = `${this.baseUrl}/${model}:generateContent?key=${this.apiKey}`;
        
        // Build payload parts
        const parts = [{ text: prompt }];
        if (fileData) {
          parts.push({
            inline_data: {
              mime_type: fileData.mimeType,
              data: fileData.data
            }
          });
        }

        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }]
          })
        });
        if (!res.ok) throw new Error(`Google API error: ${res.status}`);
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        
        // Update Health
        providerHealth.google.responseTimes.push(Date.now() - startTime);
        providerHealth.google.status = 'healthy';
        metrics.geminiRequests++;
        
        return text;
      } catch (err) {
        providerHealth.google.status = 'degraded';
        providerHealth.google.failures.push(err.message);
        throw err;
      }
    }
  },
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    apiKey: process.env.GROQ_API_KEY,
    async call(model, prompt, fileData = null) {
      const startTime = Date.now();
      try {
        // Groq current doesn't support multimodal in this client structure
        const res = await fetch(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }]
          })
        });
        if (!res.ok) throw new Error(`Groq API error: ${res.status}`);
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;

        providerHealth.groq.responseTimes.push(Date.now() - startTime);
        providerHealth.groq.status = 'healthy';
        metrics.groqRequests++;

        return text;
      } catch (err) {
        providerHealth.groq.status = 'degraded';
        providerHealth.groq.failures.push(err.message);
        throw err;
      }
    }
  },
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY,
    async call(model, prompt, fileData = null) {
      const startTime = Date.now();
      try {
        const res = await fetch(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://vprepare.ai',
            'X-Title': 'VPREPARE Admin Generator'
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }]
          })
        });
        if (!res.ok) throw new Error(`OpenRouter API error: ${res.status}`);
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;

        providerHealth.openrouter.responseTimes.push(Date.now() - startTime);
        providerHealth.openrouter.status = 'healthy';
        metrics.openrouterRequests++;

        return text;
      } catch (err) {
        providerHealth.openrouter.status = 'degraded';
        providerHealth.openrouter.failures.push(err.message);
        throw err;
      }
    }
  },
  ollama: {
    baseUrl: 'http://localhost:11434/api/chat',
    async call(model, prompt, fileData = null) {
      const startTime = Date.now();
      try {
        const res = await fetch(this.baseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            stream: false
          })
        });
        if (!res.ok) throw new Error(`Ollama error: ${res.status}`);
        const data = await res.json();
        const text = data.message?.content;

        providerHealth.ollama.responseTimes.push(Date.now() - startTime);
        providerHealth.ollama.status = 'healthy';
        metrics.ollamaRequests++;

        return text;
      } catch (err) {
        providerHealth.ollama.status = 'down';
        providerHealth.ollama.failures.push(err.message);
        throw err;
      }
    }
  }
};

// 🚨 TASK 3: Implement the Dispatcher Logic
export async function generateAdminContent(taskType, payload) {
  const prompt = typeof payload === 'string' ? payload : (payload.prompt || payload.content);
  const fileData = typeof payload === 'object' ? payload.file : null;
  let configKey = 'medium'; // Default

  // Mapping taskType to AI_CONFIG keys
  switch (taskType) {
    case 'v8_core_concept':
    case 'exam_kit':
      configKey = 'heavy';
      break;
    case 'syllabus_extraction':
    case 'v8_story_hook':
    case 'analogy':
      configKey = 'medium';
      break;
    case 'generate_quiz':
    case 'topic_classification':
      configKey = 'fast';
      break;
    case 'generate_svg_diagram':
      configKey = 'diagram';
      break;
    default:
      console.warn(`[AI] Unknown taskType: ${taskType}, defaulting to medium.`);
      configKey = 'medium';
  }

  const config = AI_CONFIG[configKey];
  const provider = PROVIDERS[config.provider];

  if (!provider) {
    throw new Error(`Unsupported provider: ${config.provider}`);
  }

  // 🚨 TASK 4: The Local Dev Fallback (Ollama)
  const startTime = Date.now();
  try {
    console.log(`[AI] [${taskType}] ⚡ Dispatching to ${config.provider} (${config.model})...`);
    const content = await provider.call(config.model, prompt, fileData);
    if (!content) throw new Error(`Empty response from ${config.provider}`);
    metrics.totalLatency += (Date.now() - startTime);
    return { content, provider: config.provider, model: config.model };
  } catch (error) {
    console.error(`[AI] ❌ Provider ${config.provider} failed: ${error.message}`);
    console.log(`[AI] 🔄 Falling back to Ollama (${AI_CONFIG.fallback.model})...`);
    
    try {
      const fallbackContent = await PROVIDERS.ollama.call(AI_CONFIG.fallback.model, prompt);
      metrics.totalLatency += (Date.now() - startTime);
      return { 
        content: fallbackContent, 
        provider: 'ollama', 
        model: AI_CONFIG.fallback.model,
        fallback: true,
        originalError: error.message 
      };
    } catch (fallbackError) {
      console.error(`[AI] 💀 Critical failure: Fallback also failed: ${fallbackError.message}`);
      throw new Error(`AI Production Failure: ${error.message}. Fallback Failure: ${fallbackError.message}`);
    }
  }
}

// Keep a compatibility wrapper for generateAI if needed by other components
export async function generateAI(prompt, unitContext = 'System', jobData = {}) {
  // Use 'fast' as default for general generateAI calls
  return generateAdminContent('topic_classification', { prompt });
}
