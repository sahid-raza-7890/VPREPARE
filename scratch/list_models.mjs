import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('C:/Projects/VPREPARE/backend/.env') });

const apiKey = process.env.GEMINI_API_KEY;

async function listModels() {
  if (!apiKey) return;
  const genAI = new GoogleGenerativeAI(apiKey);
  
  try {
    // There is no direct listModels in genAI, we have to fetch it manually or use the admin client
    // But we can try a fetch to the endpoint
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await res.json();
    console.log('Available Models:', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

listModels();
