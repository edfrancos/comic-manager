# Maintenance Guide: Updating the Chronology

Because `data/chronology.json` is strictly decoupled from `src/components/`, adding issues, updating block notes, adjusting reading orders, or adding new eras never requires rewriting React components.

## 1. Non-Negotiable Rules Before Editing

1. **Preserve Immutable Sources:** Never edit or delete files under `research/sources/`.
2. **Maintain Single Canonical Identity:** Every issue exists exactly once in `data/chronology.json` (`issues[]`). Cross-lane relevance uses `laneIds[]` and `sharedLaneRefs[]` rather than duplicating issue records.
3. **Preserve Historical IDs:** Never silently delete or rename an existing ID recorded in `data/id-registry.json`. If an ID must be consolidated or renamed, keep the old ID mapped in `data/chronology.json` under `idAliases` (`"old-id": "new-id"`).
4. **Keep Public Fields Spoiler-Free:** Place narrative continuity reasoning solely in `research/evidence/editorial-decisions.md`. Use neutral structural wording in `data/chronology.json`.
5. **Respect User Scope & Baseline:** Keep the Ultimate block bounded to Hickman's core trunk (unless the user explicitly changes scope), preserve complete reading blocks, and keep `defaultUserProgress` untouched unless explicitly requested.

## 2. Standard Update Workflow

1. **Bibliographic Verification (`marvel-bibliographic-researcher`)**
   - Add verified series/issue records to `research/catalog/bibliographic-catalog.json` using deterministic `<series-slug>-<launch-year>-<issue-num>` IDs.
   - Cite sources in `research/evidence/sources.json`, log changes in `research/evidence/anomalies-and-additions.md`, and update `research/evidence/traceability-map.json`.
   - Confirm zero wiki markup artifacts and normalized deduplicated creator arrays.
2. **Chronology Update (`marvel-continuity-architect`)**
   - Update `data/chronology.json` (`issues[]`, `blocks[]`, `dependencies[]`, `convergences[]`, `fineOrderGroups[]`) and bump `datasetVersion` (patch for metadata fixes, minor for additive issues/blocks, major for breaking reorganizations).
   - Snapshot all new canonical IDs into `data/id-registry.json` (append-only for existing IDs).
   - Document internal editorial rationale in `research/evidence/editorial-decisions.md`.
3. **Run Deterministic Gates**
   ```bash
   npm run hook:dataset
   npm run hook:chronology
   npm run hook:spoilers
   npm run hook:progress
   ```
4. **Independent Editorial Audit (`editorial-integrity-auditor`)**
   - Audit every new/modified public string for explicit or implicit spoilers and confirm traceability and scope discipline.
5. **Regression Tests & Release Gate (`qa-engineer`)**
   - Update any pinned count assertions in `tests/unit/dataset-integrity.test.ts` (and `tests/e2e/app.spec.ts` if baseline totals changed intentionally).
   - Run `npm run hook:pre-release` and commit with `Research:`, `Data:`, `Tests:`, and `Docs:` prefixes.
