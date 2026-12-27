#!/usr/bin/env node
/**
 * Validates data/chronology.json against schemas/chronology.schema.json (Draft 2020-12),
 * enforces unique IDs, zero dangling references, full issue-to-block coverage,
 * pinned single-identity cross-lane issues, and bounded Ultimate Universe scope (<= 26 issues).
 * Optionally validates research/catalog/bibliographic-catalog.json if present.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const REQUIRED_SINGLETON_ISSUE_IDS = [
  'mighty-avengers-2007-13',
  'mighty-avengers-2007-18',
  'secret-war-2004-1',
  'secret-war-2004-2',
  'secret-war-2004-3',
  'secret-war-2004-4',
  'secret-war-2004-5',
];

const MAX_ULTIMATE_ISSUES = 26;

function parseArgs(argv) {
  const args = {
    dataset: 'data/chronology.json',
    schema: 'schemas/chronology.schema.json',
    catalog: 'research/catalog/bibliographic-catalog.json',
    catalogSchema: 'schemas/catalog.schema.json',
    skipEditorialPins: false,
    checkCatalog: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--dataset' && argv[i + 1]) {
      args.dataset = argv[i + 1];
      i += 1;
    } else if (token === '--schema' && argv[i + 1]) {
      args.schema = argv[i + 1];
      i += 1;
    } else if (token === '--catalog' && argv[i + 1]) {
      args.catalog = argv[i + 1];
      args.checkCatalog = true;
      i += 1;
    } else if (token === '--catalog-schema' && argv[i + 1]) {
      args.catalogSchema = argv[i + 1];
      i += 1;
    } else if (token === '--skip-editorial-pins') {
      args.skipEditorialPins = true;
    } else if (token === '--check-catalog') {
      args.checkCatalog = true;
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

function formatAjvErrors(prefix, ajvErrors) {
  if (!ajvErrors) return [];
  return ajvErrors.slice(0, 40).map((err) => {
    const location = err.instancePath || '/';
    const extra = err.params?.additionalProperty
      ? ` (unexpected property "${err.params.additionalProperty}")`
      : '';
    return `${prefix}:${location}: ${err.message ?? 'schema violation'}${extra}`;
  });
}

function checkUniqueIds(collection, label, filePath, errors) {
  const counts = new Map();
  const idSet = new Set();
  for (const item of collection) {
    if (!item || typeof item.id !== 'string') continue;
    counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
    idSet.add(item.id);
  }
  for (const [id, count] of counts.entries()) {
    if (count > 1) {
      errors.push(`${filePath}:${label}: Duplicate ID "${id}" appears ${count} times`);
    }
  }
  return { idSet, counts };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const errors = [];
  const warnings = [];

  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);

  const schema = loadJson(args.schema, errors);
  const dataset = loadJson(args.dataset, errors);

  if (errors.length > 0 || !schema || !dataset) {
    for (const error of errors) console.error(`[validate-dataset] ERROR ${error}`);
    process.exit(1);
  }

  let validate;
  try {
    validate = ajv.compile(schema);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[validate-dataset] ERROR ${args.schema}: Schema compilation failed (${message})`);
    process.exit(1);
  }

  if (!validate(dataset)) {
    for (const msg of formatAjvErrors(args.dataset, validate.errors)) {
      errors.push(msg);
    }
    for (const error of errors) console.error(`[validate-dataset] ERROR ${error}`);
    console.error(`[validate-dataset] FAILED with ${errors.length} schema error(s).`);
    process.exit(1);
  }

  // Unique IDs across every top-level collection
  const { idSet: eraIds } = checkUniqueIds(dataset.eras, 'eras', args.dataset, errors);
  const { idSet: laneIds } = checkUniqueIds(dataset.lanes, 'lanes', args.dataset, errors);
  const { idSet: seriesIds } = checkUniqueIds(dataset.series, 'series', args.dataset, errors);
  const { idSet: issueIds, counts: issueIdCounts } = checkUniqueIds(
    dataset.issues,
    'issues',
    args.dataset,
    errors,
  );
  const { idSet: blockIds } = checkUniqueIds(dataset.blocks, 'blocks', args.dataset, errors);
  const { idSet: fineGroupIds } = checkUniqueIds(
    dataset.fineOrderGroups,
    'fineOrderGroups',
    args.dataset,
    errors,
  );
  checkUniqueIds(dataset.dependencies, 'dependencies', args.dataset, errors);
  const { idSet: convergenceIds } = checkUniqueIds(
    dataset.convergences,
    'convergences',
    args.dataset,
    errors,
  );

  // Dangling references: defaultUserProgress
  if (!eraIds.has(dataset.defaultUserProgress.activeEraId)) {
    errors.push(
      `${args.dataset}:defaultUserProgress.activeEraId: Dangling eraId "${dataset.defaultUserProgress.activeEraId}"`,
    );
  }
  for (const issueId of dataset.defaultUserProgress.readIssueIds) {
    if (!issueIds.has(issueId)) {
      errors.push(
        `${args.dataset}:defaultUserProgress.readIssueIds: Dangling issueId "${issueId}"`,
      );
    }
  }
  for (const blockId of dataset.defaultUserProgress.skippedBlockIds) {
    if (!blockIds.has(blockId)) {
      errors.push(
        `${args.dataset}:defaultUserProgress.skippedBlockIds: Dangling blockId "${blockId}"`,
      );
    }
  }

  // Validate optional acts and bidirectional consistency with eras
  const hasActs = Array.isArray(dataset.acts);
  const actById = new Map();
  const eraToActId = new Map();

  if (hasActs) {
    checkUniqueIds(dataset.acts, 'acts', args.dataset, errors);
    const actOrders = new Map();

    for (const act of dataset.acts) {
      actById.set(act.id, act);

      if (actOrders.has(act.order)) {
        errors.push(
          `${args.dataset}:acts.${act.id}.order: Duplicate act order value ${act.order} (shared with "${actOrders.get(act.order)}")`,
        );
      } else {
        actOrders.set(act.order, act.id);
      }

      for (const eraId of act.eraIds) {
        if (!eraIds.has(eraId)) {
          errors.push(
            `${args.dataset}:acts.${act.id}.eraIds: Dangling eraId "${eraId}"`,
          );
          continue;
        }
        const existingActId = eraToActId.get(eraId);
        if (existingActId && existingActId !== act.id) {
          errors.push(
            `${args.dataset}:acts.${act.id}.eraIds: Era "${eraId}" belongs to multiple acts ("${existingActId}" and "${act.id}")`,
          );
        } else {
          eraToActId.set(eraId, act.id);
        }
      }
    }
  }

  // Dangling references: eras
  const eraOrders = new Map();
  for (const era of dataset.eras) {
    if (era.actId !== undefined) {
      if (!hasActs) {
        errors.push(
          `${args.dataset}:eras.${era.id}.actId: Dangling actId "${era.actId}" (dataset.acts is not defined)`,
        );
      } else {
        const targetAct = actById.get(era.actId);
        if (!targetAct) {
          errors.push(
            `${args.dataset}:eras.${era.id}.actId: Dangling actId "${era.actId}"`,
          );
        } else if (!targetAct.eraIds.includes(era.id)) {
          errors.push(
            `${args.dataset}:eras.${era.id}.actId: Era "${era.id}" references act "${era.actId}", but acts.${era.actId}.eraIds does not include "${era.id}"`,
          );
        }
        const owningActId = eraToActId.get(era.id);
        if (owningActId && owningActId !== era.actId) {
          errors.push(
            `${args.dataset}:eras.${era.id}.actId: Mismatch between era.actId "${era.actId}" and owning act "${owningActId}"`,
          );
        }
      }
    }
    if (eraOrders.has(era.order)) {
      warnings.push(
        `${args.dataset}:eras.${era.id}: Duplicate era order value ${era.order} (shared with "${eraOrders.get(era.order)}")`,
      );
    } else {
      eraOrders.set(era.order, era.id);
    }
    for (const convId of era.convergenceIds) {
      if (!convergenceIds.has(convId)) {
        errors.push(`${args.dataset}:eras.${era.id}.convergenceIds: Dangling convergenceId "${convId}"`);
      }
    }
    for (const groupId of era.fineOrderGroupIds) {
      if (!fineGroupIds.has(groupId)) {
        errors.push(`${args.dataset}:eras.${era.id}.fineOrderGroupIds: Dangling fineOrderGroupId "${groupId}"`);
      }
    }
  }

  // Dangling references: issues
  for (const issue of dataset.issues) {
    if (!seriesIds.has(issue.seriesId)) {
      errors.push(`${args.dataset}:issues.${issue.id}.seriesId: Dangling seriesId "${issue.seriesId}"`);
    }
    if (!eraIds.has(issue.primaryEraId)) {
      errors.push(
        `${args.dataset}:issues.${issue.id}.primaryEraId: Dangling eraId "${issue.primaryEraId}"`,
      );
    }
    for (const laneId of issue.laneIds) {
      if (!laneIds.has(laneId)) {
        errors.push(`${args.dataset}:issues.${issue.id}.laneIds: Dangling laneId "${laneId}"`);
      }
    }
  }

  // Dangling references & coverage tracking: blocks
  const coveredIssueIds = new Set();
  const ultimateIssueIds = new Set();
  let flaggedUltimateBlockCount = 0;

  for (const block of dataset.blocks) {
    if (!eraIds.has(block.eraId)) {
      errors.push(`${args.dataset}:blocks.${block.id}.eraId: Dangling eraId "${block.eraId}"`);
    }
    if (!laneIds.has(block.laneId)) {
      errors.push(`${args.dataset}:blocks.${block.id}.laneId: Dangling laneId "${block.laneId}"`);
    }
    for (const secLaneId of block.secondaryLaneIds) {
      if (!laneIds.has(secLaneId)) {
        errors.push(
          `${args.dataset}:blocks.${block.id}.secondaryLaneIds: Dangling laneId "${secLaneId}"`,
        );
      }
    }
    for (const seriesId of block.seriesIds) {
      if (!seriesIds.has(seriesId)) {
        errors.push(
          `${args.dataset}:blocks.${block.id}.seriesIds: Dangling seriesId "${seriesId}"`,
        );
      }
    }

    const blockIssueSet = new Set(block.issueIds);
    for (const issueId of block.issueIds) {
      if (!issueIds.has(issueId)) {
        errors.push(
          `${args.dataset}:blocks.${block.id}.issueIds: Dangling issueId "${issueId}"`,
        );
      } else {
        coveredIssueIds.add(issueId);
      }
    }

    if (block.sharedLaneRefs) {
      for (const ref of block.sharedLaneRefs) {
        if (!issueIds.has(ref.issueId)) {
          errors.push(
            `${args.dataset}:blocks.${block.id}.sharedLaneRefs: Dangling issueId "${ref.issueId}"`,
          );
        } else if (!blockIssueSet.has(ref.issueId)) {
          warnings.push(
            `${args.dataset}:blocks.${block.id}.sharedLaneRefs: issueId "${ref.issueId}" is not listed in block.issueIds`,
          );
        }
        if (!laneIds.has(ref.laneId)) {
          errors.push(
            `${args.dataset}:blocks.${block.id}.sharedLaneRefs: Dangling laneId "${ref.laneId}"`,
          );
        }
      }
    }

    for (const groupId of block.fineOrderGroupIds) {
      if (!fineGroupIds.has(groupId)) {
        errors.push(
          `${args.dataset}:blocks.${block.id}.fineOrderGroupIds: Dangling fineOrderGroupId "${groupId}"`,
        );
      }
    }

    if (block.isUltimateCoreTrunk === true) {
      flaggedUltimateBlockCount += 1;
      for (const issueId of block.issueIds) ultimateIssueIds.add(issueId);
    } else if (/\bultimate\b/i.test(block.title)) {
      for (const issueId of block.issueIds) ultimateIssueIds.add(issueId);
    }
  }

  // Every canonical issue must belong to at least 1 block
  for (const issueId of issueIds) {
    if (!coveredIssueIds.has(issueId)) {
      errors.push(`${args.dataset}:issues.${issueId}: Issue is not referenced by any reading block`);
    }
  }

  // Dangling references: fineOrderGroups
  for (const group of dataset.fineOrderGroups) {
    if (!eraIds.has(group.eraId)) {
      errors.push(
        `${args.dataset}:fineOrderGroups.${group.id}.eraId: Dangling eraId "${group.eraId}"`,
      );
    }
    for (const laneId of group.participatingLaneIds) {
      if (!laneIds.has(laneId)) {
        errors.push(
          `${args.dataset}:fineOrderGroups.${group.id}.participatingLaneIds: Dangling laneId "${laneId}"`,
        );
      }
    }
    for (const step of group.steps) {
      if (!issueIds.has(step.issueId)) {
        errors.push(
          `${args.dataset}:fineOrderGroups.${group.id}.steps[${step.stepNumber}]: Dangling issueId "${step.issueId}"`,
        );
      }
    }
  }

  // Dangling references: dependencies
  for (const dep of dataset.dependencies) {
    if (!blockIds.has(dep.fromBlockId)) {
      errors.push(
        `${args.dataset}:dependencies.${dep.id}.fromBlockId: Dangling blockId "${dep.fromBlockId}"`,
      );
    }
    if (!blockIds.has(dep.toBlockId)) {
      errors.push(
        `${args.dataset}:dependencies.${dep.id}.toBlockId: Dangling blockId "${dep.toBlockId}"`,
      );
    }
  }

  // Dangling references: convergences
  for (const conv of dataset.convergences) {
    if (!eraIds.has(conv.eraId)) {
      errors.push(`${args.dataset}:convergences.${conv.id}.eraId: Dangling eraId "${conv.eraId}"`);
    }
    for (const laneId of conv.participatingLaneIds) {
      if (!laneIds.has(laneId)) {
        errors.push(
          `${args.dataset}:convergences.${conv.id}.participatingLaneIds: Dangling laneId "${laneId}"`,
        );
      }
    }
    for (const blockId of conv.blockIds) {
      if (!blockIds.has(blockId)) {
        errors.push(
          `${args.dataset}:convergences.${conv.id}.blockIds: Dangling blockId "${blockId}"`,
        );
      }
    }
  }

  // Pinned canonical single-identity checks & Ultimate Universe bound
  if (!args.skipEditorialPins) {
    for (const pinnedId of REQUIRED_SINGLETON_ISSUE_IDS) {
      const count = issueIdCounts.get(pinnedId) ?? 0;
      if (count !== 1) {
        errors.push(
          `${args.dataset}:issues.${pinnedId}: Expected exactly 1 canonical entry, found ${count}`,
        );
      }
    }

    if (flaggedUltimateBlockCount === 0 && ultimateIssueIds.size > 0) {
      warnings.push(
        `${args.dataset}:blocks: Ultimate block(s) detected by title without isUltimateCoreTrunk: true flag`,
      );
    }

    if (ultimateIssueIds.size > MAX_ULTIMATE_ISSUES) {
      errors.push(
        `${args.dataset}:blocks: Bounded Ultimate core trunk exceeded (${ultimateIssueIds.size} unique issues > max ${MAX_ULTIMATE_ISSUES})`,
      );
    }
  }

  // Optional internal catalog schema check if requested or present
  const catalogPath = resolve(process.cwd(), args.catalog);
  if (args.checkCatalog || existsSync(catalogPath)) {
    const catalogSchema = loadJson(args.catalogSchema, errors);
    const catalog = loadJson(args.catalog, errors);
    if (catalogSchema && catalog) {
      try {
        const validateCatalog = ajv.compile(catalogSchema);
        if (!validateCatalog(catalog)) {
          for (const msg of formatAjvErrors(args.catalog, validateCatalog.errors)) {
            errors.push(msg);
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`${args.catalogSchema}: Schema compilation failed (${message})`);
      }
    }
  }

  for (const warning of warnings) {
    console.warn(`[validate-dataset] WARN  ${warning}`);
  }

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(`[validate-dataset] ERROR ${error}`);
    }
    console.error(`[validate-dataset] FAILED with ${errors.length} error(s).`);
    process.exit(1);
  }

  const actsSummary = hasActs ? `${dataset.acts.length} acts, ` : '';
  console.log(
    `[validate-dataset] OK: ${actsSummary}${dataset.eras.length} eras, ${dataset.lanes.length} lanes, ${dataset.series.length} series, ${dataset.issues.length} unique issues, ${dataset.blocks.length} blocks, ${ultimateIssueIds.size}/${MAX_ULTIMATE_ISSUES} Ultimate core issues.`,
  );
}

main();
