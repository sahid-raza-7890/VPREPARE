import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface AITutorProps {
  courseView: string;
  selectedModule: any | null;
  highlightedText: string | null;
  clearHighlight: () => void;
}

// Initialize the Gemini API
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

export const AITutor: React.FC<AITutorProps> = ({ courseView, selectedModule, highlightedText, clearHighlight }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'ai' | 'user'; text: string }[]>([
    { role: 'ai', text: 'Hi! I am your VPREPARE AI Tutor. Highlight any text you do not understand, or ask me a question here!' }
  ]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatOpen]);

  // Listen for highlighted text coming from the parent component
  useEffect(() => {
    if (highlightedText) {
      setChatInput(`Can you explain what "${highlightedText}" means simply?`);
      setIsChatOpen(true);
      clearHighlight(); 
    }
  }, [highlightedText, clearHighlight]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setChatInput('');
    setIsLoading(true);

    if (!apiKey) {
      setChatMessages(prev => [...prev, { role: 'ai', text: "⚠️ Error: Gemini API Key is missing. Please add VITE_GEMINI_API_KEY to your .env file and restart your server." }]);
      setIsLoading(false);
      return;
    }

    try {
      // 1. Choose the model
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      // 2. Give the AI context about what the student is doing!
      const systemContext = courseView === 'reading' && selectedModule 
        ? `You are an expert tutor for an app called VPREPARE. The student is currently reading a module called "${selectedModule.title}" about ${selectedModule.subject}. Keep your answers concise, encouraging, and easy to understand for a student. Do not use complex markdown, just simple text.` 
        : `You are an expert tutor for an app called VPREPARE. The student is currently browsing the course catalog. Help them decide what to learn next. Keep your answers concise and encouraging.`;

      const prompt = `${systemContext}\n\nStudent says: ${userMessage}`;

      // 3. Call the API
      const result = await model.generateContent(prompt);
      const aiResponse = result.response.text();

      // 4. Update UI
      setChatMessages(prev => [...prev, { role: 'ai', text: aiResponse }]);
    } catch (error) {
      console.error("AI Error:", error);
      setChatMessages(prev => [...prev, { role: 'ai', text: "Sorry, my brain is having trouble connecting to the network right now. Check your API key or try again in a moment!" }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Only show the chatbot in the catalog or while reading
  if (courseView !== 'catalog' && courseView !== 'reading') return null;

  return (
    <>
      {/* Floating Button */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 md:bottom-10 md:right-10 w-14 h-14 bg-gradient-to-br from-brand to-[#6366F1] rounded-full flex items-center justify-center text-2xl shadow-[0_10px_30px_rgba(var(--brand-rgb),0.5)] hover:scale-110 transition-transform z-[100] group border border-white/20"
        >
          🤖
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-[#020202] animate-pulse"></span>
        </button>
      )}

      {/* Chat Panel */}
      {isChatOpen && (
        <div className="fixed bottom-6 right-6 md:bottom-10 md:right-10 w-[90vw] md:w-[400px] h-[500px] max-h-[80vh] bg-[#0A0A0A]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_30px_60px_rgba(0,0,0,0.8)] z-[100] flex flex-col overflow-hidden animate-[slide-up-fade_0.3s_ease-out]">
          
          {/* Header */}
          <div className="bg-[rgb(var(--bg-card))] border-b border-white/10 p-4 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                🤖 AI Tutor 
                <span className="bg-[#22c55e]/20 text-[#22c55e] text-[8px] px-2 py-0.5 rounded-full uppercase tracking-widest border border-[#22c55e]/30">Online</span>
              </h3>
              <p className="text-[10px] text-gray-500 mt-0.5 font-medium">
                {courseView === 'catalog' ? 'Helping you find the right course' : `Context: ${selectedModule?.title}`}
              </p>
            </div>
            <button onClick={() => setIsChatOpen(false)} className="text-gray-500 hover:text-white transition-colors bg-white/5 w-8 h-8 rounded-full flex items-center justify-center">✖</button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-hide">
            {chatMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed font-medium ${msg.role === 'user' ? 'bg-gradient-to-br from-brand to-[#6366F1] text-white rounded-br-sm shadow-lg' : 'bg-white/10 text-gray-200 rounded-bl-sm border border-white/5'}`}>
                  {/* 🟢 FIXED: dangerouslySetInnerHTML is correctly spelled now! */}
                  <div dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white/5 rounded-2xl rounded-bl-sm p-4 flex gap-1.5 border border-white/5">
                  <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <div className="p-4 bg-[rgb(var(--bg-card))] border-t border-white/10">
            <form onSubmit={handleSendMessage} className="relative flex items-center">
              <input 
                type="text" 
                value={chatInput} 
                onChange={e => setChatInput(e.target.value)} 
                disabled={isLoading}
                placeholder={isLoading ? "AI is thinking..." : courseView === 'reading' ? "Ask about this text..." : "What do you want to learn?"} 
                className="w-full bg-[#0A0A0A] border border-white/10 rounded-xl pl-4 pr-12 py-3.5 text-xs text-white focus:outline-none focus:border-brand transition-colors placeholder:text-gray-600 disabled:opacity-50" 
              />
              <button 
                type="submit" 
                disabled={!chatInput.trim() || isLoading}
                className="absolute right-2 w-9 h-9 bg-brand rounded-lg flex items-center justify-center text-white hover:bg-brand transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-4 h-4 translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m-7 7l7-7 7 7" /></svg>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};