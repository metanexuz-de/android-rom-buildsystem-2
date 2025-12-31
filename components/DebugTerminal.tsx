
import React, { useState, useRef, useEffect } from 'react';
import { TerminalLine } from '../types';
import { getTerminalResponse } from '../services/geminiService';

const DebugTerminal: React.FC = () => {
  const [history, setHistory] = useState<TerminalLine[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userCmd = input.trim();
    const newEntry: TerminalLine = { id: Date.now().toString(), type: 'input', content: userCmd };
    setHistory(prev => [...prev, newEntry]);
    setInput('');
    setIsLoading(true);

    const response = await getTerminalResponse(userCmd, history.map(h => h.content));
    
    setHistory(prev => [...prev, {
      id: (Date.now() + 1).toString(),
      type: 'output',
      content: response
    }]);
    setIsLoading(false);
  };

  return (
    <div 
      className="flex flex-col h-[300px] bg-black border border-zinc-800 rounded-lg overflow-hidden mt-6 cursor-text"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="bg-zinc-900 px-4 py-1 border-b border-zinc-800 flex items-center justify-between">
        <span className="text-[10px] font-mono font-bold text-zinc-500 tracking-wider">DEBUG@BUILD-ENV:~/sanders_build</span>
        <span className="text-[10px] font-mono text-zinc-600">SSH ACTIVE</span>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-2"
      >
        <div className="text-zinc-500">Welcome to Sanders Build Env v2.4 (GNU/Linux 5.15.0-generic x86_64)</div>
        {history.map((line) => (
          <div key={line.id}>
            {line.type === 'input' ? (
              <div className="flex gap-2">
                <span className="text-emerald-500 font-bold">$</span>
                <span className="text-white">{line.content}</span>
              </div>
            ) : (
              <div className="text-zinc-300 whitespace-pre-wrap pl-4 border-l border-zinc-800">
                {line.content}
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-2 items-center">
            <span className="text-emerald-500 font-bold">$</span>
            <div className="w-2 h-4 bg-emerald-500 animate-pulse"></div>
          </div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="px-4 py-2 border-t border-zinc-800 flex gap-2 items-center">
        <span className="text-emerald-500 font-bold font-mono">$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          className="bg-transparent border-none outline-none text-white font-mono flex-1 text-sm"
          placeholder="Enter shell command..."
        />
      </form>
    </div>
  );
};

export default DebugTerminal;
