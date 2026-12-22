import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { computeRecommendedLinearOrder, getBlockNeighbors } from '../domain/dag';
import {
  getBlockProgress,
  getEraProgress,
  getGlobalProgress,
  getLaneProgress,
  getUniqueReadIssueIds,
  markBlockRead,
  toggleBlockSkipped,
  toggleIssueRead,
} from '../domain/progress';
import {
  clearProgress,
  createDefaultProgress,
  exportProgressJson,
  importProgressJson,
  loadProgress,
  saveProgress,
} from '../domain/storage';
import type {
  BlockNeighbors,
  BlockProgress,
  ChronologyDataset,
  Era,
  EraProgress,
  FineOrderGroup,
  GlobalProgress,
  Issue,
  Lane,
  LaneProgress,
  LinearOrderResult,
  ProgressImportResult,
  ReadingBlock,
  StorageLike,
  UserProgress,
} from '../domain/types';

export interface ToastState {
  id: number;
  message: string;
  undoSnapshot?: UserProgress;
}

export interface ProgressContextValue {
  dataset: ChronologyDataset;
  progress: UserProgress;
  readIssueSet: ReadonlySet<string>;
  skippedBlockSet: ReadonlySet<string>;
  globalProgress: GlobalProgress;
  eraProgressById: ReadonlyMap<string, EraProgress>;
  laneProgressById: ReadonlyMap<string, LaneProgress>;
  blockProgressById: ReadonlyMap<string, BlockProgress>;
  eraById: ReadonlyMap<string, Era>;
  laneById: ReadonlyMap<string, Lane>;
  issueById: ReadonlyMap<string, Issue>;
  blockById: ReadonlyMap<string, ReadingBlock>;
  fineOrderGroupById: ReadonlyMap<string, FineOrderGroup>;
  homeBlockByIssueId: ReadonlyMap<string, ReadingBlock>;
  neighborsByBlockId: ReadonlyMap<string, BlockNeighbors>;
  linearOrder: LinearOrderResult;
  sortedLanes: readonly Lane[];
  storageWarnings: readonly string[];
  liveAnnouncement: string;
  toast: ToastState | null;
  toggleIssue: (issueId: string) => void;
  setBlockRead: (block: ReadingBlock, read: boolean) => void;
  toggleSkipBlock: (block: ReadingBlock) => void;
  markIssuesRead: (issueIds: readonly string[], label: string) => void;
  setActiveEra: (eraId: string) => void;
  resetToDefault: () => void;
  clearAllProgress: () => void;
  exportJson: () => string;
  previewImportJson: (jsonText: string) => ProgressImportResult;
  applyImportedProgress: (imported: UserProgress) => void;
  undoLastAction: () => void;
  dismissToast: () => void;
  dismissStorageWarnings: () => void;
  announce: (message: string) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export interface ProgressProviderProps {
  dataset: ChronologyDataset;
  storage?: StorageLike | null;
  children: ReactNode;
}

const TOAST_AUTO_DISMISS_MS = 5000;

export function ProgressProvider({ dataset, storage, children }: ProgressProviderProps) {
  const [initialLoad] = useState(() => {
    const loaded = loadProgress(dataset, storage);
    if (loaded.source === 'migrated') {
      const saved = saveProgress(loaded.progress, storage);
      if (!saved.ok) {
        return {
          ...loaded,
          warnings: [
            ...loaded.warnings,
            `Unable to save migrated progress to browser storage (${saved.error}). Export a JSON backup before closing.`,
          ],
        };
      }
    }
    return loaded;
  });
  const [progress, setProgress] = useState<UserProgress>(() => initialLoad.progress);
  const progressRef = useRef<UserProgress>(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);
  const [storageWarnings, setStorageWarnings] = useState<string[]>(() => initialLoad.warnings);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastCounterRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const persistSnapshot = useCallback(
    (snapshot: UserProgress) => {
      const result = saveProgress(snapshot, storage);
      if (!result.ok) {
        setStorageWarnings((prev) => {
          const msg = `Unable to save progress to browser storage (${result.error}). Export a JSON backup before closing.`;
          return prev.includes(msg) ? prev : [...prev, msg];
        });
      }
    },
    [storage],
  );

  const showToast = useCallback((message: string, undoSnapshot?: UserProgress) => {
    toastCounterRef.current += 1;
    const id = toastCounterRef.current;
    setToast({ id, message, undoSnapshot });

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
      toastTimerRef.current = null;
    }, TOAST_AUTO_DISMISS_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const announce = useCallback((message: string) => {
    setLiveAnnouncement('');
    // Reset then populate on next frame so screen readers re-announce identical messages.
    window.requestAnimationFrame(() => {
      setLiveAnnouncement(message);
    });
  }, []);

  const commitProgress = useCallback(
    (
      next: UserProgress,
      options?: { announcement?: string; toastMessage?: string; undoSnapshot?: UserProgress },
    ) => {
      progressRef.current = next;
      setProgress(next);
      persistSnapshot(next);
      if (options?.announcement) {
        announce(options.announcement);
      }
      if (options?.toastMessage) {
        showToast(options.toastMessage, options.undoSnapshot);
      }
    },
    [announce, persistSnapshot, showToast],
  );

  // Static dataset indexes computed once per dataset reference.
  const indexes = useMemo(() => {
    const eraById = new Map<string, Era>();
    for (const era of dataset.eras) {
      eraById.set(era.id, era);
    }

    const sortedLanes = [...dataset.lanes].sort((a, b) => a.order - b.order);
    const laneById = new Map<string, Lane>();
    for (const lane of sortedLanes) {
      laneById.set(lane.id, lane);
    }

    const issueById = new Map<string, Issue>();
    for (const issue of dataset.issues) {
      issueById.set(issue.id, issue);
    }

    const blockById = new Map<string, ReadingBlock>();
    const homeBlockByIssueId = new Map<string, ReadingBlock>();
    for (const block of dataset.blocks) {
      blockById.set(block.id, block);
      for (const issueId of block.issueIds) {
        if (!homeBlockByIssueId.has(issueId)) {
          homeBlockByIssueId.set(issueId, block);
        }
      }
    }

    const fineOrderGroupById = new Map<string, FineOrderGroup>();
    for (const group of dataset.fineOrderGroups) {
      fineOrderGroupById.set(group.id, group);
    }

    const neighborsByBlockId = new Map<string, BlockNeighbors>();
    for (const block of dataset.blocks) {
      neighborsByBlockId.set(block.id, getBlockNeighbors(block.id, dataset.dependencies));
    }

    const linearOrder = computeRecommendedLinearOrder(dataset);

    return {
      eraById,
      sortedLanes,
      laneById,
      issueById,
      blockById,
      fineOrderGroupById,
      homeBlockByIssueId,
      neighborsByBlockId,
      linearOrder,
    };
  }, [dataset]);

  // Derived canonical progress metrics (single source of truth across full dataset).
  const derivedProgress = useMemo(() => {
    const readIssueSet = new Set(getUniqueReadIssueIds(progress, dataset));
    const skippedBlockSet = new Set(progress.skippedBlockIds);
    const globalProgress = getGlobalProgress(dataset, progress);

    const eraProgressById = new Map<string, EraProgress>();
    for (const era of dataset.eras) {
      eraProgressById.set(era.id, getEraProgress(era.id, dataset, progress));
    }

    const laneProgressById = new Map<string, LaneProgress>();
    for (const lane of dataset.lanes) {
      laneProgressById.set(lane.id, getLaneProgress(lane.id, dataset, progress));
    }

    const blockProgressById = new Map<string, BlockProgress>();
    for (const block of dataset.blocks) {
      blockProgressById.set(block.id, getBlockProgress(block, progress));
    }

    return {
      readIssueSet,
      skippedBlockSet,
      globalProgress,
      eraProgressById,
      laneProgressById,
      blockProgressById,
    };
  }, [dataset, progress]);

  const toggleIssue = useCallback(
    (issueId: string) => {
      const current = progressRef.current;
      const issue = indexes.issueById.get(issueId);
      const label = issue?.displayLabel ?? issueId;
      const wasRead = current.readIssueIds.includes(issueId);
      const next = toggleIssueRead(current, issueId);
      commitProgress(next, {
        announcement: `${label} marked ${wasRead ? 'unread' : 'read'}.`,
      });
    },
    [commitProgress, indexes.issueById],
  );

  const setBlockRead = useCallback(
    (block: ReadingBlock, read: boolean) => {
      const current = progressRef.current;
      const count = new Set(block.issueIds).size;
      const msg = read
        ? `Marked ${count} issue${count === 1 ? '' : 's'} read in ${block.title}`
        : `Marked ${count} issue${count === 1 ? '' : 's'} unread in ${block.title}`;
      commitProgress(markBlockRead(current, block, read), {
        announcement: msg,
        toastMessage: msg,
        undoSnapshot: current,
      });
    },
    [commitProgress],
  );

  const toggleSkipBlock = useCallback(
    (block: ReadingBlock) => {
      const current = progressRef.current;
      const wasSkipped = current.skippedBlockIds.includes(block.id);
      const msg = wasSkipped ? `Restored ${block.title}` : `Skipped ${block.title}`;
      commitProgress(toggleBlockSkipped(current, block.id), {
        announcement: msg,
        toastMessage: msg,
        undoSnapshot: current,
      });
    },
    [commitProgress],
  );

  const markIssuesRead = useCallback(
    (issueIds: readonly string[], label: string) => {
      const current = progressRef.current;
      const uniqueIds = [...new Set(issueIds)];
      const merged = new Set([...current.readIssueIds, ...uniqueIds]);
      const msg = `Marked ${uniqueIds.length} issue${uniqueIds.length === 1 ? '' : 's'} read in ${label}`;
      commitProgress(
        {
          ...current,
          readIssueIds: [...merged],
        },
        {
          announcement: msg,
          toastMessage: msg,
          undoSnapshot: current,
        },
      );
    },
    [commitProgress],
  );

  const setActiveEra = useCallback(
    (eraId: string) => {
      if (!indexes.eraById.has(eraId)) return;
      const current = progressRef.current;
      if (current.activeEraId === eraId) return;
      commitProgress({
        ...current,
        activeEraId: eraId,
      });
    },
    [commitProgress, indexes.eraById],
  );

  const resetToDefault = useCallback(() => {
    const current = progressRef.current;
    const next = createDefaultProgress(dataset);
    commitProgress(next, {
      announcement: `Progress reset to initial baseline (${next.readIssueIds.length} read issues).`,
      toastMessage: `Reset to initial baseline (${next.readIssueIds.length} issues)`,
      undoSnapshot: current,
    });
  }, [commitProgress, dataset]);

  const clearAllProgress = useCallback(() => {
    const current = progressRef.current;
    const empty: UserProgress = {
      ...current,
      readIssueIds: [],
      skippedBlockIds: [],
      exportedAt: new Date().toISOString(),
    };
    progressRef.current = empty;
    setProgress(empty);
    const cleared = clearProgress(storage);
    if (!cleared.ok && cleared.reason !== 'unavailable') {
      persistSnapshot(empty);
    }
    announce('Cleared all reading progress.');
    showToast('Cleared all reading progress', current);
  }, [announce, persistSnapshot, showToast, storage]);

  const exportJson = useCallback(() => {
    return exportProgressJson({
      ...progressRef.current,
      exportedAt: new Date().toISOString(),
    });
  }, []);

  const previewImportJson = useCallback(
    (jsonText: string) => {
      return importProgressJson(jsonText, dataset);
    },
    [dataset],
  );

  const applyImportedProgress = useCallback(
    (imported: UserProgress) => {
      const current = progressRef.current;
      commitProgress(imported, {
        announcement: `Imported reading progress (${imported.readIssueIds.length} read issues).`,
        toastMessage: `Imported ${imported.readIssueIds.length} read issues`,
        undoSnapshot: current,
      });
    },
    [commitProgress],
  );

  const undoLastAction = useCallback(() => {
    const snapshot = toast?.undoSnapshot;
    if (!snapshot) return;
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
    progressRef.current = snapshot;
    setProgress(snapshot);
    persistSnapshot(snapshot);
    announce('Previous change undone.');
  }, [announce, persistSnapshot, toast]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const dismissStorageWarnings = useCallback(() => {
    setStorageWarnings([]);
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      dataset,
      progress,
      ...derivedProgress,
      ...indexes,
      storageWarnings,
      liveAnnouncement,
      toast,
      toggleIssue,
      setBlockRead,
      toggleSkipBlock,
      markIssuesRead,
      setActiveEra,
      resetToDefault,
      clearAllProgress,
      exportJson,
      previewImportJson,
      applyImportedProgress,
      undoLastAction,
      dismissToast,
      dismissStorageWarnings,
      announce,
    }),
    [
      dataset,
      progress,
      derivedProgress,
      indexes,
      storageWarnings,
      liveAnnouncement,
      toast,
      toggleIssue,
      setBlockRead,
      toggleSkipBlock,
      markIssuesRead,
      setActiveEra,
      resetToDefault,
      clearAllProgress,
      exportJson,
      previewImportJson,
      applyImportedProgress,
      undoLastAction,
      dismissToast,
      dismissStorageWarnings,
      announce,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used within a ProgressProvider');
  }
  return ctx;
}
