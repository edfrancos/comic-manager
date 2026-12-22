#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const gates = [
  ['dataset-validation', process.execPath, ['hooks/dataset-validation.mjs']],
  ['chronology-validation', process.execPath, ['hooks/chronology-validation.mjs']],
  ['spoiler-review', process.execPath, ['hooks/spoiler-review.mjs']],
  ['progress-compatibility', process.execPath, ['hooks/progress-compatibility.mjs']],
  ['lint', 'npm', ['run', 'lint']],
  ['typecheck', 'npm', ['run', 'typecheck']],
  ['unit-tests', 'npm', ['run', 'test:unit']],
  ['build', 'npm', ['run', 'build']],
  ['e2e-responsive-a11y-print', 'npm', ['run', 'test:e2e']],
];

for (const [name, cmd, args] of gates) {
  console.error(`[hook:pre-release-audit] GATE: ${name}`);
  const res = spawnSync(cmd, args, { stdio: 'inherit', cwd: process.cwd() });
  if (res.status !== 0) {
    console.error(`[hook:pre-release-audit] FAILED at gate: ${name}`);
    process.exit(res.status ?? 1);
  }
}

// Check that research/ artifacts were never leaked into dist/ or public/
const forbiddenNames = ['guide-a-bendis-raw', 'guide-b-hickman-raw', 'editorial-decisions', 'bibliographic-catalog', 'anomalies-and-additions', 'traceability-map'];
for (const dir of ['public', 'dist']) {
  const full = resolve(process.cwd(), dir);
  if (!existsSync(full)) continue;
  const walk = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const p = resolve(d, entry.name);
      if (entry.isDirectory()) {
        walk(p);
      } else if (forbiddenNames.some((n) => entry.name.includes(n))) {
        console.error(`[hook:pre-release-audit] FAILED: Internal research artifact leaked into ${p}`);
        process.exit(1);
      }
    }
  };
  walk(full);
}

// Verify independent auditor sign-offs exist and are APPROVED
const signOffs = [
  ['docs/audits/editorial-audit-final.md', 'APPROVED'],
  ['docs/qa/qa-report.md', 'APPROVED'],
];

for (const [relPath, token] of signOffs) {
  const full = resolve(process.cwd(), relPath);
  if (!existsSync(full)) {
    console.error(`[hook:pre-release-audit] FAILED: Missing sign-off file ${relPath}`);
    process.exit(1);
  }
  const content = readFileSync(full, 'utf8');
  if (!new RegExp(`Status:\\*\\*\\s*${token}|Status:\\s*${token}`, 'i').test(content)) {
    console.error(`[hook:pre-release-audit] FAILED: ${relPath} does not contain Status: ${token}`);
    process.exit(1);
  }
}

console.log('PRE-RELEASE AUDIT: PASSED');
