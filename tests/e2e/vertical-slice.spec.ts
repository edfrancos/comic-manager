import { expect, test, type Page } from '@playwright/test';

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected in ${contextLabel}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  ).toBeLessThanOrEqual(metrics.clientWidth);
}

test.describe('Phase 5 vertical slice (Secret Invasion & Dark Reign)', () => {
  test('loads exact 25/713 baseline, Era 04 active (14/46), and switches to Era 05 (0/70)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    await expect(globalProgress).toContainText('25 / 713 read');

    // Era 04 (Secret Invasion) is active on initial load with 14 / 46 unique read
    const era04Heading = page.locator('#era-heading-era-04-secret-invasion');
    await expect(era04Heading).toBeVisible();
    await expect(era04Heading).toContainText(/Secret Invasion/i);
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('14 / 46 unique');

    // Switch to Era 05 (Dark Reign) via the desktop era sidebar
    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });
    const era05Button = sidebar.getByRole('button', { name: /05.*Dark Reign/i });
    await expect(era05Button).toContainText('0/70');
    await era05Button.click();

    const era05Heading = page.locator('#era-heading-era-05-dark-reign');
    await expect(era05Heading).toBeVisible();
    await expect(era05Heading).toContainText(/Dark Reign/i);
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('0 / 70 unique');
    await expect(globalProgress).toContainText('25 / 713 read');
  });

  test('renders with zero horizontal overflow on desktop (1440×900)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('#era-heading-era-04-secret-invasion')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Era 04 swimlanes');

    await page.getByRole('button', { name: 'Recommended Linear' }).click();
    await expect(page.getByLabel('Recommended linear reading order')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Era 04 linear');

    await page.getByRole('button', { name: 'Parallel Lanes' }).click();
    const sidebar = page.getByRole('complementary', { name: 'Era navigation sidebar' });
    await sidebar.getByRole('button', { name: /05.*Dark Reign/i }).click();
    await expect(page.locator('#era-heading-era-05-dark-reign')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop Era 05 swimlanes');
  });

  test('renders with zero horizontal overflow on mobile (390×844)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('#era-heading-era-04-secret-invasion')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Era 04 swimlanes');

    await page.getByRole('button', { name: 'Recommended Linear' }).click();
    await expect(page.getByLabel('Recommended linear reading order')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Era 04 linear');

    await page.locator('.era-toolbar').getByRole('button', { name: 'Open Crossover Order' }).click();
    await expect(page.getByRole('dialog', { name: /Secret Invasion/i })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Era 04 fine order drawer');
    await page.keyboard.press('Escape');

    // Era 05 on mobile via top snap rail
    const mobileNav = page.getByRole('navigation', { name: 'Era navigation' });
    await mobileNav.getByRole('button', { name: /05.*Dark Reign/i }).click();
    await expect(page.locator('#era-heading-era-05-dark-reign')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile Era 05');
  });

  test('toggles cleanly between Parallel Lanes and Recommended Linear without losing state', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    const parallelBtn = page.getByRole('button', { name: 'Parallel Lanes' });
    const linearBtn = page.getByRole('button', { name: 'Recommended Linear' });

    await expect(parallelBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(linearBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.swimlane-grid')).toBeVisible();

    // Expand New Avengers block and mark issue #38 read in Parallel Lanes
    const naBlock = page.locator('#block-new-avengers-38-47');
    await naBlock.getByRole('button', { name: /Issues \(10\)/ }).click();
    await naBlock.getByLabel('New Avengers (2004) #38').first().click();
    await expect(globalProgress).toContainText('26 / 713 read');

    // Switch to Recommended Linear — state persists
    await linearBtn.click();
    await expect(linearBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(parallelBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByLabel('Recommended linear reading order')).toBeVisible();
    await expect(globalProgress).toContainText('26 / 713 read');
    await expect(page.locator('#block-new-avengers-38-47 .progress__label')).toContainText('1 / 10 read');

    // Switch back to Parallel Lanes — state persists
    await parallelBtn.click();
    await expect(parallelBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.swimlane-grid')).toBeVisible();
    await expect(globalProgress).toContainText('26 / 713 read');
    await expect(page.locator('#block-new-avengers-38-47 .progress__label')).toContainText('1 / 10 read');
  });

  test('syncs Secret Invasion Fine Order drawer and prevents shared-issue double counting', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    await expect(globalProgress).toContainText('25 / 713 read');

    // Open Level 3 Fine Crossover Order drawer from Era 04 toolbar
    await page.locator('.era-toolbar').getByRole('button', { name: 'Open Crossover Order' }).click();

    const drawer = page.getByRole('dialog', { name: /Secret Invasion/i });
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');

    // Toggle shared issue Mighty Avengers (2007) #13 (step 7) OFF
    const ma13Checkbox = drawer.locator('#fine-step-fine-secret-invasion-7');
    await expect(ma13Checkbox).toBeChecked();
    await ma13Checkbox.click({ force: true });

    await expect(ma13Checkbox).not.toBeChecked();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('7 / 34 total read');
    // Global counter drops by EXACTLY 1 (25 -> 24), proving no cross-lane double-counting
    await expect(globalProgress).toContainText('24 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('13 / 46 unique');
    await expect(page.locator('#block-mighty-avengers-12-19 .progress__label')).toContainText('7 / 8 read');

    // Toggle Mighty Avengers (2007) #13 back ON -> exact restore to 25 / 713
    await ma13Checkbox.click({ force: true });
    await expect(ma13Checkbox).toBeChecked();
    await expect(drawer.locator('.drawer__progress-meta')).toContainText('8 / 34 total read');
    await expect(globalProgress).toContainText('25 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('14 / 46 unique');
    await expect(page.locator('#block-mighty-avengers-12-19 .progress__label')).toContainText('8 / 8 read');

    // Escape closes the drawer cleanly
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });

  test('persists a toggled unread issue across full page reload via localStorage', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const globalProgress = page.getByLabel('Global deduplicated reading progress');
    await expect(globalProgress).toContainText('25 / 713 read');

    const naBlock = page.locator('#block-new-avengers-38-47');
    await naBlock.getByRole('button', { name: /Issues \(10\)/ }).click();
    await naBlock.getByLabel('New Avengers (2004) #38').first().click();

    await expect(globalProgress).toContainText('26 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('15 / 46 unique');

    // Reload and verify localStorage persistence
    await page.reload();
    await expect(globalProgress).toContainText('26 / 713 read');
    await expect(page.locator('.era-header__metrics .progress__label')).toContainText('15 / 46 unique');

    const naBlockAfterReload = page.locator('#block-new-avengers-38-47');
    await expect(naBlockAfterReload.locator('.progress__label')).toContainText('1 / 10 read');
    await naBlockAfterReload.getByRole('button', { name: /Issues \(10\)/ }).click();
    await expect(
      naBlockAfterReload.locator('input[type="checkbox"]').first(),
    ).toBeChecked();
  });
});
