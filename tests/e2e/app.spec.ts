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

const EXPECTED_ERA_COUNTS: readonly { code: string; id: string; count: string }[] = [
  { code: '00', id: 'era-00-origins', count: '0/20' },
  { code: '01', id: 'era-01-disassembled-house-of-m', count: '0/50' },
  { code: '02', id: 'era-02-civil-war', count: '0/35' },
  { code: '03', id: 'era-03-the-initiative', count: '11/48' },
  { code: '04', id: 'era-04-secret-invasion', count: '14/46' },
  { code: '05', id: 'era-05-dark-reign', count: '0/70' },
  { code: '06', id: 'era-06-siege', count: '0/67' },
  { code: '07', id: 'era-07-heroic-age', count: '0/70' },
  { code: '08', id: 'era-08-fear-itself', count: '0/91' },
  { code: '09', id: 'era-09-avx', count: '0/71' },
  { code: '10', id: 'era-10-marvel-now-hickman', count: '0/135' },
  { code: '11', id: 'era-11-secret-wars', count: '0/10' },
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
  options?: { deferAssert?: boolean },
): Promise<AxeResults & { severe: AxeViolation[]; label: string }> {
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
  if (results.violations.length > 0) {
    console.log(
      `[axe:${contextLabel}] total=${results.violations.length} severe=${severe.length} details=${JSON.stringify(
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

  if (!options?.deferAssert) {
    expect(
      severe,
      `Critical/serious axe violations in ${contextLabel}: ${severe.map((v) => `${v.id} (${v.impact})`).join(', ')}`,
    ).toEqual([]);
  }

  return { ...results, severe, label: contextLabel };
}

test.describe('Infographic Comic Map & Up Next QA Suite', () => {
  test('1. renders exact 25/713 baseline, UpNextBanner progression (skipping read issues), and all 12 eras', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Header title + global deduplicated progress
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Marvel Reading Guide');
    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    await expect(globalProgress).toContainText('25 / 713 read');

    // Era 04 is active focus on initial load with Reading Order as default
    await expect(page.locator('#era-heading-era-04-secret-invasion')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('14 of 46 read');
    await expect(page.getByRole('button', { name: 'Reading Order', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Up Next banner shows Step 1 of 34: New Avengers (2004) #38
    const upNext = page.getByRole('region', { name: 'Up next reading guide' });
    await expect(upNext).toBeVisible();
    await expect(upNext).toContainText('New Avengers (2004) #38');
    await expect(upNext).toContainText('Step 1 of 34');

    // Click Mark #38 Read -> advances global 25 -> 26 and Up Next -> #39 (Step 2 of 34)
    await upNext.getByRole('button', { name: /Mark #38 Read/i }).click();
    await expect(globalProgress).toContainText('26 / 713 read');
    await expect(upNext).toContainText('New Avengers (2004) #39');
    await expect(upNext).toContainText('Step 2 of 34');

    // Click Mark #39 Read -> advances global 26 -> 27 and SKIPS already-read Mighty Avengers #12 to #40 (Step 4 of 34)
    await upNext.getByRole('button', { name: /Mark #39 Read/i }).click();
    await expect(globalProgress).toContainText('27 / 713 read');
    await expect(upNext).toContainText('New Avengers (2004) #40');
    await expect(upNext).toContainText('Step 4 of 34');

    // Reset via Backup modal back to 25-issue starter baseline for clean era count verification
    await page.getByRole('button', { name: 'Backup' }).click();
    const backup = page.getByRole('dialog', { name: /^Backup$/i });
    await backup.getByRole('button', { name: /Reset to Starter/i }).click();
    await backup.getByRole('alertdialog').getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(globalProgress).toContainText('25 / 713 read');

    // All 12 eras appear in Saga Roadmap spine with exact read/total baselines
    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });
    const eraItems = sidebar.locator('nav[aria-label="Reading eras"] button');
    await expect(eraItems).toHaveCount(12);

    for (const era of EXPECTED_ERA_COUNTS) {
      const btn = sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', {
        name: new RegExp(`^${era.code}\\s`),
      });
      await expect(btn, `Era ${era.code} button should be visible`).toBeVisible();
      await expect(btn, `Era ${era.code} baseline count mismatch`).toContainText(era.count);
    }

    // Jump to Era 00 Origins -> shows slim Resume Secret Invasion bar returning to Era 04
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^00\s/ }).click();
    await expect(page.locator('#era-heading-era-00-origins')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('0 of 20 read');
    const slimBar = page.getByRole('region', { name: 'Continue reading' });
    await expect(slimBar).toBeVisible();
    await expect(slimBar).toContainText('New Avengers (2004) #38');

    // Jump to Era 09 AvX and verify Ultimate Core tags
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^09\s/ }).click();
    await expect(page.locator('#era-heading-era-09-avx')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('0 of 71 read');
    for (const blockId of [
      'block-ultimate-thor',
      'block-ultimate-fallout',
      'block-ultimate-hawkeye',
      'block-ultimate-ultimates',
    ]) {
      await expect(page.locator(`#${blockId}`)).toContainText('Ultimate Core');
    }

    // Jump to Era 11 Secret Wars
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^11\s/ }).click();
    await expect(page.locator('#era-heading-era-11-secret-wars')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('0 of 10 read');

    // Return to Era 04 via slim Resume Secret Invasion CTA
    await slimBar.getByRole('button', { name: /Resume Secret Invasion/i }).click();
    await expect(page.locator('#era-heading-era-04-secret-invasion')).toBeVisible();
    await expect(upNext).toBeVisible();
  });

  test('2. syncs Levels 1-3, toggles Reading Order / Parallel Map, all 8 crossovers, and shared-issue dedup', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });

    // Expand collapsible All Crossovers (8) <details> in sidebar
    const crossoversSummary = sidebar.locator('details.sidebar-details summary');
    await expect(crossoversSummary).toContainText('All Crossovers (8)');
    await crossoversSummary.click();
    await expect(sidebar.locator('.sidebar-crossovers button')).toHaveCount(8);

    // Default Reading Order (This Era = 6 blocks, All 12 Eras = 72 blocks) <-> Parallel Map
    const spineWrap = page.getByLabel('Recommended reading order');
    await expect(spineWrap).toBeVisible();
    await expect(spineWrap.locator('.reading-spine__item')).toHaveCount(6);

    await spineWrap.getByRole('button', { name: 'All 12 Eras', exact: true }).click();
    await expect(spineWrap.locator('.reading-spine__item')).toHaveCount(72);

    await spineWrap.getByRole('button', { name: 'This Era', exact: true }).click();
    await expect(spineWrap.locator('.reading-spine__item')).toHaveCount(6);

    await page.getByRole('button', { name: 'Parallel Map', exact: true }).click();
    await expect(page.locator('.track-map-grid')).toBeVisible();

    // Verify adaptive track columns (zero empty columns in Era 04!)
    const trackCount = await page.locator('.track-col').count();
    expect(trackCount).toBeGreaterThanOrEqual(2);

    // Open Secret Invasion Level 3 drawer via toolbar Issue-by-Issue (34)
    await page.locator('.era-toolbar').getByRole('button', { name: /Issue-by-Issue \(34\)/i }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText('Secret Invasion');
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');

    // Switch Crossover <select> lists all 8 crossovers
    const switcher = drawer.getByLabel('Switch Crossover');
    await expect(switcher.locator('option')).toHaveCount(8);

    // Toggle shared issue Mighty Avengers (2007) #13 (step 7) OFF -> exact -1 delta globally
    const ma13 = drawer.locator('#fine-step-fine-secret-invasion-7');
    await expect(ma13).toBeChecked();
    await ma13.click({ force: true });

    await expect(ma13).not.toBeChecked();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('7 / 34 total read');
    await expect(globalProgress).toContainText('24 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('13 of 46 read');
    await expect(page.locator('#block-mighty-avengers-12-19 .block-card__fraction')).toContainText('7 / 8');

    // Restore Mighty Avengers (2007) #13 ON -> exact 25 / 713
    await ma13.click({ force: true });
    await expect(ma13).toBeChecked();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');
    await expect(globalProgress).toContainText('25 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('14 of 46 read');
    await expect(page.locator('#block-mighty-avengers-12-19 .block-card__fraction')).toContainText('8 / 8 ✓');

    // Use Switch Crossover <select> inside drawer to switch to Infinity (Required)
    await switcher.selectOption('fine-infinity');
    await expect(drawer).toContainText('Infinity');
    await expect(drawer.locator('.badge--required').first()).toBeVisible();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('0 / 21 total read');
    await expect(drawer.getByRole('button', { name: 'Mark Required Read' })).toBeVisible();

    const infStep1 = drawer.locator('#fine-step-fine-infinity-1');
    await infStep1.click({ force: true });
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('1 / 21 total read');
    await expect(globalProgress).toContainText('26 / 713 read');
    await infStep1.click({ force: true });
    await expect(globalProgress).toContainText('25 / 713 read');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Verify Secret War (2004) shared-track chip in Era 00 and return via Resume Secret Invasion
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^00\s/ }).click();
    await expect(page.locator('#block-secret-war-2004')).toContainText('Shared');
    await page.getByRole('button', { name: /Resume Secret Invasion/i }).click();
    await expect(page.locator('#era-heading-era-04-secret-invasion')).toBeVisible();
  });

  test('3. persists toggled issue AND active era across full reload via localStorage', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    const naBlock = page.locator('#block-new-avengers-38-47');
    await naBlock.getByRole('button', { name: /Issues \(10\)/ }).click();
    await naBlock.getByLabel('New Avengers (2004) #38').first().click();
    await expect(globalProgress).toContainText('26 / 713 read');

    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^05\s/ }).click();
    await expect(page.locator('#era-heading-era-05-dark-reign')).toBeVisible();

    await page.reload();
    await expect(globalProgress).toContainText('26 / 713 read');
    await expect(page.locator('#era-heading-era-05-dark-reign')).toBeVisible();
    await expect(
      page
        .getByRole('complementary', { name: 'Era navigation sidebar' })
        .locator('nav[aria-label="Reading eras"]')
        .getByRole('button', { name: /^04\s/ }),
    ).toContainText('15/46');
  });

  test('4. executes global Sentry search with jump chips, track/status facets, and empty-state reset', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Search', exact: true }).click();
    const searchRegion = page.getByRole('search', { name: 'Search comics' });
    await expect(searchRegion).toBeVisible();

    // Global "Sentry" search across all 12 eras
    await searchRegion.getByRole('button', { name: 'All 12', exact: true }).click();
    const searchInput = searchRegion.getByLabel(/Search series, issue, or era/i);
    await searchInput.fill('Sentry');

    const eraHits = searchRegion.getByLabel('Matches by era');
    await expect(eraHits).toBeVisible();
    const era00Chip = eraHits.getByRole('button', { name: /00.*Origins/i });
    await expect(era00Chip).toBeVisible();
    await era00Chip.click();
    await expect(page.locator('#era-heading-era-00-origins')).toBeVisible();
    await expect(page.locator('#block-sentry-2000-origins')).toBeVisible();

    // Clear and filter Track = Hickman, Status = Completed
    await searchRegion.getByRole('button', { name: 'Clear Filters' }).click();
    await searchRegion.getByLabel('Track').selectOption('lane-hickman');
    await searchRegion.getByLabel('Status').selectOption('completed');
    await expect(searchRegion.locator('.filter-bar__summary')).toContainText('2 blocks · 14 issues');

    await eraHits.getByRole('button', { name: /04.*Secret Invasion/i }).click();
    await expect(page.locator('#block-mighty-avengers-12-19')).toBeVisible();
    await expect(page.locator('#block-shield-2010')).toBeVisible();

    // Zero-match empty state + Clear Filters CTA
    await searchInput.fill('zxqv-no-such-comic-999');
    const emptyState = page.locator('.empty-state');
    await expect(emptyState).toBeVisible();
    await emptyState.getByRole('button', { name: 'Clear Filters' }).click();
    await expect(emptyState).toBeHidden();
    await expect(page.locator('#block-secret-invasion-event')).toBeVisible();
  });

  test('5. executes lossless JSON export -> invalid-import guard -> clear -> import -> reset round-trip', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');

    // Mark 1 extra issue read -> 26 / 713 via Up Next CTA
    await page.getByRole('region', { name: 'Up next reading guide' }).getByRole('button', { name: /Mark #38 Read/i }).click();
    await expect(globalProgress).toContainText('26 / 713 read');

    // Open Backup modal & download real JSON backup
    await page.getByRole('button', { name: 'Backup', exact: true }).click();
    const backupDialog = page.getByRole('dialog', { name: /^Backup$/i });
    await expect(backupDialog).toBeVisible();
    await expect(backupDialog).toContainText('Save a Backup');

    const downloadPromise = page.waitForEvent('download');
    await backupDialog.getByRole('button', { name: 'Download Backup' }).click();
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

    // Invalid JSON paste triggers role="alert" without wiping live state
    await backupDialog.getByLabel('Paste backup JSON').fill('{invalid-json');
    await backupDialog.getByRole('button', { name: 'Preview Backup' }).click();
    await expect(backupDialog.getByRole('alert')).toContainText(/could not be read/i);
    await expect(globalProgress).toContainText('26 / 713 read');

    // Clear All via inline role="alertdialog" confirmation -> 0 / 713
    await backupDialog.getByRole('button', { name: /Clear All/i }).click();
    const clearConfirm = backupDialog.getByRole('alertdialog', { name: /Confirm clear all progress/i });
    await expect(clearConfirm).toBeVisible();
    await clearConfirm.getByRole('button', { name: 'Confirm Clear All' }).click();
    await expect(backupDialog).toBeHidden();
    await expect(globalProgress).toContainText('0 / 713 read');

    // Re-open Backup modal & import downloaded JSON via file input -> 26 / 713 restored
    await page.getByRole('button', { name: 'Backup', exact: true }).click();
    await expect(backupDialog).toBeVisible();
    await backupDialog.locator('input[type="file"]').setInputFiles(downloadPath!);
    await expect(backupDialog.locator('.backup-preview')).toContainText('26 read issues');
    await backupDialog.getByRole('button', { name: 'Restore Progress' }).click();
    await expect(backupDialog).toBeHidden();
    await expect(globalProgress).toContainText('26 / 713 read');

    // Reset to Starter -> 25 / 713
    await page.getByRole('button', { name: 'Backup', exact: true }).click();
    await expect(backupDialog).toBeVisible();
    await backupDialog.getByRole('button', { name: /Reset to Starter/i }).click();
    const resetConfirm = backupDialog.getByRole('alertdialog', {
      name: /Confirm reset to starter progress/i,
    });
    await expect(resetConfirm).toBeVisible();
    await resetConfirm.getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(globalProgress).toContainText('25 / 713 read');
  });

  test('6a. has zero horizontal overflow on desktop (1440×900) across views and modals', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });
    await assertNoHorizontalOverflow(page, 'desktop Era 04 reading order');

    await page.getByRole('button', { name: 'All 12 Eras', exact: true }).click();
    await assertNoHorizontalOverflow(page, 'desktop All 12 Eras reading order');

    await page.getByRole('button', { name: 'Parallel Map', exact: true }).click();
    await assertNoHorizontalOverflow(page, 'desktop Era 04 parallel map');

    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^00\s/ }).click();
    await assertNoHorizontalOverflow(page, 'desktop Era 00');

    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^09\s/ }).click();
    await assertNoHorizontalOverflow(page, 'desktop Era 09');

    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await assertNoHorizontalOverflow(page, 'desktop Search panel');
    await page.getByRole('button', { name: 'Close search' }).click();

    await page.getByRole('button', { name: 'Stats', exact: true }).click();
    await expect(page.getByRole('dialog', { name: /^Stats$/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Stats modal');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Backup', exact: true }).click();
    await expect(page.getByRole('dialog', { name: /^Backup$/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Backup modal');
    await page.keyboard.press('Escape');
  });

  test('6b. has zero horizontal overflow and audits >=44px tap targets on mobile (390×844)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Mobile visually renders "Marvel Guide" inside <h1>
    await expect(page.locator('.app-header__title-short')).toBeVisible();
    await expect(page.locator('.app-header__title-short')).toHaveText('Marvel Guide');

    await assertNoHorizontalOverflow(page, 'mobile Era 04 reading order');

    const smallTargets = await page.evaluate(() => {
      const selectors = [
        '.app-header__action-btn',
        '.up-next button',
        '.up-next-slim button',
        '.era-rail__pill',
        '.era-toolbar button',
        '.lane-tab',
        '.block-card__actions button',
      ];
      const issues: Array<{ selector: string; text: string; width: number; height: number }> = [];
      for (const selector of selectors) {
        const els = document.querySelectorAll<HTMLElement>(selector);
        for (const el of els) {
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          if (rect.height < 43.5 || rect.width < 43.5) {
            issues.push({
              selector,
              text: (el.textContent ?? '').trim().slice(0, 32),
              width: Math.round(rect.width * 10) / 10,
              height: Math.round(rect.height * 10) / 10,
            });
          }
        }
      }
      return issues;
    });
    console.log(`[mobile-tap-targets] below44=${smallTargets.length} details=${JSON.stringify(smallTargets)}`);

    // Switch to Parallel Map on mobile
    await page.getByRole('button', { name: 'Parallel Map', exact: true }).click();
    await assertNoHorizontalOverflow(page, 'mobile Era 04 parallel map');

    // Switch to Era 00 to check slim Resume bar overflow + tap target
    const mobileNav = page.getByRole('navigation', { name: 'Era navigation' });
    await mobileNav.getByRole('button', { name: /^00\s/ }).click();
    await expect(page.locator('#era-heading-era-00-origins')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Era 00 slim resume bar');

    // Open mobile Issue-by-Issue drawer via slim bar -> Era 04 -> Issue-by-Issue Order
    await page.getByRole('button', { name: /Resume Secret Invasion/i }).click();
    await page.getByRole('region', { name: 'Up next reading guide' }).getByRole('button', { name: /Issue-by-Issue Order/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Issue-by-Issue drawer');
    await page.keyboard.press('Escape');

    // Search panel on mobile
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await assertNoHorizontalOverflow(page, 'mobile Search panel');
    await page.getByRole('button', { name: 'Close search' }).click();

    // Stats modal on mobile
    await page.getByRole('button', { name: 'Stats', exact: true }).click();
    await expect(page.getByRole('dialog', { name: /^Stats$/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Stats modal');
    await page.keyboard.press('Escape');

    // Backup modal on mobile
    await page.getByRole('button', { name: 'Backup', exact: true }).click();
    await expect(page.getByRole('dialog', { name: /^Backup$/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Backup modal');
    await page.keyboard.press('Escape');

    expect(
      smallTargets,
      `Primary mobile controls below 44px tap target: ${JSON.stringify(smallTargets)}`,
    ).toEqual([]);
  });

  test('7. passes axe-core (contrast + WCAG) with zero critical/serious violations on desktop & mobile', async ({
    page,
  }) => {
    const allSevere: Array<{ label: string; violations: string[] }> = [];
    const record = (res: { label: string; severe: AxeViolation[] }) => {
      if (res.severe.length > 0) {
        allSevere.push({
          label: res.label,
          violations: res.severe.map((v) => `${v.id} (${v.impact})`),
        });
      }
    };

    // Desktop 1440x900 (default Reading Order on Obsidian Poster #0D1117 + #C9342D buttons)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    record(await runAxeAudit(page, 'desktop-era-04-reading-order', { deferAssert: true }));

    // Parallel Map view
    await page.getByRole('button', { name: 'Parallel Map', exact: true }).click();
    record(await runAxeAudit(page, 'desktop-era-04-parallel-map', { deferAssert: true }));

    // Search open
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    record(await runAxeAudit(page, 'desktop-search-open', { deferAssert: true }));
    await page.getByRole('button', { name: 'Close search' }).click();

    // Issue-by-Issue Drawer
    await page.locator('.era-toolbar').getByRole('button', { name: /Issue-by-Issue \(34\)/i }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    record(await runAxeAudit(page, 'desktop-crossover-drawer', { deferAssert: true }));
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Stats modal
    await page.getByRole('button', { name: 'Stats', exact: true }).click();
    const stats = page.getByRole('dialog', { name: /^Stats$/i });
    await expect(stats).toBeVisible();
    record(await runAxeAudit(page, 'desktop-stats-modal', { deferAssert: true }));
    await page.keyboard.press('Escape');
    await expect(stats).toBeHidden();

    // Backup modal
    await page.getByRole('button', { name: 'Backup', exact: true }).click();
    const backup = page.getByRole('dialog', { name: /^Backup$/i });
    await expect(backup).toBeVisible();
    record(await runAxeAudit(page, 'desktop-backup-modal', { deferAssert: true }));
    await page.keyboard.press('Escape');
    await expect(backup).toBeHidden();

    // Era 00 slim Resume strip
    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^00\s/ }).click();
    record(await runAxeAudit(page, 'desktop-era-00-slim-bar', { deferAssert: true }));

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    record(await runAxeAudit(page, 'mobile-era-04', { deferAssert: true }));

    expect(allSevere, `Severe axe-core violations found: ${JSON.stringify(allSevere)}`).toEqual([]);
  });

  test('8. renders complete 12-era black-on-white archival print view with live [x] markers', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Mark #38 read via Up Next banner so print sync reflects live state beyond baseline
    await page.getByRole('region', { name: 'Up next reading guide' }).getByRole('button', { name: /Mark #38 Read/i }).click();
    await expect(page.getByLabel('Global deduplicated reading progress')).toContainText('26 / 713 read');

    await page.emulateMedia({ media: 'print' });

    const printMetrics = await page.evaluate(() => {
      const hiddenSelectors = [
        '.app-header.no-print',
        '.era-sidebar.no-print',
        '.era-rail.no-print',
        '.era-section.no-print',
        '.up-next.no-print',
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
        eraCount:
          printRoot?.querySelectorAll('section.era-section > h2.era-section__header').length ?? 0,
      };
    });

    console.log(
      `[print-metrics] hiddenStates=${JSON.stringify(printMetrics.hiddenStates)} printDisplay=${printMetrics.printDisplay} bodyBg=${printMetrics.bodyBg} bodyColor=${printMetrics.bodyColor} eraCount=${printMetrics.eraCount}`,
    );

    expect.soft(printMetrics.printDisplay).toBe('block');
    expect.soft(printMetrics.bodyBg).toBe('rgb(255, 255, 255)');
    expect.soft(printMetrics.bodyColor).toBe('rgb(17, 17, 17)');
    expect.soft(printMetrics.eraCount).toBe(13);

    for (let i = 0; i <= 11; i += 1) {
      const code = String(i).padStart(2, '0');
      expect.soft(printMetrics.printText).toContain(`Era ${code}:`);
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
  });
});
