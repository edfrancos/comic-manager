# Immutable User Preferences & Prior Audit Baseline

> Source: Verbatim specification supplied by the user on 2026-12-22. Do NOT alter.

## Strict Rules and User Preferences

1. **ZERO SPOILERS**: No spoilers in titles, descriptions, notes, tooltips, or arc/event summaries.
2. **Complete volumes / no partial reads**: Do not ask the user to read isolated single issues only for a cameo or minor crossover (for example, Hickman's guide only asked for panels from Mighty Avengers #13 and #18, but the user read from #1 for complete context). Group series into complete reading blocks or volumes and only interleave issue-by-issue when a crossover strictly requires it.
3. **Solid foundations and origins**: Detect and fill gaps left by the original infographics (e.g., key origin miniseries such as *The Sentry* and *Ares*).
4. **Bounded Ultimate Universe**: For Hickman's Ultimate block, limit scope strictly to the core trunk required to understand his saga, without expanding the whole Ultimate Universe.
5. **Exact initial reading state**:
   - Already read: `S.H.I.E.L.D. (2010) Vol. 1 (#1-6)` and `Mighty Avengers (2007) #1-19` (25 unique issues total).
   - Keep all pre-Mighty Avengers eras organized and saved to read later, while currently closing *Secret Invasion* and moving forward.

## Defined 3-Level Chronological Architecture

- **Level 1 - Eras**: Origins, Disassembled & House of M, Civil War, The Initiative, Secret Invasion, Dark Reign, Siege, Heroic Age, Fear Itself, Avengers vs. X-Men, Marvel NOW! / Hickman, Secret Wars.
- **Level 2 - Lanes / Volume Blocks**: Parallel lanes within each era (Bendis / Avengers, Hickman, Origins / Extras), grouped in complete reading blocks so reading momentum is preserved.
- **Level 3 - Fine Order (Issue-by-Issue)**: Expandable strictly on real crossovers where exact reading order matters (Secret Invasion, Siege, Infinity, Time Runs Out).

## Prior Audit & Pre-Approved Additions

- **Column 0 (Origins / Prior Dossiers, 2000-2006)**:
  - *The Sentry (2000) #1-5* + the 5 one-shots from 2001 (*Sentry/Fantastic Four*, *Sentry/Hulk*, *Sentry/Spider-Man*, *Sentry/X-Men*, *Sentry vs. The Void*).
  - *Secret War (2004-2005) #1-5*.
  - *Ares (2006) #1-5* (*Ares: God of War*).
- **Additions in Era 1 (Disassembled & House of M)**:
  - *The Sentry (2005) #1-8* (*Reborn*, after *New Avengers #10*).
  - *Giant-Size Spider-Woman #1* (alongside *New Avengers #11-15*).
- **Errata spotted in the original Bendis infographic (correct in dataset)**:
  - `World War Hulk #2.5` -> corresponds to `World War Hulk #2-5`.
  - `New Avengers #51-54` appears repeated in the *Dark Reign* column.
  - `Avengers: The Initiative #33-35` appears overlapping in *Siege* (only `#35` was missing).

## Confirmed Execution Decisions (User Q&A, 2026-12-22)

- **Repository name**: `edfrancos/comic-manager` (renamed from `edfrancos/Comic-Manager-`).
- **Language**: English for everything (UI, spoiler-free notes, docs, code, tests, commits).
- **Feature scope**: Full Part 1 + Part 2 feature set.
- **Commit convention**: Structured prefixes (`Chore:`, `Agents:`, `Docs:`, `Research:`, `Data:`, `Core:`, `UI:`, `Tests:`).
