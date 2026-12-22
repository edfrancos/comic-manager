import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import rawDataset from '../data/chronology.json';
import { getEraConvergences } from './domain/dag';
import { applyFilters } from './domain/filter';
import type {
  ChronologyDataset,
  Era,
  FilterCriteria,
  FineOrderGroup,
} from './domain/types';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { BackupModal } from './components/BackupModal';
import { EraNav } from './components/EraNav';
import { FineOrderDrawer } from './components/FineOrderDrawer';
import { Header } from './components/Header';
import { PrintArchiveView } from './components/PrintArchiveView';
import { SearchFilterBar, type SearchScope } from './components/SearchFilterBar';
import {
  SwimlaneBoard,
  type BoardViewMode,
  type LinearOrderScope,
} from './components/SwimlaneBoard';
import { ProgressProvider, useProgress } from './state/ProgressContext';

const DATASET = rawDataset as unknown as ChronologyDataset;

const EMPTY_FILTERS: FilterCriteria = {
  search: '',
  laneId: 'all',
  status: 'all',
  editorialClassification: 'all',
  priority: 'all',
  sharedOnly: false,
  fineCrossoverOnly: false,
};

function isFilterActive(criteria: FilterCriteria): boolean {
  return Boolean(
    (criteria.search && criteria.search.trim().length > 0) ||
      (criteria.laneId && criteria.laneId !== 'all') ||
      (criteria.status && criteria.status !== 'all') ||
      (criteria.editorialClassification && criteria.editorialClassification !== 'all') ||
      (criteria.priority && criteria.priority !== 'all') ||
      criteria.sharedOnly ||
      criteria.fineCrossoverOnly,
  );
}

/**
 * Full 12-era interactive reading guide shell.
 * Pass optional enabledEraIds only if embedding a scoped slice in tests.
 */
export interface AppShellProps {
  enabledEraIds?: readonly string[] | null;
}

export function AppShell({ enabledEraIds = null }: AppShellProps) {
  const {
    dataset,
    progress,
    readIssueSet,
    globalProgress,
    eraProgressById,
    laneProgressById,
    blockProgressById,
    eraById,
    laneById,
    issueById,
    blockById,
    fineOrderGroupById,
    homeBlockByIssueId,
    neighborsByBlockId,
    linearOrder,
    sortedLanes,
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
  } = useProgress();

  const [viewMode, setViewMode] = useState<BoardViewMode>('swimlanes');
  const [linearScope, setLinearScope] = useState<LinearOrderScope>('era');
  const [mobileLaneFilter, setMobileLaneFilter] = useState<string>('all');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [filters, setFilters] = useState<FilterCriteria>(EMPTY_FILTERS);
  const searchBarId = useId();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [openFineOrderId, setOpenFineOrderId] = useState<string | null>(null);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const pendingJumpBlockRef = useRef<string | null>(null);

  const allEras = useMemo(() => {
    const sorted = [...dataset.eras].sort((a, b) => a.order - b.order);
    if (!enabledEraIds) return sorted;
    const allowed = new Set(enabledEraIds);
    return sorted.filter((era) => allowed.has(era.id));
  }, [dataset.eras, enabledEraIds]);

  const scopedEraIdSet = useMemo(() => new Set(allEras.map((era) => era.id)), [allEras]);

  const activeFocusEra = useMemo(() => {
    const flagged = allEras.find((era) => era.isActiveFocus);
    return flagged ?? allEras[0] ?? null;
  }, [allEras]);

  const effectiveEra: Era | null = useMemo(() => {
    if (scopedEraIdSet.has(progress.activeEraId)) {
      return eraById.get(progress.activeEraId) ?? allEras[0] ?? null;
    }
    return activeFocusEra ?? allEras[0] ?? null;
  }, [activeFocusEra, allEras, eraById, progress.activeEraId, scopedEraIdSet]);

  const hasActiveFilters = isFilterActive(filters);

  // Filter results computed via src/domain/filter.ts across all 12 eras and active era
  const allErasFilterResult = useMemo(
    () =>
      applyFilters(dataset, progress, {
        ...filters,
        eraId: 'all',
      }),
    [dataset, filters, progress],
  );

  const currentEraFilterResult = useMemo(
    () =>
      applyFilters(dataset, progress, {
        ...filters,
        eraId: effectiveEra?.id ?? 'all',
      }),
    [dataset, effectiveEra?.id, filters, progress],
  );

  const filteredBlockIdSet = useMemo(() => {
    if (!hasActiveFilters) return null;
    const source = searchScope === 'all' ? allErasFilterResult : currentEraFilterResult;
    return new Set(source.matchingBlockIds);
  }, [allErasFilterResult, currentEraFilterResult, hasActiveFilters, searchScope]);

  const blocksInEra = useMemo(() => {
    if (!effectiveEra) return [];
    return dataset.blocks.filter((block) => block.eraId === effectiveEra.id);
  }, [dataset.blocks, effectiveEra]);

  const eraConvergences = useMemo(() => {
    if (!effectiveEra) return [];
    return getEraConvergences(effectiveEra.id, dataset);
  }, [dataset, effectiveEra]);

  const eraFineOrderGroups = useMemo(() => {
    if (!effectiveEra) return [];
    return effectiveEra.fineOrderGroupIds
      .map((id) => fineOrderGroupById.get(id))
      .filter((g): g is FineOrderGroup => g !== undefined);
  }, [effectiveEra, fineOrderGroupById]);

  const activeFineOrderGroup = openFineOrderId
    ? (fineOrderGroupById.get(openFineOrderId) ?? null)
    : null;

  const focusAndHighlightBlock = useCallback((blockId: string) => {
    const target = document.getElementById(blockId);
    if (!target) return;

    target.scrollIntoView({ behavior: 'auto', block: 'center' });
    target.focus({ preventScroll: true });
    setHighlightedBlockId(blockId);

    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedBlockId((current) => (current === blockId ? null : current));
      highlightTimerRef.current = null;
    }, 2400);
  }, []);

  useEffect(() => {
    if (!pendingJumpBlockRef.current) return;
    const blockId = pendingJumpBlockRef.current;
    pendingJumpBlockRef.current = null;
    const raf = window.requestAnimationFrame(() => {
      focusAndHighlightBlock(blockId);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [effectiveEra?.id, mobileLaneFilter, viewMode, focusAndHighlightBlock]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const handleToggleSearch = useCallback(() => {
    setIsSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => {
          searchInputRef.current?.focus();
        }, 0);
      }
      return next;
    });
  }, []);

  const handleChangeFilters = useCallback((patch: Partial<FilterCriteria>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const handleOpenFineOrder = useCallback((groupId: string) => {
    setIsAnalyticsOpen(false);
    setIsBackupOpen(false);
    setOpenFineOrderId(groupId);
  }, []);

  const handleOpenAnalytics = useCallback(() => {
    setOpenFineOrderId(null);
    setIsBackupOpen(false);
    setIsAnalyticsOpen(true);
  }, []);

  const handleOpenBackup = useCallback(() => {
    setOpenFineOrderId(null);
    setIsAnalyticsOpen(false);
    setIsBackupOpen(true);
  }, []);

  const handleSelectEra = useCallback(
    (eraId: string) => {
      setActiveEra(eraId);
      setMobileLaneFilter('all');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [setActiveEra],
  );

  const handleJumpToActiveFocus = useCallback(() => {
    if (!activeFocusEra) return;
    setFilters(EMPTY_FILTERS);
    setActiveEra(activeFocusEra.id);
    setMobileLaneFilter('all');
    window.requestAnimationFrame(() => {
      const heading = document.getElementById(`era-heading-${activeFocusEra.id}`);
      heading?.scrollIntoView({ behavior: 'auto', block: 'start' });
      heading?.focus({ preventScroll: true });
    });
  }, [activeFocusEra, setActiveEra]);

  const handleJumpToBlock = useCallback(
    (blockId: string, eraId: string) => {
      if (!scopedEraIdSet.has(eraId)) return;
      // Clear blocking filters if the target block is currently filtered out
      if (hasActiveFilters && filteredBlockIdSet && !filteredBlockIdSet.has(blockId)) {
        setFilters(EMPTY_FILTERS);
      }
      setMobileLaneFilter('all');
      if (effectiveEra?.id !== eraId) {
        pendingJumpBlockRef.current = blockId;
        setActiveEra(eraId);
        return;
      }
      focusAndHighlightBlock(blockId);
    },
    [
      effectiveEra?.id,
      filteredBlockIdSet,
      focusAndHighlightBlock,
      hasActiveFilters,
      scopedEraIdSet,
      setActiveEra,
    ],
  );

  const handleSwitchSearchToAllEras = useCallback(() => {
    setSearchScope('all');
    setIsSearchOpen(true);
    const firstMatchingEra = allEras.find(
      (era) => (allErasFilterResult.matchingEraCounts[era.id] ?? 0) > 0,
    );
    if (firstMatchingEra && firstMatchingEra.id !== effectiveEra?.id) {
      setActiveEra(firstMatchingEra.id);
    }
  }, [allEras, allErasFilterResult.matchingEraCounts, effectiveEra?.id, setActiveEra]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  if (!effectiveEra) {
    return null;
  }

  const effectiveEraProgress = eraProgressById.get(effectiveEra.id);
  if (!effectiveEraProgress) {
    return null;
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link no-print">
        Skip to reading content
      </a>

      <Header
        title="Comic Manager"
        subtitle={dataset.subtitle}
        globalProgress={globalProgress}
        activeFocusEra={activeFocusEra}
        isSearchOpen={isSearchOpen}
        searchBarId={searchBarId}
        hasActiveFilters={hasActiveFilters}
        onJumpToActiveFocus={handleJumpToActiveFocus}
        onToggleSearch={handleToggleSearch}
        onOpenAnalytics={handleOpenAnalytics}
        onOpenBackup={handleOpenBackup}
        onPrint={handlePrint}
      />

      <SearchFilterBar
        id={searchBarId}
        isOpen={isSearchOpen}
        criteria={filters}
        searchScope={searchScope}
        activeEra={effectiveEra}
        allEras={allEras}
        sortedLanes={sortedLanes}
        scopedResult={currentEraFilterResult}
        allErasResult={allErasFilterResult}
        hasActiveFilters={hasActiveFilters}
        inputRef={searchInputRef}
        onChangeCriteria={handleChangeFilters}
        onChangeSearchScope={setSearchScope}
        onClearFilters={handleClearFilters}
        onJumpToEra={handleSelectEra}
        onClose={() => setIsSearchOpen(false)}
      />

      {storageWarnings.length > 0 && (
        <div className="storage-banner-wrap no-print" role="alert">
          <div className="alert alert--warning">
            <div className="storage-banner__text">
              {storageWarnings.map((warning) => (
                <span key={warning}>{warning}</span>
              ))}
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--icon"
              aria-label="Dismiss storage warning"
              onClick={dismissStorageWarnings}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </div>
      )}

      <div className="app-layout">
        <EraNav
          allEras={allEras}
          activeEraId={effectiveEra.id}
          eraProgressById={eraProgressById}
          sortedLanes={sortedLanes}
          fineOrderGroups={dataset.fineOrderGroups}
          readIssueSet={readIssueSet}
          matchingEraCounts={hasActiveFilters ? allErasFilterResult.matchingEraCounts : null}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebarCollapsed={() => setIsSidebarCollapsed((prev) => !prev)}
          onSelectEra={handleSelectEra}
          onOpenFineOrder={handleOpenFineOrder}
        />

        <main id="main-content" className="app-main">
          <SwimlaneBoard
            era={effectiveEra}
            eraProgress={effectiveEraProgress}
            blocksInEra={blocksInEra}
            allBlocks={dataset.blocks}
            convergences={eraConvergences}
            fineOrderGroups={eraFineOrderGroups}
            allFineOrderGroups={dataset.fineOrderGroups}
            sortedLanes={sortedLanes}
            linearOrder={linearOrder}
            viewMode={viewMode}
            linearScope={linearScope}
            mobileLaneFilter={mobileLaneFilter}
            highlightedBlockId={highlightedBlockId}
            hasActiveFilters={hasActiveFilters}
            filteredBlockIdSet={filteredBlockIdSet}
            allErasMatchingCount={allErasFilterResult.totalMatchingBlocks}
            readIssueSet={readIssueSet}
            laneById={laneById}
            eraById={eraById}
            issueById={issueById}
            blockById={blockById}
            blockProgressById={blockProgressById}
            fineOrderGroupById={fineOrderGroupById}
            homeBlockByIssueId={homeBlockByIssueId}
            neighborsByBlockId={neighborsByBlockId}
            scopedEraIdSet={scopedEraIdSet}
            onChangeViewMode={setViewMode}
            onChangeLinearScope={setLinearScope}
            onChangeMobileLaneFilter={setMobileLaneFilter}
            onClearFilters={handleClearFilters}
            onSwitchSearchToAllEras={handleSwitchSearchToAllEras}
            onToggleIssue={toggleIssue}
            onSetBlockRead={setBlockRead}
            onToggleSkip={toggleSkipBlock}
            onOpenFineOrder={handleOpenFineOrder}
            onJumpToBlock={handleJumpToBlock}
          />

          <PrintArchiveView
            dataset={dataset}
            allEras={allEras}
            sortedLanes={sortedLanes}
            globalProgress={globalProgress}
            eraProgressById={eraProgressById}
            blockProgressById={blockProgressById}
            issueById={issueById}
            laneById={laneById}
            homeBlockByIssueId={homeBlockByIssueId}
            readIssueSet={readIssueSet}
          />
        </main>
      </div>

      <footer className="app-footer no-print">
        <div className="app-footer__inner">
          <span>{dataset.title} · Zero-spoiler structural guide</span>
          <span className="font-mono tabular-nums">
            Dataset v{dataset.datasetVersion} · {allEras.length} eras · {globalProgress.total}{' '}
            unique issues
          </span>
        </div>
      </footer>

      <FineOrderDrawer
        group={activeFineOrderGroup}
        issueById={issueById}
        laneById={laneById}
        homeBlockByIssueId={homeBlockByIssueId}
        readIssueSet={readIssueSet}
        onToggleIssue={toggleIssue}
        onMarkIssuesRead={markIssuesRead}
        onClose={() => setOpenFineOrderId(null)}
      />

      <AnalyticsPanel
        isOpen={isAnalyticsOpen}
        globalProgress={globalProgress}
        allEras={allEras}
        sortedLanes={sortedLanes}
        eraProgressById={eraProgressById}
        laneProgressById={laneProgressById}
        activeEraId={effectiveEra.id}
        onJumpToEra={handleSelectEra}
        onClose={() => setIsAnalyticsOpen(false)}
      />

      <BackupModal
        isOpen={isBackupOpen}
        globalProgress={globalProgress}
        baselineIssueCount={dataset.defaultUserProgress.readIssueIds.length}
        eraById={eraById}
        onExportJson={exportJson}
        onPreviewImportJson={previewImportJson}
        onApplyImportedProgress={applyImportedProgress}
        onResetToBaseline={resetToDefault}
        onClearAllProgress={clearAllProgress}
        onClose={() => setIsBackupOpen(false)}
      />

      {/* Screen-reader polite status announcer */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Undoable toast notification */}
      {toast && (
        <div className="toast-region no-print" role="status" aria-live="polite">
          <div className="toast">
            <span>{toast.message}</span>
            <div className="toast__actions">
              {toast.undoSnapshot && (
                <button
                  type="button"
                  className="btn btn--outline btn--compact"
                  onClick={undoLastAction}
                >
                  Undo
                </button>
              )}
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                aria-label="Dismiss notification"
                onClick={dismissToast}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider dataset={DATASET}>
      <AppShell />
    </ProgressProvider>
  );
}
