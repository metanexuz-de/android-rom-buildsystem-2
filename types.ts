
export interface RepoConfig {
  url: string;
  branch: string;
}

export interface BuildConfig {
  firmwareName: string;
  vendor: RepoConfig;
  device: RepoConfig;
  kernel: RepoConfig;
  android: RepoConfig;
}

export type BuildStatus = 'idle' | 'initializing' | 'building' | 'linking' | 'completed' | 'failed';

export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'info' | 'warn' | 'error' | 'success' | 'cmd';
  message: string;
}

export interface TerminalLine {
  id: string;
  type: 'input' | 'output' | 'error';
  content: string;
}
