# Bibliographic Anomalies, Errata, Additions & Disambiguations

> **Phase 1 Editorial Evidence** — Compiled by `marvel-bibliographic-researcher` (`2026-12-22`).  
> All entries are strictly bibliographic and spoiler-free. Canonical source citations map to [`sources.json`](./sources.json).

---

## 1. Errata Corrected & Infographic Duplicates Removed

| ID | Category | Raw / Infographic Anomaly | Resolution Applied | Canonical Issue IDs | Sources |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ERR-01** | Erratum Corrected | Original Bendis infographic listed `World War Hulk #2.5` | Confirmed no `#2.5` exists; shorthand `#2-5` normalized to atomic issues `#2`, `#3`, `#4`, `#5`. | `world-war-hulk-2007-2` through `world-war-hulk-2007-5` | `src-user-pre-audits`, `src-mf-wwh`, `src-wiki-wwh` |
| **ERR-02** | Duplicate Removed | Original Bendis infographic repeated `New Avengers #51-54` in the *Dark Reign* column | Deduplicated so `New Avengers (2004) #50-54` appear exactly once in the catalog. | `new-avengers-2004-51` through `new-avengers-2004-54` | `src-user-pre-audits`, `src-guide-a`, `src-mf-api` |
| **ERR-03** | Duplicate Removed | Original Bendis infographic overlapped `Avengers: The Initiative #33-35` in *Siege* (with `#35` missing from one listing) | Normalized cleanly into `#33-34` and `#35`; each issue appears exactly once. | `avengers-the-initiative-2007-33` through `avengers-the-initiative-2007-35` | `src-user-pre-audits`, `src-guide-a`, `src-mf-api` |
| **DUP-01** | Cross-Guide Merge | `Mighty Avengers (2007) #13` and `#18` appear in both Guide A (*4. Secret Invasion*) and Guide B (*2. Secret Warriors*, Fury scenes) | Stored once each with merged `guideAppearances[]` (`guide-a` + `guide-b`). Rule 2 mandates full-volume context (`#1-19` already in user baseline). | `mighty-avengers-2007-13`, `mighty-avengers-2007-18` | `src-guide-a`, `src-guide-b`, `src-user-pre-audits`, `src-mf-api` |
| **DUP-02** | Cross-Guide Merge | `Secret War (2004-2005) #1-5` appears in both Column 0 Pre-Audit (*Origins*) and Guide A (*1. Disassembled & House of M*) | Single canonical identity (`secret-war-2004`) shared across `user-pre-audit-era0` and `guide-a` in `guideAppearances[]`. | `secret-war-2004-1` through `secret-war-2004-5` | `src-user-pre-audits`, `src-guide-a`, `src-mf-secret-war` |

---

## 2. Pre-Approved User Additions (Column 0 & Era 1)

| ID | Target Era / Context | Publication | Issue Count | Canonical Series ID | Classification | Sources |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **ADD-01** | Column 0 (Origins, 2000–2006) | *The Sentry (2000) #1–5* | 5 | `the-sentry-2000` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-api`, `src-wiki-sentry` |
| **ADD-02** | Column 0 (Origins, 2001) | *Sentry/Fantastic Four (2001) #1* | 1 | `sentry-fantastic-four-2001` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-api`, `src-wiki-sentry` |
| **ADD-03** | Column 0 (Origins, 2001) | *Sentry/Hulk (2001) #1* | 1 | `sentry-hulk-2001` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-api`, `src-wiki-sentry` |
| **ADD-04** | Column 0 (Origins, 2001) | *Sentry/Spider-Man (2001) #1* | 1 | `sentry-spider-man-2001` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-api`, `src-wiki-sentry` |
| **ADD-05** | Column 0 (Origins, 2001) | *Sentry/X-Men (2001) #1* | 1 | `sentry-x-men-2001` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-api`, `src-wiki-sentry` |
| **ADD-06** | Column 0 (Origins, 2001) | *Sentry vs. The Void (2001) #1* (Marvel Database: *Sentry/The Void Vol. 1 #1*) | 1 | `sentry-vs-the-void-2001` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-sentry-void`, `src-wiki-sentry` |
| **ADD-07** | Column 0 (Origins, 2004–2005) | *Secret War (2004) #1–5* (shared with Guide A) | 5 | `secret-war-2004` | `core-series` | `src-user-pre-audits`, `src-guide-a`, `src-mf-secret-war` |
| **ADD-08** | Column 0 (Origins, 2006) | *Ares (2006) #1–5* (*God of War*) | 5 | `ares-2006` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-ares` |
| **ADD-09** | Era 1 (Disassembled & House of M) | *The Sentry (2005) #1–8* (*Reborn*, after *New Avengers #10*) | 8 | `the-sentry-2005` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-api`, `src-wiki-sentry` |
| **ADD-10** | Era 1 / Era 2 Transition | *Giant-Size Spider-Woman (2005) #1* (alongside *New Avengers #11–15*) | 1 | `giant-size-spider-woman-2005` | `pre-approved-addition` | `src-user-pre-audits`, `src-mf-giant-size-sw` |

---

## 3. Verified Omissions, Gap Candidates & Publication Anomalies

| ID | Type | Finding | Resolution & Status | Canonical Issue IDs | Confidence | Sources |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **GAP-01** | Verified Omission | Guide A Section 9 (*Avengers vs. X-Men*) skips from `Avengers #28` directly to `Avengers #30`. | Verified *Avengers (2010) #29* (on-sale Aug 15, 2012; cover Oct 2012; Bendis/Simonson) is an official *AvX* tie-in. Included with `classification: "necessary-tie-in"`. | `avengers-2010-29` | `verified` | `src-mf-avengers-v4-29`, `src-wiki-avx` |
| **GAP-02** | Shorthand Disambiguation | Guide A Section 6 (*Siege*) lists `Dark Reign: The List #1` without a series subtitle. | Verified against the 8-part *Dark Reign: The List* one-shot banner as *Dark Reign: The List - Avengers (2009) #1* (on-sale Sep 10, 2009; Bendis/Djurdjevic). | `dark-reign-the-list-avengers-2009-1` | `verified` | `src-mf-list-avengers`, `src-guide-a` |
| **GAP-03** | Volume-Completion Candidate | Guide B Section 4 (*Ultimate Universe*) lists `Ultimate Fallout #2-6 (partes de Hickman)`, omitting `#1`. | Included *Ultimate Fallout (2011) #1* (on-sale Jul 13, 2011; Bendis/Bagley) flagged with `classification: "volume-completion-candidate"` per Rule 2 (complete volumes). | `ultimate-fallout-2011-1` | `verified` | `src-mf-ultimate-fallout-1`, `src-wiki-ultimate-fallout`, `src-user-pre-audits` |
| **ANO-01** | Delayed Publication | Guide B Section 1 lists `S.H.I.E.L.D. (2011) #1-6`. Issues `#1–4` shipped in 2011, whereas `#5–6` shipped seven years later. | Verified *S.H.I.E.L.D. Vol. 2 #5* (May 23, 2018) and `#6* (Jun 13, 2018) by Hickman/Weaver; `coverYear` and `publicationYear` accurately reflect 2018. | `shield-2011-5`, `shield-2011-6` | `verified` | `src-mf-shield-v2-5`, `src-mf-shield-v2-6` |
| **ANO-02** | Numbering Alias | Guide B Section 9 lists `FCBD: Secret Wars #0`. | Marvel Database indexes Free Comic Book Day 2015 (*Secret Wars*) as Vol. 1 `#1` with story title `"Secret Wars #0"`. Normalized as `fcbd-secret-wars-2015-0` (`sortNumber: 0`). | `fcbd-secret-wars-2015-0` | `verified` | `src-mf-fcbd-sw-2015`, `src-wiki-secret-wars-2015` |

---

## 4. Decimal Issues Verified

| Canonical Issue ID | Series | Issue Number | Subtitle / Designation | Release Date | Cover Date | Sources |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `avengers-2010-12-pt-1` | *Avengers* (2010) | `12.1` | Point One Prelude | Apr 27, 2011 | Jun 2011 | `src-guide-a`, `src-mf-api` |
| `secret-avengers-2010-12-pt-1` | *Secret Avengers* (2010) | `12.1` | Point One Prelude | Apr 27, 2011 | Jun 2011 | `src-guide-a`, `src-mf-api` |
| `fear-itself-2011-7-pt-1` | *Fear Itself* (2011) | `7.1` | Captain America | Nov 2, 2011 | Jan 2012 | `src-guide-a`, `src-mf-fear-itself-decimals` |
| `fear-itself-2011-7-pt-2` | *Fear Itself* (2011) | `7.2` | Thor | Nov 9, 2011 | Jan 2012 | `src-guide-a`, `src-mf-fear-itself-decimals` |
| `fear-itself-2011-7-pt-3` | *Fear Itself* (2011) | `7.3` | Iron Man | Nov 16, 2011 | Jan 2012 | `src-guide-a`, `src-mf-fear-itself-decimals` |
| `new-avengers-2010-16-pt-1` | *New Avengers* (2010) | `16.1` | Point One Issue | Sep 28, 2011 | Nov 2011 | `src-guide-a`, `src-mf-api` |
| `avengers-2010-24-pt-1` | *Avengers* (2010) | `24.1` | Point One Prelude | Mar 28, 2012 | May 2012 | `src-guide-a`, `src-mf-api` |
| `avengers-2012-34-pt-1` | *Avengers* (2012) | `34.1` | Point-One Interlude | Sep 10, 2014 | Nov 2014 | `src-guide-b`, `src-mf-api` |
| `avengers-2012-34-pt-2` | *Avengers* (2012) | `34.2` | Point-Two Interlude | Jan 14, 2015 | Mar 2015 | `src-guide-b`, `src-mf-api` |

---

## 5. Homonymous Series Disambiguation

| Shared / Colliding Title | Disambiguated Canonical Series IDs | Distinguishing Scope & Launch Years |
| :--- | :--- | :--- |
| **Avengers** | `avengers-1998` (`Vol. 3`, `#500–503`) · `avengers-2010` (`Vol. 4`, `#1–34, #12.1, #24.1`) · `avengers-2012` (`Vol. 5`, `#1–44, #34.1–34.2`) | 1998 Disassembled finale vs. 2010 Bendis Heroic Age run vs. 2012 Hickman flagship run. |
| **New Avengers** | `new-avengers-2004` (`Vol. 1`, `#1–64`) · `new-avengers-2010` (`Vol. 2`, `#1–34, #16.1`) · `new-avengers-2013` (`Vol. 3`, `#1–33`) | 2004 Bendis flagship vs. 2010 Bendis Heroic Age relaunch vs. 2013 Hickman Illuminati run. |
| **New Avengers Annual** | `new-avengers-annual-2006` (`Vol. 1`, `#1–3`) · `new-avengers-annual-2014` (`Vol. 3`, `#1`) | 2006–2010 annual series accompanying `new-avengers-2004` vs. 2014 annual accompanying `new-avengers-2013`. |
| **New Avengers: Illuminati** | `new-avengers-illuminati-2006` (`Vol. 1 Special`, `#1`) · `new-avengers-illuminati-2007` (`Vol. 2 Limited`, `#1–5`) | March 2006 one-shot Special vs. 2007 five-issue limited series. |
| **S.H.I.E.L.D.** | `shield-2010` (`Vol. 1`, `#1–6`) · `shield-2011` (`Vol. 2`, `#1–6`) | 2010 first limited series (Architects) vs. 2011 second limited series (completed in 2018). |
| **The Sentry** | `the-sentry-2000` (`Vol. 1`, `#1–5`) · `the-sentry-2005` (`Vol. 2`, `#1–8`) | 2000 origin miniseries vs. 2005 *Reborn* miniseries. |
| **Secret War / Secret Wars** | `secret-war-2004` (`#1–5`) · `secret-wars-2015` (`#1–9`) · `fcbd-secret-wars-2015` (`#0`) | 2004 Bendis/Dell'Otto limited series vs. 2015 Hickman/Ribić event & FCBD prelude. |
| **Dark Reign: The List** | `dark-reign-the-list-avengers-2009` (`#1`) · `dark-reign-the-list-secret-warriors-2009` (`#1`) | Guide A's shorthand `"Dark Reign: The List #1"` disambiguated from Guide B's *Secret Warriors* entry. |
| **Avengers: The Initiative** | `avengers-the-initiative-2007` (`#1–35`) · `avengers-the-initiative-annual-2007` (`#1`) · `avengers-the-initiative-special-2009` (`#1`) | Main ongoing series separated from its Annual (`2007`) and Special (`2009`). |

---

## 6. Explicit Out-of-Scope Exclusions

| Excluded Scope | Rationale | Governing Rule |
| :--- | :--- | :--- |
| **Additional Ultimate Universe Series** (e.g., *Ultimate Spider-Man*, *Ultimate X-Men*, *Ultimate Comics: Spider-Man*, *Cataclysm*, *Hunger*) | User Rule 4 strictly bounds Ultimate Universe coverage to Jonathan Hickman's core trunk (*Ultimate Thor #1-4*, *Ultimate Fallout*, *Ultimate Comics: Hawkeye #1-4*, *Ultimate Comics: Ultimates #1-12*). | `src-user-pre-audits` (Rule 4) |
| **Non-Bendis / Non-Hickman Event Tie-Ins** (e.g., peripheral *Civil War*, *Secret Invasion*, *Fear Itself*, *AvX*, and *Secret Wars* Battleworld tie-ins not in Guide A/B) | Preserves editorial focus on the Bendis Avengers and Hickman Secret Wars reading lanes without scope bloat. | `src-guide-a`, `src-guide-b` |
| **Earlier Avengers Issues** (*Avengers (1998) #1–499*, *Fantastic Four (1998) #1–569 / #589–599*) | Outside the chronological reading window (`Disassembled` onward for Bendis; `#570` onward for Hickman). | `src-guide-a`, `src-guide-b` |
| **Post-Hickman Series Issues** (*Avengers Assemble #9+*, *Ultimate Comics: Ultimates #13+*, *Secret Avengers (2013)*) | Beyond the Bendis/Hickman runs indexed in Guide A and Guide B. | `src-guide-a`, `src-guide-b` |
