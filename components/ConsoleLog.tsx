
import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface ConsoleLogProps {
  logs: LogEntry[];
}

const ConsoleLog: React.FC<ConsoleLogProps> = ({ logs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogColor = (type: string) => {
    switch (type) {
      case 'success': return 'text-emerald-400';
      case 'error': return 'text-red-500 font-bold';
      case 'warn': return 'text-yellow-400';
      case 'cmd': return 'text-cyan-400';
      default: return 'text-zinc-300';
    }
  };

  return (
    <div className="flex flex-col h-[400px] bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden shadow-2xl shadow-emerald-900/10">
      <div className="bg-zinc-900 px-4 py-2 border-b border-zinc-800 flex justify-between items-center">
        <span className="text-xs font-mono font-bold text-emerald-500 uppercase tracking-widest">Build Console Log</span>
        <div className="flex gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-zinc-700"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-zinc-700"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
        </div>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-1 selection:bg-emerald-500 selection:text-black"
      >
        {logs.length === 0 && (
          <div className="text-zinc-600 animate-pulse italic">Waiting for build initiation...</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex gap-4 group">
            <span className="text-zinc-600 shrink-0 select-none">[{log.timestamp}]</span>
            <span className={`${getLogColor(log.type)} whitespace-pre-wrap break-all`}>
              {log.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ConsoleLog;
