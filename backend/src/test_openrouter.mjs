import fetch from 'node-fetch';
import dotenv from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../../backend/.env') });

async function testOpenRouter() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  console.log("Using API Key:", apiKey?.substring(0, 10) + "...");
  
  if (!apiKey) {
    console.error("No OPENROUTER_API_KEY found in .env");
    return;
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "VPREPARE Test"
      },
      body: JSON.stringify({
        model: "mistralai/mistral-7b-instruct:free",
        messages: [{ role: "user", content: "Hello" }]
      })
    });

    const data = await response.json();
    if (response.ok) {
      console.log("Success! Response:", data.choices[0].message.content);
    } else {
      console.error("OpenRouter Error:", data.error?.message || data.error || data);
    }
  } catch (err) {
    console.error("Fetch Error:", err.message);
  }
}

testOpenRouter();
