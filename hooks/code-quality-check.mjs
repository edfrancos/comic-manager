#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const commands = [
  ['npm', ['run', 'lint']],
  ['npm', ['run', 'typecheck']],
  ['npm', ['run', 'test:unit']],
  ['npm', ['run', 'build']],
];

for (const [cmd, args] of commands) {
  console.error(`[hook:code-quality-check] Running ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, { stdio: 'inherit', cwd: process.cwd() });
  if (res.status !== 0) {
    console.error(`[hook:code-quality-check] FAILED: ${cmd} ${args.join(' ')}`);
    process.exit(res.status ?? 1);
  }
}

console.error('[hook:code-quality-check] PASSED');
