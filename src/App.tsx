import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import rawDataset from '../data/chronology.json';
import { getEraConvergences } from './domain/dag';
import type { ChronologyDataset, Era, FineOrderGroup } from './domain/types';
import { EraNav } from './components/EraNav';
import { FineOrderDrawer } from './components/FineOrderDrawer';
import { Header } from './components/Header';
import { PrintMasthead } from './components/PrintMasthead';
import { SwimlaneBoard, type BoardViewMode } from './components/SwimlaneBoard';
import { ProgressProvider, useProgress } from './state/ProgressContext';

const DATASET = rawDataset as unknown as ChronologyDataset;

/**
 * Configurable vertical-slice era scope.
 * Phase 6 expands to all 12 eras simply by setting this to null (or including all era IDs)
 * with zero architectural changes to components or state calculations.
 */
export const ENABLED_ERA_IDS: readonly string[] | null = [
  'era-04-secret-invasion',
  'era-05-dark-reign',
];

export interface AppShellProps {
  enabledEraIds?: readonly string[] | null;
}

export function AppShell({ enabledEraIds = ENABLED_ERA_IDS }: AppShellProps) {
  const {
    dataset,
    progress,
    readIssueSet,
    globalProgress,
    eraProgressById,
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
    undoLastAction,
    dismissToast,
    dismissStorageWarnings,
  } = useProgress();

  const [viewMode, setViewMode] = useState<BoardViewMode>('swimlanes');
  const [mobileLaneFilter, setMobileLaneFilter] = useState<string>('all');
  const [openFineOrderId, setOpenFineOrderId] = useState<string | null>(null);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const pendingJumpBlockRef = useRef<string | null>(null);

  const allEras = useMemo(
    () => [...dataset.eras].sort((a, b) => a.order - b.order),
    [dataset.eras],
  );

  const scopedEras = useMemo(() => {
    if (!enabledEraIds) return allEras;
    const allowed = new Set(enabledEraIds);
    return allEras.filter((era) => allowed.has(era.id));
  }, [allEras, enabledEraIds]);

  const scopedEraIdSet = useMemo(
    () => new Set(scopedEras.map((era) => era.id)),
    [scopedEras],
  );

  const activeFocusEra = useMemo(() => {
    const flagged = scopedEras.find((era) => era.isActiveFocus) ?? allEras.find((era) => era.isActiveFocus);
    return flagged ?? scopedEras[0] ?? null;
  }, [allEras, scopedEras]);

  // Keep effective active era within the configured slice without corrupting full stored state.
  const effectiveEra: Era | null = useMemo(() => {
    if (scopedEraIdSet.has(progress.activeEraId)) {
      return eraById.get(progress.activeEraId) ?? scopedEras[0] ?? null;
    }
    return activeFocusEra ?? scopedEras[0] ?? null;
  }, [activeFocusEra, eraById, progress.activeEraId, scopedEraIdSet, scopedEras]);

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
      setMobileLaneFilter('all');
      if (effectiveEra?.id !== eraId) {
        pendingJumpBlockRef.current = blockId;
        setActiveEra(eraId);
        return;
      }
      focusAndHighlightBlock(blockId);
    },
    [effectiveEra?.id, focusAndHighlightBlock, scopedEraIdSet, setActiveEra],
  );

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const outsideReadEras = useMemo(() => {
    return allEras
      .filter((era) => !scopedEraIdSet.has(era.id))
      .map((era) => ({ era, progress: eraProgressById.get(era.id) }))
      .filter((entry) => Boolean(entry.progress && entry.progress.read > 0));
  }, [allEras, eraProgressById, scopedEraIdSet]);

  if (!effectiveEra) {
    return null;
  }

  const effectiveEraProgress = eraProgressById.get(effectiveEra.id);
  if (!effectiveEraProgress) {
    return null;
  }

  const isPartialScope = scopedEras.length < allEras.length;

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
        onJumpToActiveFocus={handleJumpToActiveFocus}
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

      <div className="app-layout">
        <EraNav
          scopedEras={scopedEras}
          allEras={allEras}
          activeEraId={effectiveEra.id}
          eraProgressById={eraProgressById}
          sortedLanes={sortedLanes}
          totalCanonicalIssues={globalProgress.total}
          onSelectEra={handleSelectEra}
        />

        <main id="main-content" className="app-main">
          <PrintMasthead
            title={dataset.title}
            subtitle={dataset.subtitle}
            globalProgress={globalProgress}
            activeEra={effectiveEra}
            skippedIssuesCount={globalProgress.skippedBlocks}
          />

          {isPartialScope && (
            <div className="scope-strip-mobile no-print">
              <span>
                Slice: {scopedEras.length} of {allEras.length} eras · Global counts all{' '}
                <span className="tabular-nums">{globalProgress.total}</span> issues
              </span>
              {outsideReadEras.map(({ era, progress: ep }) =>
                ep ? (
                  <span key={era.id} className="font-mono tabular-nums">
                    Era {era.code}: {ep.read}/{ep.total}
                  </span>
                ) : null,
              )}
            </div>
          )}

          <SwimlaneBoard
            era={effectiveEra}
            eraProgress={effectiveEraProgress}
            blocksInEra={blocksInEra}
            convergences={eraConvergences}
            fineOrderGroups={eraFineOrderGroups}
            sortedLanes={sortedLanes}
            linearOrder={linearOrder}
            viewMode={viewMode}
            mobileLaneFilter={mobileLaneFilter}
            highlightedBlockId={highlightedBlockId}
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
            onChangeMobileLaneFilter={setMobileLaneFilter}
            onToggleIssue={toggleIssue}
            onSetBlockRead={setBlockRead}
            onToggleSkip={toggleSkipBlock}
            onOpenFineOrder={setOpenFineOrderId}
            onJumpToBlock={handleJumpToBlock}
          />

          <p className="print-only print-footer">
            Zero-spoiler canonical checklist · Progress counts unique issue IDs once.
          </p>
        </main>
      </div>

      <footer className="app-footer no-print">
        <div className="app-footer__inner">
          <span>{dataset.title} · Zero-spoiler structural guide</span>
          <span className="font-mono tabular-nums">
            Dataset v{dataset.datasetVersion} · {globalProgress.total} unique issues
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
      <AppShell enabledEraIds={ENABLED_ERA_IDS} />
    </ProgressProvider>
  );
}
