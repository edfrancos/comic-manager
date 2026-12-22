#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const script = resolve(process.cwd(), 'scripts/check-progress-compat.mjs');
if (!existsSync(script)) {
  console.error('[hook:progress-compatibility] scripts/check-progress-compat.mjs not implemented yet.');
  process.exit(1);
}

const result = spawnSync(process.execPath, [script, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: process.cwd(),
});
process.exit(result.status ?? 1);
