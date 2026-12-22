#!/usr/bin/env node
/**
 * Native Antigravity lifecycle hook bridge.
 * Strictly emits valid camelCase protojson on stdout; diagnostics go to stderr only.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HOOKS_DIR, '..');

function emit(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

let rawInput = '';
try {
  rawInput = readFileSync(0, 'utf8');
} catch {
  rawInput = '{}';
}

let payload = {};
try {
  payload = rawInput.trim() ? JSON.parse(rawInput) : {};
} catch {
  payload = {};
}

const eventName = payload.hookEventName || '';
const toolName = payload.toolCall?.name || '';
const args = payload.toolCall?.args || {};

if (eventName === 'PreToolUse' && toolName === 'run_command') {
  const cmd = String(args.CommandLine || '');
  // Guard git commit invocations inside the repo
  if (/\bgit\s+(?:-C\s+\S+\s+)?commit\b/.test(cmd) && !/--no-verify/.test(cmd)) {
    const preCommit = resolve(REPO_ROOT, 'hooks/pre-commit-validation.mjs');
    if (existsSync(preCommit)) {
      const res = spawnSync(process.execPath, [preCommit], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      });
      if (res.stderr) process.stderr.write(res.stderr);
      if (res.status !== 0) {
        emit({
          decision: 'deny',
          reason: 'Pre-commit validation hook failed. Fix reported issues before committing.',
        });
        process.exit(0);
      }
    }
  }
  emit({ decision: 'allow' });
  process.exit(0);
}

if (eventName === 'PostToolUse' && (toolName === 'write_to_file' || toolName === 'replace_file_content')) {
  const target = String(args.TargetFile || '');
  const isDataOrSchema =
    target.includes('/data/chronology.json') ||
    target.includes('/data/id-registry.json') ||
    target.includes('/schemas/');
  if (isDataOrSchema && existsSync(resolve(REPO_ROOT, 'data/chronology.json')) && existsSync(resolve(REPO_ROOT, 'scripts/validate-dataset.mjs'))) {
    const res = spawnSync(process.execPath, [resolve(REPO_ROOT, 'hooks/dataset-validation.mjs')], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    if (res.stderr) process.stderr.write(res.stderr);
    if (res.status !== 0) {
      process.stderr.write('[agy-hook-bridge] Warning: dataset-validation reported errors after file edit.\n');
    }
  }
  emit({});
  process.exit(0);
}

if (eventName === 'PreToolUse') {
  emit({ decision: 'allow' });
} else {
  emit({});
}
