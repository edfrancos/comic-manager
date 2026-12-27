/**
 * Pure domain types matching schemas/chronology.schema.json and schemas/progress.schema.json,
 * plus framework-free view-model and analytics contracts.
 */

export type ColorToken = 'crimson' | 'gold' | 'cerulean';

export type LaneShape = 'square' | 'diamond' | 'circle';

export type SeriesFormat =
  | 'ongoing'
  | 'limited'
  | 'one-shot'
  | 'annual'
  | 'special'
  | 'giant-size'
  | 'fcbd';

export type IssueClassification =
  | 'core'
  | 'essential-precursor'
  | 'volume-completion'
  | 'necessary-tie-in'
  | 'optional';

export type BlockPriority = 'essential' | 'recommended' | 'optional';

export type FineOrderRole =
  | 'prologue'
  | 'core-event'
  | 'tie-in'
  | 'parallel-chapter'
  | 'epilogue';

export type DependencyType =
  | 'mandatory'
  | 'recommended'
  | 'series-continuation'
  | 'convergence';

export type BlockStatus = 'unread' | 'in-progress' | 'completed' | 'skipped';

export interface DefaultUserProgress {
  activeEraId: string;
  readIssueIds: string[];
  skippedBlockIds: string[];
  note: string;
}

export interface Act {
  id: string;
  order: number;
  romanNumeral: string;
  title: string;
  subtitle: string;
  periodLabel: string;
  artwork: string;
  eraIds: string[];
}

export interface Era {
  id: string;
  actId?: string;
  order: number;
  code: string;
  title: string;
  shortTitle: string;
  periodLabel: string;
  summary: string;
  isActiveFocus?: boolean;
  convergenceIds: string[];
  fineOrderGroupIds: string[];
}

export interface Lane {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  colorToken: ColorToken;
  shape: LaneShape;
  description: string;
}

export interface Series {
  id: string;
  title: string;
  launchYear: number;
  publisher: string;
  format: SeriesFormat;
  volumeLabel: string;
  primaryCreators: string[];
}

export interface Issue {
  id: string;
  seriesId: string;
  seriesTitle: string;
  issueNumber: string;
  sortNumber: number;
  displayLabel: string;
  coverYear: number;
  format: SeriesFormat;
  subtitle?: string;
  creators: string[];
  classification: IssueClassification;
  laneIds: string[];
  primaryEraId: string;
  note?: string;
}

export interface SharedLaneRef {
  issueId: string;
  laneId: string;
  label: string;
}

export interface ReadingBlock {
  id: string;
  eraId: string;
  laneId: string;
  secondaryLaneIds: string[];
  orderIndex: number;
  title: string;
  displayRange: string;
  seriesIds: string[];
  issueIds: string[];
  sharedLaneRefs?: SharedLaneRef[];
  editorialClassification: IssueClassification;
  priority: BlockPriority;
  rationale: string;
  isOptionalSkipAllowed: boolean;
  isUltimateCoreTrunk?: boolean;
  fineOrderGroupIds: string[];
}

export interface FineOrderStep {
  stepNumber: number;
  issueId: string;
  role: FineOrderRole;
  note?: string;
}

export interface FineOrderGroup {
  id: string;
  eraId: string;
  title: string;
  required: boolean;
  summary: string;
  participatingLaneIds: string[];
  steps: FineOrderStep[];
}

export interface Dependency {
  id: string;
  fromBlockId: string;
  toBlockId: string;
  type: DependencyType;
  label: string;
}

export interface Convergence {
  id: string;
  eraId: string;
  orderIndex: number;
  title: string;
  participatingLaneIds: string[];
  blockIds: string[];
  summary: string;
  handoffLabel?: string;
}

export interface ChronologyDataset {
  schemaVersion: '1.0.0';
  datasetVersion: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  defaultUserProgress: DefaultUserProgress;
  idAliases: Record<string, string>;
  acts?: Act[];
  eras: Era[];
  lanes: Lane[];
  series: Series[];
  issues: Issue[];
  blocks: ReadingBlock[];
  fineOrderGroups: FineOrderGroup[];
  dependencies: Dependency[];
  convergences: Convergence[];
}

export interface UserProgress {
  schemaVersion: '1.0.0';
  datasetVersion: string;
  exportedAt: string;
  activeEraId: string;
  readIssueIds: string[];
  skippedBlockIds: string[];
  preservedUnknownIds: string[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export type ProgressLoadSource = 'storage' | 'migrated' | 'default' | 'recovered';

export interface ProgressLoadResult {
  progress: UserProgress;
  source: ProgressLoadSource;
  warnings: string[];
}

export interface ProgressImportSuccess {
  ok: true;
  progress: UserProgress;
  warnings: string[];
}

export interface ProgressImportFailure {
  ok: false;
  error: string;
}

export type ProgressImportResult = ProgressImportSuccess | ProgressImportFailure;

export type ProgressSaveFailureReason =
  | 'unavailable'
  | 'quota-exceeded'
  | 'security-error'
  | 'unknown';

export type ProgressSaveResult =
  | { ok: true }
  | { ok: false; reason: ProgressSaveFailureReason; error: string };

export interface CycleDiagnostic {
  /** Closed sequence of block IDs starting and ending with the repeated node. */
  blockIds: string[];
  /** Dependency IDs forming the cycle edges. */
  dependencyIds: string[];
}

export interface BlockNeighbors {
  prerequisites: Dependency[];
  dependents: Dependency[];
  prerequisiteBlockIds: string[];
  dependentBlockIds: string[];
}

export interface LinearOrderResult {
  orderedBlocks: ReadingBlock[];
  orderedBlockIds: string[];
  hasCycles: boolean;
  unresolvedBlockIds: string[];
  cycles: CycleDiagnostic[];
  danglingDependencies: Dependency[];
}

export interface ProgressSummary {
  total: number;
  read: number;
  remaining: number;
  /** Integer percentage in [0, 100]. */
  percent: number;
  /** Exact fraction in [0, 1]. */
  ratio: number;
}

export interface BlockProgress extends ProgressSummary {
  blockId: string;
  status: BlockStatus;
  isSkipped: boolean;
}

export interface EraProgress extends ProgressSummary {
  eraId: string;
  totalBlocks: number;
  completedBlocks: number;
  inProgressBlocks: number;
  skippedBlocks: number;
  unreadBlocks: number;
}

export interface LaneProgress extends ProgressSummary {
  laneId: string;
  totalBlocks: number;
  completedBlocks: number;
  inProgressBlocks: number;
  skippedBlocks: number;
  unreadBlocks: number;
}

export interface PriorityProgress extends ProgressSummary {
  priority: BlockPriority;
  totalBlocks: number;
  completedBlocks: number;
  inProgressBlocks: number;
  skippedBlocks: number;
  unreadBlocks: number;
}

export interface GlobalProgress extends ProgressSummary {
  totalBlocks: number;
  completedBlocks: number;
  inProgressBlocks: number;
  skippedBlocks: number;
  unreadBlocks: number;
  byPriority: Record<BlockPriority, PriorityProgress>;
  byClassification: Record<IssueClassification, ProgressSummary>;
  preservedUnknownCount: number;
}

export type FilterStatus = 'all' | BlockStatus;

export interface FilterCriteria {
  search?: string;
  laneId?: string | 'all';
  status?: FilterStatus;
  editorialClassification?: IssueClassification | 'all';
  priority?: BlockPriority | 'all';
  sharedOnly?: boolean;
  fineCrossoverOnly?: boolean;
  eraId?: string | 'all';
}

export interface FilterResult {
  matchingBlockIds: string[];
  matchingIssueIds: string[];
  matchingEraCounts: Record<string, number>;
  matchingBlockIssueIds: Record<string, string[]>;
  totalMatchingBlocks: number;
  totalMatchingIssues: number;
}

export interface BlockViewModel {
  block: ReadingBlock;
  era: Era;
  lane: Lane;
  secondaryLanes: Lane[];
  issues: Issue[];
  fineOrderGroups: FineOrderGroup[];
  progress: BlockProgress;
  neighbors: BlockNeighbors;
  hasSharedIssues: boolean;
}

export interface LaneColumnViewModel {
  lane: Lane;
  blocks: BlockViewModel[];
  progress: LaneProgress;
}

export interface EraViewModel {
  era: Era;
  lanes: LaneColumnViewModel[];
  convergences: Convergence[];
  fineOrderGroups: FineOrderGroup[];
  progress: EraProgress;
}
