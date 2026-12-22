/**
 * Pure presentation label & token-mapping helpers.
 * Maps domain enum values strictly to neutral, spoiler-free UI strings and CSS keys.
 */

import type {
  BlockStatus,
  ColorToken,
  FineOrderRole,
  IssueClassification,
  LaneShape,
} from '../domain/types';

export type LaneCssKey = 'bendis' | 'hickman' | 'origins';

export function getLaneCssKey(colorToken: ColorToken): LaneCssKey {
  switch (colorToken) {
    case 'crimson':
      return 'bendis';
    case 'gold':
      return 'hickman';
    case 'cerulean':
      return 'origins';
  }
}

export function getLanePrintGlyph(shape: LaneShape): string {
  switch (shape) {
    case 'square':
      return '■';
    case 'diamond':
      return '◆';
    case 'circle':
      return '●';
  }
}

export function getClassificationLabel(classification: IssueClassification): string {
  switch (classification) {
    case 'core':
      return 'Core';
    case 'essential-precursor':
      return 'Precursor';
    case 'volume-completion':
      return 'Completion';
    case 'necessary-tie-in':
      return 'Tie-In';
    case 'optional':
      return 'Optional Extra';
  }
}

export function getFineOrderRoleLabel(role: FineOrderRole): string {
  switch (role) {
    case 'prologue':
      return 'Prologue';
    case 'core-event':
      return 'Main Event';
    case 'tie-in':
      return 'Tie-In';
    case 'parallel-chapter':
      return 'Parallel Chapter';
    case 'epilogue':
      return 'Epilogue';
  }
}

export function getStatusLabel(status: BlockStatus): string {
  switch (status) {
    case 'unread':
      return 'Unread';
    case 'in-progress':
      return 'In Progress';
    case 'completed':
      return 'Completed';
    case 'skipped':
      return 'Skipped';
  }
}

export function getStatusIcon(status: BlockStatus): string {
  switch (status) {
    case 'unread':
      return '○';
    case 'in-progress':
      return '◐';
    case 'completed':
      return '✓';
    case 'skipped':
      return '–';
  }
}

export function getStatusCssKey(status: BlockStatus): 'unread' | 'progress' | 'completed' | 'skipped' {
  if (status === 'in-progress') return 'progress';
  return status;
}

export function getBlockPrintMarker(status: BlockStatus): string {
  if (status === 'completed') return '[x]';
  if (status === 'skipped') return '[–]';
  return '[ ]';
}

export function getIssuePrintMarker(isRead: boolean, isBlockSkipped: boolean): string {
  if (isRead) return '[x]';
  if (isBlockSkipped) return '[–]';
  return '[ ]';
}

export function isStepRequired(classification: IssueClassification): boolean {
  return classification === 'core' || classification === 'essential-precursor';
}
