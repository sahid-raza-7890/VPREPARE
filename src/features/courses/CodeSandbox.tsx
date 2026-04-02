import React, { useState } from 'react';

const LANGUAGES = [
  { id: 'python', label: 'Python', version: '3.10.0', starter: 'print("Hello from VPREPARE!")' },
  { id: 'javascript', label: 'JavaScript', version: '18.15.0', starter: 'console.log("Hello from VPREPARE!");' },
  { id: 'java', label: 'Java', version: '15.0.2', starter: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello from VPREPARE!");\n  }\n}' },
];

interface CodeSandboxProps {
  onClose: () => void;
}

export const CodeSandbox: React.FC<CodeSandboxProps> = ({ onClose }) => {
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [code, setCode] = useState(LANGUAGES[0].starter);
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');

  const handleRun = async () => {
    setIsRunning(true);
    setOutput('');
    setError('');

    try {
      const res = await fetch('https://emkc.org/api/v2/piston/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: language.id,
          version: language.version,
          files: [{ name: language.id === 'java' ? 'Main.java' : `main.${language.id === 'python' ? 'py' : 'js'}`, content: code }],
        }),
      });

      if (!res.ok) throw new Error(`API Error: ${res.status}`);

      const data = await res.json();
      const runResult = data.run;

      if (runResult.stderr) {
        setError(runResult.stderr);
      }
      if (runResult.stdout) {
        setOutput(runResult.stdout);
      }
      if (!runResult.stdout && !runResult.stderr) {
        setOutput('(no output)');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to execute code. Check your connection.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleLanguageChange = (langId: string) => {
    const lang = LANGUAGES.find(l => l.id === langId)!;
    setLanguage(lang);
    setCode(lang.starter);
    setOutput('');
    setError('');
  };

  return (
    <div className="border border-white/10 rounded-2xl overflow-hidden bg-[#0A0A0A] shadow-2xl animate-[slide-up-fade_0.3s_ease-out]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[rgb(var(--bg-card))]">
        <div className="flex items-center gap-3">
          <span className="text-sm font-black text-white flex items-center gap-2">
            <span className="text-lg">⚡</span> Live Sandbox
          </span>
          <select
            value={language.id}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="bg-black border border-white/10 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg focus:outline-none focus:border-brand uppercase tracking-widest cursor-pointer"
          >
            {LANGUAGES.map(l => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRun}
            disabled={isRunning || !code.trim()}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
              isRunning
                ? 'bg-brand/20 text-brand cursor-wait'
                : 'bg-[#22c55e] text-black hover:bg-[#22c55e]/80 shadow-[0_0_15px_rgba(34,197,94,0.3)]'
            }`}
          >
            {isRunning ? (
              <><svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg> Running...</>
            ) : (
              <>▶ Run Code</>
            )}
          </button>
          <button onClick={onClose} className="text-gray-500 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      </div>

      {/* Editor + Output */}
      <div className="flex flex-col md:flex-row">
        {/* Code Editor */}
        <div className="flex-1 relative border-b md:border-b-0 md:border-r border-white/10">
          <div className="absolute top-2 left-3 text-[9px] font-black text-gray-600 uppercase tracking-widest pointer-events-none z-10">Editor</div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="w-full h-48 md:h-64 bg-transparent text-[#e0e0e0] text-sm font-mono p-4 pt-7 resize-none focus:outline-none leading-relaxed whitespace-pre overflow-auto"
            style={{ tabSize: 2 }}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                const start = e.currentTarget.selectionStart;
                const end = e.currentTarget.selectionEnd;
                setCode(code.substring(0, start) + '  ' + code.substring(end));
                setTimeout(() => {
                  e.currentTarget.selectionStart = e.currentTarget.selectionEnd = start + 2;
                }, 0);
              }
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                handleRun();
              }
            }}
          />
        </div>

        {/* Output Terminal */}
        <div className="flex-1 relative bg-black/50">
          <div className="absolute top-2 left-3 text-[9px] font-black text-gray-600 uppercase tracking-widest pointer-events-none z-10">Output</div>
          <div className="w-full h-48 md:h-64 p-4 pt-7 overflow-auto font-mono text-sm leading-relaxed">
            {isRunning && (
              <div className="flex items-center gap-2 text-brand">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                <span className="text-xs font-bold">Executing...</span>
              </div>
            )}
            {output && <pre className="text-[#22c55e] whitespace-pre-wrap">{output}</pre>}
            {error && <pre className="text-red-400 whitespace-pre-wrap">{error}</pre>}
            {!isRunning && !output && !error && (
              <p className="text-gray-600 text-xs font-bold">Output will appear here. Press Ctrl+Enter to run.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
