---
name: bibliographic-verification
description: >-
  Confirm the real-world existence, launch year, volume numbering, issue type,
  and creator credits of Marvel comic publications. Use before accepting any
  series or issue into the canonical catalog.
---

# Bibliographic Verification

## Purpose
Verify that each cataloged comic exists exactly as specified and distinguish homonymous runs, renumberings, annuals, specials, one-shots, and decimal issues.

## Activation Conditions
- Processing entries from immutable raw transcripts into `research/catalog/bibliographic-catalog.json`.
- Reviewing candidate gap-fill additions such as `Avengers (2010) #29` or `Ultimate Fallout (2011) #1`.

## Required Inputs
- Candidate issue list and ranked source records from `source-research`.

## Operating Procedure
1. Confirm official series title and launch year (cover-date vs on-sale year documented explicitly).
2. Verify format (`ongoing`, `limited`, `one-shot`, `annual`, `special`, `giant-size`, `fcbd`).
3. Validate decimal issues (e.g., `#7.1–7.3`, `#12.1`, `#16.1`, `#24.1`, `#34.1–34.2`) and exact subtitles.
4. Distinguish colliding titles (e.g., `Secret War (2004)` vs `Secret Wars (2015)`; `New Avengers (2004/2010/2013)`).
5. Record confidence level (`verified`, `high`, `uncertain`).

## Required Tools
- Web search, `research/catalog/bibliographic-catalog.json` read/write tools.

## Constraints
- Never alter `research/sources/*`.
- Do not decide reading-order placement; verification establishes identity only.

## Output Format
Normalized series/issue verification fields with `sourceIds` and `confidence`.

## Acceptance Criteria
- Zero phantom issues (e.g., `World War Hulk #2.5` resolved to `#2–5`).
- All homonymous series carry distinct `seriesId` values including launch year.
