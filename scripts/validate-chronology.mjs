#!/usr/bin/env node
/**
 * Validates DAG ordering, acyclicity (Kahn's algorithm + cycle path tracing),
 * cross-era edge direction for mandatory/convergence edges, convergence lane rules,
 * and strict sequential numbering + unique issues inside fineOrderGroups.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function parseArgs(argv) {
  const args = { dataset: 'data/chronology.json' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--dataset' && argv[i + 1]) {
      args.dataset = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function compareStrings(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function traceCycles(blocks, dependencies, residualSet) {
  const adjacency = new Map();
  for (const id of residualSet) {
    adjacency.set(id, []);
  }
  for (const dep of dependencies) {
    if (residualSet.has(dep.fromBlockId) && residualSet.has(dep.toBlockId)) {
      adjacency.get(dep.fromBlockId).push(dep);
    }
  }

  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map();
  for (const id of residualSet) color.set(id, WHITE);

  const stack = [];
  const cycles = [];
  const seenSignatures = new Set();

  const sortedNodes = [...residualSet].sort(compareStrings);

  function recordCycle(ring) {
    if (ring.length === 0) return;
    let best = ring.join('->');
    for (let i = 1; i < ring.length; i += 1) {
      const rotated = [...ring.slice(i), ...ring.slice(0, i)].join('->');
      if (rotated < best) best = rotated;
    }
    if (!seenSignatures.has(best)) {
      seenSignatures.add(best);
      cycles.push([...ring, ring[0]]);
    }
  }

  function dfs(node) {
    color.set(node, GRAY);
    stack.push(node);

    const edges = [...(adjacency.get(node) ?? [])].sort((a, b) =>
      compareStrings(a.toBlockId, b.toBlockId),
    );
    for (const edge of edges) {
      const target = edge.toBlockId;
      if (target === node) {
        recordCycle([node]);
        continue;
      }
      const state = color.get(target);
      if (state === GRAY) {
        const idx = stack.indexOf(target);
        if (idx >= 0) recordCycle(stack.slice(idx));
      } else if (state === WHITE) {
        dfs(target);
      }
    }

    stack.pop();
    color.set(node, BLACK);
  }

  for (const node of sortedNodes) {
    if (color.get(node) === WHITE) dfs(node);
  }
  return cycles;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const absPath = resolve(process.cwd(), args.dataset);
  const errors = [];
  const warnings = [];

  if (!existsSync(absPath)) {
    console.error(`[validate-chronology] ERROR ${args.dataset}: File not found`);
    process.exit(1);
  }

  let dataset;
  try {
    dataset = JSON.parse(readFileSync(absPath, 'utf8'));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[validate-chronology] ERROR ${args.dataset}: Invalid JSON (${message})`);
    process.exit(1);
  }

  const eraById = new Map(dataset.eras.map((era) => [era.id, era]));
  const laneIds = new Set(dataset.lanes.map((lane) => lane.id));
  const issueIds = new Set(dataset.issues.map((issue) => issue.id));
  const blockById = new Map(dataset.blocks.map((block) => [block.id, block]));

  const adjacency = new Map();
  const inDegree = new Map();
  for (const block of dataset.blocks) {
    adjacency.set(block.id, []);
    inDegree.set(block.id, 0);
  }

  for (const dep of dataset.dependencies) {
    const fromBlock = blockById.get(dep.fromBlockId);
    const toBlock = blockById.get(dep.toBlockId);

    if (!fromBlock) {
      errors.push(`${args.dataset}:dependencies.${dep.id}: Missing fromBlockId "${dep.fromBlockId}"`);
      continue;
    }
    if (!toBlock) {
      errors.push(`${args.dataset}:dependencies.${dep.id}: Missing toBlockId "${dep.toBlockId}"`);
      continue;
    }
    if (dep.fromBlockId === dep.toBlockId) {
      errors.push(`${args.dataset}:dependencies.${dep.id}: Self-loop on block "${dep.fromBlockId}"`);
    }

    adjacency.get(dep.fromBlockId).push(dep.toBlockId);
    inDegree.set(dep.toBlockId, (inDegree.get(dep.toBlockId) ?? 0) + 1);

    // Mandatory and convergence edges must never point backward across eras
    if (dep.type === 'mandatory' || dep.type === 'convergence') {
      const fromEra = eraById.get(fromBlock.eraId);
      const toEra = eraById.get(toBlock.eraId);
      if (fromEra && toEra && fromEra.order > toEra.order) {
        errors.push(
          `${args.dataset}:dependencies.${dep.id}: Backward ${dep.type} edge across eras (${fromBlock.eraId} [order ${fromEra.order}] -> ${toBlock.eraId} [order ${toEra.order}])`,
        );
      }
    }
  }

  // Kahn's topological sort with deterministic tie-breaker (era.order, block.orderIndex, block.id)
  const compareBlocks = (a, b) => {
    const eraA = eraById.get(a.eraId)?.order ?? Number.MAX_SAFE_INTEGER;
    const eraB = eraById.get(b.eraId)?.order ?? Number.MAX_SAFE_INTEGER;
    if (eraA !== eraB) return eraA - eraB;
    if (a.orderIndex !== b.orderIndex) return a.orderIndex - b.orderIndex;
    return compareStrings(a.id, b.id);
  };

  const ready = dataset.blocks.filter((block) => (inDegree.get(block.id) ?? 0) === 0);
  ready.sort(compareBlocks);

  const visited = new Set();
  const ordered = [];

  while (ready.length > 0) {
    const current = ready.shift();
    ordered.push(current.id);
    visited.add(current.id);

    let added = false;
    for (const nextId of adjacency.get(current.id) ?? []) {
      const deg = (inDegree.get(nextId) ?? 0) - 1;
      inDegree.set(nextId, deg);
      if (deg === 0) {
        const nextBlock = blockById.get(nextId);
        if (nextBlock) {
          ready.push(nextBlock);
          added = true;
        }
      }
    }
    if (added) ready.sort(compareBlocks);
  }

  if (ordered.length !== dataset.blocks.length) {
    const residualSet = new Set(
      dataset.blocks.map((block) => block.id).filter((id) => !visited.has(id)),
    );
    const cycles = traceCycles(dataset.blocks, dataset.dependencies, residualSet);
    if (cycles.length === 0) {
      errors.push(
        `${args.dataset}:dependencies: Cycle detected involving ${residualSet.size} unresolved block(s): ${[...residualSet].sort(compareStrings).join(', ')}`,
      );
    } else {
      for (const cycle of cycles) {
        errors.push(`${args.dataset}:dependencies: Cycle detected: ${cycle.join(' -> ')}`);
      }
    }
  }

  // Convergence checks
  for (const conv of dataset.convergences) {
    if (!eraById.has(conv.eraId)) {
      errors.push(`${args.dataset}:convergences.${conv.id}: Unknown eraId "${conv.eraId}"`);
    }
    const uniqueLanes = new Set(conv.participatingLaneIds);
    if (uniqueLanes.size < 2) {
      errors.push(
        `${args.dataset}:convergences.${conv.id}: Convergence must reference at least 2 distinct participatingLaneIds (found ${uniqueLanes.size})`,
      );
    }
    for (const laneId of uniqueLanes) {
      if (!laneIds.has(laneId)) {
        errors.push(
          `${args.dataset}:convergences.${conv.id}: Unknown laneId "${laneId}"`,
        );
      }
    }
    if (!Array.isArray(conv.blockIds) || conv.blockIds.length === 0) {
      errors.push(
        `${args.dataset}:convergences.${conv.id}: Convergence must reference at least 1 valid blockId`,
      );
    } else {
      const representedLanes = new Set();
      for (const blockId of conv.blockIds) {
        const block = blockById.get(blockId);
        if (!block) {
          errors.push(
            `${args.dataset}:convergences.${conv.id}: Unknown blockId "${blockId}"`,
          );
          continue;
        }
        representedLanes.add(block.laneId);
        for (const sec of block.secondaryLaneIds ?? []) representedLanes.add(sec);
      }
      for (const laneId of uniqueLanes) {
        if (!representedLanes.has(laneId)) {
          warnings.push(
            `${args.dataset}:convergences.${conv.id}: Participating lane "${laneId}" is not primary/secondary on any referenced block`,
          );
        }
      }
    }
  }

  // Fine order group checks: sequential stepNumber starting at 1 + unique issueIds
  for (const group of dataset.fineOrderGroups) {
    if (!eraById.has(group.eraId)) {
      errors.push(`${args.dataset}:fineOrderGroups.${group.id}: Unknown eraId "${group.eraId}"`);
    }
    const seenIssues = new Set();
    for (let idx = 0; idx < group.steps.length; idx += 1) {
      const step = group.steps[idx];
      const expectedStep = idx + 1;
      if (step.stepNumber !== expectedStep) {
        errors.push(
          `${args.dataset}:fineOrderGroups.${group.id}.steps[${idx}]: Expected sequential stepNumber ${expectedStep}, found ${step.stepNumber}`,
        );
      }
      if (!issueIds.has(step.issueId)) {
        errors.push(
          `${args.dataset}:fineOrderGroups.${group.id}.steps[${idx}]: Unknown issueId "${step.issueId}"`,
        );
      }
      if (seenIssues.has(step.issueId)) {
        errors.push(
          `${args.dataset}:fineOrderGroups.${group.id}.steps[${idx}]: Duplicate issueId "${step.issueId}" inside the same fineOrderGroup`,
        );
      } else {
        seenIssues.add(step.issueId);
      }
    }
  }

  for (const warning of warnings) {
    console.warn(`[validate-chronology] WARN  ${warning}`);
  }

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(`[validate-chronology] ERROR ${error}`);
    }
    console.error(`[validate-chronology] FAILED with ${errors.length} error(s).`);
    process.exit(1);
  }

  console.log(
    `[validate-chronology] OK: ${dataset.eras.length} eras, ${dataset.blocks.length} blocks, ${dataset.dependencies.length} dependencies, ${dataset.convergences.length} convergences, ${dataset.fineOrderGroups.length} fine-order groups, 0 cycles.`,
  );
}

main();
