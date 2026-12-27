import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import rawDataset from '../data/chronology.json';
import { applyFilters } from './domain/filter';
import type {
  Act,
  ChronologyDataset,
  Era,
  FilterCriteria,
  FineOrderGroup,
  Issue,
  ProgressSummary,
} from './domain/types';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { BackupModal } from './components/BackupModal';
import { FineOrderDrawer } from './components/FineOrderDrawer';
import { Header } from './components/Header';
import { MobileBottomNav, type MainNavTab } from './components/MobileBottomNav';
import { PrintArchiveView } from './components/PrintArchiveView';
import { SagaView } from './components/SagaView';
import { SearchView } from './components/SearchView';
import { TimelineView } from './components/TimelineView';
import { UpNextBanner } from './components/UpNextBanner';
import { VolumeSheet } from './components/VolumeSheet';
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

export function AppShell() {
  const {
    dataset,
    progress,
    readIssueSet,
    skippedBlockSet,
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

  const [activeTab, setActiveTab] = useState<MainNavTab>('saga');
  const [filters, setFilters] = useState<FilterCriteria>(EMPTY_FILTERS);

  const [selectedVolumeId, setSelectedVolumeId] = useState<string | null>(null);
  const [openFineOrderId, setOpenFineOrderId] = useState<string | null>(null);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const pendingJumpRef = useRef<string | null>(null);

  const allEras = useMemo(
    () => [...dataset.eras].sort((a, b) => a.order - b.order),
    [dataset.eras],
  );

  const acts = useMemo<readonly Act[]>(() => {
    if (dataset.acts && dataset.acts.length > 0) {
      return [...dataset.acts].sort((a, b) => a.order - b.order);
    }
    return [];
  }, [dataset.acts]);

  const actById = useMemo(() => {
    const map = new Map<string, Act>();
    for (const act of acts) {
      map.set(act.id, act);
    }
    return map;
  }, [acts]);

  // Deduplicated unique-issue progress per Act computed strictly from canonical issue IDs.
  const actProgressById = useMemo(() => {
    const map = new Map<string, ProgressSummary>();
    for (const act of acts) {
      const actEraSet = new Set(act.eraIds);
      const uniqueIssues = new Set<string>();
      for (const block of dataset.blocks) {
        if (actEraSet.has(block.eraId)) {
          for (const issueId of block.issueIds) {
            uniqueIssues.add(issueId);
          }
        }
      }
      const total = uniqueIssues.size;
      let read = 0;
      for (const issueId of uniqueIssues) {
        if (readIssueSet.has(issueId)) read += 1;
      }
      const remaining = total - read;
      const ratio = total === 0 ? 0 : read / total;
      const percent = total === 0 ? 0 : Math.round(ratio * 100);
      map.set(act.id, { total, read, remaining, percent, ratio });
    }
    return map;
  }, [acts, dataset.blocks, readIssueSet]);

  const activeFocusEra = useMemo(() => {
    return allEras.find((era) => era.isActiveFocus) ?? allEras[0] ?? null;
  }, [allEras]);

  const activeFocusAct = useMemo(() => {
    if (!activeFocusEra?.actId) return acts[0] ?? null;
    return actById.get(activeFocusEra.actId) ?? acts[0] ?? null;
  }, [actById, activeFocusEra, acts]);

  const effectiveEra: Era | null = useMemo(() => {
    return eraById.get(progress.activeEraId) ?? activeFocusEra ?? allEras[0] ?? null;
  }, [activeFocusEra, allEras, eraById, progress.activeEraId]);

  const activeAct: Act | null = useMemo(() => {
    if (effectiveEra?.actId) {
      return actById.get(effectiveEra.actId) ?? acts[0] ?? null;
    }
    return acts[0] ?? null;
  }, [actById, acts, effectiveEra]);

  const erasInActiveAct = useMemo(() => {
    if (!activeAct) return allEras;
    const allowed = new Set(activeAct.eraIds);
    return allEras.filter((era) => allowed.has(era.id));
  }, [activeAct, allEras]);

  const blocksInEra = useMemo(() => {
    if (!effectiveEra) return [];
    return dataset.blocks.filter((block) => block.eraId === effectiveEra.id);
  }, [dataset.blocks, effectiveEra]);

  const eraFineOrderGroups = useMemo(() => {
    if (!effectiveEra) return [];
    return effectiveEra.fineOrderGroupIds
      .map((id) => fineOrderGroupById.get(id))
      .filter((g): g is FineOrderGroup => g !== undefined);
  }, [effectiveEra, fineOrderGroupById]);

  const hasActiveFilters = isFilterActive(filters);
  const searchResult = useMemo(
    () =>
      applyFilters(dataset, progress, {
        ...filters,
        eraId: 'all',
      }),
    [dataset, filters, progress],
  );

  const selectedVolume = selectedVolumeId ? (blockById.get(selectedVolumeId) ?? null) : null;
  const selectedVolumeLane = selectedVolume ? (laneById.get(selectedVolume.laneId) ?? null) : null;
  const selectedVolumeEra = selectedVolume ? (eraById.get(selectedVolume.eraId) ?? null) : null;
  const selectedVolumeProgress = selectedVolume
    ? (blockProgressById.get(selectedVolume.id) ?? null)
    : null;
  const selectedVolumeIssues = useMemo(() => {
    if (!selectedVolume) return [];
    return selectedVolume.issueIds
      .map((id) => issueById.get(id))
      .filter((issue): issue is Issue => issue !== undefined);
  }, [issueById, selectedVolume]);
  const selectedVolumeFineGroups = useMemo(() => {
    if (!selectedVolume) return [];
    return selectedVolume.fineOrderGroupIds
      .map((id) => fineOrderGroupById.get(id))
      .filter((g): g is FineOrderGroup => g !== undefined);
  }, [fineOrderGroupById, selectedVolume]);
  const selectedVolumeNeighbors = selectedVolume
    ? (neighborsByBlockId.get(selectedVolume.id) ?? null)
    : null;

  const activeFineOrderGroup = openFineOrderId
    ? (fineOrderGroupById.get(openFineOrderId) ?? null)
    : null;

  useEffect(() => {
    if (!pendingJumpRef.current) return;
    const blockId = pendingJumpRef.current;
    pendingJumpRef.current = null;
    const raf = window.requestAnimationFrame(() => {
      const target = document.getElementById(blockId);
      if (target) {
        target.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
      setHighlightedBlockId(blockId);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedBlockId((current) => (current === blockId ? null : current));
        highlightTimerRef.current = null;
      }, 2200);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab, effectiveEra?.id]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const closeAllOverlays = useCallback(() => {
    setSelectedVolumeId(null);
    setOpenFineOrderId(null);
    setIsAnalyticsOpen(false);
    setIsBackupOpen(false);
    setIsMoreOpen(false);
  }, []);

  const handleSelectTab = useCallback((tab: MainNavTab) => {
    setIsMoreOpen(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectAct = useCallback(
    (actId: string) => {
      const act = actById.get(actId);
      if (!act) return;
      // Preserve active focus era when choosing its Act; otherwise select first chapter.
      const preferred =
        activeFocusEra && act.eraIds.includes(activeFocusEra.id)
          ? activeFocusEra.id
          : act.eraIds[0];
      if (preferred) {
        setActiveEra(preferred);
      }
      setActiveTab('saga');
    },
    [actById, activeFocusEra, setActiveEra],
  );

  const handleSelectEra = useCallback(
    (eraId: string) => {
      setActiveEra(eraId);
      setActiveTab('saga');
    },
    [setActiveEra],
  );

  const handleContinue = useCallback(() => {
    if (!activeFocusEra) return;
    closeAllOverlays();
    setActiveEra(activeFocusEra.id);
    setActiveTab('saga');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeFocusEra, closeAllOverlays, setActiveEra]);

  const handleOpenVolume = useCallback((blockId: string) => {
    setIsMoreOpen(false);
    setIsAnalyticsOpen(false);
    setIsBackupOpen(false);
    setOpenFineOrderId(null);
    setSelectedVolumeId(blockId);
  }, []);

  const handleOpenFineOrder = useCallback((groupId: string) => {
    setIsMoreOpen(false);
    setIsAnalyticsOpen(false);
    setIsBackupOpen(false);
    setSelectedVolumeId(null);
    setOpenFineOrderId(groupId);
  }, []);

  const handleOpenAnalytics = useCallback(() => {
    setIsMoreOpen(false);
    setSelectedVolumeId(null);
    setOpenFineOrderId(null);
    setIsBackupOpen(false);
    setIsAnalyticsOpen(true);
  }, []);

  const handleOpenBackup = useCallback(() => {
    setIsMoreOpen(false);
    setSelectedVolumeId(null);
    setOpenFineOrderId(null);
    setIsAnalyticsOpen(false);
    setIsBackupOpen(true);
  }, []);

  const handleJumpToVolume = useCallback(
    (blockId: string, eraId: string) => {
      pendingJumpRef.current = blockId;
      setActiveEra(eraId);
      setActiveTab('saga');
      setSelectedVolumeId(blockId);
    },
    [setActiveEra],
  );

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  if (!effectiveEra || !activeAct) {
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
        activeTab={activeTab}
        globalProgress={globalProgress}
        onSelectTab={handleSelectTab}
        onOpenAnalytics={handleOpenAnalytics}
        onOpenBackup={handleOpenBackup}
        onPrint={handlePrint}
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

      <main id="main-content" className="app-main">
        {activeTab !== 'search' && (
          <UpNextBanner
            activeFocusEra={activeFocusEra}
            activeFocusAct={activeFocusAct}
            viewingEra={effectiveEra}
            globalProgress={globalProgress}
            linearOrder={linearOrder}
            fineOrderGroupById={fineOrderGroupById}
            issueById={issueById}
            readIssueSet={readIssueSet}
            skippedBlockSet={skippedBlockSet}
            onToggleIssue={toggleIssue}
            onOpenFineOrder={handleOpenFineOrder}
            onResumeFocusEra={handleContinue}
            onOpenAnalytics={handleOpenAnalytics}
          />
        )}

        {activeTab === 'saga' && (
          <SagaView
            acts={acts}
            activeAct={activeAct}
            erasInAct={erasInActiveAct}
            activeEra={effectiveEra}
            activeEraProgress={effectiveEraProgress}
            blocksInEra={blocksInEra}
            eraFineOrderGroups={eraFineOrderGroups}
            actProgressById={actProgressById}
            eraProgressById={eraProgressById}
            blockProgressById={blockProgressById}
            laneById={laneById}
            issueById={issueById}
            highlightedBlockId={highlightedBlockId}
            onSelectAct={handleSelectAct}
            onSelectEra={handleSelectEra}
            onOpenVolume={handleOpenVolume}
            onOpenFineOrder={handleOpenFineOrder}
          />
        )}

        {activeTab === 'timeline' && (
          <TimelineView
            activeAct={activeAct}
            activeEra={effectiveEra}
            allEras={allEras}
            allBlocks={dataset.blocks}
            allConvergences={dataset.convergences}
            sortedLanes={sortedLanes}
            linearOrder={linearOrder}
            laneById={laneById}
            eraById={eraById}
            issueById={issueById}
            blockProgressById={blockProgressById}
            fineOrderGroupById={fineOrderGroupById}
            onOpenVolume={handleOpenVolume}
            onSetBlockRead={setBlockRead}
            onOpenFineOrder={handleOpenFineOrder}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            criteria={filters}
            allEras={allEras}
            sortedLanes={sortedLanes}
            blockById={blockById}
            blockProgressById={blockProgressById}
            laneById={laneById}
            issueById={issueById}
            filterResult={searchResult}
            hasActiveFilters={hasActiveFilters}
            onChangeCriteria={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            onClearFilters={() => setFilters(EMPTY_FILTERS)}
            onOpenVolume={handleOpenVolume}
            onJumpToChapter={handleSelectEra}
          />
        )}

        <PrintArchiveView
          dataset={dataset}
          acts={acts}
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

      <footer className="app-footer no-print">
        <div className="app-footer__inner">
          <span>Marvel Saga · Zero spoilers</span>
          <span className="font-mono tabular-nums">
            {acts.length} acts · {allEras.length} chapters · {globalProgress.total} unique issues
          </span>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        isMoreOpen={isMoreOpen}
        allCrossovers={dataset.fineOrderGroups}
        readIssueSet={readIssueSet}
        onContinue={handleContinue}
        onSelectTab={handleSelectTab}
        onToggleMore={() => setIsMoreOpen((prev) => !prev)}
        onCloseMore={() => setIsMoreOpen(false)}
        onOpenStats={handleOpenAnalytics}
        onOpenBackup={handleOpenBackup}
        onPrint={handlePrint}
        onOpenCrossover={handleOpenFineOrder}
      />

      <VolumeSheet
        block={selectedVolume}
        lane={selectedVolumeLane}
        era={selectedVolumeEra}
        progress={selectedVolumeProgress}
        issues={selectedVolumeIssues}
        fineOrderGroups={selectedVolumeFineGroups}
        neighbors={selectedVolumeNeighbors}
        readIssueSet={readIssueSet}
        laneById={laneById}
        issueById={issueById}
        blockById={blockById}
        eraById={eraById}
        homeBlockByIssueId={homeBlockByIssueId}
        onToggleIssue={toggleIssue}
        onSetBlockRead={setBlockRead}
        onToggleSkip={toggleSkipBlock}
        onOpenFineOrder={handleOpenFineOrder}
        onJumpToVolume={handleJumpToVolume}
        onClose={() => setSelectedVolumeId(null)}
      />

      <FineOrderDrawer
        group={activeFineOrderGroup}
        allGroups={dataset.fineOrderGroups}
        issueById={issueById}
        laneById={laneById}
        homeBlockByIssueId={homeBlockByIssueId}
        readIssueSet={readIssueSet}
        onSelectGroup={setOpenFineOrderId}
        onToggleIssue={toggleIssue}
        onMarkIssuesRead={markIssuesRead}
        onClose={() => setOpenFineOrderId(null)}
      />

      <AnalyticsPanel
        isOpen={isAnalyticsOpen}
        globalProgress={globalProgress}
        acts={acts}
        actProgressById={actProgressById}
        allEras={allEras}
        sortedLanes={sortedLanes}
        eraProgressById={eraProgressById}
        laneProgressById={laneProgressById}
        activeEraId={effectiveEra.id}
        onJumpToAct={handleSelectAct}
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

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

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
