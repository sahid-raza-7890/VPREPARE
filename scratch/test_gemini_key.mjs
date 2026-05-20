import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('C:/Projects/VPREPARE/backend/.env') });

const apiKey = process.env.GEMINI_API_KEY;

async function testGemini() {
  if (!apiKey) return;
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  try {
    const result = await model.generateContent('Hi');
    console.log('Response:', result.response.text());
    console.log('✅ Key is VALID');
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

testGemini();
