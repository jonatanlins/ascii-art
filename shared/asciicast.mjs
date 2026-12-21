import fs from 'node:fs';
import { stripSyncOutput } from './ansi.mjs';

const DEFAULT_ENV = { TERM: 'xterm-256color', COLORTERM: 'truecolor' };

/**
 * Streaming asciicast v2 JSONL writer that automatically strips Synchronized
 * Output sequences so recordings render cleanly in agg.
 */
export function createAsciicastWriter(filePath, { cols, rows, env = DEFAULT_ENV }) {
  const stream = fs.createWriteStream(filePath, { encoding: 'utf8' });
  const header = {
    version: 2,
    width: cols,
    height: rows,
    timestamp: Math.floor(Date.now() / 1000),
    env,
  };
  stream.write(JSON.stringify(header) + '\n');

  return {
    writeFrame(timeSec, ansi) {
      const clean = stripSyncOutput(ansi);
      stream.write(JSON.stringify([Number(timeSec.toFixed(4)), 'o', clean]) + '\n');
    },
    close() {
      return new Promise((resolve, reject) => {
        stream.once('error', reject);
        stream.end(resolve);
      });
    },
  };
}

/**
 * Synchronous asciicast v2 JSONL writer for small in-memory frame lists.
 */
export function writeAsciicast(filePath, { cols, rows, frames, env = DEFAULT_ENV }) {
  const header = {
    version: 2,
    width: cols,
    height: rows,
    timestamp: Math.floor(Date.now() / 1000),
    env,
  };
  const lines = [JSON.stringify(header)];
  for (const [timeSec, ansi] of frames) {
    lines.push(JSON.stringify([Number(Number(timeSec).toFixed(4)), 'o', stripSyncOutput(ansi)]));
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}
