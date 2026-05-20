# VPREPARE 📚🤖

> An AI-powered backend platform that automates lesson generation from raw syllabus documents.

## 📖 About the Project
VPREPARE was built collaboratively to solve the time-consuming process of structuring educational content. By feeding a raw syllabus into the system, the platform extracts the text and leverages Large Language Models to automatically generate organized, comprehensive lesson plans. 

## ✨ Current Features
* **Automated Text Extraction:** Utilizes **pdf-parse** (for native PDF text extraction) and the **Gemini Vision API (gemini-1.5-flash)** (for direct image buffer OCR text extraction) to pull syllabus content.
* **AI Lesson Generation:** Integrates the Google Gemini API (using the `gemini-2.5-pro` and `gemini-2.5-flash` models) to dynamically parse course structures and generate structured, comprehensive curriculum components.
* **Local AI Processing:** Configured for local model execution via **Ollama** (running `qwen2.5-coder:1.5b`) as a resilient local development fallback. It also integrates **Groq** (running `llama-3.3-70b-versatile` for fast inference) and **OpenRouter** (running `deepseek/deepseek-r1:free` for diagram/SVG generations).

## 🛠️ Complete Tech Stack

### Frontend (Client-side)
* **Core:** React (v18.3.1)
* **Build System:** Vite (v5.4.21)
* **Language:** TypeScript
* **State Management:** Zustand (snappy persisted UI and user states)
* **Animation:** Framer Motion (v11.11.17)
* **Client Database Integration:** Supabase Client (`@supabase/supabase-js`)
* **Real-time Gateway Client:** Socket.io-client
* **Utilities:** React Markdown, Mermaid.js (for syntax-based flowcharts/diagrams), Canvas Confetti

### Backend (Server-side)
* **Server Framework:** Node.js with Express (v4.21.2)
* **Real-time Server:** Socket.io (v4.8.1)
* **File Upload Middleware:** Multer (v1.4.5)
* **Database Engine:** Supabase REST SDK (`@supabase/supabase-js` v2.103.0)
* **Security Middleware:** CORS, Helmet (v8.0.0), Express Rate Limit (v7.5.0)
* **Payment Integration:** Cashfree PG Node SDK (`cashfree-pg` v4.3.9)

### AI/ML & OCR
* **Primary SDK:** `@google/generative-ai` (v0.24.1)
* **PDF Parser:** `pdf-parse` (v2.4.5)
* **Local LLM Engine:** Ollama API (`http://localhost:11434`)
* **Third-Party Providers:** Google Gemini AI API, Groq Cloud API, OpenRouter API
* **Fallback OCR Library:** `tesseract.js` (v7.0.0)

---

## 🚀 Getting Started (Local Setup)

### Prerequisites
* [Node.js](https://nodejs.org) (v18+ recommended)
* A [Supabase](https://supabase.com) account & database
* A [Google Gemini API Key](https://aistudio.google.com/)
* Optional: [Ollama](https://ollama.com/) running locally with `qwen2.5-coder:1.5b`

---

### Step 1: Clone the Repository
```bash
git clone https://github.com/sahid-raza-7890/project.git
cd project
```

---

### Step 2: Configure & Start the Backend
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install the backend dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
4. Edit the `.env` file and supply your credentials:
   ```env
   SUPABASE_URL=your_supabase_url
   SUPABASE_SERVICE_KEY=your_supabase_secret_service_role_key
   GEMINI_API_KEY=your_gemini_api_key
   PORT=8080
   FRONTEND_URL=http://localhost:5173
   
   # Optional Provider API Keys
   GROQ_API_KEY=your_groq_api_key
   OPENROUTER_API_KEY=your_openrouter_api_key
   ```
5. Run the backend development server:
   ```bash
   npm run dev
   ```

---

### Step 3: Configure & Start the Frontend
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install the frontend dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file:
   ```bash
   cp .env.example .env
   ```
4. Edit the `.env` file and add the public keys:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_public_key
   VITE_API_URL=http://localhost:8080
   VITE_ENABLE_SOCKET=true
   VITE_ENABLE_TEST_MODE=false
   ```
5. Start the frontend server:
   ```bash
   npm run dev
   ```
6. The app will launch locally on **`http://localhost:5173/`**.

---

### Step 4: Configure Local AI Fallback (Ollama)
1. Install Ollama and pull the target coder model:
   ```bash
   ollama pull qwen2.5-coder:1.5b
   ```
2. Ensure Ollama is running in the background. The server orchestrator will automatically route tasks to Ollama if production APIs experience latency or quota limits.

---

## 🐛 Current Status & Known Issues
This project is currently in active development. 
* **Current focus:** Debugging backend routing logic and stabilizing the worker loop for OCR extraction.
* **Next steps:** Preparing the application for full local deployment.

## 🤝 Contributors
* **Sahid Raza (sahid-raza-7890)** - Backend initialization, AI API integration, local LLM setup, distributed background worker loop, DB-backed concurrency lock, and proctoring/cheat-detection systems.
* **Vishnu (Vishnu2898karna)** - Frontend dashboard development, authentication and signup OTP flow redirection fixes, API connection/CORS configuration, and Vercel deployments.
"# VPREPARE" 
"# VPREPARE" 
