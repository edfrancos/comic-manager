#!/usr/bin/env node
/**
 * Automated zero-spoiler and internal-research isolation scanner.
 * Scans public strings in data/chronology.json, user-visible files in src/, index.html, and public/.
 * Exits non-zero on critical plot-reveal phrases or leaked research/ path references.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const SKIP_JSON_KEYS = new Set([
  'id',
  'seriesId',
  'eraId',
  'laneId',
  'primaryEraId',
  'fromBlockId',
  'toBlockId',
  'issueId',
  'blockId',
  'activeEraId',
  'issueIds',
  'blockIds',
  'seriesIds',
  'laneIds',
  'secondaryLaneIds',
  'participatingLaneIds',
  'convergenceIds',
  'fineOrderGroupIds',
  'readIssueIds',
  'skippedBlockIds',
  'idAliases',
  'schemaVersion',
  'datasetVersion',
  'lastUpdated',
  'code',
  'colorToken',
  'shape',
  'format',
  'classification',
  'editorialClassification',
  'priority',
  'role',
  'type',
  'publisher',
  'creators',
  'primaryCreators',
]);

// Curated plot-reveal patterns designed to avoid false positives on harmless Marvel comic titles
// such as "Secret War", "Secret Wars", "Secret Invasion", "Dark Reign", "Siege", "Sentry vs. The Void".
const SPOILER_RULES = [
  {
    id: 'death-reveal',
    regex:
      /\b(?:dies|died|kills|killed|murdered|murders|assassinated|assassination|executed|executes|slain|character death|fatally|is dead|was dead|are dead|were dead|gets dead|got dead|death of (?!a salesman)\w+|sacrifices (?:him|her|them)self)\b/i,
  },
  {
    id: 'betrayal-infiltration',
    regex:
      /\b(?:betrays|betrayed|betrayal|traitor|double agent|sleeper agent|turns? evil|revealed (?:to be|as)|is actually|was actually|in disguise|impostor|imposter|secretly a|replaced by|body[\s-]swap|skrull queen|veranke|actually a skrull|spider[\s-]woman is a skrull)\b/i,
  },
  {
    id: 'resurrection-mindwipe',
    regex:
      /\b(?:resurrect(?:ed|ion|s)?|brought back to life|comes back from the dead|revived|mind[\s-]wiped?|wipes? (?:their|his|her) mind|erases? (?:their|his|her) memor)/i,
  },
  {
    id: 'endgame-twist',
    regex:
      /\b(?:secret villain|true mastermind|real villain|behind it all|cap dies|steve dies|tony kills|norman shoots|destroys? the multiverse|multiverse dies|collapses? the multiverse|multiverse collapses|multiverse is destroyed|beyonders?|ivory kings|rabum alal|god emperor doom|doom becomes god|battleworld god|molecule man|final incursion destroys|destroys? earth|earth is destroyed|rips? ares|torn in half|janet dies|wasp dies|hawkeye dies|vision dies|no more mutants|decimation wipes|house of m wipe)\b/i,
  },
];

const RESEARCH_LEAK_REGEX =
  /(?:research\/(?:sources|catalog|evidence)|guide-a-bendis-raw|guide-b-hickman-raw|user-preferences-and-audits-raw|editorial-decisions|bibliographic-catalog|anomalies-and-additions|traceability-map)/i;

const FORBIDDEN_PUBLIC_FILENAMES = [
  'guide-a-bendis-raw',
  'guide-b-hickman-raw',
  'user-preferences-and-audits-raw',
  'editorial-decisions',
  'bibliographic-catalog',
  'anomalies-and-additions',
  'traceability-map',
];

function parseArgs(argv) {
  const args = {
    dataset: 'data/chronology.json',
    srcDir: 'src',
    publicDir: 'public',
    indexHtml: 'index.html',
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--dataset' && argv[i + 1]) {
      args.dataset = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--src' && argv[i + 1]) {
      args.srcDir = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--public' && argv[i + 1]) {
      args.publicDir = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--index' && argv[i + 1]) {
      args.indexHtml = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function excerptAround(text, matchIndex, matchLength) {
  const start = Math.max(0, matchIndex - 14);
  const end = Math.min(text.length, matchIndex + matchLength + 14);
  const slice = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return slice.length > 48 ? `${slice.slice(0, 45)}...` : slice;
}

function checkText(text, location, findings, checkResearchLeak = true) {
  if (checkResearchLeak) {
    const leak = RESEARCH_LEAK_REGEX.exec(text);
    if (leak) {
      findings.push({
        location,
        rule: 'research-path-leak',
        snippet: excerptAround(text, leak.index, leak[0].length),
      });
    }
  }

  for (const rule of SPOILER_RULES) {
    const match = rule.regex.exec(text);
    if (match) {
      findings.push({
        location,
        rule: rule.id,
        snippet: excerptAround(text, match.index, match[0].length),
      });
    }
  }
}

function scanJsonValue(value, path, keyName, fileLabel, findings) {
  if (typeof value === 'string') {
    // Always verify zero research path leaks even on skipped string keys
    const leak = RESEARCH_LEAK_REGEX.exec(value);
    if (leak) {
      findings.push({
        location: `${fileLabel}:${path}`,
        rule: 'research-path-leak',
        snippet: excerptAround(value, leak.index, leak[0].length),
      });
    }
    if (!SKIP_JSON_KEYS.has(keyName)) {
      checkText(value, `${fileLabel}:${path}`, findings, false);
    }
    return;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      scanJsonValue(value[i], `${path}[${i}]`, keyName, fileLabel, findings);
    }
    return;
  }

  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'idAliases') {
        // Still ensure no research/ path leaked inside alias map values
        const raw = JSON.stringify(v);
        const leak = RESEARCH_LEAK_REGEX.exec(raw);
        if (leak) {
          findings.push({
            location: `${fileLabel}:${path}.idAliases`,
            rule: 'research-path-leak',
            snippet: excerptAround(raw, leak.index, leak[0].length),
          });
        }
        continue;
      }
      const nextPath = path ? `${path}.${k}` : k;
      scanJsonValue(v, nextPath, k, fileLabel, findings);
    }
  }
}

function walkFiles(dirPath, extensions) {
  const results = [];
  if (!existsSync(dirPath)) return results;

  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, extensions));
    } else if (!extensions || extensions.has(extname(entry.name).toLowerCase())) {
      results.push(fullPath);
    }
  }
  return results;
}

function scanSourceFile(absPath, rootDir, findings) {
  const relPath = relative(rootDir, absPath).replace(/\\/g, '/');
  const ext = extname(absPath).toLowerCase();
  const lines = readFileSync(absPath, 'utf8').split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNum = i + 1;

    // Always inspect every line for leaked research/ references
    const leak = RESEARCH_LEAK_REGEX.exec(line);
    if (leak) {
      findings.push({
        location: `${relPath}:${lineNum}`,
        rule: 'research-path-leak',
        snippet: excerptAround(line, leak.index, leak[0].length),
      });
    }

    // For CSS files, only scan `content:` values for copy spoilers
    if (ext === '.css') {
      if (/\bcontent\s*:/.test(line)) {
        checkText(line, `${relPath}:${lineNum}`, findings, false);
      }
      continue;
    }

    // Skip import lines so module paths don't cause noise
    if (/^\s*import\s+/.test(line)) {
      continue;
    }

    checkText(line, `${relPath}:${lineNum}`, findings, false);
  }
}

function scanPublicDir(absPublicDir, rootDir, findings) {
  if (!existsSync(absPublicDir)) return;
  const textExts = new Set(['.html', '.txt', '.json', '.svg', '.xml', '.md', '.webmanifest']);
  const allFiles = walkFiles(absPublicDir, null);

  for (const absPath of allFiles) {
    const relPath = relative(rootDir, absPath).replace(/\\/g, '/');
    const lowerName = relPath.toLowerCase();
    for (const forbidden of FORBIDDEN_PUBLIC_FILENAMES) {
      if (lowerName.includes(forbidden)) {
        findings.push({
          location: relPath,
          rule: 'forbidden-public-artifact',
          snippet: forbidden,
        });
      }
    }
    if (textExts.has(extname(absPath).toLowerCase())) {
      scanSourceFile(absPath, rootDir, findings);
    }
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const findings = [];
  let scannedFiles = 0;

  // 1. Scan data/chronology.json (and any other JSON in data/ for research/ leaks)
  const datasetPath = resolve(rootDir, args.dataset);
  if (existsSync(datasetPath)) {
    scannedFiles += 1;
    try {
      const dataset = JSON.parse(readFileSync(datasetPath, 'utf8'));
      scanJsonValue(dataset, '', '', args.dataset, findings);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[scan-spoilers] ERROR ${args.dataset}: Invalid JSON (${message})`);
      process.exit(1);
    }
  }

  const dataDir = resolve(rootDir, 'data');
  if (existsSync(dataDir)) {
    for (const absPath of walkFiles(dataDir, new Set(['.json']))) {
      if (absPath === datasetPath) continue;
      scannedFiles += 1;
      const relPath = relative(rootDir, absPath).replace(/\\/g, '/');
      const raw = readFileSync(absPath, 'utf8');
      const leak = RESEARCH_LEAK_REGEX.exec(raw);
      if (leak) {
        findings.push({
          location: relPath,
          rule: 'research-path-leak',
          snippet: excerptAround(raw, leak.index, leak[0].length),
        });
      }
    }
  }

  // 2. Scan src/ files
  const srcFiles = walkFiles(
    resolve(rootDir, args.srcDir),
    new Set(['.ts', '.tsx', '.js', '.jsx', '.css', '.json', '.html']),
  );
  for (const absPath of srcFiles) {
    scannedFiles += 1;
    scanSourceFile(absPath, rootDir, findings);
  }

  // 3. Scan index.html
  const indexPath = resolve(rootDir, args.indexHtml);
  if (existsSync(indexPath)) {
    scannedFiles += 1;
    scanSourceFile(indexPath, rootDir, findings);
  }

  // 4. Scan public/
  scanPublicDir(resolve(rootDir, args.publicDir), rootDir, findings);

  if (findings.length > 0) {
    for (const finding of findings) {
      console.error(
        `[scan-spoilers] VIOLATION [${finding.rule}] ${finding.location} ("${finding.snippet}")`,
      );
    }
    console.error(
      `[scan-spoilers] FAILED with ${findings.length} violation(s) across ${scannedFiles} scanned file(s).`,
    );
    process.exit(1);
  }

  console.log(
    `[scan-spoilers] OK: 0 spoiler or research-leak violations across ${scannedFiles} scanned file(s).`,
  );
}

main();
