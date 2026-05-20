import fetch from 'node-fetch';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('C:/Projects/VPREPARE/backend/.env') });

const apiKey = process.env.OPENROUTER_API_KEY;

async function testOpenRouter() {
  if (!apiKey) return;
  
  const models = ["google/gemini-2.0-flash-001", "google/gemini-2.0-pro-exp-02-05:free", "google/gemini-flash-1.5"];
  
  for (const model of models) {
    console.log(`Testing model: ${model}`);
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:8080",
          "X-Title": "VPREPARE AI"
        },
        body: JSON.stringify({
          model: model,
          messages: [{ role: "user", content: "Hi" }],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        console.log(`✅ ${model} SUCCESS:`, data.choices?.[0]?.message?.content);
      } else {
        const errorText = await res.text();
        console.error(`❌ ${model} FAILED: ${res.status} - ${errorText}`);
      }
    } catch (err) {
      console.error(`❌ ${model} ERROR:`, err.message);
    }
  }
}

testOpenRouter();
