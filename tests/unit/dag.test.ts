import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeRecommendedLinearOrder,
  detectCycles,
  getBlockNeighbors,
  getEraConvergences,
} from '../../src/domain/dag';
import type { ChronologyDataset, Dependency, ReadingBlock } from '../../src/domain/types';

const dataset = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/chronology.json'), 'utf8'),
) as ChronologyDataset;

function makeBlock(id: string, eraId = 'era-test', orderIndex = 0): ReadingBlock {
  return {
    id,
    eraId,
    laneId: 'lane-bendis',
    secondaryLaneIds: [],
    orderIndex,
    title: `Block ${id}`,
    displayRange: '#1',
    seriesIds: ['series-test'],
    issueIds: [`${id}-1`],
    editorialClassification: 'core',
    priority: 'essential',
    rationale: 'Synthetic test block.',
    isOptionalSkipAllowed: false,
    fineOrderGroupIds: [],
  };
}

function makeDep(
  id: string,
  fromBlockId: string,
  toBlockId: string,
  type: Dependency['type'] = 'mandatory',
): Dependency {
  return {
    id,
    fromBlockId,
    toBlockId,
    type,
    label: 'Synthetic dependency',
  };
}

describe('DAG utilities (dag.ts)', () => {
  describe('detectCycles', () => {
    it('returns zero cycles for the canonical chronology dataset', () => {
      expect(detectCycles(dataset.blocks, dataset.dependencies)).toEqual([]);
    });

    it('returns zero cycles for a synthetic acyclic diamond graph', () => {
      const blocks = [makeBlock('a', 'era-1', 0), makeBlock('b', 'era-1', 1), makeBlock('c', 'era-1', 2), makeBlock('d', 'era-1', 3)];
      const deps = [
        makeDep('d1', 'a', 'b'),
        makeDep('d2', 'a', 'c'),
        makeDep('d3', 'b', 'd'),
        makeDep('d4', 'c', 'd'),
      ];
      expect(detectCycles(blocks, deps)).toEqual([]);
    });

    it('detects a synthetic 2-node cycle', () => {
      const blocks = [makeBlock('a'), makeBlock('b')];
      const deps = [makeDep('d1', 'a', 'b'), makeDep('d2', 'b', 'a')];
      const cycles = detectCycles(blocks, deps);
      expect(cycles).toHaveLength(1);
      expect(cycles[0]?.blockIds).toEqual(['a', 'b', 'a']);
      expect(cycles[0]?.dependencyIds.sort()).toEqual(['d1', 'd2']);
    });

    it('detects a synthetic 3-node cycle', () => {
      const blocks = [makeBlock('a'), makeBlock('b'), makeBlock('c'), makeBlock('entry')];
      const deps = [
        makeDep('d0', 'entry', 'a'),
        makeDep('d1', 'a', 'b'),
        makeDep('d2', 'b', 'c'),
        makeDep('d3', 'c', 'a'),
      ];
      const cycles = detectCycles(blocks, deps);
      expect(cycles).toHaveLength(1);
      expect(cycles[0]?.blockIds).toEqual(['a', 'b', 'c', 'a']);
      expect(cycles[0]?.dependencyIds).toEqual(['d1', 'd2', 'd3']);
    });

    it('detects a synthetic self-loop cycle', () => {
      const blocks = [makeBlock('a'), makeBlock('b')];
      const deps = [makeDep('self', 'a', 'a'), makeDep('ok', 'a', 'b')];
      const cycles = detectCycles(blocks, deps);
      expect(cycles).toHaveLength(1);
      expect(cycles[0]).toEqual({
        blockIds: ['a', 'a'],
        dependencyIds: ['self'],
      });
    });
  });

  describe('computeRecommendedLinearOrder', () => {
    it('returns all 72 canonical blocks deterministically with zero unresolved nodes or dangling edges', () => {
      const first = computeRecommendedLinearOrder(dataset);
      const second = computeRecommendedLinearOrder(dataset);

      expect(first.hasCycles).toBe(false);
      expect(first.unresolvedBlockIds).toEqual([]);
      expect(first.cycles).toEqual([]);
      expect(first.danglingDependencies).toEqual([]);
      expect(first.orderedBlocks).toHaveLength(72);
      expect(new Set(first.orderedBlockIds).size).toBe(72);
      expect(first.orderedBlockIds).toEqual(second.orderedBlockIds);
    });

    it('satisfies every mandatory, recommended, series-continuation, and convergence edge', () => {
      const result = computeRecommendedLinearOrder(dataset);
      const indexByBlockId = new Map<string, number>();
      result.orderedBlockIds.forEach((id, idx) => indexByBlockId.set(id, idx));

      const coveredTypes = new Set<Dependency['type']>();
      for (const dep of dataset.dependencies) {
        coveredTypes.add(dep.type);
        const fromIdx = indexByBlockId.get(dep.fromBlockId);
        const toIdx = indexByBlockId.get(dep.toBlockId);
        expect(fromIdx, `Missing fromBlockId ${dep.fromBlockId}`).toBeDefined();
        expect(toIdx, `Missing toBlockId ${dep.toBlockId}`).toBeDefined();
        expect(
          fromIdx!,
          `Order violation for ${dep.id} (${dep.type}): ${dep.fromBlockId} -> ${dep.toBlockId}`,
        ).toBeLessThan(toIdx!);
      }

      expect([...coveredTypes].sort()).toEqual([
        'convergence',
        'mandatory',
        'recommended',
        'series-continuation',
      ]);
    });

    it('reports cycles and dangling edges without throwing on synthetic malformed graphs', () => {
      const synthetic: ChronologyDataset = {
        ...dataset,
        blocks: [makeBlock('x', 'era-00-origins', 0), makeBlock('y', 'era-00-origins', 1)],
        dependencies: [
          makeDep('c1', 'x', 'y'),
          makeDep('c2', 'y', 'x'),
          makeDep('dang', 'x', 'missing-block'),
        ],
      };

      const result = computeRecommendedLinearOrder(synthetic);
      expect(result.hasCycles).toBe(true);
      expect(result.unresolvedBlockIds).toEqual(['x', 'y']);
      expect(result.cycles).toHaveLength(1);
      expect(result.danglingDependencies.map((dep) => dep.id)).toEqual(['dang']);
    });
  });

  describe('getBlockNeighbors', () => {
    it('returns exact prerequisite and dependent sets for canonical blocks', () => {
      const targetId = 'block-new-avengers-1-10';
      const expectedPrereqs = dataset.dependencies.filter((dep) => dep.toBlockId === targetId);
      const expectedDependents = dataset.dependencies.filter((dep) => dep.fromBlockId === targetId);

      const neighbors = getBlockNeighbors(targetId, dataset.dependencies);
      expect(neighbors.prerequisites).toEqual(expectedPrereqs);
      expect(neighbors.dependents).toEqual(expectedDependents);
      expect(neighbors.prerequisiteBlockIds).toEqual([
        ...new Set(expectedPrereqs.map((dep) => dep.fromBlockId)),
      ]);
      expect(neighbors.dependentBlockIds).toEqual([
        ...new Set(expectedDependents.map((dep) => dep.toBlockId)),
      ]);
      expect(neighbors.prerequisiteBlockIds).toContain('block-secret-war-2004');
      expect(neighbors.prerequisiteBlockIds).toContain('block-avengers-disassembled');
    });

    it('deduplicates block IDs when parallel edges connect the same pair of blocks', () => {
      const deps = [
        makeDep('e1', 'a', 'b', 'mandatory'),
        makeDep('e2', 'a', 'b', 'series-continuation'),
        makeDep('e3', 'b', 'c', 'recommended'),
        makeDep('e4', 'b', 'c', 'convergence'),
      ];

      const neighbors = getBlockNeighbors('b', deps);
      expect(neighbors.prerequisites).toHaveLength(2);
      expect(neighbors.prerequisiteBlockIds).toEqual(['a']);
      expect(neighbors.dependents).toHaveLength(2);
      expect(neighbors.dependentBlockIds).toEqual(['c']);
    });
  });

  describe('getEraConvergences', () => {
    it('returns ordered convergences for all key convergence eras', () => {
      const expectedByEra: Record<string, string[]> = {
        'era-04-secret-invasion': ['conv-secret-invasion'],
        'era-05-dark-reign': ['conv-dark-reign'],
        'era-06-siege': ['conv-siege'],
        'era-10-marvel-now-hickman': ['conv-marvel-now-handoff'],
      };

      for (const [eraId, expectedIds] of Object.entries(expectedByEra)) {
        const convergences = getEraConvergences(eraId, dataset);
        expect(convergences.map((conv) => conv.id)).toEqual(expectedIds);
        for (const conv of convergences) {
          expect(conv.eraId).toBe(eraId);
        }
      }

      expect(getEraConvergences('era-00-origins', dataset)).toEqual([]);
    });

    it('sorts multiple convergences within an era deterministically by orderIndex then id', () => {
      const synthetic: ChronologyDataset = {
        ...dataset,
        convergences: [
          {
            id: 'conv-z',
            eraId: 'era-04-secret-invasion',
            orderIndex: 1,
            title: 'Second B',
            participatingLaneIds: ['lane-bendis', 'lane-hickman'],
            blockIds: ['block-secret-invasion-event'],
            summary: 'Synthetic convergence Z.',
          },
          {
            id: 'conv-b',
            eraId: 'era-04-secret-invasion',
            orderIndex: 0,
            title: 'First B',
            participatingLaneIds: ['lane-bendis', 'lane-hickman'],
            blockIds: ['block-secret-invasion-event'],
            summary: 'Synthetic convergence B.',
          },
          {
            id: 'conv-a',
            eraId: 'era-04-secret-invasion',
            orderIndex: 1,
            title: 'Second A',
            participatingLaneIds: ['lane-bendis', 'lane-hickman'],
            blockIds: ['block-secret-invasion-event'],
            summary: 'Synthetic convergence A.',
          },
        ],
      };

      expect(getEraConvergences('era-04-secret-invasion', synthetic).map((c) => c.id)).toEqual([
        'conv-b',
        'conv-a',
        'conv-z',
      ]);
    });
  });
});
