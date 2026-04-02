import React from 'react';
import { AuthView } from '../features/auth/AuthView';

export default function Login({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="min-h-[100dvh] w-full bg-[rgb(var(--bg-main))] text-[#F5F5F7] font-sans relative overflow-x-hidden selection:bg-brand/30 flex flex-col items-center">
      
      {/* GLOBAL LOGIN STYLES */}
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,700;0,800;1,800&family=Inter:wght@400;500;600;700&display=swap');
          body { font-family: 'Inter', sans-serif; }
          .font-jakarta { font-family: 'Plus Jakarta Sans', sans-serif; }
          
          .bg-grid-pattern {
            background-size: 30px 30px;
            background-image: 
              linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
            mask-image: radial-gradient(circle at center, black 60%, transparent 100%);
          }

          @keyframes slide-up-fade { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
          .animate-slide-up { animation: slide-up-fade 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

          @keyframes sweep { 0% { transform: translateX(-100%) skewX(-15deg); } 100% { transform: translateX(200%) skewX(-15deg); } }
          .animate-sweep::before { content: ''; position: absolute; top: 0; left: 0; width: 50%; height: 100%; background: linear-gradient(to right, transparent, rgba(255,255,255,0.4), transparent); animation: sweep 2.5s infinite; }

          @keyframes blob { 0% { transform: translate(0px, 0px) scale(1); } 33% { transform: translate(20px, -30px) scale(1.05); } 66% { transform: translate(-15px, 15px) scale(0.95); } 100% { transform: translate(0px, 0px) scale(1); } }
          .animate-blob { animation: blob 15s infinite alternate cubic-bezier(0.4, 0, 0.2, 1); }
          .animation-delay-2000 { animation-delay: 2s; }

          .glass-panel { background: rgba(255, 255, 255, 0.015); border: 1px solid rgba(255, 255, 255, 0.05); backdrop-filter: blur(24px); }
        `}
      </style>

      {/* BACKGROUND ELEMENTS */}
      <div className="fixed inset-0 bg-grid-pattern pointer-events-none z-0"></div>
      <div className="fixed top-[-5%] left-[5%] w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-brand/15 rounded-full blur-[100px] md:blur-[150px] animate-blob pointer-events-none z-0"></div>
      <div className="fixed bottom-[-5%] right-[5%] w-[250px] md:w-[400px] h-[250px] md:h-[400px] bg-blue-600/15 rounded-full blur-[100px] md:blur-[150px] animate-blob animation-delay-2000 pointer-events-none z-0"></div>

      {/* THE AUTH FEATURE COMPONENT */}
      <AuthView onLogin={onLogin} />
      
    </div>
  );
}