import { expect, test, type Page } from '@playwright/test';

const IDEA = encodeURIComponent('a private galaxy music library');
const ROUTES = [
  ['home', 'v14-home'],
  ['question', 'v14-question'],
  ['readback', 'v14-readback'],
  ['clarity', 'v14-clarity-board'],
  ['plan', 'v14-plan'],
  ['iteration', 'v14-iteration'],
] as const;

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  return errors;
}

async function fit(page: Page): Promise<{ sw: number; iw: number }> {
  return page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
}

test('V14 screens: Home, exact nine questions, readback, clarity, plan and iteration work at 1440 and 375', async ({ page }) => {
  const errors = trackErrors(page);
  for (const [width, height] of [[1440, 900], [375, 812]] as const) {
    await page.setViewportSize({ width, height });
    for (const [route, testId] of ROUTES) {
      await page.goto(`/?screen=${route}&demo=1&idea=${IDEA}`);
      await expect(page.locator(`[data-testid="${testId}"]`)).toBeVisible();
      const size = await fit(page);
      expect(size.sw, `${route} overflows at ${width}px`).toBeLessThanOrEqual(size.iw);
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/?screen=home&demo=1&idea=${IDEA}`);
  await page.locator('[data-testid="v14-home-start"]').click();
  await expect(page.locator('.v2-app')).toHaveAttribute('data-screen', 'idea');

  await page.goto(`/?screen=question&demo=1&idea=${IDEA}`);
  await expect(page.locator('[data-testid="v14-question-count"]')).toHaveText(/Question \d of 9/);
  await expect(page.locator('[data-testid="v14-question-title"]')).not.toBeEmpty();
  await expect(page.locator('[data-testid="v14-specifics-features"]')).toHaveCount(1);
  expect(await page.locator('[data-testid="v14-specifics-features"]').evaluate((el) => el.hasAttribute('open'))).toBe(false);
  await expect(page.locator('[data-testid="v14-question-next"]')).toBeVisible();
  await expect(page.locator('[data-testid="v14-question-back"]')).toBeVisible();
  await page.locator('[data-testid="v14-question-next"]').click();
  await expect(page.locator('[data-testid="v14-question-count"]')).toHaveText(/Question \d of 9/);

  await page.goto(`/?screen=readback&demo=1&idea=${IDEA}`);
  for (const id of ['v14-readback-skipped-look', 'v14-readback-conflicts', 'v14-readback-assumption', 'v14-readback-clarify', 'v14-readback-rank', 'v14-readback-lint']) {
    await expect(page.locator(`[data-testid="${id}"]`).first()).toBeVisible();
  }

  await page.goto(`/?screen=clarity&demo=1&idea=${IDEA}`);
  const choice = page.locator('[data-testid="v14-clarity-choice"]').first();
  await expect(choice).toHaveAttribute('aria-label', /Choose /);
  await expect(page.locator('[data-testid="v14-clarity-references"] img').first()).toHaveAttribute('alt', /.+/);
  for (const id of ['v14-clarity-accept-all', 'v14-clarity-change', 'v14-clarity-see-all', 'v14-clarity-skip-all']) {
    await expect(page.locator(`[data-testid="${id}"]`)).toBeVisible();
  }

  await page.goto(`/?screen=plan&demo=1&idea=${IDEA}`);
  for (const id of ['v14-plan-stream-edit', 'v14-plan-stream-delta', 'v14-plan-copy-prompt', 'v14-plan-write-spec', 'v14-plan-export', 'v14-plan-pro-tweaks']) {
    await expect(page.locator(`[data-testid="${id}"]`)).toBeVisible();
  }
  expect(await page.locator('[data-testid="v14-plan-pro-tweaks"]').evaluate((el) => el.hasAttribute('open'))).toBe(false);

  await page.goto(`/?screen=iteration&demo=1&idea=${IDEA}`);
  await expect(page.locator('[data-testid="v14-iteration"]')).toContainText('Local preview only; no live host turn is sent.');
  for (const id of ['v14-iteration-dump', 'v14-iteration-ask', 'v14-iteration-before-after', 'v14-iteration-keep', 'v14-iteration-send-back', 'v14-iteration-undo', 'v14-iteration-history']) {
    await expect(page.locator(`[data-testid="${id}"]`)).toBeVisible();
  }
  await page.locator('[data-testid="v14-iteration-dump"]').fill('make the list calmer');
  await page.locator('[data-testid="v14-iteration-chip"]').first().click();
  await expect(page.locator('[data-testid="v14-iteration-delta"]')).toBeVisible();
  await page.locator('[data-testid="v14-iteration-keep"]').click();
  await expect(page.locator('[data-testid="v14-iteration-history"]')).toContainText('1.');

  await page.goto(`/?screen=home&demo=1&idea=${IDEA}`);
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const style = el ? getComputedStyle(el) : null;
    return { tag: el?.tagName ?? '', outline: style?.outlineStyle ?? '', width: style?.outlineWidth ?? '' };
  });
  expect(focus.tag).not.toBe('');
  expect(['solid', 'dashed', 'double']).toContain(focus.outline);
  expect(parseFloat(focus.width)).toBeGreaterThanOrEqual(1);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('V14 build and delta demo screens expose local-preview copy and do not overflow at 1440 or 375', async ({ page }) => {
  const errors = trackErrors(page);
  for (const [width, height] of [[1440, 900], [375, 812]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/?screen=build&demo=1&idea=${IDEA}`);
    await expect(page.locator('body')).toContainText('Nothing is written until you press Start build.');
    const buildFit = await fit(page);
    expect(buildFit.sw, `build overflows at ${width}px`).toBeLessThanOrEqual(buildFit.iw);

    await page.goto(`/?screen=delta&demo=1&idea=${IDEA}`);
    await expect(page.locator('body')).toContainText('What will change');
    await expect(page.locator('body')).toContainText('Next: the edit prompt');
    const deltaFit = await fit(page);
    expect(deltaFit.sw, `delta overflows at ${width}px`).toBeLessThanOrEqual(deltaFit.iw);
  }
  expect(errors, errors.join('\n')).toEqual([]);
});
