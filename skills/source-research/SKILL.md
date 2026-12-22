---
name: source-research
description: >-
  Locate, evaluate, and rank authoritative bibliographic sources for Marvel
  comic series, issues, annuals, specials, and creator credits. Use when
  verifying uncertain titles, release years, or omitted publications.
---

# Source Research

## Purpose
Gather reliable, ranked bibliographic evidence from official publisher pages and established comic databases before normalizing catalog entries.

## Activation Conditions
- A raw guide entry is ambiguous, incomplete, homonymous, or potentially erroneous.
- A pre-audited addition or suspected omission requires external verification.

## Required Inputs
- Raw citation string from `research/sources/`.
- Suspected title, volume/year, issue range, or creator clues.

## Operating Procedure
1. Classify candidate sources by reliability tier (Tier 1: Marvel official / GCD; Tier 2: Marvel Database Fandom / Wikipedia; Tier 3: League of Comic Geeks / MyComicShop / editorial reading guides).
2. Query at least two independent sources when resolving disputed numbering, launch year, or series identity.
3. Record exact URL, publication/cover date distinction, source tier, and access date in `research/evidence/sources.json`.
4. Mark unresolved items explicitly with `confidence: "low"` and note conflicting evidence rather than guessing.

## Required Tools
- Web search (`google_search`), file read/write tools.

## Constraints
- Never invent URLs, publication dates, or issue numbers.
- Do not mix narrative plot summaries into public metadata.

## Output Format
JSON entries conforming to `research/evidence/sources.json` with `id`, `title`, `url`, `tier`, `verifiedAt`, and `notes`.

## Acceptance Criteria
- Every non-trivial bibliographic correction or addition cites at least one Tier 1 or Tier 2 source (or two Tier 3 corroborating sources).
