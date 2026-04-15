import React, { useState } from 'react';

const LANGUAGES = [
  { id: 'python', label: 'Python', version: '3.10.0', starter: 'print("Hello from VprepаRe")' },
  { id: 'javascript', label: 'JavaScript', version: '18.15.0', starter: 'console.log("Hello from VprepаRe");' },
  {
    id: 'java',
    label: 'Java',
    version: '15.0.2',
    starter: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello from VprepаRe");\n  }\n}',
  },
] as const;

export const CodeSandbox: React.FC = () => {
  const [languageId, setLanguageId] = useState<(typeof LANGUAGES)[number]['id']>('python');
  const [code, setCode] = useState<string>(LANGUAGES[0].starter);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const language = LANGUAGES.find((item) => item.id === languageId) ?? LANGUAGES[0];

  const handleChangeLanguage = (nextId: (typeof LANGUAGES)[number]['id']) => {
    const next = LANGUAGES.find((item) => item.id === nextId) ?? LANGUAGES[0];
    setLanguageId(next.id);
    setCode(next.starter);
    setStdout('');
    setStderr('');
  };

  const handleRun = async () => {
    setIsRunning(true);
    setStdout('');
    setStderr('');

    try {
      const response = await fetch('https://emkc.org/api/v2/piston/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: language.id,
          version: language.version,
          files: [{ name: language.id === 'java' ? 'Main.java' : `main.${language.id === 'python' ? 'py' : 'js'}`, content: code }],
        }),
      });

      if (!response.ok) throw new Error(`Execution failed: ${response.status}`);

      const data = await response.json();
      setStdout(data.run?.stdout || '');
      setStderr(data.run?.stderr || '');
    } catch (error) {
      setStderr(error instanceof Error ? error.message : 'Failed to run code.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="rounded-t-[28px] border border-white/10 bg-[#09090d] shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[rgb(var(--bg-card))] px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-black text-white">Live Code Sandbox</span>
          <select
            value={language.id}
            onChange={(event) => handleChangeLanguage(event.target.value as (typeof LANGUAGES)[number]['id'])}
            className="rounded-xl border border-white/10 bg-black px-3 py-2 text-xs font-black text-white outline-none"
          >
            {LANGUAGES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <button type="button" onClick={handleRun} disabled={isRunning} className="rounded-xl bg-[#22c55e] px-4 py-2 text-xs font-black text-black disabled:opacity-70">
          {isRunning ? 'Running...' : 'Run'}
        </button>
      </div>
      <div className="grid gap-0 md:grid-cols-2">
        <textarea
          value={code}
          onChange={(event) => setCode(event.target.value)}
          spellCheck={false}
          className="min-h-[220px] resize-none border-b border-white/10 bg-transparent p-4 font-mono text-sm text-gray-100 outline-none md:border-b-0 md:border-r"
        />
        <div className="min-h-[220px] space-y-3 p-4 font-mono text-sm">
          {stdout ? <pre className="whitespace-pre-wrap text-[#22c55e]">{stdout}</pre> : null}
          {stderr ? <pre className="whitespace-pre-wrap text-red-400">{stderr}</pre> : null}
          {!stdout && !stderr ? <p className="text-gray-500">Output appears here.</p> : null}
        </div>
      </div>
    </div>
  );
};
