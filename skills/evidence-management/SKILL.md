---
name: evidence-management
description: >-
  Maintain structured traceability, errata logs, source references, and
  internal editorial justifications separated cleanly from public app data.
  Use when documenting additions, corrections, exclusions, or uncertainty.
---

# Evidence Management

## Purpose
Ensure every editorial, bibliographic, and scope decision is auditable without leaking internal notes or spoilers into public application assets.

## Activation Conditions
- Resolving an erratum, duplicate, omission, or scope dispute.
- Recording the rationale behind a reading-order dependency edge.

## Required Inputs
- Source IDs, raw transcript references, decision rationale, and affected canonical IDs.

## Operating Procedure
1. Log anomalies, corrections, candidate additions, and out-of-scope exclusions in `research/evidence/anomalies-and-additions.md`.
2. Record 1-to-1 raw-entry mapping in `research/evidence/traceability-map.json`.
3. Store continuity reasoning exclusively in `research/evidence/editorial-decisions.md`.
4. Confirm zero references from `data/`, `src/`, or `public/` point back to `research/`.

## Required Tools
- File read/write tools, JSON validation scripts.

## Constraints
- Immutable `research/sources/*` files are cited by filename/section only and never modified.
- Explicitly label uncertain items instead of hiding gaps.

## Output Format
Structured Markdown tables and JSON mappings under `research/evidence/`.

## Acceptance Criteria
- Every raw entry in Guide A, Guide B, and user pre-audits maps to canonical IDs or a documented disposition.
