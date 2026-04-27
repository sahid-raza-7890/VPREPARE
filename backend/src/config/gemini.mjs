/**
 * Gemini AI Configuration — Centralized Model Initialization
 * Single source of truth for AI model configuration across all services.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from './env.mjs';

const genAI = new GoogleGenerativeAI(config.geminiApiKey);

export const geminiModel = genAI.getGenerativeModel(
  { model: 'gemini-2.5-flash' },
  { apiVersion: 'v1beta' }
);

console.log('🧠 Gemini Model initialized: gemini-2.5-flash');
