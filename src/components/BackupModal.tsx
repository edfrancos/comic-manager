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
 * Accessible Backup / Import / Export / Reset modal:
 * - Export downloads versioned JSON backup + optional copy to clipboard.
 * - Import supports both file upload and pasted JSON with preview validation.
 * - Reset/Clear use inline accessible role="alertdialog" confirmations (no window.confirm).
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
    setCopyMessage(`Downloaded ${filename}`);
  };

  const handleCopy = async () => {
    const jsonText = onExportJson();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(jsonText);
        setCopyMessage('Copied progress JSON to clipboard.');
      } else {
        setCopyMessage('Clipboard access unavailable; use Download JSON Backup instead.');
      }
    } catch {
      setCopyMessage('Clipboard copy blocked; use Download JSON Backup instead.');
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
      setImportResult({ ok: false, error: 'Could not read selected file.' });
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
        aria-label="Close backup and reading data dialog"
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
            <span className="eyebrow">Backup & Reading Data</span>
            <h2 id={titleId} className="modal__title">
              Export, Import & Reset
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label="Close backup dialog"
            onClick={handleClose}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="modal__body">
          <p className="meta-text">
            All reading progress persists locally in this browser (<span className="font-mono">localStorage</span>). No backend or account is used.
          </p>

          <section className="backup-section" aria-label="Export progress backup">
            <h3 className="eyebrow">Export</h3>
            <p className="meta-text font-mono tabular-nums">
              {globalProgress.read} unique issues read · {globalProgress.skippedBlocks} skipped
              block{globalProgress.skippedBlocks === 1 ? '' : 's'} · Schema v1.0.0
            </p>
            <div className="backup-actions">
              <button type="button" className="btn btn--primary btn--compact" onClick={handleDownload}>
                Download JSON Backup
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

          <section className="backup-section" aria-label="Import progress backup">
            <h3 className="eyebrow">Import (Validate Before Applying)</h3>
            <div className="backup-file-row">
              <label htmlFor={fileInputId} className="meta-text">
                Choose a <span className="font-mono">.json</span> backup file or paste JSON below:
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
              Paste progress backup JSON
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
                Validate Preview
              </button>
            </div>

            {importResult && !importResult.ok && (
              <div className="alert alert--danger" role="alert">
                <span>
                  Import could not be validated: {importResult.error} Your current progress was not
                  modified.
                </span>
              </div>
            )}

            {importResult && importResult.ok && (
              <div className="backup-preview" role="status" aria-live="polite">
                <p className="meta-text font-mono tabular-nums">
                  Ready to import: {importResult.progress.readIssueIds.length} read issues ·{' '}
                  {importResult.progress.skippedBlockIds.length} skipped blocks ·{' '}
                  {importResult.progress.preservedUnknownIds.length} unknown preserved
                </p>
                <p className="meta-text">
                  Active era:{' '}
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
                    Apply Imported Data
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline btn--compact"
                    onClick={() => setImportResult(null)}
                  >
                    Cancel Preview
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="backup-section" aria-label="Reset progress controls">
            <h3 className="eyebrow">Reset Controls</h3>
            {pendingReset === null ? (
              <div className="backup-actions">
                <button
                  type="button"
                  className="btn btn--secondary btn--compact"
                  onClick={() => setPendingReset('baseline')}
                >
                  Reset to Baseline ({baselineIssueCount} issues)
                </button>
                <button
                  type="button"
                  className="btn btn--danger-ghost btn--compact"
                  onClick={() => setPendingReset('clear')}
                >
                  Clear All Progress (0 issues)
                </button>
              </div>
            ) : (
              <div
                className="alert alert--warning"
                role="alertdialog"
                aria-modal="false"
                aria-label={
                  pendingReset === 'baseline'
                    ? 'Confirm reset to initial baseline'
                    : 'Confirm clear all progress'
                }
              >
                <div className="backup-confirm">
                  <p>
                    {pendingReset === 'baseline'
                      ? `Replace your current ${globalProgress.read} read issue(s) with the initial ${baselineIssueCount}-issue baseline?`
                      : `Clear all ${globalProgress.read} read issue(s) and ${globalProgress.skippedBlocks} skipped block(s) to 0?`}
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
