/**
 * Directed Acyclic Graph (DAG) utilities for reading blocks and dependencies.
 * Pure, deterministic, framework-free implementation using Kahn's algorithm.
 */

import type {
  BlockNeighbors,
  ChronologyDataset,
  Convergence,
  CycleDiagnostic,
  Dependency,
  LinearOrderResult,
  ReadingBlock,
} from './types';

function compareStrings(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function compareBlocksDeterministic(
  a: ReadingBlock,
  b: ReadingBlock,
  eraOrderById: ReadonlyMap<string, number>,
): number {
  const eraA = eraOrderById.get(a.eraId) ?? Number.MAX_SAFE_INTEGER;
  const eraB = eraOrderById.get(b.eraId) ?? Number.MAX_SAFE_INTEGER;
  if (eraA !== eraB) {
    return eraA - eraB;
  }
  if (a.orderIndex !== b.orderIndex) {
    return a.orderIndex - b.orderIndex;
  }
  return compareStrings(a.id, b.id);
}

/**
 * Detects directed cycles across reading blocks using Kahn's residual pruning
 * followed by deterministic DFS cycle extraction (including self-loops).
 */
export function detectCycles(
  blocks: readonly ReadingBlock[],
  dependencies: readonly Dependency[],
): CycleDiagnostic[] {
  const blockIds = new Set(blocks.map((block) => block.id));
  const adjacency = new Map<string, Dependency[]>();
  const inDegree = new Map<string, number>();

  for (const block of blocks) {
    adjacency.set(block.id, []);
    inDegree.set(block.id, 0);
  }

  const cycles: CycleDiagnostic[] = [];
  const recordedSignatures = new Set<string>();

  for (const dep of dependencies) {
    if (!blockIds.has(dep.fromBlockId) || !blockIds.has(dep.toBlockId)) {
      continue;
    }

    if (dep.fromBlockId === dep.toBlockId) {
      const signature = `${dep.fromBlockId}->${dep.fromBlockId}`;
      if (!recordedSignatures.has(signature)) {
        recordedSignatures.add(signature);
        cycles.push({
          blockIds: [dep.fromBlockId, dep.fromBlockId],
          dependencyIds: [dep.id],
        });
      }
      // Still track in-degree so Kahn's algorithm marks self-looped node as unresolved
    }

    adjacency.get(dep.fromBlockId)?.push(dep);
    inDegree.set(dep.toBlockId, (inDegree.get(dep.toBlockId) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, degree] of inDegree.entries()) {
    if (degree === 0) {
      queue.push(id);
    }
  }
  queue.sort(compareStrings);

  const visited = new Set<string>();
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    visited.add(current);

    const edges = adjacency.get(current) ?? [];
    for (const edge of edges) {
      const next = edge.toBlockId;
      const nextDegree = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nextDegree);
      if (nextDegree === 0) {
        queue.push(next);
      }
    }
  }

  const residualNodes = blocks
    .map((block) => block.id)
    .filter((id) => !visited.has(id))
    .sort(compareStrings);

  if (residualNodes.length === 0) {
    return cycles;
  }

  const residualSet = new Set(residualNodes);
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map<string, number>();
  for (const node of residualNodes) {
    color.set(node, WHITE);
  }

  const stackNodes: string[] = [];
  const stackEdges: Dependency[] = [];

  const canonicalizeCycle = (nodes: string[]): string => {
    const ring = nodes.slice(0, -1);
    if (ring.length === 0) return '';
    let best = ring.join('->');
    for (let i = 1; i < ring.length; i += 1) {
      const rotated = [...ring.slice(i), ...ring.slice(0, i)].join('->');
      if (rotated < best) {
        best = rotated;
      }
    }
    return best;
  };

  const dfs = (node: string): void => {
    color.set(node, GRAY);
    stackNodes.push(node);

    const edges = [...(adjacency.get(node) ?? [])]
      .filter((edge) => residualSet.has(edge.toBlockId))
      .sort((a, b) => compareStrings(a.toBlockId, b.toBlockId) || compareStrings(a.id, b.id));

    for (const edge of edges) {
      const target = edge.toBlockId;
      if (target === node) {
        // Self-loop already recorded above.
        continue;
      }

      const state = color.get(target) ?? WHITE;
      if (state === GRAY) {
        const startIdx = stackNodes.indexOf(target);
        if (startIdx >= 0) {
          const cycleNodes = [...stackNodes.slice(startIdx), target];
          const cycleDeps = [...stackEdges.slice(startIdx), edge].map((e) => e.id);
          const signature = canonicalizeCycle(cycleNodes);
          if (!recordedSignatures.has(signature)) {
            recordedSignatures.add(signature);
            cycles.push({
              blockIds: cycleNodes,
              dependencyIds: cycleDeps,
            });
          }
        }
      } else if (state === WHITE) {
        stackEdges.push(edge);
        dfs(target);
        stackEdges.pop();
      }
    }

    stackNodes.pop();
    color.set(node, BLACK);
  };

  for (const node of residualNodes) {
    if ((color.get(node) ?? WHITE) === WHITE) {
      dfs(node);
    }
  }

  return cycles;
}

/**
 * Computes a deterministic recommended linear reading order across all blocks
 * using Kahn's topological sort with tie-breaker (era.order, block.orderIndex, block.id).
 */
export function computeRecommendedLinearOrder(dataset: ChronologyDataset): LinearOrderResult {
  const eraOrderById = new Map<string, number>();
  for (const era of dataset.eras) {
    eraOrderById.set(era.id, era.order);
  }

  const blockById = new Map<string, ReadingBlock>();
  const adjacency = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const block of dataset.blocks) {
    blockById.set(block.id, block);
    adjacency.set(block.id, []);
    inDegree.set(block.id, 0);
  }

  const danglingDependencies: Dependency[] = [];

  for (const dep of dataset.dependencies) {
    if (!blockById.has(dep.fromBlockId) || !blockById.has(dep.toBlockId)) {
      danglingDependencies.push(dep);
      continue;
    }

    adjacency.get(dep.fromBlockId)?.push(dep.toBlockId);
    inDegree.set(dep.toBlockId, (inDegree.get(dep.toBlockId) ?? 0) + 1);
  }

  const ready: ReadingBlock[] = [];
  for (const block of dataset.blocks) {
    if ((inDegree.get(block.id) ?? 0) === 0) {
      ready.push(block);
    }
  }

  const sortReady = (): void => {
    ready.sort((a, b) => compareBlocksDeterministic(a, b, eraOrderById));
  };
  sortReady();

  const orderedBlocks: ReadingBlock[] = [];
  const placedIds = new Set<string>();

  while (ready.length > 0) {
    const current = ready.shift();
    if (!current) break;

    orderedBlocks.push(current);
    placedIds.add(current.id);

    const neighbors = adjacency.get(current.id) ?? [];
    let added = false;
    for (const neighborId of neighbors) {
      const nextDegree = (inDegree.get(neighborId) ?? 0) - 1;
      inDegree.set(neighborId, nextDegree);
      if (nextDegree === 0) {
        const neighborBlock = blockById.get(neighborId);
        if (neighborBlock) {
          ready.push(neighborBlock);
          added = true;
        }
      }
    }

    if (added) {
      sortReady();
    }
  }

  const unresolvedBlocks = dataset.blocks
    .filter((block) => !placedIds.has(block.id))
    .sort((a, b) => compareBlocksDeterministic(a, b, eraOrderById));

  const hasCycles = unresolvedBlocks.length > 0;
  const cycles = hasCycles ? detectCycles(dataset.blocks, dataset.dependencies) : [];

  return {
    orderedBlocks,
    orderedBlockIds: orderedBlocks.map((block) => block.id),
    hasCycles,
    unresolvedBlockIds: unresolvedBlocks.map((block) => block.id),
    cycles,
    danglingDependencies,
  };
}

/**
 * Returns direct prerequisite and dependent edges and deduplicated block IDs for a given block.
 */
export function getBlockNeighbors(
  blockId: string,
  dependencies: readonly Dependency[],
): BlockNeighbors {
  const prerequisites: Dependency[] = [];
  const dependents: Dependency[] = [];
  const prerequisiteBlockIds: string[] = [];
  const dependentBlockIds: string[] = [];
  const seenPrereqs = new Set<string>();
  const seenDependents = new Set<string>();

  for (const dep of dependencies) {
    if (dep.toBlockId === blockId) {
      prerequisites.push(dep);
      if (!seenPrereqs.has(dep.fromBlockId)) {
        seenPrereqs.add(dep.fromBlockId);
        prerequisiteBlockIds.push(dep.fromBlockId);
      }
    }
    if (dep.fromBlockId === blockId) {
      dependents.push(dep);
      if (!seenDependents.has(dep.toBlockId)) {
        seenDependents.add(dep.toBlockId);
        dependentBlockIds.push(dep.toBlockId);
      }
    }
  }

  return {
    prerequisites,
    dependents,
    prerequisiteBlockIds,
    dependentBlockIds,
  };
}

/**
 * Returns convergences occurring inside the specified era sorted deterministically.
 */
export function getEraConvergences(eraId: string, dataset: ChronologyDataset): Convergence[] {
  return dataset.convergences
    .filter((convergence) => convergence.eraId === eraId)
    .sort((a, b) => {
      if (a.orderIndex !== b.orderIndex) {
        return a.orderIndex - b.orderIndex;
      }
      return compareStrings(a.id, b.id);
    });
}
