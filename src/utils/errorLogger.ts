/**
 * Error Logger utility for recording unexpected UI and runtime errors safely.
 */
export interface ErrorLogEntry {
  message: string;
  stack?: string;
  context?: string;
  timestamp: number;
}

export function logError(error: unknown, context?: string): void {
  const timestamp = Date.now();
  let message = 'Unknown error';
  let stack: string | undefined;

  if (error instanceof Error) {
    message = error.message;
    stack = error.stack;
  } else if (typeof error === 'string') {
    message = error;
  } else if (error && typeof error === 'object') {
    try {
      message = JSON.stringify(error);
    } catch {
      message = String(error);
    }
  }

  const entry: ErrorLogEntry = {
    message,
    stack,
    context,
    timestamp,
  };

  console.error(`[GOLDEN HOME ErrorLogger]${context ? ` [${context}]` : ''}:`, message, error);

  try {
    const existing = sessionStorage.getItem('goldenhome_error_logs');
    const logs: ErrorLogEntry[] = existing ? JSON.parse(existing) : [];
    logs.unshift(entry);
    if (logs.length > 50) logs.pop();
    sessionStorage.setItem('goldenhome_error_logs', JSON.stringify(logs));
  } catch (e) {
    // ignore storage exceptions
  }
}

export function getStoredErrorLogs(): ErrorLogEntry[] {
  try {
    const existing = sessionStorage.getItem('goldenhome_error_logs');
    return existing ? JSON.parse(existing) : [];
  } catch {
    return [];
  }
}
