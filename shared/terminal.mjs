import {
  ALT_SCREEN_ENTER,
  ALT_SCREEN_EXIT,
  CLEAR_SCREEN,
  CURSOR_HIDE,
  CURSOR_HOME,
  CURSOR_SHOW,
  RESET,
  SYNC_END,
} from './ansi.mjs';

const CSI_ARROWS = {
  A: 'up',
  B: 'down',
  C: 'right',
  D: 'left',
};

/**
 * Parses a raw UTF-8 stdin chunk into structured key events, handling CSI arrow
 * sequences, skipping unknown CSI sequences, and preserving multi-key bursts.
 */
export function parseInputChunk(chunk) {
  const keys = [];
  let i = 0;

  while (i < chunk.length) {
    const ch = chunk[i];

    if (ch === '\x1b') {
      if (chunk[i + 1] === '[') {
        let j = i + 2;
        while (j < chunk.length) {
          const code = chunk.charCodeAt(j);
          // Final byte of a CSI sequence is in 0x40..0x7E
          if (code >= 0x40 && code <= 0x7e) {
            const finalChar = chunk[j];
            const raw = chunk.slice(i, j + 1);
            if (j === i + 2 && CSI_ARROWS[finalChar]) {
              keys.push({ name: CSI_ARROWS[finalChar], ch: '', raw });
            }
            i = j + 1;
            break;
          }
          j++;
        }
        if (j >= chunk.length) {
          // Incomplete trailing CSI sequence; stop scanning safely.
          break;
        }
        continue;
      }

      keys.push({ name: 'escape', ch: '\x1b', raw: '\x1b' });
      i++;
      continue;
    }

    if (ch === '\x03') {
      keys.push({ name: 'ctrl+c', ch, raw: ch });
    } else if (ch === '\r' || ch === '\n') {
      keys.push({ name: 'enter', ch, raw: ch });
    } else if (ch === '\x7f' || ch === '\b') {
      keys.push({ name: 'backspace', ch, raw: ch });
    } else if (ch === ' ') {
      keys.push({ name: 'space', ch, raw: ch });
    } else {
      keys.push({ name: ch, ch, raw: ch });
    }
    i++;
  }

  return keys;
}

/**
 * Manages terminal alternate screen, cursor visibility, raw TTY input, resize
 * events, and idempotent crash-safe restoration.
 */
export function createTerminalSession({
  stdout = process.stdout,
  stdin = process.stdin,
  altScreen = true,
  hideCursor = true,
  clearOnStart = true,
  rawInput = true,
  escDebounceMs = 40,
  onKey = null,
  onResize = null,
  onCleanup = null,
  handleSignals = true,
} = {}) {
  let started = false;
  let cleanedUp = false;
  let escTimer = null;

  const getSize = (fallbackCols = 80, fallbackRows = 24) => ({
    cols: stdout.columns || fallbackCols,
    rows: stdout.rows || fallbackRows,
  });

  const write = (str) => stdout.write(str);

  const handleResize = () => {
    onResize?.(getSize());
  };

  const handleData = (chunk) => {
    if (cleanedUp) return;

    if (escTimer) {
      clearTimeout(escTimer);
      escTimer = null;
    }

    if (chunk === '\x1b' && escDebounceMs > 0) {
      escTimer = setTimeout(() => {
        escTimer = null;
        if (!cleanedUp) {
          onKey?.({ name: 'escape', ch: '\x1b', raw: '\x1b' });
        }
      }, escDebounceMs);
      return;
    }

    const keys = parseInputChunk(chunk);
    for (const key of keys) {
      if (cleanedUp) return;
      onKey?.(key);
    }
  };

  const handleExit = () => cleanup();
  const handleSignal = () => stop(0);
  const handleUncaught = (err) => {
    cleanup();
    console.error(err);
    process.exit(1);
  };

  function start() {
    if (started) return;
    started = true;
    cleanedUp = false;

    const init = [];
    if (altScreen) init.push(ALT_SCREEN_ENTER);
    if (hideCursor) init.push(CURSOR_HIDE);
    if (clearOnStart) init.push(CLEAR_SCREEN, CURSOR_HOME);
    if (init.length > 0) {
      stdout.write(init.join(''));
    }

    stdout.on('resize', handleResize);

    if (rawInput && stdin.isTTY) {
      stdin.setRawMode?.(true);
      stdin.resume?.();
      stdin.setEncoding?.('utf8');
      stdin.on('data', handleData);
    }

    if (handleSignals) {
      process.on('exit', handleExit);
      process.on('SIGINT', handleSignal);
      process.on('SIGTERM', handleSignal);
      process.on('uncaughtException', handleUncaught);
    }
  }

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;

    if (escTimer) {
      clearTimeout(escTimer);
      escTimer = null;
    }

    stdout.off?.('resize', handleResize);
    stdin.off?.('data', handleData);

    if (handleSignals) {
      process.off('exit', handleExit);
      process.off('SIGINT', handleSignal);
      process.off('SIGTERM', handleSignal);
      process.off('uncaughtException', handleUncaught);
    }

    onCleanup?.();

    if (rawInput && stdin.isTTY) {
      try {
        stdin.setRawMode?.(false);
        stdin.pause?.();
      } catch {
        // Ignore cleanup errors on closed stdin
      }
    }

    try {
      const restore = [SYNC_END, RESET];
      if (hideCursor) restore.push(CURSOR_SHOW);
      if (altScreen) restore.push(ALT_SCREEN_EXIT);
      stdout.write(restore.join(''));
    } catch {
      // Ignore write failures during shutdown
    }
  }

  function stop(exitCode) {
    cleanup();
    if (typeof exitCode === 'number') {
      process.exit(exitCode);
    }
  }

  return { getSize, write, start, cleanup, stop };
}
