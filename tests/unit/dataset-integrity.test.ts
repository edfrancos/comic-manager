import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import { resolveAlias } from '../../src/domain/storage';
import type { ChronologyDataset } from '../../src/domain/types';

interface IdRegistry {
  registryVersion: string;
  datasetVersion: string;
  generatedAt: string;
  actIds: string[];
  eraIds: string[];
  laneIds: string[];
  seriesIds: string[];
  issueIds: string[];
  blockIds: string[];
  fineOrderGroupIds: string[];
  convergenceIds: string[];
}

interface TraceabilityEntry {
  canonicalIssueIds?: string[];
  issueId?: string;
}

interface TraceabilityMap {
  mapVersion: string;
  generatedAt: string;
  summary: {
    guideARawTokens: number;
    guideBRawTokens: number;
    userPreAuditEntries: number;
    verifiedGapEntries: number;
    totalCanonicalSeries: number;
    totalCanonicalIssues: number;
  };
  guideA: TraceabilityEntry[];
  guideB: TraceabilityEntry[];
  userPreAudits: TraceabilityEntry[];
  verifiedGaps: TraceabilityEntry[];
}

function loadJson<T>(relativePath: string): T {
  const fullPath = resolve(process.cwd(), relativePath);
  return JSON.parse(readFileSync(fullPath, 'utf8')) as T;
}

function assertUniqueIds(label: string, ids: readonly string[]): void {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) {
      duplicates.push(id);
    }
    seen.add(id);
  }
  expect(duplicates, `Duplicate IDs found in ${label}`).toEqual([]);
}

function assertSetParity(label: string, actual: readonly string[], expected: readonly string[]): void {
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  const missingFromRegistry = actual.filter((id) => !expectedSet.has(id));
  const extraInRegistry = expected.filter((id) => !actualSet.has(id));
  expect(missingFromRegistry, `${label} present in dataset but missing from id-registry`).toEqual([]);
  expect(extraInRegistry, `${label} present in id-registry but missing from dataset`).toEqual([]);
  expect(actual.length, `${label} count mismatch`).toBe(expected.length);
}

const dataset = loadJson<ChronologyDataset>('data/chronology.json');
const idRegistry = loadJson<IdRegistry>('data/id-registry.json');
const schema = loadJson<Record<string, unknown>>('schemas/chronology.schema.json');
const traceability = loadJson<TraceabilityMap>('research/evidence/traceability-map.json');

describe('Canonical chronology dataset integrity', () => {
  it('validates against schemas/chronology.schema.json with Ajv2020 and zero errors', () => {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(ajv);
    const validate = ajv.compile(schema);
    const isValid = validate(dataset);
    expect(validate.errors ?? [], 'Schema validation errors').toEqual([]);
    expect(isValid).toBe(true);
  });

  it('contains the exact approved v2.0.0 collection counts, 4 Acts, and on-disk artwork', () => {
    expect(dataset.datasetVersion).toBe('2.0.0');

    const acts = dataset.acts ?? [];
    expect(acts).toHaveLength(4);
    expect(acts.map((act) => act.id)).toEqual([
      'act-1-fractured',
      'act-2-shadows',
      'act-3-new-age',
      'act-4-secret-wars',
    ]);
    for (const act of acts) {
      expect(act.artwork.startsWith('./art/') && act.artwork.endsWith('.webp')).toBe(true);
      const diskPath = resolve(process.cwd(), 'public', act.artwork.replace(/^\.\//, ''));
      expect(existsSync(diskPath), `Missing artwork file on disk: ${diskPath}`).toBe(true);
    }

    expect(dataset.eras).toHaveLength(16);
    expect(dataset.eras.map((era) => era.code)).toEqual([
      '00',
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
    ]);
    expect(dataset.lanes).toHaveLength(3);
    expect(dataset.series).toHaveLength(77);
    expect(dataset.issues).toHaveLength(713);
    expect(new Set(dataset.issues.map((issue) => issue.id)).size).toBe(713);
    expect(dataset.blocks).toHaveLength(81);
    expect(dataset.fineOrderGroups).toHaveLength(10);
    expect(dataset.fineOrderGroups.filter((group) => group.required).map((g) => g.id).sort()).toEqual([
      'fine-infinity',
      'fine-secret-invasion',
      'fine-siege',
      'fine-time-runs-out',
    ]);
    const optionalGroupIds = dataset.fineOrderGroups.filter((group) => !group.required).map((g) => g.id);
    expect(optionalGroupIds).toHaveLength(6);
    expect(optionalGroupIds).toContain('fine-avengers-world');
    expect(optionalGroupIds).toContain('fine-incursions');
    expect(dataset.dependencies).toHaveLength(108);
    expect(dataset.convergences).toHaveLength(5);
    expect(Object.keys(dataset.idAliases)).toHaveLength(6);
  });

  it('has zero duplicate IDs, exact id-registry parity (retaining retired v1 aliases), and valid idAliases', () => {
    const acts = dataset.acts ?? [];
    const actIds = acts.map((item) => item.id);
    const eraIds = dataset.eras.map((item) => item.id);
    const laneIds = dataset.lanes.map((item) => item.id);
    const seriesIds = dataset.series.map((item) => item.id);
    const issueIds = dataset.issues.map((item) => item.id);
    const blockIds = dataset.blocks.map((item) => item.id);
    const fineOrderGroupIds = dataset.fineOrderGroups.map((item) => item.id);
    const dependencyIds = dataset.dependencies.map((item) => item.id);
    const convergenceIds = dataset.convergences.map((item) => item.id);

    assertUniqueIds('acts', actIds);
    assertUniqueIds('eras', eraIds);
    assertUniqueIds('lanes', laneIds);
    assertUniqueIds('series', seriesIds);
    assertUniqueIds('issues', issueIds);
    assertUniqueIds('blocks', blockIds);
    assertUniqueIds('fineOrderGroups', fineOrderGroupIds);
    assertUniqueIds('dependencies', dependencyIds);
    assertUniqueIds('convergences', convergenceIds);

    expect(idRegistry.datasetVersion).toBe(dataset.datasetVersion);
    assertSetParity('actIds', actIds, idRegistry.actIds);
    assertSetParity('laneIds', laneIds, idRegistry.laneIds);
    assertSetParity('seriesIds', seriesIds, idRegistry.seriesIds);
    assertSetParity('issueIds', issueIds, idRegistry.issueIds);
    assertSetParity('fineOrderGroupIds', fineOrderGroupIds, idRegistry.fineOrderGroupIds);
    assertSetParity('convergenceIds', convergenceIds, idRegistry.convergenceIds);

    // Every active v2 era/block ID is registered; retired registry entries match idAliases 1:1
    const eraIdSet = new Set(eraIds);
    const blockIdSet = new Set(blockIds);
    expect(eraIds.filter((id) => !idRegistry.eraIds.includes(id))).toEqual([]);
    expect(blockIds.filter((id) => !idRegistry.blockIds.includes(id))).toEqual([]);
    const retiredEraIds = idRegistry.eraIds.filter((id) => !eraIdSet.has(id));
    const retiredBlockIds = idRegistry.blockIds.filter((id) => !blockIdSet.has(id));
    const aliasKeys = Object.keys(dataset.idAliases).sort();
    expect([...retiredEraIds, ...retiredBlockIds].sort()).toEqual(aliasKeys);
    for (const retiredId of retiredEraIds) {
      const target = resolveAlias(retiredId, dataset.idAliases);
      expect(eraIdSet.has(target), `Retired era ${retiredId} -> ${target}`).toBe(true);
    }
    for (const retiredId of retiredBlockIds) {
      const target = resolveAlias(retiredId, dataset.idAliases);
      expect(blockIdSet.has(target), `Retired block ${retiredId} -> ${target}`).toBe(true);
    }

    // All 6 idAliases resolve cleanly with zero cycles
    for (const [alias, target] of Object.entries(dataset.idAliases)) {
      expect(alias).not.toBe(target);
      expect(Object.prototype.hasOwnProperty.call(dataset.idAliases, target)).toBe(false);
    }
  });

  it('has zero dangling cross-entity references, bidirectional act<->era links, and single block per issue', () => {
    const acts = dataset.acts ?? [];
    const actById = new Map(acts.map((item) => [item.id, item]));
    const eraById = new Map(dataset.eras.map((item) => [item.id, item]));
    const eraIds = new Set(dataset.eras.map((item) => item.id));
    const laneIds = new Set(dataset.lanes.map((item) => item.id));
    const seriesIds = new Set(dataset.series.map((item) => item.id));
    const issueIds = new Set(dataset.issues.map((item) => item.id));
    const blockIds = new Set(dataset.blocks.map((item) => item.id));
    const fineOrderGroupIds = new Set(dataset.fineOrderGroups.map((item) => item.id));
    const convergenceIds = new Set(dataset.convergences.map((item) => item.id));

    // Bidirectional act.eraIds <-> era.actId partitioning all 16 eras
    const seenEraIds = new Set<string>();
    for (const act of acts) {
      for (const eraId of act.eraIds) {
        const era = eraById.get(eraId);
        expect(era, `Act ${act.id} references unknown era ${eraId}`).toBeDefined();
        expect(era?.actId, `Era ${eraId} actId mismatch`).toBe(act.id);
        expect(seenEraIds.has(eraId), `Era ${eraId} assigned to multiple acts`).toBe(false);
        seenEraIds.add(eraId);
      }
    }
    expect(seenEraIds.size).toBe(dataset.eras.length);
    for (const era of dataset.eras) {
      expect(era.actId, `Era ${era.id} missing actId`).toBeDefined();
      expect(actById.get(era.actId!)?.eraIds).toContain(era.id);
    }

    expect(eraIds.has(dataset.defaultUserProgress.activeEraId)).toBe(true);
    for (const issueId of dataset.defaultUserProgress.readIssueIds) {
      expect(issueIds.has(issueId), `Dangling default read issueId: ${issueId}`).toBe(true);
    }
    for (const blockId of dataset.defaultUserProgress.skippedBlockIds) {
      expect(blockIds.has(blockId), `Dangling default skipped blockId: ${blockId}`).toBe(true);
    }

    for (const [alias, target] of Object.entries(dataset.idAliases)) {
      const resolvesToKnown =
        issueIds.has(target) || blockIds.has(target) || eraIds.has(target) || seriesIds.has(target);
      expect(resolvesToKnown, `Dangling idAlias target for "${alias}": ${target}`).toBe(true);
    }

    for (const era of dataset.eras) {
      for (const convergenceId of era.convergenceIds) {
        expect(convergenceIds.has(convergenceId), `Dangling convergenceId in ${era.id}`).toBe(true);
      }
      for (const groupId of era.fineOrderGroupIds) {
        expect(fineOrderGroupIds.has(groupId), `Dangling fineOrderGroupId in ${era.id}`).toBe(true);
      }
    }

    for (const issue of dataset.issues) {
      expect(seriesIds.has(issue.seriesId), `Dangling seriesId in ${issue.id}`).toBe(true);
      expect(eraIds.has(issue.primaryEraId), `Dangling primaryEraId in ${issue.id}`).toBe(true);
      for (const laneId of issue.laneIds) {
        expect(laneIds.has(laneId), `Dangling laneId ${laneId} in ${issue.id}`).toBe(true);
      }
    }

    const blockIssueMembership = new Map<string, string[]>();
    for (const block of dataset.blocks) {
      expect(eraIds.has(block.eraId), `Dangling eraId in ${block.id}`).toBe(true);
      expect(laneIds.has(block.laneId), `Dangling laneId in ${block.id}`).toBe(true);
      for (const laneId of block.secondaryLaneIds) {
        expect(laneIds.has(laneId), `Dangling secondaryLaneId ${laneId} in ${block.id}`).toBe(true);
      }
      for (const seriesId of block.seriesIds) {
        expect(seriesIds.has(seriesId), `Dangling seriesId ${seriesId} in ${block.id}`).toBe(true);
      }
      for (const issueId of block.issueIds) {
        expect(issueIds.has(issueId), `Dangling issueId ${issueId} in ${block.id}`).toBe(true);
        const owners = blockIssueMembership.get(issueId) ?? [];
        owners.push(block.id);
        blockIssueMembership.set(issueId, owners);
      }
      for (const ref of block.sharedLaneRefs ?? []) {
        expect(issueIds.has(ref.issueId), `Dangling sharedLaneRef issueId in ${block.id}`).toBe(true);
        expect(laneIds.has(ref.laneId), `Dangling sharedLaneRef laneId in ${block.id}`).toBe(true);
      }
      for (const groupId of block.fineOrderGroupIds) {
        expect(fineOrderGroupIds.has(groupId), `Dangling fineOrderGroupId in ${block.id}`).toBe(true);
      }
    }

    for (const issue of dataset.issues) {
      const owners = blockIssueMembership.get(issue.id) ?? [];
      expect(owners, `Issue ${issue.id} must belong to exactly one block`).toHaveLength(1);
    }

    for (const group of dataset.fineOrderGroups) {
      expect(eraIds.has(group.eraId), `Dangling eraId in ${group.id}`).toBe(true);
      for (const laneId of group.participatingLaneIds) {
        expect(laneIds.has(laneId), `Dangling laneId in ${group.id}`).toBe(true);
      }
      for (const step of group.steps) {
        expect(issueIds.has(step.issueId), `Dangling issueId in ${group.id} step ${step.stepNumber}`).toBe(true);
      }
    }

    for (const dep of dataset.dependencies) {
      expect(blockIds.has(dep.fromBlockId), `Dangling fromBlockId in ${dep.id}`).toBe(true);
      expect(blockIds.has(dep.toBlockId), `Dangling toBlockId in ${dep.id}`).toBe(true);
    }

    for (const conv of dataset.convergences) {
      expect(eraIds.has(conv.eraId), `Dangling eraId in ${conv.id}`).toBe(true);
      for (const laneId of conv.participatingLaneIds) {
        expect(laneIds.has(laneId), `Dangling laneId in ${conv.id}`).toBe(true);
      }
      for (const blockId of conv.blockIds) {
        expect(blockIds.has(blockId), `Dangling blockId in ${conv.id}`).toBe(true);
      }
    }
  });

  it('stores singleton cross-lane issues exactly once in issues[]', () => {
    const singletonIds = [
      'mighty-avengers-2007-13',
      'mighty-avengers-2007-18',
      'secret-war-2004-1',
      'secret-war-2004-2',
      'secret-war-2004-3',
      'secret-war-2004-4',
      'secret-war-2004-5',
    ];

    for (const id of singletonIds) {
      const matches = dataset.issues.filter((issue) => issue.id === id);
      expect(matches, `${id} should appear exactly once in issues[]`).toHaveLength(1);
      const issue = matches[0];
      expect(issue).toBeDefined();
      expect(issue!.laneIds.length).toBeGreaterThanOrEqual(2);
    }

    for (const id of ['mighty-avengers-2007-13', 'mighty-avengers-2007-18']) {
      const issue = dataset.issues.find((item) => item.id === id);
      expect(issue?.laneIds).toContain('lane-bendis');
      expect(issue?.laneIds).toContain('lane-hickman');
    }

    for (let n = 1; n <= 5; n += 1) {
      const issue = dataset.issues.find((item) => item.id === `secret-war-2004-${n}`);
      expect(issue?.laneIds).toContain('lane-origins-extras');
      expect(issue?.laneIds).toContain('lane-bendis');
    }
  });

  it('includes all verified errata fixes and required gap/tie-in additions', () => {
    const issueIds = new Set(dataset.issues.map((issue) => issue.id));

    expect(issueIds.has('world-war-hulk-2007-2-pt-5')).toBe(false);
    for (let n = 1; n <= 5; n += 1) {
      expect(issueIds.has(`world-war-hulk-2007-${n}`)).toBe(true);
    }

    for (const n of [51, 52, 53, 54]) {
      expect(dataset.issues.filter((issue) => issue.id === `new-avengers-2004-${n}`)).toHaveLength(1);
    }

    for (const n of [33, 34, 35]) {
      expect(
        dataset.issues.filter((issue) => issue.id === `avengers-the-initiative-2007-${n}`),
      ).toHaveLength(1);
    }

    expect(issueIds.has('avengers-2010-29')).toBe(true);
    expect(issueIds.has('dark-reign-the-list-avengers-2009-1')).toBe(true);
    expect(issueIds.has('ultimate-fallout-2011-1')).toBe(true);
  });

  it('bounds Ultimate Universe coverage strictly to the 4 core Hickman trunk series (max 26 issues)', () => {
    const trunkBlocks = dataset.blocks.filter((block) => block.isUltimateCoreTrunk === true);
    const trunkSeriesIds = new Set(trunkBlocks.flatMap((block) => block.seriesIds));
    const trunkIssueIds = new Set(trunkBlocks.flatMap((block) => block.issueIds));

    expect(trunkSeriesIds.size).toBe(4);
    expect([...trunkSeriesIds].sort()).toEqual([
      'ultimate-comics-hawkeye-2011',
      'ultimate-comics-ultimates-2011',
      'ultimate-fallout-2011',
      'ultimate-thor-2010',
    ]);
    expect(trunkIssueIds.size).toBeLessThanOrEqual(26);
    expect(trunkIssueIds.size).toBe(26);

    const extraneousUltimateIssues = dataset.issues.filter((issue) => {
      const mentionsUltimate =
        issue.seriesId.includes('ultimate') || issue.seriesTitle.toLowerCase().includes('ultimate');
      return mentionsUltimate && !trunkIssueIds.has(issue.id);
    });
    expect(extraneousUltimateIssues).toEqual([]);
  });

  it('encodes the exact 25-issue defaultUserProgress baseline and per-era distribution', () => {
    const { activeEraId, readIssueIds, skippedBlockIds } = dataset.defaultUserProgress;
    expect(activeEraId).toBe('era-04-secret-invasion');
    expect(skippedBlockIds).toEqual([]);
    expect(readIssueIds).toHaveLength(25);
    expect(new Set(readIssueIds).size).toBe(25);

    const expectedReadIds = [
      ...Array.from({ length: 6 }, (_, i) => `shield-2010-${i + 1}`),
      ...Array.from({ length: 19 }, (_, i) => `mighty-avengers-2007-${i + 1}`),
    ].sort();
    expect([...readIssueIds].sort()).toEqual(expectedReadIds);

    const readSet = new Set(readIssueIds);
    const readCountByEra = new Map<string, number>();
    for (const era of dataset.eras) {
      readCountByEra.set(era.id, 0);
    }
    for (const block of dataset.blocks) {
      for (const issueId of block.issueIds) {
        if (readSet.has(issueId)) {
          readCountByEra.set(block.eraId, (readCountByEra.get(block.eraId) ?? 0) + 1);
        }
      }
    }

    expect(readCountByEra.get('era-03-the-initiative')).toBe(11);
    expect(readCountByEra.get('era-04-secret-invasion')).toBe(8);
    expect(readCountByEra.get('era-07-heroic-age')).toBe(6);
    for (const eraCode of ['00', '01', '02', '05', '06', '08', '09', '10', '11', '12', '13', '14', '15']) {
      const era = dataset.eras.find((item) => item.code === eraCode);
      expect(era).toBeDefined();
      expect(readCountByEra.get(era!.id), `Chapter ${eraCode} should start with 0 read issues`).toBe(0);
    }
  });

  it('maintains 100% traceability coverage against research/evidence/traceability-map.json', () => {
    expect(traceability.summary.totalCanonicalSeries).toBe(dataset.series.length);
    expect(traceability.summary.totalCanonicalIssues).toBe(dataset.issues.length);

    const tracedIssueIds = new Set<string>();
    const collect = (entries: readonly TraceabilityEntry[]): void => {
      for (const entry of entries) {
        if (entry.canonicalIssueIds) {
          for (const id of entry.canonicalIssueIds) {
            tracedIssueIds.add(id);
          }
        }
        if (entry.issueId) {
          tracedIssueIds.add(entry.issueId);
        }
      }
    };

    collect(traceability.guideA);
    collect(traceability.guideB);
    collect(traceability.userPreAudits);
    collect(traceability.verifiedGaps);

    const datasetIssueIds = new Set(dataset.issues.map((issue) => issue.id));
    const missingFromTraceability = dataset.issues
      .map((issue) => issue.id)
      .filter((id) => !tracedIssueIds.has(id));
    const missingFromDataset = [...tracedIssueIds].filter((id) => !datasetIssueIds.has(id));

    expect(missingFromTraceability).toEqual([]);
    expect(missingFromDataset).toEqual([]);
    expect(tracedIssueIds.size).toBe(713);
  });

  it('contains zero wiki markup artifacts and zero duplicate creators', () => {
    const forbiddenTokens = ['|', '=', '{{', '}}', '[[', ']]'];
    const markupHits: string[] = [];

    const scanValue = (value: unknown, path: string): void => {
      if (typeof value === 'string') {
        for (const token of forbiddenTokens) {
          if (value.includes(token)) {
            markupHits.push(`${path} contains "${token}": ${value}`);
          }
        }
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((item, index) => scanValue(item, `${path}[${index}]`));
        return;
      }
      if (value !== null && typeof value === 'object') {
        for (const [key, nested] of Object.entries(value)) {
          scanValue(nested, `${path}.${key}`);
        }
      }
    };

    scanValue(dataset, 'chronology');
    expect(markupHits).toEqual([]);

    for (const series of dataset.series) {
      expect(
        new Set(series.primaryCreators).size,
        `Duplicate primaryCreators in series ${series.id}`,
      ).toBe(series.primaryCreators.length);
    }

    for (const issue of dataset.issues) {
      expect(new Set(issue.creators).size, `Duplicate creators in issue ${issue.id}`).toBe(
        issue.creators.length,
      );
    }
  });
});
