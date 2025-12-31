
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { BuildConfig, BuildStatus, LogEntry } from './types';
import { generateBuildLogStream } from './services/geminiService';
import ConsoleLog from './components/ConsoleLog';
import DebugTerminal from './components/DebugTerminal';

// Estimated durations in seconds for each stage
const STAGE_DURATIONS: Record<Exclude<BuildStatus, 'idle' | 'completed' | 'failed'>, number> = {
  initializing: 5,
  building: 45,
  linking: 10,
};

const DEFAULT_CONFIG: BuildConfig = {
  firmwareName: 'SandersProject-OSS',
  vendor: { url: 'https://github.com/sanders-oss/vendor_motorola_sanders', branch: 'android-10' },
  device: { url: 'https://github.com/sanders-oss/device_motorola_sanders', branch: 'android-10' },
  kernel: { url: 'https://github.com/sanders-oss/kernel_motorola_msm8953', branch: 'sanders-10' },
  android: { url: 'https://github.com/LineageOS/android', branch: 'lineage-17.1' },
};

const STORAGE_KEY = 'sanders_forge_config';

const App: React.FC = () => {
  const [config, setConfig] = useState<BuildConfig>(DEFAULT_CONFIG);
  const [status, setStatus] = useState<BuildStatus>('idle');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [showSaveFeedback, setShowSaveFeedback] = useState(false);
  
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load config from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setConfig(parsed);
      } catch (e) {
        console.error("Failed to parse saved config", e);
      }
    }
  }, []);

  const saveConfigToStorage = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    setShowSaveFeedback(true);
    setTimeout(() => setShowSaveFeedback(false), 2000);
  };

  const resetConfig = () => {
    if (confirm("Revert all fields to default Sanders-OSS values?")) {
      setConfig(DEFAULT_CONFIG);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toLocaleTimeString(),
        type,
        message,
      }
    ]);
  }, []);

  // Timer effect to decrement remaining time
  useEffect(() => {
    if (['initializing', 'building', 'linking'].includes(status) && remainingSeconds > 0) {
      timerRef.current = setInterval(() => {
        setRemainingSeconds(prev => Math.max(0, prev - 1));
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, remainingSeconds]);

  const handleStartBuild = async () => {
    if (status !== 'idle' && status !== 'completed' && status !== 'failed') return;
    
    setLogs([]);
    setDownloadUrl(null);
    
    const totalTime = STAGE_DURATIONS.initializing + STAGE_DURATIONS.building + STAGE_DURATIONS.linking;
    setRemainingSeconds(totalTime);
    
    setStatus('initializing');
    addLog('>> Initialization request received for target: sanders-userdebug', 'cmd');
    addLog('Connecting to cloud build farm...', 'info');

    setTimeout(async () => {
      setStatus('building');
      addLog('Build environment ready. Starting toolchain initialization.', 'success');
      
      await generateBuildLogStream(config, (text) => {
        const lines = text.split('\n').filter(l => l.trim().length > 0);
        lines.forEach(line => {
          let type: LogEntry['type'] = 'info';
          if (line.toLowerCase().includes('warning')) type = 'warn';
          if (line.toLowerCase().includes('error')) type = 'error';
          if (line.toLowerCase().includes('success') || line.includes('DONE')) type = 'success';
          addLog(line, type);
        });
      });

      setStatus('linking');
      addLog('Packaging system.img and vendor.img...', 'info');
      addLog('Signing final OTA zip with private keys...', 'info');
      
      setTimeout(() => {
        setStatus('completed');
        setRemainingSeconds(0);
        addLog('BUILD SUCCESSFUL!', 'success');
        addLog(`Image generated: ${config.firmwareName}_sanders_v1.0.zip`, 'success');
        setDownloadUrl('#');
      }, STAGE_DURATIONS.linking * 1000);
    }, STAGE_DURATIONS.initializing * 1000);
  };

  const updateConfig = (section: keyof BuildConfig, field: string, value: string) => {
    setConfig(prev => {
      const updated = { ...prev };
      if (typeof updated[section] === 'object') {
        updated[section] = { ...(updated[section] as any), [field]: value };
      } else {
        (updated as any)[section] = value;
      }
      return updated;
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isLocked = ['initializing', 'building', 'linking'].includes(status);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 md:p-8 lg:p-12 selection:bg-emerald-500 selection:text-black">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tighter text-white">
              SANDERS <span className="text-emerald-500 neon-glow">ROM FORGE</span>
            </h1>
            <p className="text-zinc-500 mt-2 font-medium">Motorola G5S Plus (XT1805) • Android 10 Toolchain Simulator</p>
          </div>
          <div className="flex items-center gap-6">
            {remainingSeconds > 0 && (
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Est. Remaining</span>
                <span className="text-2xl font-mono font-bold text-white tabular-nums">{formatTime(remainingSeconds)}</span>
              </div>
            )}
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Server Status</span>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isLocked ? 'bg-amber-500 animate-pulse' : status === 'completed' ? 'bg-emerald-500' : 'bg-zinc-700'}`}></div>
                <span className="text-xs font-mono font-bold uppercase">{status}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls Panel */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-zinc-900/50 p-6 rounded-xl border border-zinc-800 space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-bold text-emerald-500 uppercase tracking-wider">Configuration</h2>
                <div className="flex gap-2 items-center">
                  <button 
                    onClick={resetConfig}
                    disabled={isLocked}
                    className="text-[10px] font-bold text-zinc-500 hover:text-red-400 uppercase tracking-widest transition-colors disabled:opacity-30"
                  >
                    Reset
                  </button>
                  <div className="w-px h-3 bg-zinc-800 mx-1"></div>
                  <button 
                    onClick={saveConfigToStorage}
                    disabled={isLocked}
                    className={`text-[10px] font-bold uppercase tracking-widest transition-all ${showSaveFeedback ? 'text-emerald-400' : 'text-emerald-600 hover:text-emerald-400'} disabled:opacity-30`}
                  >
                    {showSaveFeedback ? '✓ Saved' : 'Save Config'}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1.5 ml-1">ROM Identity</label>
                <input
                  type="text"
                  value={config.firmwareName}
                  onChange={(e) => updateConfig('firmwareName', '', e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm focus:ring-1 focus:ring-emerald-500 outline-none transition-all disabled:opacity-50"
                  placeholder="e.g. LineageOS-17.1"
                  disabled={isLocked}
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                {(['vendor', 'device', 'kernel', 'android'] as const).map((key) => (
                  <div key={key} className="space-y-2 border-t border-zinc-800 pt-4">
                    <label className="block text-xs font-bold text-zinc-300 uppercase tracking-widest">{key} Repository</label>
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={config[key].url}
                        onChange={(e) => updateConfig(key, 'url', e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs focus:border-emerald-500 outline-none disabled:opacity-50"
                        placeholder="Git Repository URL"
                        disabled={isLocked}
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-zinc-600 uppercase">Branch:</span>
                        <input
                          type="text"
                          value={config[key].branch}
                          onChange={(e) => updateConfig(key, 'branch', e.target.value)}
                          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs focus:border-emerald-500 outline-none disabled:opacity-50"
                          placeholder="branch name"
                          disabled={isLocked}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4">
                {status !== 'idle' && status !== 'completed' && status !== 'failed' && (
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full mb-4 overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-1000 ease-linear shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                      style={{ 
                        width: `${100 - (remainingSeconds / (STAGE_DURATIONS.initializing + STAGE_DURATIONS.building + STAGE_DURATIONS.linking) * 100)}%` 
                      }}
                    />
                  </div>
                )}
                
                <button
                  onClick={handleStartBuild}
                  disabled={isLocked}
                  className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest transition-all shadow-xl
                    ${isLocked
                      ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                      : 'bg-emerald-600 hover:bg-emerald-500 text-black active:scale-[0.98] shadow-emerald-900/20'}`}
                >
                  {isLocked ? 'FORGE IN PROGRESS...' : 'Initiate Forge Process'}
                </button>
              </div>

              {downloadUrl && (
                <div className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg animate-bounce">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-emerald-500 font-bold text-sm">Target Built Successfully!</p>
                      <p className="text-[10px] text-emerald-400/70">{config.firmwareName}_sanders_v1.0.zip</p>
                    </div>
                    <a 
                      href={downloadUrl} 
                      className="bg-emerald-500 hover:bg-emerald-400 text-black px-4 py-2 rounded-lg text-xs font-bold"
                    >
                      Download
                    </a>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Monitoring Panel */}
          <div className="lg:col-span-7 space-y-4">
             <ConsoleLog logs={logs} />
             <DebugTerminal />
          </div>
        </div>

        <footer className="text-center py-12 text-zinc-600 border-t border-zinc-900">
           <p className="text-xs font-mono uppercase tracking-[0.2em]">End of Transmission // Sanders Forge v2.4.0</p>
           <p className="text-[10px] mt-2 opacity-50 italic">Powered by Gemini-3 Flash Intelligence</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
