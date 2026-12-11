import { env } from '@/config/env';

type Level = 'debug' | 'info' | 'warn' | 'error';
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export interface Logger {
  debug(message: string, meta?: unknown): void;
  info(message: string, meta?: unknown): void;
  warn(message: string, meta?: unknown): void;
  error(message: string, meta?: unknown): void;
}

/**
 * Minimal structured logger. Output goes to stdout/stderr, which Playwright
 * captures per test and shows in the HTML report next to the failing step.
 */
export function createLogger(scope: string): Logger {
  const write = (level: Level, message: string, meta?: unknown): void => {
    if (ORDER[level] < ORDER[env.LOG_LEVEL]) return;
    const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${scope}] ${message}`;
    const suffix = meta === undefined ? '' : ` ${safeStringify(meta)}`;
    const sink = level === 'error' || level === 'warn' ? console.error : console.log;
    sink(line + suffix);
  };
  return {
    debug: (m, meta) => {
      write('debug', m, meta);
    },
    info: (m, meta) => {
      write('info', m, meta);
    },
    warn: (m, meta) => {
      write('warn', m, meta);
    },
    error: (m, meta) => {
      write('error', m, meta);
    },
  };
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value, (key, v: unknown) =>
      /token|password|authorization/i.test(key) ? '***' : v,
    );
  } catch {
    return String(value);
  }
}
