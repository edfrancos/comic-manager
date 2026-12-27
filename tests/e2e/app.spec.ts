import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

interface AxeNode {
  target: string[];
  failureSummary?: string;
}

interface AxeViolation {
  id: string;
  impact?: 'minor' | 'moderate' | 'serious' | 'critical' | null;
  help: string;
  nodes: AxeNode[];
}

interface AxeResults {
  violations: AxeViolation[];
}

const AXE_PATH = resolve(process.cwd(), 'node_modules/axe-core/axe.min.js');

const EXPECTED_ACTS: readonly {
  roman: string;
  count: string;
  chapters: readonly { code: string; count: string }[];
}[] = [
  {
    roman: 'I',
    count: '11 / 153',
    chapters: [
      { code: '00', count: '0/20' },
      { code: '01', count: '0/50' },
      { code: '02', count: '0/35' },
      { code: '03', count: '11/48' },
    ],
  },
  {
    roman: 'II',
    count: '8 / 140',
    chapters: [
      { code: '04', count: '8/34' },
      { code: '05', count: '0/70' },
      { code: '06', count: '0/36' },
    ],
  },
  {
    roman: 'III',
    count: '6 / 303',
    chapters: [
      { code: '07', count: '6/113' },
      { code: '08', count: '0/91' },
      { code: '09', count: '0/71' },
      { code: '10', count: '0/28' },
    ],
  },
  {
    roman: 'IV',
    count: '0 / 117',
    chapters: [
      { code: '11', count: '0/20' },
      { code: '12', count: '0/21' },
      { code: '13', count: '0/41' },
      { code: '14', count: '0/25' },
      { code: '15', count: '0/10' },
    ],
  },
];

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow in ${contextLabel}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  ).toBeLessThanOrEqual(metrics.clientWidth);
}

async function runAxeAudit(
  page: Page,
  contextLabel: string,
): Promise<{
  label: string;
  total: number;
  severe: AxeViolation[];
  headingOrder: AxeViolation[];
  contrast: AxeViolation[];
  all: AxeViolation[];
}> {
  const hasAxe = await page.evaluate(
    () => typeof (window as unknown as { axe?: unknown }).axe !== 'undefined',
  );
  if (!hasAxe) {
    await page.addScriptTag({ path: AXE_PATH });
  }
  const results = await page.evaluate(async () => {
    const win = window as unknown as {
      axe: { run: (context?: Document) => Promise<AxeResults> };
    };
    return win.axe.run(document);
  });

  const severe = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  const headingOrder = results.violations.filter((v) => v.id === 'heading-order');
  const contrast = results.violations.filter((v) => v.id === 'color-contrast');

  if (results.violations.length > 0) {
    console.log(
      `[axe:${contextLabel}] total=${results.violations.length} severe=${severe.length} headingOrder=${headingOrder.length} contrast=${contrast.length} details=${JSON.stringify(
        results.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodeCount: v.nodes.length,
          sampleTargets: v.nodes.slice(0, 3).map((n) => n.target),
        })),
      )}`,
    );
  } else {
    console.log(`[axe:${contextLabel}] 0 violations`);
  }

  return {
    label: contextLabel,
    total: results.violations.length,
    severe,
    headingOrder,
    contrast,
    all: results.violations,
  };
}

test.describe('v2.0.0 Visual Comic-Book QA Suite', () => {
  test('1. renders exact 25/713 baseline, UpNextBanner progression (skipping read issues), and all 4 Acts / 16 Chapters', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Header <h1> & initial compact progress pill
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Marvel Saga');
    const globalProgress = page.getByLabel('Global reading progress');
    await expect(globalProgress).toContainText('25 / 713');
    await expect(globalProgress).toContainText('4%');

    // Initial Act II / Chapter 04 Secret Invasion active
    await expect(page.locator('#chapter-heading-era-04-secret-invasion')).toBeVisible();
    await expect(page.locator('.chapter-header__metrics .progress__label')).toContainText('8 / 34');

    // Up Next Hero Banner: Step 1 of 34 -> Mark #38 Read -> #39 (Step 2) -> Mark #39 Read -> skips #12 to #40 (Step 4)
    const upNext = page.getByRole('region', { name: 'Up next reading guide' });
    await expect(upNext).toBeVisible();
    await expect(upNext).toContainText('New Avengers (2004) #38');
    await expect(upNext).toContainText('Step 1 of 34');

    await upNext.getByRole('button', { name: /Mark #38 Read/i }).click();
    await expect(globalProgress).toContainText('26 / 713');
    await expect(upNext).toContainText('New Avengers (2004) #39');
    await expect(upNext).toContainText('Step 2 of 34');

    await upNext.getByRole('button', { name: /Mark #39 Read/i }).click();
    await expect(globalProgress).toContainText('27 / 713');
    await expect(upNext).toContainText('New Avengers (2004) #40');
    await expect(upNext).toContainText('Step 4 of 34');

    // Reset back to starter 25/713 baseline via Backup modal
    await page.locator('.top-nav').getByRole('button', { name: 'Backup' }).click();
    const backup = page.getByRole('dialog', { name: /^Backup$/i });
    await backup.getByRole('button', { name: /Reset to Starter/i }).click();
    await backup.getByRole('alertdialog').getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(globalProgress).toContainText('25 / 713');

    // Navigate all 4 Acts (ACT I..IV) and all 16 Chapters (00..15) with exact baseline counts
    const actGroup = page.getByRole('group', { name: 'Story acts' });
    await expect(actGroup.locator('button.act-card')).toHaveCount(4);

    let visitedChapters = 0;
    for (const act of EXPECTED_ACTS) {
      const actBtn = actGroup.getByRole('button', { name: new RegExp(`ACT ${act.roman}\\b`) });
      await expect(actBtn).toBeVisible();
      await expect(actBtn).toContainText(act.count);
      await actBtn.click();

      const chapterGroup = page.getByRole('group', { name: `Chapters in Act ${act.roman}` });
      await expect(chapterGroup.locator('button.chapter-pill')).toHaveCount(act.chapters.length);

      for (const ch of act.chapters) {
        const chBtn = chapterGroup.getByRole('button', { name: new RegExp(`^${ch.code}\\b`) });
        await expect(chBtn).toBeVisible();
        await expect(chBtn).toContainText(ch.count);
        await chBtn.click();
        visitedChapters += 1;

        if (ch.code === '09') {
          for (const blockId of [
            'block-ultimate-thor',
            'block-ultimate-fallout',
            'block-ultimate-hawkeye',
            'block-ultimate-ultimates',
          ]) {
            await expect(page.locator(`#${blockId}`)).toContainText('ULTIMATE');
          }
        }
      }

      if (act.roman !== 'II') {
        await expect(page.getByRole('region', { name: 'Continue reading' })).toContainText(
          'Resume Secret Invasion',
        );
      }
    }
    expect(visitedChapters).toBe(16);

    // Return to Chapter 04 Secret Invasion via slim Resume bar
    await page.getByRole('button', { name: /Resume Secret Invasion/i }).click();
    await expect(page.locator('#chapter-heading-era-04-secret-invasion')).toBeVisible();
    await expect(upNext).toBeVisible();
  });

  test('2. opens VolumeSheet from ComicCoverCard, syncs Timeline modes/scopes & FineOrderDrawer (10 crossovers, exact -1 dedup)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global reading progress');

    // Click ComicCoverCard -> opens VolumeSheet dialog & syncs issue checkbox live
    const naCard = page.locator('button.cover-card#block-new-avengers-38-47');
    await expect(naCard).toContainText('0/10');
    await naCard.click();

    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('New Avengers (2004)');

    const issue38 = sheet.locator('#sheet-issue-block-new-avengers-38-47-new-avengers-2004-38');
    await issue38.click({ force: true });
    await expect(issue38).toBeChecked();
    await expect(globalProgress).toContainText('26 / 713');
    await expect(naCard).toContainText('1/10');

    // Uncheck #38 to return to 25/713 and dismiss with Escape
    await issue38.click({ force: true });
    await expect(globalProgress).toContainText('25 / 713');
    await expect(naCard).toContainText('0/10');
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();

    // Open FineOrderDrawer -> verify Switch Crossover <select> exposes all 10 crossovers
    await page.locator('.chapter-crossover-banner').getByRole('button', { name: /34 Issues/i }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');

    const switcher = drawer.getByLabel('Switch Crossover');
    const options = switcher.locator('option');
    await expect(options).toHaveCount(10);
    const optionTexts = await options.allTextContents();
    expect(optionTexts.filter((t) => t.startsWith('[Required]'))).toHaveLength(4);
    expect(optionTexts.filter((t) => t.startsWith('[Optional]'))).toHaveLength(6);
    expect(optionTexts.some((t) => t.includes('Avengers World'))).toBe(true);
    expect(optionTexts.some((t) => t.includes('Incursions'))).toBe(true);

    // Toggle shared issue Mighty Avengers (2007) #13 OFF -> exact -1 global delta (25 -> 24)
    const ma13 = drawer.locator('#fine-step-fine-secret-invasion-7');
    await expect(ma13).toBeChecked();
    await ma13.click({ force: true });
    await expect(ma13).not.toBeChecked();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('7 / 34 total read');
    await expect(globalProgress).toContainText('24 / 713');
    await expect(page.locator('#block-mighty-avengers-12-19')).toContainText('7/8');

    // Toggle back ON -> exact 25 / 713
    await ma13.click({ force: true });
    await expect(ma13).toBeChecked();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');
    await expect(globalProgress).toContainText('25 / 713');
    await expect(page.locator('#block-mighty-avengers-12-19')).toContainText('8/8');

    // Switch to Infinity -> Mark Required Read works & syncs
    await switcher.selectOption('fine-infinity');
    await expect(drawer.locator('.badge--required').first()).toBeVisible();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('0 / 21 total read');
    await drawer.getByRole('button', { name: 'Mark Required Read' }).click();
    await expect(globalProgress).toContainText('46 / 713');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Reset back to 25/713 before Timeline verification
    await page.locator('.top-nav').getByRole('button', { name: 'Backup' }).click();
    const backup = page.getByRole('dialog', { name: /^Backup$/i });
    await backup.getByRole('button', { name: /Reset to Starter/i }).click();
    await backup.getByRole('alertdialog').getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(globalProgress).toContainText('25 / 713');

    // Timeline tab: Single Track <-> Parallel Tracks, Scopes: Chapter | Act II | All 16 (81 volumes)
    await page.locator('.top-nav').getByRole('button', { name: 'Timeline' }).click();
    const timeline = page.locator('.timeline-view');
    await expect(timeline).toBeVisible();
    await expect(timeline).toContainText('Act II');
    await expect(timeline).toContainText('17 volumes');

    await timeline.getByRole('button', { name: 'Chapter', exact: true }).click();
    await expect(timeline).toContainText('4 volumes');

    await timeline.getByRole('button', { name: 'All 16', exact: true }).click();
    await expect(timeline).toContainText('81 volumes');

    await timeline.getByRole('button', { name: 'Act II', exact: true }).click();
    await expect(timeline).toContainText('17 volumes');

    await timeline.getByRole('button', { name: 'Parallel Tracks', exact: true }).click();
    await expect(timeline.locator('.track-map-grid')).toBeVisible();

    // Mini-cover card opens VolumeSheet & quick-check toggles live
    const quickCheck = timeline
      .locator('.mini-card')
      .filter({ hasText: 'Secret Invasion Event' })
      .locator('.mini-card__check');
    await quickCheck.click();
    await expect(globalProgress).toContainText('35 / 713');
    await quickCheck.click();
    await expect(globalProgress).toContainText('25 / 713');

    await timeline
      .locator('.mini-card__main')
      .filter({ hasText: 'Secret Invasion Event' })
      .click();
    await expect(page.getByRole('dialog')).toContainText('Secret Invasion Event');
    await page.keyboard.press('Escape');
  });

  test('3. persists toggled issue AND active Act/Chapter across full reload via localStorage', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global reading progress');
    await page.getByRole('region', { name: 'Up next reading guide' }).getByRole('button', { name: /Mark #38 Read/i }).click();
    await expect(globalProgress).toContainText('26 / 713');

    // Switch to Act IV -> Chapter 12 Infinity
    await page.getByRole('group', { name: 'Story acts' }).getByRole('button', { name: /ACT IV\b/ }).click();
    await page.getByRole('group', { name: 'Chapters in Act IV' }).getByRole('button', { name: /^12\b/ }).click();
    await expect(page.locator('#chapter-heading-era-12-infinity')).toBeVisible();

    await page.reload();
    await expect(globalProgress).toContainText('26 / 713');
    await expect(page.locator('#chapter-heading-era-12-infinity')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Story acts' }).getByRole('button', { name: /ACT II\b/ })).toContainText('9 / 140');
  });

  test('4. searches across all 16 chapters returning clickable ComicCoverCard results, facets, and empty-state reset', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.locator('.top-nav').getByRole('button', { name: 'Search' }).click();
    const searchView = page.locator('.search-view');
    await expect(searchView).toBeVisible();
    await expect(searchView).toContainText('81 volumes');

    // Search "Sentry" -> clickable cover cards + chapter jump chips
    const input = searchView.getByLabel(/Search series, issue, or chapter/i);
    await input.fill('Sentry');
    await expect(searchView.locator('button.cover-card#block-sentry-2000-origins')).toBeVisible();
    await expect(searchView.locator('button.cover-card#block-the-sentry-2005')).toBeVisible();

    // Open a cover result directly from Search
    await searchView.locator('button.cover-card#block-sentry-2000-origins').click();
    await expect(page.getByRole('dialog')).toContainText('The Sentry');
    await page.keyboard.press('Escape');

    // Jump chip switches cleanly to Saga Chapter 00
    await searchView.locator('.filter-bar__era-chips').getByRole('button', { name: /00.*Origins/i }).click();
    await expect(page.locator('#chapter-heading-era-00-origins')).toBeVisible();

    // Return to Search -> Track = Hickman, Status = Completed -> exact 2 volumes / 14 issues
    await page.locator('.top-nav').getByRole('button', { name: 'Search' }).click();
    await searchView.getByRole('button', { name: 'Clear Filters' }).click();
    await searchView.getByLabel('Track').selectOption('lane-hickman');
    await searchView.getByLabel('Status').selectOption('completed');
    await expect(searchView).toContainText('2 volumes · 14 issues');

    // Zero-match empty state + Clear Filters CTA
    await input.fill('zxqv-no-such-volume-999');
    const emptyState = searchView.locator('.empty-state');
    await expect(emptyState).toBeVisible();
    await emptyState.getByRole('button', { name: 'Clear Filters' }).click();
    await expect(emptyState).toBeHidden();
    await expect(searchView).toContainText('81 volumes');
  });

  test('5. verifies Stats modal (4 Acts, 3 Tracks, 16 Chapters) and lossless Backup export -> clear -> import -> reset', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global reading progress');

    // Verify Stats modal structure
    await page.locator('.top-nav').getByRole('button', { name: 'Stats' }).click();
    const stats = page.getByRole('dialog', { name: /^Stats$/i });
    await expect(stats).toBeVisible();
    await expect(stats.locator('.analytics-act-btn')).toHaveCount(4);
    await expect(stats.getByLabel('Progress by track').locator('.analytics-row')).toHaveCount(3);
    await expect(stats.locator('.analytics-chapter-tile')).toHaveCount(16);
    await page.keyboard.press('Escape');
    await expect(stats).toBeHidden();

    // Toggle #38 -> 26 / 713
    await page.getByRole('region', { name: 'Up next reading guide' }).getByRole('button', { name: /Mark #38 Read/i }).click();
    await expect(globalProgress).toContainText('26 / 713');

    // Open Backup modal & export real JSON download
    await page.locator('.top-nav').getByRole('button', { name: 'Backup' }).click();
    const backup = page.getByRole('dialog', { name: /^Backup$/i });
    await expect(backup).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await backup.getByRole('button', { name: 'Download Backup' }).click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    expect(downloadPath).not.toBeNull();
    const exportedRaw = await readFile(downloadPath!, 'utf8');
    const exportedObj = JSON.parse(exportedRaw) as {
      schemaVersion: string;
      readIssueIds: string[];
    };
    expect(exportedObj.schemaVersion).toBe('1.0.0');
    expect(exportedObj.readIssueIds).toHaveLength(26);
    expect(exportedObj.readIssueIds).toContain('new-avengers-2004-38');

    // Invalid JSON triggers role="alert" without wiping live state
    await backup.getByLabel('Paste backup JSON').fill('{invalid-json');
    await backup.getByRole('button', { name: 'Preview Backup' }).click();
    await expect(backup.getByRole('alert')).toContainText(/could not be read/i);
    await expect(globalProgress).toContainText('26 / 713');

    // Clear All -> 0 / 713
    await backup.getByRole('button', { name: /Clear All/i }).click();
    await backup.getByRole('alertdialog').getByRole('button', { name: 'Confirm Clear All' }).click();
    await expect(globalProgress).toContainText('0 / 713');

    // Import downloaded JSON -> 26 / 713 restored
    await page.locator('.top-nav').getByRole('button', { name: 'Backup' }).click();
    await backup.locator('input[type="file"]').setInputFiles(downloadPath!);
    await expect(backup.locator('.backup-preview')).toContainText('26 read issues');
    await backup.getByRole('button', { name: 'Restore Progress' }).click();
    await expect(globalProgress).toContainText('26 / 713');

    // Reset to Starter -> 25 / 713
    await page.locator('.top-nav').getByRole('button', { name: 'Backup' }).click();
    await backup.getByRole('button', { name: /Reset to Starter/i }).click();
    await backup.getByRole('alertdialog').getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(globalProgress).toContainText('25 / 713');
  });

  test('6a. has zero horizontal overflow on desktop (1440×900) across all views, sheets, and modals', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await assertNoHorizontalOverflow(page, 'desktop Saga Act II');

    await page.getByRole('group', { name: 'Story acts' }).getByRole('button', { name: /ACT IV\b/ }).click();
    await assertNoHorizontalOverflow(page, 'desktop Saga Act IV');

    await page.locator('button.cover-card').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop VolumeSheet');
    await page.keyboard.press('Escape');

    await page.locator('.top-nav').getByRole('button', { name: 'Timeline' }).click();
    await assertNoHorizontalOverflow(page, 'desktop Timeline Single Track');
    await page.getByRole('button', { name: 'Parallel Tracks', exact: true }).click();
    await assertNoHorizontalOverflow(page, 'desktop Timeline Parallel Tracks');

    await page.locator('.top-nav').getByRole('button', { name: 'Search' }).click();
    await assertNoHorizontalOverflow(page, 'desktop Search');

    await page.locator('.top-nav').getByRole('button', { name: 'Saga' }).click();
    await page.getByRole('button', { name: /Resume Secret Invasion/i }).click();
    await page.locator('.chapter-crossover-banner').getByRole('button', { name: /34 Issues/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop FineOrderDrawer');
    await page.keyboard.press('Escape');

    await page.locator('.top-nav').getByRole('button', { name: 'Stats' }).click();
    await expect(page.getByRole('dialog', { name: /^Stats$/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Stats modal');
    await page.keyboard.press('Escape');

    await page.locator('.top-nav').getByRole('button', { name: 'Backup' }).click();
    await expect(page.getByRole('dialog', { name: /^Backup$/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Backup modal');
    await page.keyboard.press('Escape');
  });

  test('6b. has zero horizontal overflow and zero below-44px tap targets on mobile (390×844)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const measureSmallTargets = async (scopeLabel: string) => {
      const issues = await page.evaluate((label) => {
        const selectors = [
          '.bottom-dock__btn',
          '.hero-banner button',
          '.hero-slim button',
          '.act-card',
          '.chapter-pill',
          '.chapter-crossover-banner button',
          '.segmented__btn',
          '.lane-tab',
          '.mini-card__check',
          '.more-sheet__quick button',
          '.more-sheet__item',
          '.volume-sheet__actions button',
        ];
        const found: Array<{
          scope: string;
          selector: string;
          text: string;
          width: number;
          height: number;
        }> = [];
        for (const selector of selectors) {
          for (const el of document.querySelectorAll<HTMLElement>(selector)) {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.height < 43.5 || rect.width < 43.5) {
              found.push({
                scope: label,
                selector,
                text: (el.textContent ?? '').trim().slice(0, 32),
                width: Math.round(rect.width * 10) / 10,
                height: Math.round(rect.height * 10) / 10,
              });
            }
          }
        }
        return found;
      }, scopeLabel);
      return issues;
    };

    const allSmallTargets: Array<{
      scope: string;
      selector: string;
      text: string;
      width: number;
      height: number;
    }> = [];

    await assertNoHorizontalOverflow(page, 'mobile Saga');
    allSmallTargets.push(...(await measureSmallTargets('mobile-saga')));

    // VolumeSheet on mobile
    await page.locator('button.cover-card#block-new-avengers-38-47').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile VolumeSheet');
    allSmallTargets.push(...(await measureSmallTargets('mobile-volume-sheet')));
    await page.keyboard.press('Escape');

    // FineOrderDrawer on mobile
    await page.locator('.chapter-crossover-banner').getByRole('button', { name: /34 Issues/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile FineOrderDrawer');
    allSmallTargets.push(...(await measureSmallTargets('mobile-fine-order-drawer')));
    await page.keyboard.press('Escape');

    // Timeline on mobile
    const dock = page.locator('.bottom-dock');
    await dock.getByRole('button', { name: 'Timeline' }).click();
    await assertNoHorizontalOverflow(page, 'mobile Timeline');
    allSmallTargets.push(...(await measureSmallTargets('mobile-timeline')));

    // Search on mobile
    await dock.getByRole('button', { name: 'Search' }).click();
    await assertNoHorizontalOverflow(page, 'mobile Search');

    // More sheet on mobile
    await dock.getByRole('button', { name: 'More' }).click();
    const moreSheet = page.getByRole('dialog', { name: /Tools & Crossovers/i });
    await expect(moreSheet).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile More sheet');
    allSmallTargets.push(...(await measureSmallTargets('mobile-more-sheet')));
    await page.keyboard.press('Escape');

    console.log(
      `[mobile-tap-targets] below44=${allSmallTargets.length} details=${JSON.stringify(allSmallTargets)}`,
    );
    expect(
      allSmallTargets,
      `Mobile interactive controls below 44px: ${JSON.stringify(allSmallTargets)}`,
    ).toEqual([]);
  });

  test('7. passes axe-core with zero critical/serious, zero contrast, and zero heading-order violations', async ({
    page,
  }) => {
    const severeIssues: Array<{ label: string; items: string[] }> = [];
    const headingIssues: Array<{ label: string; count: number }> = [];
    const contrastIssues: Array<{ label: string; count: number }> = [];

    const check = async (label: string) => {
      const res = await runAxeAudit(page, label);
      if (res.severe.length > 0) {
        severeIssues.push({
          label,
          items: res.severe.map((v) => `${v.id} (${v.impact})`),
        });
      }
      if (res.headingOrder.length > 0) {
        headingIssues.push({ label, count: res.headingOrder.length });
      }
      if (res.contrast.length > 0) {
        contrastIssues.push({ label, count: res.contrast.length });
      }
    };

    // Desktop 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await check('desktop-saga');

    await page.locator('button.cover-card#block-new-avengers-38-47').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await check('desktop-volume-sheet');
    await page.keyboard.press('Escape');

    await page.locator('.chapter-crossover-banner').getByRole('button', { name: /34 Issues/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await check('desktop-fine-order-drawer');
    await page.keyboard.press('Escape');

    await page.locator('.top-nav').getByRole('button', { name: 'Timeline' }).click();
    await check('desktop-timeline-single');
    await page.getByRole('button', { name: 'Parallel Tracks', exact: true }).click();
    await check('desktop-timeline-parallel');

    await page.locator('.top-nav').getByRole('button', { name: 'Search' }).click();
    await check('desktop-search');

    await page.locator('.top-nav').getByRole('button', { name: 'Stats' }).click();
    await expect(page.getByRole('dialog', { name: /^Stats$/i })).toBeVisible();
    await check('desktop-stats');
    await page.keyboard.press('Escape');

    await page.locator('.top-nav').getByRole('button', { name: 'Backup' }).click();
    await expect(page.getByRole('dialog', { name: /^Backup$/i })).toBeVisible();
    await check('desktop-backup');
    await page.keyboard.press('Escape');

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await check('mobile-saga');

    await page.locator('.bottom-dock').getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('dialog', { name: /Tools & Crossovers/i })).toBeVisible();
    await check('mobile-more-sheet');
    await page.keyboard.press('Escape');

    expect.soft(severeIssues, `Severe axe violations: ${JSON.stringify(severeIssues)}`).toEqual([]);
    expect.soft(contrastIssues, `Contrast violations: ${JSON.stringify(contrastIssues)}`).toEqual([]);
    expect.soft(headingIssues, `heading-order (QA-004) violations: ${JSON.stringify(headingIssues)}`).toEqual([]);
  });

  test('8. renders complete 4-Act / 16-Chapter black-on-white archival print view with live [x] markers', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Toggle #38 read via Up Next banner so print reflects live state beyond baseline
    await page.getByRole('region', { name: 'Up next reading guide' }).getByRole('button', { name: /Mark #38 Read/i }).click();
    await expect(page.getByLabel('Global reading progress')).toContainText('26 / 713');

    await page.emulateMedia({ media: 'print' });

    const printMetrics = await page.evaluate(() => {
      const hiddenSelectors = [
        '.top-nav.no-print',
        '.bottom-dock.no-print',
        '.hero-banner.no-print',
        '.saga-view.no-print',
        '.app-footer.no-print',
      ];
      const hiddenStates = hiddenSelectors.map((sel) => {
        const el = document.querySelector(sel);
        return { sel, display: el ? window.getComputedStyle(el).display : 'missing' };
      });
      const printRoot = document.querySelector('.print-only');
      const printStyle = printRoot ? window.getComputedStyle(printRoot) : null;
      const bodyStyle = window.getComputedStyle(document.body);
      const printText = printRoot?.textContent ?? '';
      return {
        hiddenStates,
        printDisplay: printStyle?.display ?? 'missing',
        bodyBg: bodyStyle.backgroundColor,
        bodyColor: bodyStyle.color,
        printText,
        chapterHeadingCount:
          printRoot?.querySelectorAll('section.era-section > h2.era-section__header').length ?? 0,
      };
    });

    console.log(
      `[print-metrics] hiddenStates=${JSON.stringify(printMetrics.hiddenStates)} printDisplay=${printMetrics.printDisplay} bodyBg=${printMetrics.bodyBg} bodyColor=${printMetrics.bodyColor} chapterHeadingCount=${printMetrics.chapterHeadingCount}`,
    );

    expect.soft(printMetrics.printDisplay).toBe('block');
    expect.soft(printMetrics.bodyBg).toBe('rgb(255, 255, 255)');
    expect.soft(printMetrics.bodyColor).toBe('rgb(17, 17, 17)');
    expect.soft(printMetrics.chapterHeadingCount).toBe(17); // 16 chapters + 1 Required Fine Crossovers

    for (const roman of ['I', 'II', 'III', 'IV']) {
      expect.soft(printMetrics.printText).toContain(`Act ${roman}:`);
    }
    for (let i = 0; i <= 15; i += 1) {
      const code = String(i).padStart(2, '0');
      expect.soft(printMetrics.printText).toContain(`Chapter ${code}:`);
    }
    for (const title of ['Secret Invasion', 'Siege', 'Infinity', 'Time Runs Out']) {
      expect.soft(printMetrics.printText).toContain(title);
    }
    expect.soft(printMetrics.printText).toContain('26 / 713 unique issues');
    expect.soft(printMetrics.printText).toContain('[x]New Avengers (2004) #38');
    expect.soft(printMetrics.printText).toContain('[x]Mighty Avengers (2007) #13');
    expect.soft(printMetrics.printText).toContain('[x]S.H.I.E.L.D. (2010) #1');

    for (const state of printMetrics.hiddenStates) {
      expect.soft(state.display, `${state.sel} must be hidden in print media`).toBe('none');
    }

    // Also confirm Timeline view is hidden under @media print
    await page.emulateMedia({ media: 'screen' });
    await page.locator('.top-nav').getByRole('button', { name: 'Timeline' }).click();
    await page.emulateMedia({ media: 'print' });
    const timelineDisplay = await page.evaluate(() => {
      const el = document.querySelector('.timeline-view.no-print');
      return el ? window.getComputedStyle(el).display : 'missing';
    });
    expect.soft(timelineDisplay, '.timeline-view.no-print must be hidden in print media').toBe('none');
  });
});
