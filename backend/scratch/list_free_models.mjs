import fetch from 'node-fetch';
import dotenv from 'dotenv';
import { resolve } from 'node:path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

async function findFreeModels() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error("No OPENROUTER_API_KEY found");
    return;
  }

  try {
    const res = await fetch("https://openrouter.ai/api/v1/models");
    const data = await res.json();
    const freeModels = data.data.filter(m => m.id.endsWith(':free') || m.pricing.prompt === '0');
    
    console.log("Found Free Models:");
    freeModels.forEach(m => {
      console.log(`- ${m.id} (${m.name})`);
    });
  } catch (err) {
    console.error("Error fetching models:", err);
  }
}

findFreeModels();
