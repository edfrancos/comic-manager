#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

function stagedFiles() {
  const res = spawnSync('git', ['diff', '--cached', '--name-only'], {
    encoding: 'utf8',
    cwd: process.cwd(),
  });
  if (res.status !== 0) {
    console.error('[hook:pre-commit-validation] Failed to read staged files.');
    process.exit(1);
  }
  return res.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function runHook(hookFile) {
  console.error(`[hook:pre-commit-validation] Executing ${hookFile}`);
  const res = spawnSync(process.execPath, [resolve(process.cwd(), hookFile)], {
    stdio: 'inherit',
    cwd: process.cwd(),
  });
  if (res.status !== 0) {
    console.error(`[hook:pre-commit-validation] BLOCKED by ${hookFile}`);
    process.exit(res.status ?? 1);
  }
}

const files = stagedFiles();
if (files.length === 0) {
  process.exit(0);
}

const hasDataset = files.some(
  (f) => f.startsWith('data/') || f.startsWith('schemas/chronology') || f.startsWith('schemas/catalog'),
);
const hasProgressOrSchema = files.some(
  (f) =>
    f === 'data/id-registry.json' ||
    f === 'data/chronology.json' ||
    f.startsWith('schemas/progress') ||
    f.startsWith('src/domain/storage'),
);
const hasPublicCopy = files.some(
  (f) => f.startsWith('data/') || f.startsWith('src/') || f === 'index.html' || f.startsWith('public/'),
);
const hasCode = files.some(
  (f) =>
    f.startsWith('src/') ||
    f.startsWith('tests/') ||
    f === 'vite.config.ts' ||
    f === 'tsconfig.json' ||
    f === 'eslint.config.js',
);

const datasetExists = existsSync(resolve(process.cwd(), 'data/chronology.json'));
const validatorsExist = existsSync(resolve(process.cwd(), 'scripts/validate-dataset.mjs'));

if (hasDataset && datasetExists && validatorsExist) {
  runHook('hooks/dataset-validation.mjs');
  runHook('hooks/chronology-validation.mjs');
}

if (hasProgressOrSchema && datasetExists && validatorsExist) {
  runHook('hooks/progress-compatibility.mjs');
}

if (hasPublicCopy && validatorsExist && existsSync(resolve(process.cwd(), 'scripts/scan-spoilers.mjs'))) {
  runHook('hooks/spoiler-review.mjs');
}

if (hasCode && existsSync(resolve(process.cwd(), 'node_modules'))) {
  // Run fast lint + typecheck on pre-commit; full suite runs in code-quality-check & pre-release
  for (const [cmd, args] of [
    ['npm', ['run', 'lint']],
    ['npm', ['run', 'typecheck']],
  ]) {
    console.error(`[hook:pre-commit-validation] Running ${cmd} ${args.join(' ')}`);
    const res = spawnSync(cmd, args, { stdio: 'inherit', cwd: process.cwd() });
    if (res.status !== 0) {
      console.error(`[hook:pre-commit-validation] BLOCKED by ${cmd} ${args.join(' ')}`);
      process.exit(res.status ?? 1);
    }
  }
}

console.error('[hook:pre-commit-validation] PASSED');
