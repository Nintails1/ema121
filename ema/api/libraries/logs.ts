/**
 * In-memory log capture utilities used by the API for the status page.
 *
 * This module records console output into a circular buffer and exposes
 * functions to retrieve and clear the captured logs.
 *
 * @packageDocumentation
 */

// Capture console output into an in-memory buffer (still prints to stdout).
(() => {
    // When we wrap console methods we still call the original console which
    // writes to stdout/stderr; to avoid duplicate entries we suppress
    // the stdout/stderr capture while the wrapped console method is running.
    let suppressStdCapture = false;
    const wrap = (level: string, orig: (...args: any[]) => void) => {
        return (...args: any[]) => {
            try {
                const msg = args.map(a => {
                    try { return typeof a === 'string' ? a : JSON.stringify(a); } catch (e) { return String(a); }
                }).join(' ');
                addLog(level, msg);
            } catch (e) {
                // ignore
            }
            try {
                suppressStdCapture = true;
                orig.apply(console, args);
            } catch (e) { /* ignore */ }
            finally { suppressStdCapture = false; }
        };
    };
    (console as any).log = wrap('info', console.log.bind(console));
    (console as any).info = wrap('info', console.info.bind(console));
    (console as any).warn = wrap('warn', console.warn.bind(console));
    (console as any).error = wrap('error', console.error.bind(console));

    // Also capture writes to stdout/stderr which some libraries use directly
    try {
        const origStdoutWrite = process.stdout.write.bind(process.stdout);
        process.stdout.write = ((chunk: any, ...args: any[]) => {
            if (suppressStdCapture) return origStdoutWrite(chunk, ...args);
            try { addLog('info', String(chunk).replace(/\r?\n$/, '')); } catch (e) {}
            return origStdoutWrite(chunk, ...args);
        }) as typeof process.stdout.write;
    } catch (e) {
        // ignore
    }
    try {
        const origStderrWrite = process.stderr.write.bind(process.stderr);
        process.stderr.write = ((chunk: any, ...args: any[]) => {
            if (suppressStdCapture) return origStderrWrite(chunk, ...args);
            try { addLog('error', String(chunk).replace(/\r?\n$/, '')); } catch (e) {}
            return origStderrWrite(chunk, ...args);
        }) as typeof process.stderr.write;
    } catch (e) {
        // ignore
    }

    // Capture unexpected errors
    process.on('uncaughtException', (err) => {
        try { addLog('error', 'uncaughtException: ' + (err && err.stack ? err.stack : String(err))); } catch (e) {}
        console.error('uncaughtException', err);
    });
    process.on('unhandledRejection', (reason) => {
        try { addLog('error', 'unhandledRejection: ' + (reason && (reason as any).stack ? (reason as any).stack : String(reason))); } catch (e) {}
        console.error('unhandledRejection', reason);
    });

})();

const MAX_LOGS = 2000;

export type LogEntry = { level: string; message: string; ts: string };

const buffer: LogEntry[] = [];

export function addLog(level: string, message: string) {
  try {
    buffer.push({ level, message, ts: new Date().toISOString() });
    if (buffer.length > MAX_LOGS) buffer.splice(0, buffer.length - MAX_LOGS);
  } catch (e) {
    // keep logging best-effort
  }
}

export function getLogs(limit = 500): LogEntry[] {
  if (limit <= 0) return [];
  return buffer.slice(-limit);
}

export function clearLogs() {
  buffer.length = 0;
}
