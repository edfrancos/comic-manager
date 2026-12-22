import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import type { Era, GlobalProgress, ProgressImportResult, UserProgress } from '../domain/types';

type PendingResetAction = null | 'baseline' | 'clear';

export interface BackupModalProps {
  isOpen: boolean;
  globalProgress: GlobalProgress;
  baselineIssueCount: number;
  eraById: ReadonlyMap<string, Era>;
  onExportJson: () => string;
  onPreviewImportJson: (rawText: string) => ProgressImportResult;
  onApplyImportedProgress: (imported: UserProgress) => void;
  onResetToBaseline: () => void;
  onClearAllProgress: () => void;
  onClose: () => void;
}

/**
 * Plain-English Backup & Reset modal (Export, Import preview, inline alertdialog reset).
 */
export function BackupModal({
  isOpen,
  globalProgress,
  baselineIssueCount,
  eraById,
  onExportJson,
  onPreviewImportJson,
  onApplyImportedProgress,
  onResetToBaseline,
  onClearAllProgress,
  onClose,
}: BackupModalProps) {
  const titleId = useId();
  const textareaId = useId();
  const fileInputId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const cancelConfirmBtnRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState<ProgressImportResult | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const [pendingReset, setPendingReset] = useState<PendingResetAction>(null);

  useEffect(() => {
    if (!isOpen) return;

    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (pendingReset) {
          setPendingReset(null);
        } else {
          onClose();
        }
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      returnFocusRef.current?.focus();
    };
  }, [isOpen, onClose, pendingReset]);

  useEffect(() => {
    if (pendingReset) {
      cancelConfirmBtnRef.current?.focus();
    }
  }, [pendingReset]);

  if (!isOpen) return null;

  const handleClose = () => {
    setPendingReset(null);
    setCopyMessage(null);
    onClose();
  };

  const handleDownload = () => {
    const jsonText = onExportJson();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `comic-manager-progress-v1-${dateStamp}.json`;
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setCopyMessage(`Saved ${filename}`);
  };

  const handleCopy = async () => {
    const jsonText = onExportJson();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(jsonText);
        setCopyMessage('Copied backup to clipboard.');
      } else {
        setCopyMessage('Clipboard unavailable; use Download Backup instead.');
      }
    } catch {
      setCopyMessage('Clipboard blocked; use Download Backup instead.');
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setImportText(content);
      setImportResult(onPreviewImportJson(content));
    };
    reader.onerror = () => {
      setImportResult({ ok: false, error: 'Could not read that file.' });
    };
    reader.readAsText(file);
  };

  const handleValidate = () => {
    setImportResult(onPreviewImportJson(importText));
  };

  const handleApplyImport = () => {
    if (!importResult?.ok) return;
    onApplyImportedProgress(importResult.progress);
    setImportText('');
    setImportResult(null);
    handleClose();
  };

  const handleConfirmReset = () => {
    if (pendingReset === 'baseline') {
      onResetToBaseline();
    } else if (pendingReset === 'clear') {
      onClearAllProgress();
    }
    setPendingReset(null);
    handleClose();
  };

  return (
    <div className="no-print">
      <button
        type="button"
        className="modal-backdrop"
        aria-label="Close backup"
        tabIndex={-1}
        onClick={handleClose}
      />

      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal__header">
          <div>
            <span className="eyebrow">Save & Restore</span>
            <h2 id={titleId} className="modal__title">
              Backup
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label="Close dialog"
            onClick={handleClose}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="modal__body">
          <p className="meta-text">
            Your reading progress stays on this device. No account or sign-in is needed.
          </p>

          <section className="backup-section" aria-label="Save backup">
            <h3 className="eyebrow">Save a Backup</h3>
            <p className="meta-text font-mono tabular-nums">
              {globalProgress.read} issues read · {globalProgress.skippedBlocks} block
              {globalProgress.skippedBlocks === 1 ? '' : 's'} skipped
            </p>
            <div className="backup-actions">
              <button type="button" className="btn btn--primary btn--compact" onClick={handleDownload}>
                Download Backup
              </button>
              <button type="button" className="btn btn--secondary btn--compact" onClick={handleCopy}>
                Copy JSON
              </button>
            </div>
            {copyMessage && (
              <p className="meta-text" role="status" aria-live="polite">
                {copyMessage}
              </p>
            )}
          </section>

          <section className="backup-section" aria-label="Restore backup">
            <h3 className="eyebrow">Restore from Backup</h3>
            <div className="backup-file-row">
              <label htmlFor={fileInputId} className="meta-text">
                Pick a <span className="font-mono">.json</span> backup file or paste it below:
              </label>
              <input
                id={fileInputId}
                type="file"
                accept=".json,application/json"
                className="file-input"
                onChange={handleFileChange}
              />
            </div>

            <label htmlFor={textareaId} className="sr-only">
              Paste backup JSON
            </label>
            <textarea
              id={textareaId}
              className="textarea"
              placeholder='{ "schemaVersion": "1.0.0", "readIssueIds": [] }'
              value={importText}
              onChange={(event) => {
                setImportText(event.target.value);
                setImportResult(null);
              }}
            />

            <div className="backup-actions">
              <button
                type="button"
                className="btn btn--secondary btn--compact"
                disabled={importText.trim().length === 0}
                onClick={handleValidate}
              >
                Preview Backup
              </button>
            </div>

            {importResult && !importResult.ok && (
              <div className="alert alert--danger" role="alert">
                <span>
                  That backup could not be read: {importResult.error} Your progress was not
                  changed.
                </span>
              </div>
            )}

            {importResult && importResult.ok && (
              <div className="backup-preview" role="status" aria-live="polite">
                <p className="meta-text font-mono tabular-nums">
                  {importResult.progress.readIssueIds.length} read issues ·{' '}
                  {importResult.progress.skippedBlockIds.length} skipped blocks
                  {importResult.progress.preservedUnknownIds.length > 0
                    ? ` · ${importResult.progress.preservedUnknownIds.length} extra kept`
                    : ''}
                </p>
                <p className="meta-text">
                  Starting era:{' '}
                  {eraById.get(importResult.progress.activeEraId)?.title ??
                    importResult.progress.activeEraId}
                </p>
                {importResult.warnings.length > 0 && (
                  <ul className="backup-warnings">
                    {importResult.warnings.map((warning) => (
                      <li key={warning} className="meta-text">
                        • {warning}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="backup-actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--compact"
                    onClick={handleApplyImport}
                  >
                    Restore Progress
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline btn--compact"
                    onClick={() => setImportResult(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="backup-section" aria-label="Reset progress">
            <h3 className="eyebrow">Reset</h3>
            {pendingReset === null ? (
              <div className="backup-actions">
                <button
                  type="button"
                  className="btn btn--secondary btn--compact"
                  onClick={() => setPendingReset('baseline')}
                >
                  Reset to Starter ({baselineIssueCount})
                </button>
                <button
                  type="button"
                  className="btn btn--danger-ghost btn--compact"
                  onClick={() => setPendingReset('clear')}
                >
                  Clear All (0)
                </button>
              </div>
            ) : (
              <div
                className="alert alert--warning"
                role="alertdialog"
                aria-modal="false"
                aria-label={
                  pendingReset === 'baseline' ? 'Confirm reset to starter progress' : 'Confirm clear all progress'
                }
              >
                <div className="backup-confirm">
                  <p>
                    {pendingReset === 'baseline'
                      ? `Reset your ${globalProgress.read} read issue(s) back to the starting ${baselineIssueCount} issues?`
                      : `Clear all ${globalProgress.read} read issue(s) and ${globalProgress.skippedBlocks} skipped block(s)?`}
                  </p>
                  <div className="backup-actions">
                    <button
                      ref={cancelConfirmBtnRef}
                      type="button"
                      className="btn btn--outline btn--compact"
                      onClick={() => setPendingReset(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className={
                        pendingReset === 'clear'
                          ? 'btn btn--danger btn--compact'
                          : 'btn btn--primary btn--compact'
                      }
                      onClick={handleConfirmReset}
                    >
                      {pendingReset === 'baseline' ? 'Confirm Reset' : 'Confirm Clear All'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="modal__footer">
          <button type="button" className="btn btn--secondary btn--compact" onClick={handleClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
