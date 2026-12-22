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

const EXPECTED_ERA_COUNTS: readonly { code: string; id: string; count: string; label: RegExp }[] = [
  { code: '00', id: 'era-00-origins', count: '0/20', label: /00.*Origins/i },
  { code: '01', id: 'era-01-disassembled-house-of-m', count: '0/50', label: /01.*Disassembled/i },
  { code: '02', id: 'era-02-civil-war', count: '0/35', label: /02.*Civil War/i },
  { code: '03', id: 'era-03-the-initiative', count: '11/48', label: /03.*Initiative/i },
  { code: '04', id: 'era-04-secret-invasion', count: '14/46', label: /04.*Secret Invasion/i },
  { code: '05', id: 'era-05-dark-reign', count: '0/70', label: /05.*Dark Reign/i },
  { code: '06', id: 'era-06-siege', count: '0/67', label: /06.*Siege/i },
  { code: '07', id: 'era-07-heroic-age', count: '0/70', label: /07.*Heroic Age/i },
  { code: '08', id: 'era-08-fear-itself', count: '0/91', label: /08.*Fear Itself/i },
  { code: '09', id: 'era-09-avx', count: '0/71', label: /09.*AvX/i },
  { code: '10', id: 'era-10-marvel-now-hickman', count: '0/135', label: /10.*Marvel NOW/i },
  { code: '11', id: 'era-11-secret-wars', count: '0/10', label: /11.*Secret Wars/i },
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
  const hasAxe = await page.evaluate(() => typeof (window as unknown as { axe?: unknown }).axe !== 'undefined');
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

test.describe('Full Independent QA Suite (Phase 7)', () => {
  test('1. renders exact 25/713 baseline and navigates all 12 eras including Ultimate Bounded Trunk', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    await expect(globalProgress).toContainText('25 / 713 read');

    // Era 04 is active focus on initial load
    await expect(page.locator('#era-heading-era-04-secret-invasion')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('14 / 46 unique');

    // All 12 eras appear in sidebar navigation with exact read/total baselines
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

    // Jump to Era 00 Origins
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^00\s/ }).click();
    await expect(page.locator('#era-heading-era-00-origins')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('0 / 20 unique');

    // Jump to Era 09 AvX and verify Ultimate Bounded Trunk badges
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^09\s/ }).click();
    await expect(page.locator('#era-heading-era-09-avx')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('0 / 71 unique');
    for (const blockId of [
      'block-ultimate-thor',
      'block-ultimate-fallout',
      'block-ultimate-hawkeye',
      'block-ultimate-ultimates',
    ]) {
      await expect(page.locator(`#${blockId}`)).toContainText('Bounded Trunk');
    }

    // Jump to Era 11 Secret Wars
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^11\s/ }).click();
    await expect(page.locator('#era-heading-era-11-secret-wars')).toBeVisible();
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('0 / 10 unique');

    // Jump back to Era 04 via Active Focus header button
    await page.getByRole('button', { name: /Active Focus: Secret Invasion.*Era 04/i }).click();
    await expect(page.locator('#era-heading-era-04-secret-invasion')).toBeVisible();
  });

  test('2. syncs Levels 1-3, toggles linear scopes, accesses all 8 fine orders, and deduplicates shared issues', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });

    // All 8 fine crossover groups appear in sidebar (4 Req + 4 Opt)
    const crossoverButtons = sidebar.locator('.sidebar-crossovers button');
    await expect(crossoverButtons).toHaveCount(8);
    await expect(sidebar.locator('.sidebar-crossovers .badge--required')).toHaveCount(4);
    await expect(sidebar.locator('.sidebar-crossovers .badge--optional')).toHaveCount(4);

    // Parallel Lanes <-> Recommended Linear (Era and All 12 Eras)
    await page.getByRole('button', { name: 'Recommended Linear' }).click();
    const linearBoard = page.getByLabel('Recommended linear reading order');
    await expect(linearBoard).toBeVisible();
    await expect(linearBoard.locator('.linear-step')).toHaveCount(6);

    await linearBoard.getByRole('button', { name: 'All 12 Eras' }).click();
    await expect(linearBoard.locator('.linear-step')).toHaveCount(72);

    await linearBoard.getByRole('button', { name: 'Era 04', exact: true }).click();
    await expect(linearBoard.locator('.linear-step')).toHaveCount(6);
    await page.getByRole('button', { name: 'Parallel Lanes' }).click();
    await expect(page.locator('.swimlane-grid')).toBeVisible();

    // Open Secret Invasion Level 3 fine order drawer and verify exact -1 shared-issue sync
    await page.locator('.era-toolbar').getByRole('button', { name: 'Open Crossover Order' }).click();
    const siDrawer = page.getByRole('dialog', { name: /Secret Invasion/i });
    await expect(siDrawer).toBeVisible();
    await expect(siDrawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');

    const ma13 = siDrawer.locator('#fine-step-fine-secret-invasion-7');
    await expect(ma13).toBeChecked();
    await ma13.click({ force: true });

    await expect(ma13).not.toBeChecked();
    await expect(siDrawer.locator('.drawer__progress-meta')).toContainText('7 / 34 total read');
    await expect(globalProgress).toContainText('24 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('13 / 46 unique');
    await expect(page.locator('#block-mighty-avengers-12-19 .progress__label')).toContainText('7 / 8 read');

    await ma13.click({ force: true });
    await expect(ma13).toBeChecked();
    await expect(siDrawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');
    await expect(globalProgress).toContainText('25 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('14 / 46 unique');
    await expect(page.locator('#block-mighty-avengers-12-19 .progress__label')).toContainText('8 / 8 read');
    await page.keyboard.press('Escape');
    await expect(siDrawer).toBeHidden();

    // Open Infinity (era-10) fine order drawer, verify Required badge & toggle sync
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^10\s/ }).click();
    await expect(page.locator('#era-heading-era-10-marvel-now-hickman')).toBeVisible();
    await page.locator('.era-toolbar').getByRole('button', { name: /Infinity/i }).click();
    const infDrawer = page.getByRole('dialog', { name: /Infinity/i });
    await expect(infDrawer).toBeVisible();
    await expect(infDrawer.locator('.drawer__progress-meta')).toContainText('0 / 21 total read');
    await expect(infDrawer.locator('.badge--required').first()).toBeVisible();

    const infStep1 = infDrawer.locator('#fine-step-fine-infinity-1');
    await infStep1.click({ force: true });
    await expect(infDrawer.locator('.drawer__progress-meta')).toContainText('1 / 21 total read');
    await expect(globalProgress).toContainText('26 / 713 read');
    await infStep1.click({ force: true });
    await expect(globalProgress).toContainText('25 / 713 read');
    await page.keyboard.press('Escape');
    await expect(infDrawer).toBeHidden();

    // Verify Secret War (2004) shared-lane indicator in Era 00 and Active Focus return to Era 04
    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^00\s/ }).click();
    await expect(page.locator('#block-secret-war-2004')).toContainText('Shared with Bendis');
    await page.getByRole('button', { name: /Active Focus: Secret Invasion.*Era 04/i }).click();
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
      page.getByRole('complementary', { name: 'Era navigation sidebar' })
        .locator('nav[aria-label="Reading eras"]')
        .getByRole('button', { name: /^04\s/ }),
    ).toContainText('15/46');
  });

  test('4. executes global Sentry search with jump chips, lane/status facets, and empty-state reset', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Search and filter reading guide' }).click();
    const searchRegion = page.getByRole('search', { name: 'Search and filter reading guide' });
    await expect(searchRegion).toBeVisible();

    // Global "Sentry" search across all 12 eras
    await searchRegion.getByRole('button', { name: 'All 12 Eras' }).click();
    const searchInput = searchRegion.getByLabel(/Search series, issues, eras/i);
    await searchInput.fill('Sentry');

    const eraHits = searchRegion.getByLabel('Matching blocks by era');
    await expect(eraHits).toBeVisible();
    const era00Chip = eraHits.getByRole('button', { name: /00.*Origins/i });
    await expect(era00Chip).toBeVisible();
    await era00Chip.click();
    await expect(page.locator('#era-heading-era-00-origins')).toBeVisible();
    await expect(page.locator('#block-sentry-2000-origins')).toBeVisible();

    // Clear and filter Lane = Hickman, Status = Completed
    await searchRegion.getByRole('button', { name: 'Clear Filters' }).click();
    await searchRegion.getByLabel('Lane').selectOption('lane-hickman');
    await searchRegion.getByLabel('Status').selectOption('completed');
    await expect(searchRegion.locator('.filter-bar__summary')).toContainText('2 blocks · 14 unique issues');

    // Jump to Era 04 to confirm both completed Hickman blocks render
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

  test('5. executes lossless JSON export -> clear -> invalid-import guard -> import -> reset round-trip', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');

    // Mark 1 extra issue read -> 26 / 713
    const naBlock = page.locator('#block-new-avengers-38-47');
    await naBlock.getByRole('button', { name: /Issues \(10\)/ }).click();
    await naBlock.getByLabel('New Avengers (2004) #38').first().click();
    await expect(globalProgress).toContainText('26 / 713 read');

    // Open Backup modal & export real JSON download
    await page.getByRole('button', { name: /Open backup, import, export, and reset/i }).click();
    const backupDialog = page.getByRole('dialog', { name: /Export, Import & Reset/i });
    await expect(backupDialog).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await backupDialog.getByRole('button', { name: 'Download JSON Backup' }).click();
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
    await backupDialog.getByLabel('Paste progress backup JSON').fill('{invalid-json');
    await backupDialog.getByRole('button', { name: 'Validate Preview' }).click();
    await expect(backupDialog.getByRole('alert')).toContainText(/could not be validated/i);
    await expect(globalProgress).toContainText('26 / 713 read');

    // Clear All Progress via inline role="alertdialog" confirmation -> 0 / 713
    await backupDialog.getByRole('button', { name: /Clear All Progress/i }).click();
    const clearConfirm = backupDialog.getByRole('alertdialog', { name: /Confirm clear all progress/i });
    await expect(clearConfirm).toBeVisible();
    await clearConfirm.getByRole('button', { name: 'Confirm Clear All' }).click();
    await expect(backupDialog).toBeHidden();
    await expect(globalProgress).toContainText('0 / 713 read');

    // Re-open Backup modal & import downloaded JSON via file input -> 26 / 713 restored
    await page.getByRole('button', { name: /Open backup, import, export, and reset/i }).click();
    await expect(backupDialog).toBeVisible();
    await backupDialog.locator('input[type="file"]').setInputFiles(downloadPath!);
    await expect(backupDialog.locator('.backup-preview')).toContainText('26 read issues');
    await backupDialog.getByRole('button', { name: 'Apply Imported Data' }).click();
    await expect(backupDialog).toBeHidden();
    await expect(globalProgress).toContainText('26 / 713 read');

    // Reset to Baseline -> 25 / 713
    await page.getByRole('button', { name: /Open backup, import, export, and reset/i }).click();
    await expect(backupDialog).toBeVisible();
    await backupDialog.getByRole('button', { name: /Reset to Baseline/i }).click();
    const resetConfirm = backupDialog.getByRole('alertdialog', {
      name: /Confirm reset to initial baseline/i,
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
    await assertNoHorizontalOverflow(page, 'desktop Era 04 swimlanes');

    await page.getByRole('button', { name: 'Recommended Linear' }).click();
    await assertNoHorizontalOverflow(page, 'desktop Era 04 linear');
    await page.getByRole('button', { name: 'All 12 Eras' }).click();
    await assertNoHorizontalOverflow(page, 'desktop All 12 Eras linear');
    await page.getByRole('button', { name: 'Parallel Lanes' }).click();

    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^00\s/ }).click();
    await assertNoHorizontalOverflow(page, 'desktop Era 00');

    await sidebar.locator('nav[aria-label="Reading eras"]').getByRole('button', { name: /^09\s/ }).click();
    await assertNoHorizontalOverflow(page, 'desktop Era 09');

    await page.getByRole('button', { name: 'Search and filter reading guide' }).click();
    await assertNoHorizontalOverflow(page, 'desktop Search panel');
    await page.getByRole('button', { name: 'Close search and filters' }).click();

    await page.getByRole('button', { name: 'Open reading progress analytics' }).click();
    await expect(page.getByRole('dialog', { name: /Progress Overview/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Analytics modal');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /Open backup, import, export, and reset/i }).click();
    await expect(page.getByRole('dialog', { name: /Export, Import & Reset/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Backup modal');
    await page.keyboard.press('Escape');
  });

  test('6b. has zero horizontal overflow and audits >=44px tap targets on mobile (390×844)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await assertNoHorizontalOverflow(page, 'mobile Era 04');

    // Audit tap targets on primary header, era rail, toolbar, and visible block card buttons
    const smallTargets = await page.evaluate(() => {
      const selectors = [
        '.app-header__action-btn',
        '.app-header__focus-btn',
        '.era-rail__chip',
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

    // Switch to Era 05
    const mobileNav = page.getByRole('navigation', { name: 'Era navigation' });
    await mobileNav.getByRole('button', { name: /^05\s/ }).click();
    await expect(page.locator('#era-heading-era-05-dark-reign')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Era 05');

    // Open mobile Fine Order drawer
    await page.locator('.mobile-crossovers').getByRole('button', { name: /Secret Invasion/i }).click();
    await expect(page.getByRole('dialog', { name: /Secret Invasion/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Fine Order drawer');
    await page.keyboard.press('Escape');

    // Search panel on mobile
    await page.getByRole('button', { name: 'Search and filter reading guide' }).click();
    await assertNoHorizontalOverflow(page, 'mobile Search panel');
    await page.getByRole('button', { name: 'Close search and filters' }).click();

    // Analytics modal on mobile
    await page.getByRole('button', { name: 'Open reading progress analytics' }).click();
    await expect(page.getByRole('dialog', { name: /Progress Overview/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Analytics modal');
    await page.keyboard.press('Escape');

    // Backup modal on mobile
    await page.getByRole('button', { name: /Open backup, import, export, and reset/i }).click();
    await expect(page.getByRole('dialog', { name: /Export, Import & Reset/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Backup modal');
    await page.keyboard.press('Escape');

    expect(
      smallTargets,
      `Primary mobile controls below 44px tap target: ${JSON.stringify(smallTargets)}`,
    ).toEqual([]);
  });

  test('7. passes axe-core with zero critical/serious WCAG violations on desktop and mobile + Escape/h1 checks', async ({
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

    // Desktop 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    record(await runAxeAudit(page, 'desktop-era-04', { deferAssert: true }));

    // Search open
    await page.getByRole('button', { name: 'Search and filter reading guide' }).click();
    record(await runAxeAudit(page, 'desktop-search-open', { deferAssert: true }));
    await page.getByRole('button', { name: 'Close search and filters' }).click();

    // Fine Order drawer
    await page.locator('.era-toolbar').getByRole('button', { name: 'Open Crossover Order' }).click();
    const drawer = page.getByRole('dialog', { name: /Secret Invasion/i });
    await expect(drawer).toBeVisible();
    record(await runAxeAudit(page, 'desktop-fine-order-drawer', { deferAssert: true }));
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Analytics modal
    await page.getByRole('button', { name: 'Open reading progress analytics' }).click();
    const analytics = page.getByRole('dialog', { name: /Progress Overview/i });
    await expect(analytics).toBeVisible();
    record(await runAxeAudit(page, 'desktop-analytics-modal', { deferAssert: true }));
    await page.keyboard.press('Escape');
    await expect(analytics).toBeHidden();

    // Backup modal
    await page.getByRole('button', { name: /Open backup, import, export, and reset/i }).click();
    const backup = page.getByRole('dialog', { name: /Export, Import & Reset/i });
    await expect(backup).toBeVisible();
    record(await runAxeAudit(page, 'desktop-backup-modal', { deferAssert: true }));
    await page.keyboard.press('Escape');
    await expect(backup).toBeHidden();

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

    // Toggle one extra issue read so live sync in print output is verified beyond baseline
    const naBlock = page.locator('#block-new-avengers-38-47');
    await naBlock.getByRole('button', { name: /Issues \(10\)/ }).click();
    await naBlock.getByLabel('New Avengers (2004) #38').first().click();
    await expect(page.getByLabel('Global deduplicated reading progress')).toContainText('26 / 713 read');

    await page.emulateMedia({ media: 'print' });

    const printMetrics = await page.evaluate(() => {
      const hiddenSelectors = [
        '.app-header.no-print',
        '.era-sidebar.no-print',
        '.era-rail.no-print',
        '.era-section.no-print',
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
        eraCount: printRoot?.querySelectorAll('section.era-section > h2.era-section__header').length ?? 0,
      };
    });

    console.log(
      `[print-metrics] hiddenStates=${JSON.stringify(printMetrics.hiddenStates)} printDisplay=${printMetrics.printDisplay} bodyBg=${printMetrics.bodyBg} bodyColor=${printMetrics.bodyColor} eraCount=${printMetrics.eraCount}`,
    );

    // Check archival view content & contrast first using soft assertions so every finding surfaces
    expect.soft(printMetrics.printDisplay).toBe('block');
    expect.soft(printMetrics.bodyBg).toBe('rgb(255, 255, 255)');
    expect.soft(printMetrics.bodyColor).toBe('rgb(17, 17, 17)');
    expect.soft(printMetrics.eraCount).toBe(13); // 12 eras + 1 Required Fine Crossovers section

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
