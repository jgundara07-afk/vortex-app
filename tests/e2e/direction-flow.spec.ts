// Slice 5 direction-flow DOM contract. Runs in CI with `npm run test:e2e` (Playwright).
// Guards the full direction flow against UI regressions: visual previews, compare, change
// category with search, mix, lock, reject, ban, more/less, undo, reset, custom save, accept all.
import { expect, test, type Page } from '@playwright/test';

const LOOK_URL = '/?screen=look&demo=1&idea=' + encodeURIComponent('a calm booking app for a barber shop with open times');

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  return errors;
}

async function fits(page: Page): Promise<{ sw: number; iw: number }> {
  return page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
}

async function openCardPro(page: Page): Promise<void> {
  await page.locator('[data-testid="direction-card-pro"]').evaluateAll((els) => {
    for (const el of els) el.setAttribute('open', '');
  });
}

test('direction flow: visual previews, compare, change, mix, lock, reject, more/less, undo, reset, save, accept all', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(LOOK_URL);
  const studio = page.locator('[data-testid="direction-studio"]');
  await expect(studio).toBeVisible();
  const proDetails = page.locator('[data-testid="direction-pro-details"]');
  if (!(await proDetails.evaluate((el) => el.hasAttribute('open')))) await proDetails.locator('summary').click();
  const previews = page.locator('[data-direction-card] [data-testid="direction-preview"]');
  await expect(previews).toHaveCount(3);
  const archetypes = await previews.evaluateAll((els) => els.map((el) => el.getAttribute('data-archetype')));
  expect(new Set(archetypes).size).toBe(1);
  expect(archetypes[0]).toBeTruthy();
  const tiers = await previews.evaluateAll((els) => els.map((el) => el.getAttribute('data-tier')));
  expect(tiers).toEqual(['Safe', 'Bold', 'Wild']);
  const packs = await page.locator('[data-direction-card]').evaluateAll((els) => els.map((el) => el.getAttribute('data-pack')));
  expect(new Set(packs).size).toBe(3);
  // Same content across the three cards; different visual design.
  const titles = await previews.evaluateAll((els) => els.map((el) => el.querySelector('.s5-preview__top strong')?.textContent ?? ''));
  expect(new Set(titles).size).toBe(1);
  const backgrounds = await previews.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
  expect(new Set(backgrounds).size).toBe(3);
  // Shared signals above cards; no repeated Why recommended or banned phrase.
  await expect(page.locator('[data-testid="closest-starting-point"]')).toBeVisible();
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(/Why recommended:/);
  expect(bodyText.toLowerCase()).not.toContain('choose your aesthetic');
  expect(bodyText).toContain('Closest starting point');
  await expect(page.locator('[data-testid="direction-feedback"]')).toHaveCount(21);
  await expect(page.locator('[data-testid="direction-weight"]').first()).not.toContainText('not passed to Gate 2');

  // Compare view shows all three previews side by side.
  await page.locator('[data-testid="compare-toggle"]').click();
  await expect(page.locator('[data-testid="compare-view"] [data-testid="direction-preview"]')).toHaveCount(3);
  await page.locator('[data-testid="compare-toggle"]').click();

  // Change one category: three visual choices plus search.
  await page.locator('[data-testid="direction-category"]').selectOption('typography');
  await page.locator('[data-testid="change-one-category"]').click();
  await expect(page.locator('[data-testid="category-choice"]')).toHaveCount(3);
  await page.locator('[data-testid="direction-search"]').fill('mono');
  await expect(page.locator('[data-testid="direction-search-results"]')).toBeVisible();
  expect(await page.locator('[data-testid="direction-search-result"]').count()).toBeGreaterThan(0);
  await page.locator('[data-testid="category-choice"]').first().click();
  await expect(page.locator('[data-testid="direction-status"]')).toContainText('Changed only typography');
  await expect(page.locator('[data-testid="direction-locks"]')).toHaveCount(0);

  // Lock survives regenerate; mix changes only the chosen category.
  await page.locator('[data-testid="direction-category"]').selectOption('palette');
  await page.locator('[data-testid="lock-axis"]').click();
  await expect(page.locator('[data-testid="direction-locks"]')).toContainText('Palette');
  await page.locator('[data-testid="regenerate-unlocked"]').click();
  await expect(page.locator('[data-testid="direction-locks"]')).toContainText('Palette');
  await page.locator('[data-testid="mix-category"]').selectOption('effects');
  await page.locator('[data-testid="mix-by-category"]').click();
  await expect(page.locator('[data-testid="direction-status"]')).toContainText('Mixed only effects');

  // Reject removes the pack from the cards; ban removes traits from later recommendations.
  await openCardPro(page);
  await page.locator('[data-testid="reject-direction"]').first().click();
  await expect(page.locator('[data-direction-card]')).toHaveCount(3);
  const afterReject = await page.locator('[data-direction-card]').evaluateAll((els) => els.map((el) => el.getAttribute('data-pack')));
  expect(afterReject).not.toContain(packs[0]);
  await page.locator('[data-testid="ban-trait-input"]').fill('brutalist');
  await page.locator('[data-testid="ban-trait"]').click();
  await expect(page.locator('[data-testid="direction-status"]')).toContainText('Banned trait "brutalist"');

  // More/less reranks without resetting locked choices; weights are labelled as passed to Gate 2.
  await openCardPro(page);
  await page.locator('[data-testid="more-like-this"]').first().click();
  await expect(page.locator('[data-testid="direction-status"]')).toContainText('locks and chosen categories stayed exact');
  expect(await page.locator('[data-testid="direction-weight"]').evaluateAll((els) => els.map((el) => el.textContent ?? '').join(' '))).toMatch(/\+1/);
  await openCardPro(page);
  await page.locator('[data-testid="less-like-this"]').nth(1).click();
  await expect(page.locator('[data-testid="direction-status"]')).toContainText('locks and chosen categories stayed exact');
  await expect(page.locator('[data-testid="direction-locks"]')).toContainText('Palette');
  expect(await page.locator('[data-testid="direction-weight"]').evaluateAll((els) => els.map((el) => el.textContent ?? '').join(' '))).toMatch(/-1/);

  // Undo restores the prior graph; reset returns to the recommended direction.
  await page.locator('[data-testid="undo-direction"]').click();
  await expect(page.locator('[data-testid="direction-status"]')).toContainText('Undid the last design change');
  await page.locator('[data-testid="reset-recommended"]').click();
  await expect(page.locator('[data-testid="direction-status"]')).toContainText('Reset to the recommended');

  // Custom aesthetic is versioned and not counted in the canonical 50.
  await page.locator('[data-testid="custom-aesthetic-name"]').fill('Barber Calm Mix');
  await page.locator('[data-testid="save-custom-aesthetic"]').click();
  await expect(page.locator('[data-testid="custom-aesthetic-saved"]')).toContainText('v1');
  await expect(page.locator('[data-testid="custom-aesthetic-saved"]')).toContainText('counted in canonical 50: false');

  // No sideways scroll at desktop or phone width; Accept all lands on the plan.
  let fit = await fits(page);
  expect(fit.sw).toBeLessThanOrEqual(fit.iw);
  await page.setViewportSize({ width: 375, height: 812 });
  fit = await fits(page);
  expect(fit.sw).toBeLessThanOrEqual(fit.iw);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-testid="accept-all"]').click();
  await expect(page.locator('.v2-app')).toHaveAttribute('data-screen', 'plan');
  expect(errors, errors.join('\n')).toEqual([]);
});
