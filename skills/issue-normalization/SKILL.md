---
name: issue-normalization
description: >-
  Convert heterogeneous raw comic citations and ranges into canonical,
  persistent issue records with deterministic slug IDs. Use when transforming
  raw transcripts into the normalized bibliographic catalog.
---

# Issue Normalization

## Purpose
Produce deterministic, collision-free canonical records from shorthand ranges, aliases, and inconsistent raw labels.

## Activation Conditions
- Expanding ranges such as `New Avengers #50-54` or `AvX #4`.
- Reconciling repeated appearances across Guide A, Guide B, and pre-audited additions.

## Required Inputs
- Verified series metadata and raw transcript lines from `research/sources/`.

## Operating Procedure
1. Expand shorthand series aliases (e.g., `AvX` -> `Avengers vs. X-Men (2012)`, `FF` -> `FF (2011)`).
2. Assign canonical `seriesId` format: `<slug>-<launch-year>` (e.g., `mighty-avengers-2007`, `new-avengers-2013`).
3. Assign canonical `issueId` format: `<seriesId>-<normalized-number>` (dots become `-pt-`, e.g., `fear-itself-2011-7-pt-1`, `avengers-2010-12-pt-1`; one-shots default to `-1` or `-0`).
4. Expand every range into individual atomic issue records.
5. Deduplicate by `issueId`, merging `rawSources[]` and `contexts[]` instead of creating second records.

## Required Tools
- Node/Python normalization scripts, JSON schema validation.

## Constraints
- Never reuse or reassign an `issueId` once recorded in `data/id-registry.json`.
- Preserve original raw label in `research/evidence/traceability-map.json`.

## Output Format
Normalized records conforming to `schemas/catalog.schema.json`.

## Acceptance Criteria
- 100% unique `issueId` values across the entire catalog.
- Every raw token expands cleanly to atomic issues or documented exclusion.
