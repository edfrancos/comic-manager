#!/usr/bin/env node
/**
 * Validates defaultUserProgress against the exact 25-issue reader baseline,
 * validates the default progress envelope against schemas/progress.schema.json,
 * and checks persistent ID backward compatibility against data/id-registry.json
 * and dataset.idAliases.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const EXPECTED_BASELINE_IDS = [
  ...Array.from({ length: 6 }, (_, idx) => `shield-2010-${idx + 1}`),
  ...Array.from({ length: 19 }, (_, idx) => `mighty-avengers-2007-${idx + 1}`),
].sort();

const MAX_ALIAS_HOPS = 16;

function parseArgs(argv) {
  const args = {
    dataset: 'data/chronology.json',
    registry: 'data/id-registry.json',
    schema: 'schemas/progress.schema.json',
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--dataset' && argv[i + 1]) {
      args.dataset = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--registry' && argv[i + 1]) {
      args.registry = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--schema' && argv[i + 1]) {
      args.schema = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function loadJson(filePath, errors) {
  const absPath = resolve(process.cwd(), filePath);
  if (!existsSync(absPath)) {
    errors.push(`${filePath}: File not found`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(absPath, 'utf8'));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    errors.push(`${filePath}: Invalid JSON (${message})`);
    return null;
  }
}

function resolveAliasWithCycleCheck(id, idAliases) {
  let current = id;
  const visited = new Set();
  let hops = 0;
  while (hops < MAX_ALIAS_HOPS && !visited.has(current)) {
    visited.add(current);
    const next = Object.prototype.hasOwnProperty.call(idAliases, current)
      ? idAliases[current]
      : undefined;
    if (typeof next !== 'string' || next.length === 0) {
      return { resolved: current, cycle: false };
    }
    if (visited.has(next)) {
      return { resolved: next, cycle: true };
    }
    current = next;
    hops += 1;
  }
  return { resolved: current, cycle: hops >= MAX_ALIAS_HOPS };
}

function extractRegistryIds(registry) {
  const byCategory = {
    issues: [],
    blocks: [],
    eras: [],
    lanes: [],
    series: [],
    generic: [],
  };

  const addAll = (target, list) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (typeof item === 'string' && item.length > 0) target.push(item);
    }
  };

  if (Array.isArray(registry)) {
    addAll(byCategory.generic, registry);
    return byCategory;
  }
  if (!registry || typeof registry !== 'object') {
    return byCategory;
  }

  addAll(byCategory.issues, registry.issueIds);
  addAll(byCategory.blocks, registry.blockIds);
  addAll(byCategory.eras, registry.eraIds);
  addAll(byCategory.lanes, registry.laneIds);
  addAll(byCategory.series, registry.seriesIds);
  addAll(byCategory.generic, registry.ids);
  addAll(byCategory.generic, registry.publishedIds);

  if (registry.collections && typeof registry.collections === 'object') {
    addAll(byCategory.issues, registry.collections.issues);
    addAll(byCategory.blocks, registry.collections.blocks);
    addAll(byCategory.eras, registry.collections.eras);
    addAll(byCategory.lanes, registry.collections.lanes);
    addAll(byCategory.series, registry.collections.series);
  }

  if (registry.entries && typeof registry.entries === 'object' && !Array.isArray(registry.entries)) {
    for (const key of Object.keys(registry.entries)) {
      byCategory.generic.push(key);
    }
  }

  if (Array.isArray(registry.snapshots)) {
    for (const snap of registry.snapshots) {
      const nested = extractRegistryIds(snap);
      for (const k of Object.keys(byCategory)) {
        byCategory[k].push(...nested[k]);
      }
    }
  }

  return byCategory;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const errors = [];
  const warnings = [];

  const schema = loadJson(args.schema, errors);
  const dataset = loadJson(args.dataset, errors);

  if (errors.length > 0 || !schema || !dataset) {
    for (const error of errors) console.error(`[check-progress-compat] ERROR ${error}`);
    process.exit(1);
  }

  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);

  let validateProgress;
  try {
    validateProgress = ajv.compile(schema);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[check-progress-compat] ERROR ${args.schema}: Schema compilation failed (${message})`);
    process.exit(1);
  }

  const actIds = new Set(Array.isArray(dataset.acts) ? dataset.acts.map((a) => a.id) : []);
  const eraIds = new Set(dataset.eras.map((e) => e.id));
  const laneIds = new Set(dataset.lanes.map((l) => l.id));
  const seriesIds = new Set(dataset.series.map((s) => s.id));
  const issueIds = new Set(dataset.issues.map((i) => i.id));
  const blockIds = new Set(dataset.blocks.map((b) => b.id));
  const allCanonicalIds = new Set([
    ...actIds,
    ...eraIds,
    ...laneIds,
    ...seriesIds,
    ...issueIds,
    ...blockIds,
  ]);
  const idAliases = dataset.idAliases ?? {};

  // 1. Exact 25-issue baseline check on defaultUserProgress
  const defaultProgress = dataset.defaultUserProgress;
  if (!defaultProgress || !Array.isArray(defaultProgress.readIssueIds)) {
    errors.push(`${args.dataset}:defaultUserProgress: Missing readIssueIds array`);
  } else {
    const actualRaw = defaultProgress.readIssueIds;
    const actualSet = new Set(actualRaw);

    if (actualRaw.length !== actualSet.size) {
      errors.push(
        `${args.dataset}:defaultUserProgress.readIssueIds: Contains duplicate issue IDs (${actualRaw.length} entries, ${actualSet.size} unique)`,
      );
    }

    const expectedSet = new Set(EXPECTED_BASELINE_IDS);
    const missing = EXPECTED_BASELINE_IDS.filter((id) => !actualSet.has(id));
    const unexpected = [...actualSet].filter((id) => !expectedSet.has(id)).sort();

    if (actualSet.size !== 25) {
      errors.push(
        `${args.dataset}:defaultUserProgress.readIssueIds: Expected exactly 25 unique baseline issues, found ${actualSet.size}`,
      );
    }
    if (missing.length > 0) {
      errors.push(
        `${args.dataset}:defaultUserProgress.readIssueIds: Missing required baseline IDs: ${missing.join(', ')}`,
      );
    }
    if (unexpected.length > 0) {
      errors.push(
        `${args.dataset}:defaultUserProgress.readIssueIds: Unexpected extra baseline IDs (must not auto-mark earlier eras): ${unexpected.join(', ')}`,
      );
    }
    for (const id of actualSet) {
      if (!issueIds.has(id)) {
        errors.push(
          `${args.dataset}:defaultUserProgress.readIssueIds: Baseline ID "${id}" does not exist in dataset.issues[]`,
        );
      }
    }
  }

  if (!eraIds.has(defaultProgress?.activeEraId)) {
    errors.push(
      `${args.dataset}:defaultUserProgress.activeEraId: "${defaultProgress?.activeEraId}" does not exist in dataset.eras[]`,
    );
  }

  // 2. Validate progress envelope built from defaultUserProgress against schemas/progress.schema.json
  const envelope = {
    schemaVersion: dataset.schemaVersion,
    datasetVersion: dataset.datasetVersion,
    exportedAt: new Date().toISOString(),
    activeEraId: defaultProgress?.activeEraId,
    readIssueIds: defaultProgress?.readIssueIds,
    skippedBlockIds: defaultProgress?.skippedBlockIds,
    preservedUnknownIds: [],
  };
  if (!validateProgress(envelope)) {
    for (const err of validateProgress.errors ?? []) {
      errors.push(
        `${args.dataset}:defaultUserProgress (envelope ${err.instancePath || '/'}): ${err.message}`,
      );
    }
  }

  // 3. Validate idAliases integrity (no cycles, no broken targets)
  for (const [oldId] of Object.entries(idAliases)) {
    const { resolved, cycle } = resolveAliasWithCycleCheck(oldId, idAliases);
    if (cycle) {
      errors.push(`${args.dataset}:idAliases.${oldId}: Alias cycle detected involving "${resolved}"`);
    } else if (!allCanonicalIds.has(resolved)) {
      errors.push(
        `${args.dataset}:idAliases.${oldId}: Alias target "${resolved}" does not exist in current chronology dataset`,
      );
    }
  }

  // 4. Compare published IDs from data/id-registry.json against current dataset
  const absRegistry = resolve(process.cwd(), args.registry);
  if (!existsSync(absRegistry)) {
    warnings.push(
      `${args.registry}: Not found yet; skipped historical ID comparison against id-registry.json.`,
    );
  } else {
    const registry = loadJson(args.registry, errors);
    if (registry) {
      const extracted = extractRegistryIds(registry);
      const checkCategory = (ids, currentSet, label) => {
        for (const id of new Set(ids)) {
          if (currentSet.has(id)) continue;
          const { resolved, cycle } = resolveAliasWithCycleCheck(id, idAliases);
          if (cycle) {
            errors.push(`${args.registry}:${label}.${id}: Alias cycle prevents migration`);
          } else if (!currentSet.has(resolved)) {
            errors.push(
              `${args.registry}:${label}.${id}: Previously published ID removed without a valid idAliases mapping in ${args.dataset}`,
            );
          }
        }
      };

      checkCategory(extracted.issues, issueIds, 'issueIds');
      checkCategory(extracted.blocks, blockIds, 'blockIds');
      checkCategory(extracted.eras, eraIds, 'eraIds');
      checkCategory(extracted.lanes, laneIds, 'laneIds');
      checkCategory(extracted.series, seriesIds, 'seriesIds');
      checkCategory(extracted.generic, allCanonicalIds, 'ids');
    }
  }

  for (const warning of warnings) {
    console.warn(`[check-progress-compat] WARN  ${warning}`);
  }

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(`[check-progress-compat] ERROR ${error}`);
    }
    console.error(`[check-progress-compat] FAILED with ${errors.length} error(s).`);
    process.exit(1);
  }

  console.log(
    `[check-progress-compat] OK: exact 25-issue baseline verified, envelope valid against ${args.schema}, ${Object.keys(idAliases).length} alias(es) checked.`,
  );
}

main();
