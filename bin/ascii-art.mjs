#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  CURSOR_HOME,
  RESET,
  SYNC_END,
  SYNC_START,
  fgRgb,
} from '../shared/ansi.mjs';
import { createTerminalSession } from '../shared/terminal.mjs';

const PROJECTS = [
  {
    id: 'ocean',
    aliases: [],
    name: 'CLI Ocean',
    description: 'Procedural 3D underwater terminal engine with marine fauna & 4 biomes',
    entry: fileURLToPath(new URL('../projects/ocean/bin/cli-ocean.mjs', import.meta.url)),
  },
  {
    id: 'fire',
    aliases: [],
    name: 'CLI Fire',
    description: 'Classic Doom cellular fire algorithm with live heat & wind controls',
    entry: fileURLToPath(new URL('../projects/fire/bin/fire.mjs', import.meta.url)),
  },
  {
    id: 'rubiks-cube',
    aliases: ['cube'],
    name: "CLI Rubik's Cube",
    description: "Interactive 3D z-buffered Rubik's Cube with animated layer turns",
    entry: fileURLToPath(new URL('../projects/rubiks-cube/bin/cube.js', import.meta.url)),
  },
  {
    id: 'nitrosh',
    aliases: ['nitro', 'race'],
    name: 'NitroSH',
    description: 'Zero-dependency Top Gear-inspired pseudo-3D terminal arcade racer',
    entry: fileURLToPath(new URL('../projects/nitrosh/bin/nitrosh.mjs', import.meta.url)),
  },
];

function findProject(name) {
  const key = name.toLowerCase();
  return PROJECTS.find((p) => p.id === key || p.aliases.includes(key)) || null;
}

function printList() {
  console.log('Available projects:');
  for (const p of PROJECTS) {
    const aliasText = p.aliases.length > 0 ? ` (alias: ${p.aliases.join(', ')})` : '';
    console.log(`  ${p.id.padEnd(13)}${aliasText} ${p.description}`);
  }
}

function printHelp() {
  console.log(`ascii-art — Terminal ASCII & TrueColor art collection

Usage:
  ascii-art                       Open interactive project picker (TTY)
  ascii-art <project> [args...]   Launch a project directly
  ascii-art --list, -l            List available projects
  ascii-art --help, -h            Show this help message
`);
  printList();
}

function launchProject(project, args = []) {
  const res = spawnSync(process.execPath, [project.entry, ...args], {
    stdio: 'inherit',
  });
  process.exit(res.status ?? 0);
}

function runPicker() {
  let selected = 0;

  const render = () => {
    const accent = fgRgb(110, 215, 245);
    const dim = fgRgb(130, 140, 155);
    const white = fgRgb(240, 244, 248);
    const lines = [
      '',
      `  ${accent}ASCII ART${RESET} ${dim}— choose a terminal animation${RESET}`,
      '',
    ];

    PROJECTS.forEach((p, idx) => {
      const isSel = idx === selected;
      const pointer = isSel ? `${accent}❯${RESET}` : ' ';
      const title = isSel ? `${white}${p.name}${RESET}` : `${dim}${p.name}${RESET}`;
      const num = `${dim}${idx + 1}.${RESET}`;
      lines.push(`  ${pointer} ${num} ${title}  ${dim}${p.description}${RESET}`);
    });

    lines.push('');
    lines.push(`  ${dim}[↑/↓ or j/k] Select   [Enter or 1-${PROJECTS.length}] Launch   [q/Esc] Quit${RESET}`);
    return `${SYNC_START}${CURSOR_HOME}\x1b[2J${lines.join('\r\n')}\r\n${RESET}${SYNC_END}`;
  };

  let chosen = null;
  let session;
  session = createTerminalSession({
    onKey: (key) => {
      if (key.name === 'ctrl+c' || key.name === 'escape' || key.name === 'q' || key.name === 'Q') {
        session.stop(0);
        return;
      }
      if (key.name === 'up' || key.ch === 'k' || key.ch === 'K') {
        selected = (selected - 1 + PROJECTS.length) % PROJECTS.length;
        session.write(render());
        return;
      }
      if (key.name === 'down' || key.ch === 'j' || key.ch === 'J') {
        selected = (selected + 1) % PROJECTS.length;
        session.write(render());
        return;
      }
      if (key.name === 'enter') {
        chosen = PROJECTS[selected];
        session.cleanup();
        launchProject(chosen);
        return;
      }
      const num = Number(key.ch);
      if (Number.isInteger(num) && num >= 1 && num <= PROJECTS.length) {
        chosen = PROJECTS[num - 1];
        session.cleanup();
        launchProject(chosen);
      }
    },
    onResize: () => {
      session.write(render());
    },
  });

  session.start();
  session.write(render());
}

const args = process.argv.slice(2);

if (args.length === 0) {
  if (process.stdin.isTTY && process.stdout.isTTY) {
    runPicker();
  } else {
    printHelp();
  }
} else if (args[0] === '--help' || args[0] === '-h') {
  printHelp();
} else if (args[0] === '--list' || args[0] === '-l') {
  printList();
} else {
  const project = findProject(args[0]);
  if (!project) {
    console.error(`Unknown project: "${args[0]}"\n`);
    printList();
    process.exit(1);
  }
  launchProject(project, args.slice(1));
}
