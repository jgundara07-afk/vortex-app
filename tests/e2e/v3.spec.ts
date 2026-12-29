import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const STORAGE_KEY = 'vortex.v3.session';
const ORIGIN = 'http://127.0.0.1:3000';

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

async function reset(page: Page): Promise<void> {
  await page.goto('/?app=v3');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function layoutAudit(page: Page) {
  return page.evaluate(() => {
    const iw = window.innerWidth;
    const sw = document.documentElement.scrollWidth;
    let min = 999;
    let minText = '';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const text = (node.textContent ?? '').trim();
      const el = node.parentElement;
      if (text && el && !el.closest('.v3-sr') && !el.closest('option') && !el.closest('.v3-skip')) {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && rect.width > 0 && rect.height > 0) {
          const size = parseFloat(style.fontSize);
          if (size < min) {
            min = size;
            minText = text.slice(0, 30);
          }
        }
      }
      node = walker.nextNode();
    }
    return { iw, sw, min, minText, placeholders: document.querySelectorAll('[placeholder]').length };
  });
}

async function expectFits(page: Page, label: string): Promise<void> {
  const audit = await layoutAudit(page);
  expect(audit.sw, `${label}: sideways scroll at ${audit.iw}px`).toBe(audit.iw);
  expect(audit.min, `${label}: smallest text "${audit.minText}" is ${audit.min}px`).toBeGreaterThanOrEqual(11);
  expect(audit.placeholders, `${label}: placeholder attributes found`).toBe(0);
}

test('full path: dump, shape, look, decide, ship, five exports, stream edits, palette, loop and session', async ({ page, context }) => {
  test.setTimeout(240_000);
  const chromium = test.info().project.name === 'chromium';
  if (chromium) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
  const errors = trackErrors(page);
  const h1 = page.getByRole('heading', { level: 1 });

  // ---------- Dump ----------
  await reset(page);
  await expect(h1).toHaveText('What should Vortex build?');
  await expect(page.locator('.v3-stepbtn[data-step="shape"]')).toBeDisabled();
  await page.locator('.v3-dump__examples').getByRole('button', { name: /Chair & Comb/ }).click();
  await expect(page.locator('#v3-raw')).toHaveValue(/Chair & Comb/);
  await page.getByRole('button', { name: /Extract the brief|Read my idea back/ }).click();
  await expect(page.locator('.v3-confirm')).toBeVisible();
  await expect(page.locator('#v3-brief-name')).toHaveValue('Chair & Comb');
  await expect(page.locator('#v3-brief-problem')).not.toHaveValue('');
  await expect(page.locator('#v3-brief-users')).not.toHaveValue('');
  await expect(page.locator('#v3-brief-goal')).not.toHaveValue('');
  await expect(page.locator('.v3-confirm')).toContainText('taken from your words');
  await page.locator('#v3-brief-users').fill('A barber with one chair and clients who text to book');
  await page.getByRole('button', { name: /Confirm and shape|Looks right/ }).click();

  // ---------- Shape ----------
  await expect(h1).toHaveText('What does it do?');
  const fnCard = (text: string) => page.locator('.v3-functions [role="checkbox"]', { hasText: text });
  await expect(fnCard('Capture the main thing')).toHaveAttribute('aria-checked', 'true');
  await expect(fnCard('Capture the main thing')).toBeDisabled();
  await expect(fnCard('Payments')).toHaveAttribute('aria-checked', 'true');
  await expect(fnCard('Search and filter')).toHaveAttribute('aria-checked', 'false');
  await fnCard('Search and filter').click();
  await expect(fnCard('Search and filter')).toHaveAttribute('aria-checked', 'true');

  // Pro hides the plain-words helpers; Flow brings them back.
  await expect(page.locator('.v3-lede')).toBeVisible();
  await expect(page.locator('.v3-pick__line').first()).toBeVisible();
  await page.locator('.v3-depth').getByRole('button', { name: 'Pro', exact: true }).click();
  await expect(page.locator('.v3-app')).toHaveAttribute('data-depth', 'pro');
  await expect(page.locator('.v3-pick__line')).toHaveCount(0);
  await expect(page.locator('.v3-lede')).toHaveCount(0);
  await page.locator('.v3-depth').getByRole('button', { name: 'Flow', exact: true }).click();
  await expect(page.locator('.v3-pick__line').first()).toBeVisible();

  await page.locator('#v3-own-add').fill('Text reminders 24 hours before each cut');
  await page.locator('#v3-own-add').press('Enter');
  await expect(page.locator('.v3-rows li')).toHaveCount(1);
  await expect(page.locator('.v3-rows li')).toContainText('KEEP WORDS');
  await expect(page.locator('.v3-rows li')).toContainText('Text reminders 24 hours before each cut');
  await page.locator('#v3-non-goal').fill('no loyalty points');
  await page.getByRole('button', { name: /Add non-goal|Add to leave-out list/ }).click();
  await expect(page.locator('.v3-goals')).toContainText('No loyalty points in v1.');
  const uploadGoal = page.locator('.v3-goals__row', { hasText: 'No photo or file uploads in v1.' });
  await uploadGoal.getByRole('button', { name: 'Drop' }).click();
  await expect(page.locator('.v3-goals')).not.toContainText('No photo or file uploads in v1.');
  await page.getByRole('button', { name: /Continue to Look|Next: pick how it looks/ }).click();

  // ---------- Look ----------
  await expect(h1).toHaveText('Pick the look.');
  const ref = (name: string) => page.getByRole('button', { name: `Use ${name}` });
  await expect(ref('Warm ledger')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.v3-refcard', { hasText: 'Warm ledger' })).toContainText('SUGGESTED');
  await expect(page.locator('.v3-preview-panel')).toContainText('Live token preview (Warm ledger)');
  await expect(page.locator('.v3-preview')).toHaveAttribute('data-vp', '1440');
  await page.locator('.v3-preview-panel').getByRole('button', { name: '375' }).click();
  await expect(page.locator('.v3-preview')).toHaveAttribute('data-vp', '375');
  await page.locator('.v3-preview-panel').getByRole('button', { name: '1440' }).click();
  await ref('Quiet paper').click();
  await expect(ref('Quiet paper')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.v3-preview-panel')).toContainText('Live token preview (Quiet paper)');
  await expect(page.locator('.v3-tokens')).toContainText('#F5EFE2');
  await page.locator('#v3-accent').selectOption('swiss-grid');
  await expect(page.locator('.v3-tokens')).toContainText('#D4462F');
  await expect(page.locator('.v3-preview__foot')).toContainText('accent from Swiss grid');
  await page.locator('#v3-accent').selectOption('');
  await ref('Warm ledger').click();
  await expect(page.locator('.v3-tokens')).toContainText('#C58B2A');
  await expect(page.locator('.v3-preview__foot')).not.toContainText('accent from');
  const stackCard = (text: string) => page.locator('.v3-stacks .v3-stack', { hasText: text });
  await expect(stackCard('Hosted Next.js app')).toContainText('RECOMMENDED');
  await expect(stackCard('Hosted Next.js app')).toContainText('next@15.1.0');
  await expect(stackCard('Hosted Next.js app')).toContainText('10/10 on this brief');
  await expect(stackCard('Hosted Next.js app')).toHaveAttribute('aria-pressed', 'true');
  await expect(stackCard('Local web app')).toBeDisabled();
  await expect(stackCard('Local web app')).toContainText('needs a server');
  await page.getByRole('button', { name: /Lock tokens and continue|Use this look and go on/ }).click();

  // ---------- Decide ----------
  await expect(h1).toHaveText('Decide the rest.');
  await expect(page.locator('.v3-lintbar .v3-tag', { hasText: 'orphan questions' })).toHaveText('0 orphan questions');
  await expect(page.getByRole('heading', { level: 3, name: 'When does the payment happen?' })).toBeVisible();
  await expect(page.getByText('When should someone sign in?')).toHaveCount(0);
  await expect(page.getByText('Who can open a shared link?')).toHaveCount(0);
  await expect(page.getByText('What files can people add?')).toHaveCount(0);
  const maps = await page.locator('.v3-question__map').allTextContents();
  expect(maps.length).toBeGreaterThan(4);
  for (const map of maps) expect(map).toMatch(/· Part \d+$/);
  await expect(page.getByRole('button', { name: /Continue to Ship|Next: get my prompt/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Accept suggested answers' }).click();
  await expect(page.locator('.v3-lintbar .v3-tag').first()).toHaveText('0 open');
  await expect(page.getByRole('button', { name: /Continue to Ship|Next: get my prompt/ })).toBeEnabled();

  // Consent gates start at No and show the plain consequence.
  const consent = () => page.locator('.v3-consent').first();
  await expect(consent()).toContainText('NO · SAFE DEFAULT');
  await expect(consent().getByRole('button', { name: 'No', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(consent()).toContainText('Test mode');
  await consent().getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page.locator('.v3-consent').first()).toContainText('ALLOWED');
  await expect(page.locator('.v3-consent').first()).toContainText('Checkout takes real payments through your payment provider.');
  await page.locator('.v3-consent').first().getByRole('button', { name: 'No', exact: true }).click();
  await expect(page.locator('.v3-consent').first()).toContainText('NO · SAFE DEFAULT');
  await expect(page.locator('.v3-consent').first()).toContainText('no real charges, no provider key');

  // Defaults are logged; build options and tool pick work.
  await expect(page.locator('.v3-defaults')).toContainText('DEFAULT');
  await page.getByRole('button', { name: 'OpenCode', exact: true }).click();
  await expect(page.getByRole('button', { name: 'OpenCode', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Deep/ }).click();
  await expect(page.getByRole('button', { name: /^Deep/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.v3-lintbar .v3-tag', { hasText: 'rules pass' })).toContainText('10/10 rules pass');
  await expect(page.locator('.v3-lint li')).toHaveCount(0);
  await page.locator('.v3-log summary').click();
  await expect(page.locator('.v3-log')).toContainText('What was picked for you');
  await expect(page.locator('.v3-decisions__row').first()).toBeVisible();
  await expect(page.locator('.v3-decisions')).toContainText('YOU');
  await page.getByRole('button', { name: /Continue to Ship|Next: get my prompt/ }).click();

  // ---------- Ship ----------
  await expect(h1).toHaveText('Ship it.');
  await expect(page.locator('.v3-exportbar__file')).toHaveText('AGENTS.md');
  await expect(page.locator('.v3-ship__side .v3-meter__num')).toContainText('100');
  const doc = page.locator('.v3-doc');
  await expect(doc).toContainText('# AGENTS.md — Chair & Comb');
  await expect(doc).toContainText('## Part 1 — Role and objective');
  await expect(doc).toContainText('## Part 12 — Delivery and response format');
  await expect(doc).toContainText('Own add 1 (keep the user’s words): Text reminders 24 hours before each cut');
  await expect(doc).toContainText('No loyalty points in v1.');
  await expect(doc).toContainText('Text reminders 24 hours before each cut');
  await expect(doc).toContainText('- Target tool: OpenCode.');
  await expect(doc).toContainText('- Pace: Deep:');
  await expectFits(page, 'ship at 1440');

  // Every export format: wrapper heading, copy and (in Chromium) clipboard read-back.
  const toolChecks = [
    { label: 'Chat', file: 'VORTEX-PROMPT.md', heading: '# Developer prompt — Chair & Comb' },
    { label: 'Claude Code', file: 'CLAUDE.md', heading: '# CLAUDE.md — Chair & Comb' },
    { label: 'OpenCode', file: 'AGENTS.md', heading: '# AGENTS.md — Chair & Comb' },
    { label: 'Codex', file: 'AGENTS.md', heading: '# AGENTS.md — Chair & Comb' },
    { label: 'Freebuff', file: 'FREEBUFF-PROMPT.md', heading: '# Freebuff task — Chair & Comb' },
  ];
  const toolRow = page.locator('.v3-toolrow');
  for (const item of toolChecks) {
    await toolRow.getByRole('button', { name: item.label, exact: true }).click();
    await expect(toolRow.getByRole('button', { name: item.label, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.v3-exportbar__file')).toHaveText(item.file);
    await expect(page.locator('.v3-doc')).toContainText(item.heading);
    await page.getByRole('button', { name: `Copy prompt for ${item.label}`, exact: true }).click();
    await expect(page.getByRole('button', { name: `Copied for ${item.label}`, exact: true })).toBeVisible();
    if (chromium) {
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied.startsWith(item.heading)).toBe(true);
      expect(copied).toContain('## Part 12 — Delivery and response format');
      expect(copied).toContain('Written by Vortex local rules on 24 December 2026. No model key is used.');
    }
  }
  await toolRow.getByRole('button', { name: 'OpenCode', exact: true }).click();
  await expect(page.locator('.v3-exportbar__file')).toHaveText('AGENTS.md');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download AGENTS.md' }).click()]);
  expect(download.suggestedFilename()).toBe('AGENTS.md');
  const downloaded = readFileSync((await download.path()) as string, 'utf8');
  expect(downloaded).toBe(await page.locator('.v3-doc').textContent());

  // Tabs: PRD, checks and references.
  await page.getByRole('tab', { name: 'PRD' }).click();
  await expect(page.locator('.v3-prd__section')).toHaveCount(12);
  await expect(page.locator('#v3-panel-prd')).toContainText('Acceptance checks');
  await expect(page.locator('#v3-panel-prd')).toContainText('Non-goals');
  await page.getByRole('tab', { name: 'Checks' }).click();
  await expect(page.locator('#v3-panel-checks .v3-lint li')).toHaveCount(10);
  await expect(page.locator('#v3-panel-checks .v3-lint li.is-fail')).toHaveCount(0);
  expect(await page.locator('#v3-panel-checks .v3-checks li').count()).toBeGreaterThanOrEqual(8);
  await expect(page.locator('#v3-panel-checks')).toContainText('npm run build');
  await expect(page.locator('#v3-panel-checks')).toContainText('npx prisma migrate dev');
  await page.getByRole('tab', { name: 'References' }).click();
  await expect(page.locator('#v3-panel-refs')).toContainText('Warm ledger');
  await expect(page.locator('#v3-panel-refs')).toContainText('Design fences written into the prompt');
  await expect(page.locator('#v3-panel-refs')).toContainText('next@15.1.0');
  await expect(page.locator('#v3-panel-refs').getByRole('link', { name: 'Monzo' })).toHaveAttribute('href', 'https://monzo.com');
  await page.getByRole('tab', { name: 'Prompt' }).click();
  await expect(page.locator('.v3-cli')).toContainText('node bin/vortex.mjs --file brief.md --tool opencode');
  await page.getByRole('tab', { name: 'PRD' }).click();
  const [prdDownload] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PRD' }).click()]);
  expect(prdDownload.suggestedFilename()).toBe('VORTEX-SPEC.md');
  expect(readFileSync((await prdDownload.path()) as string, 'utf8')).toContain('# Chair & Comb — PRD');
  await page.getByRole('tab', { name: 'Prompt' }).click();

  // ---------- Stream edits on Ship ----------
  const editInput = page.locator('#v3-edit-input');
  const delta = page.locator('.v3-edit .v3-delta');
  await editInput.fill('rename to Ledger');
  await page.locator('.v3-edit').getByRole('button', { name: 'Apply edit' }).click();
  await expect(delta).toContainText('Delta prompt · edit 1');
  await expect(delta).toContainText('Edit 1: renamed to Ledger.');
  await expect(delta).toContainText('Name: Chair & Comb → Ledger');
  await expect(delta).toContainText('Nothing is deleted in this edit.');
  await expect(delta).toContainText('Re-lint: pass — 0 open questions, 10 of 10 linter checks pass.');
  await expect(delta.locator('.v3-beforeafter figure')).toHaveCount(2);
  await expect(delta.locator('figcaption').first()).toHaveText('Before edit 1');
  await expect(delta.locator('figcaption').last()).toHaveText('After edit 1');
  await expect(page.locator('.v3-edit__budget')).toHaveText('Edits left: 5 of 6');
  await expect(page.locator('.v3-doc')).toContainText('# AGENTS.md — Ledger');
  await page.getByRole('button', { name: 'Copy delta prompt' }).click();
  await expect(page.getByRole('button', { name: 'Copied delta' })).toBeVisible();
  if (chromium) {
    const deltaText = await page.evaluate(() => navigator.clipboard.readText());
    expect(deltaText).toContain('# Delta prompt — Ledger (edit 1)');
    expect(deltaText).toContain('## Delete list');
    expect(deltaText).toContain('## Re-lint');
  }

  await editInput.fill('drop payments');
  await page.locator('.v3-edit').getByRole('button', { name: 'Apply edit' }).click();
  await expect(delta).toContainText('Edit 2: dropped Payments.');
  await expect(delta).toContainText('Function: Payments');
  await expect(delta).toContainText('Screen: Checkout (delete it)');
  await expect(delta).toContainText('Data noun: Payment (delete it)');
  await expect(delta).toContainText('Check for Payments (delete it)');
  await expect(delta).toContainText('Re-lint: pass');
  await expect(page.locator('.v3-edit__budget')).toHaveText('Edits left: 4 of 6');
  await expect(page.locator('.v3-doc')).not.toContainText('Payments:');
  await expect(page.locator('.v3-versions li')).toHaveCount(2);

  // Reload keeps the session, edits and version checkpoints.
  await page.reload();
  await expect(h1).toHaveText('Ship it.');
  await expect(page.locator('.v3-doc')).toContainText('# AGENTS.md — Ledger');
  await expect(page.locator('.v3-edit__budget')).toHaveText('Edits left: 4 of 6');
  await expect(page.locator('.v3-delta')).toContainText('Edit 2: dropped Payments.');

  // Revert to the checkpoint before edit 2: payments and one edit slot come back.
  await page.locator('.v3-versions li', { hasText: 'v2 — before' }).getByRole('button', { name: 'Revert to v2' }).click();
  await expect(page.locator('.v3-edit__budget')).toHaveText('Edits left: 5 of 6');
  await expect(page.locator('.v3-doc')).toContainText('Payments:');
  await expect(page.locator('.v3-delta')).toHaveCount(0);

  // Edit 3 changes the look: before and after previews show different tokens.
  await page.locator('#v3-edit-input').fill('use Quiet paper');
  await page.locator('.v3-edit').getByRole('button', { name: 'Apply edit' }).click();
  await expect(page.locator('.v3-delta')).toContainText('Edit 3: look Quiet paper.');
  await expect(page.locator('.v3-delta')).toContainText('Look: Warm ledger → Quiet paper');
  await expect(page.locator('.v3-doc')).toContainText('Reference: Quiet paper');
  const grounds = await page
    .locator('.v3-edit .v3-beforeafter .v3-preview')
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).getPropertyValue('--pv-ground').trim()));
  expect(grounds).toEqual(['#F6F1E6', '#F5EFE2']);
  await expect(page.locator('.v3-edit__budget')).toHaveText('Edits left: 4 of 6');

  // ---------- Command palette ----------
  await page.keyboard.press('Control+k');
  await expect(page.locator('.v3-palette')).toBeVisible();
  const cmdInput = page.locator('.v3-cmd__input');
  await expect(cmdInput).toBeFocused();
  await cmdInput.fill('Switch depth');
  await expect(page.locator('.v3-cmd__item[data-selected="true"]')).toContainText('Switch depth to');
  await cmdInput.press('Enter');
  await expect(page.locator('.v3-palette')).toHaveCount(0);
  await expect(page.locator('.v3-app')).toHaveAttribute('data-depth', 'pro');
  await expect(page.locator('.v3-depth').getByRole('button', { name: 'Pro', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.v3-topbar').getByRole('button', { name: 'Open command palette' }).click();
  await expect(page.locator('.v3-palette')).toBeVisible();
  await page.locator('.v3-cmd__input').fill('Switch depth');
  await expect(page.locator('.v3-cmd__item[data-selected="true"]')).toContainText('Switch depth to');
  await page.locator('.v3-cmd__input').press('Enter');
  await expect(page.locator('.v3-palette')).toHaveCount(0);
  await expect(page.locator('.v3-app')).toHaveAttribute('data-depth', 'flow');
  await page.keyboard.press('Control+k');
  await expect(page.locator('.v3-palette')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.v3-palette')).toHaveCount(0);

  // ---------- Loop ----------
  await page.locator('.v3-ship__side').getByRole('button', { name: /Start the loop|Practice the steps/ }).click();
  await expect(h1).toHaveText('Ledger');
  await expect(page.locator('.v3-stub')).toContainText('Practice run only. No model is called');
  await expect(page.locator('.v3-loop__side .v3-preview')).toBeVisible();
  await expect(page.locator('.v3-workers li')).toHaveCount(7);
  await expect(page.locator('.v3-looplog__row')).toHaveCount(13);
  await expect(page.locator('.v3-meter__num')).toContainText('0');
  await expect(page.locator('.v3-loop__status .v3-h2')).toHaveText('Brief locked');
  await expectFits(page, 'loop start');

  const next = page.getByRole('button', { name: 'Next step', exact: true });
  for (let i = 0; i < 5; i += 1) await next.click();
  await expect(page.locator('.v3-approval')).toBeVisible();
  await expect(page.locator('.v3-approval')).toContainText('Approve scope');
  await expect(next).toBeDisabled();
  await page.locator('.v3-approval').getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(page.locator('.v3-loop__status .v3-h2')).toHaveText('Data model drafted');
  await expect(page.locator('.v3-meter__num')).toContainText('29');
  await expect(page.locator('.v3-looplog__row.is-done')).toHaveCount(6);

  await page.getByRole('button', { name: 'Run to next checkpoint' }).click();
  await expect(page.locator('.v3-approval')).toContainText('Approve the data model');
  await page.locator('.v3-approval').getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(page.locator('.v3-loop__status .v3-h2')).toHaveText('Screens specified');
  await page.getByRole('button', { name: 'Run to next checkpoint' }).click();
  await expect(page.locator('.v3-loop__status .v3-h2')).toHaveText('Critic check');
  await expect(page.locator('.v3-preview-panel')).toContainText('Preview checkpoint 1 of 2');
  await expect(page.locator('.v3-looplog__row.is-done')).toHaveCount(10);
  await next.click();
  await expect(page.locator('.v3-approval')).toContainText('Approve the handoff');
  await expect(page.locator('.v3-loop__side')).toContainText('For OpenCode');

  // Request a change from the approval card: the editor opens, the edit applies, approval waits again.
  await page.locator('.v3-approval').getByRole('button', { name: 'Request a change' }).click();
  const changeDialog = page.getByRole('dialog', { name: 'Change something' });
  await expect(changeDialog).toBeVisible();
  await changeDialog.locator('#v3-change-input').fill('for Codex');
  await changeDialog.getByRole('button', { name: 'Apply edit' }).click();
  await expect(changeDialog).toContainText('Edit 4: tool Codex.');
  await expect(changeDialog).toContainText('Tool: OpenCode → Codex');
  await expect(changeDialog.locator('.v3-beforeafter figure')).toHaveCount(2);
  await changeDialog.getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('.v3-approval')).toContainText('Changes requested. Open Change, edit the plan, then approve again.');
  await expect(page.locator('.v3-approval').getByRole('button', { name: 'Approve', exact: true })).toBeEnabled();
  await page.locator('.v3-approval').getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(page.locator('.v3-loop__status .v3-h2')).toHaveText('Handoff ready');
  await page.getByRole('button', { name: 'Run to next checkpoint' }).click();
  await expect(page.locator('.v3-meter__num')).toContainText('100');
  await expect(page.locator('.v3-loop__status .v3-tag').first()).toHaveText('LOOP CLOSED');
  await expect(page.locator('.v3-loop__status')).toContainText('Loop closed. Copy the prompt and paste it into your coding tool.');
  await expect(page.locator('.v3-loop__side')).toContainText('For Codex');
  await expect(page.locator('.v3-preview-panel')).toContainText('Preview checkpoint 2 of 2');
  await expect(page.locator('.v3-looplog__row.is-done')).toHaveCount(13);
  await expect(page.locator('.v3-loop__main .v3-delta')).toContainText('Edit 4: tool Codex.');
  await expectFits(page, 'loop closed');

  await page.getByRole('button', { name: 'Copy prompt for Codex', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Copied for Codex', exact: true })).toBeVisible();
  if (chromium) {
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied.startsWith('# AGENTS.md — Ledger')).toBe(true);
    expect(copied).toContain('Reference: Quiet paper');
    expect(copied).toContain('- Target tool: Codex.');
    expect(copied).toContain('Payments:');
  }

  // ---------- Session dialog: export, import, delete confirm ----------
  await page.locator('.v3-topbar').getByRole('button', { name: 'Session', exact: true }).click();
  const sessionDialog = page.getByRole('dialog', { name: 'Session' });
  await expect(sessionDialog).toBeVisible();
  const [sessionDownload] = await Promise.all([
    page.waitForEvent('download'),
    sessionDialog.getByRole('button', { name: 'Export session JSON' }).click(),
  ]);
  expect(sessionDownload.suggestedFilename()).toBe('vortex-session.json');
  const sessionPath = (await sessionDownload.path()) as string;
  const exported = JSON.parse(readFileSync(sessionPath, 'utf8')) as {
    version: number;
    id: string;
    brief: { name: string };
    stream: { editsLeft: number; versions: unknown[] };
    loop: { turnIndex: number };
  };
  expect(exported.version).toBe(3);
  expect(exported.id).toMatch(/^s-/);
  expect(exported.brief.name).toBe('Ledger');
  expect(exported.stream.editsLeft).toBe(3);
  expect(exported.stream.versions).toHaveLength(4);
  expect(exported.loop.turnIndex).toBe(13);

  await sessionDialog.locator('#v3-import').setInputFiles(sessionPath);
  await expect(page.getByRole('dialog', { name: 'Session' })).toHaveCount(0);
  await expect(page.locator('.v3-sr[role="status"]')).toContainText('Session loaded from JSON.');
  await expect(h1).toHaveText('Ledger');
  await expect(page.locator('.v3-loop__side')).toContainText('For Codex');

  await page.locator('.v3-topbar').getByRole('button', { name: 'Session', exact: true }).click();
  const dialog2 = page.getByRole('dialog', { name: 'Session' });
  await dialog2.getByRole('button', { name: 'Delete this session' }).click();
  await expect(dialog2).toContainText('Delete this session?');
  await expect(dialog2.getByRole('button', { name: 'Keep it' })).toBeFocused();
  await dialog2.getByRole('button', { name: 'Keep it' }).click();
  await expect(dialog2.getByRole('button', { name: 'Delete this session' })).toBeVisible();
  await dialog2.getByRole('button', { name: 'Delete this session' }).click();
  await dialog2.getByRole('button', { name: 'Delete and reset' }).click();
  await expect(page.getByRole('dialog', { name: 'Session' })).toHaveCount(0);
  await expect(h1).toHaveText('What should Vortex build?');
  await expect(page.locator('#v3-raw')).toHaveValue('');
  await expect.poll(async () => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toContain('"raw":""');
  const savedAfterReset = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  expect(savedAfterReset).toContain('"raw":""');
  expect(savedAfterReset).toContain('"name":""');

  expect(errors).toEqual([]);
});

test.describe('at 375px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('Ledger path fits 375px at every step, reveals no irrelevant questions and closes the loop', async ({ page, context }) => {
    test.setTimeout(200_000);
    const chromium = test.info().project.name === 'chromium';
    if (chromium) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    const errors = trackErrors(page);
    const h1 = page.getByRole('heading', { level: 1 });

    await reset(page);
    await expect(h1).toHaveText('What should Vortex build?');
    await expectFits(page, 'dump 375');
    await page.locator('.v3-dump__examples').getByRole('button', { name: /Ledger/ }).click();
    await page.getByRole('button', { name: /Extract the brief|Read my idea back/ }).click();
    await expect(page.locator('#v3-brief-name')).toHaveValue('Ledger');
    await expect(page.locator('#v3-brief-goal')).not.toHaveValue('');
    await expectFits(page, 'dump confirm 375');
    await page.getByRole('button', { name: /Confirm and shape|Looks right/ }).click();

    await expect(h1).toHaveText('What does it do?');
    await expectFits(page, 'shape 375');
    await expect(page.locator('.v3-functions [role="checkbox"]', { hasText: 'Payments' })).toHaveAttribute('aria-checked', 'false');
    await page.getByRole('button', { name: /Continue to Look|Next: pick how it looks/ }).click();

    await expect(h1).toHaveText('Pick the look.');
    await expectFits(page, 'look 375');
    await page.getByRole('button', { name: 'Use Quiet paper' }).click();
    await expect(page.getByRole('button', { name: 'Use Quiet paper' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.v3-preview-panel')).toContainText('Live token preview (Quiet paper)');
    await expect(page.locator('.v3-tokens')).toContainText('#F5EFE2');
    await expect(page.locator('.v3-stacks .v3-stack', { hasText: 'Local web app' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.v3-stacks .v3-stack', { hasText: 'Local web app' })).toContainText('RECOMMENDED');
    await page.getByRole('button', { name: /Lock tokens and continue|Use this look and go on/ }).click();

    await expect(h1).toHaveText('Decide the rest.');
    await expectFits(page, 'decide 375');
    await expect(page.locator('.v3-lintbar .v3-tag', { hasText: 'orphan questions' })).toHaveText('0 orphan questions');
    await expect(page.getByText('When does the payment happen?')).toHaveCount(0);
    await expect(page.getByText('When should someone sign in?')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 3, name: 'Where does this run?' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: 'Where do records live?' })).toBeVisible();
    await page.getByRole('button', { name: 'Accept suggested answers' }).click();
    await expect(page.locator('.v3-lintbar .v3-tag').first()).toHaveText('0 open');
    await expect(page.locator('.v3-consent').first()).toContainText('NO · SAFE DEFAULT');
    expect(await page.locator('.v3-consent').count()).toBeGreaterThanOrEqual(2);
    await expectFits(page, 'decide answered 375');
    await page.getByRole('button', { name: /Continue to Ship|Next: get my prompt/ }).click();

    await expect(h1).toHaveText('Ship it.');
    await expect(page.locator('.v3-ship__side .v3-meter__num')).toContainText('100');
    await expectFits(page, 'ship 375');
    await page.getByRole('button', { name: 'Copy prompt for Chat', exact: true }).click();
    if (chromium) {
      await expect(page.getByRole('button', { name: 'Copied for Chat', exact: true })).toBeVisible();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied.startsWith('# Developer prompt — Ledger')).toBe(true);
    }
    await page.locator('.v3-toolrow').getByRole('button', { name: 'OpenCode', exact: true }).click();
    await expect(page.locator('.v3-exportbar__file')).toHaveText('AGENTS.md');
    await expectFits(page, 'ship opencode 375');

    // PRD tab and checks tab at 375.
    await page.getByRole('tab', { name: 'PRD' }).click();
    await expect(page.locator('.v3-prd__section')).toHaveCount(12);
    await expectFits(page, 'ship PRD 375');
    await page.getByRole('tab', { name: 'Prompt' }).click();

    // Command palette and session dialog at 375.
    await page.locator('.v3-topbar').getByRole('button', { name: 'Open command palette' }).click();
    await expect(page.locator('.v3-palette')).toBeVisible();
    await expect(page.locator('.v3-cmd__input')).toBeFocused();
    await expectFits(page, 'palette 375');
    await page.keyboard.press('Escape');
    await expect(page.locator('.v3-palette')).toHaveCount(0);
    await page.locator('.v3-topbar').getByRole('button', { name: 'Session', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Session' })).toBeVisible();
    await page.getByRole('dialog', { name: 'Session' }).getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog', { name: 'Session' })).toHaveCount(0);

    await page.locator('.v3-ship__side').getByRole('button', { name: /Start the loop|Practice the steps/ }).click();
    await expect(h1).toHaveText('Ledger');
    await expectFits(page, 'loop start 375');
    const next = page.getByRole('button', { name: 'Next step', exact: true });
    for (let i = 0; i < 5; i += 1) await next.click();
    await expect(page.locator('.v3-approval')).toContainText('Approve scope');
    await expectFits(page, 'loop approval 375');
    await page.locator('.v3-approval').getByRole('button', { name: 'Approve', exact: true }).click();
    await page.getByRole('button', { name: 'Run to next checkpoint' }).click();
    await page.locator('.v3-approval').getByRole('button', { name: 'Approve', exact: true }).click();
    await page.getByRole('button', { name: 'Run to next checkpoint' }).click();
    await expect(page.locator('.v3-loop__status .v3-h2')).toHaveText('Critic check');
    await next.click();
    await page.locator('.v3-approval').getByRole('button', { name: 'Approve', exact: true }).click();
    await page.getByRole('button', { name: 'Run to next checkpoint' }).click();
    await expect(page.locator('.v3-meter__num')).toContainText('100');
    await expect(page.locator('.v3-loop__status .v3-tag').first()).toHaveText('LOOP CLOSED');
    await expectFits(page, 'loop closed 375');
    await expect(page.locator('.v3-loop__main .v3-delta')).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});

test('design law: tokens, fonts, no placeholder text, no gradients or blur, file upload and keyboard entry', async ({ page }) => {
  const errors = trackErrors(page);
  await reset(page);
  const look = await page.evaluate(() => {
    const html = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    return {
      bg: html.backgroundColor,
      ink: body.color,
      font: body.fontFamily,
      theme: document.documentElement.dataset.theme ?? null,
      scheme: html.colorScheme,
    };
  });
  expect(look.bg).toBe('rgb(11, 11, 16)');
  expect(look.ink).toBe('rgb(242, 240, 234)');
  expect(look.font).toContain('Archivo');
  expect(look.font).not.toContain('Inter');
  expect(look.theme).toBeNull();
  expect(look.scheme).toContain('dark');
  expect(await page.locator('[placeholder]').count()).toBe(0);

  const css = readFileSync(join(process.cwd(), 'src/styles/v3.css'), 'utf8');
  expect(css).not.toMatch(/gradient\(/);
  expect(css).not.toMatch(/backdrop-filter/);
  expect(css).not.toMatch(/text-shadow/);
  expect(css).not.toMatch(/Inter/);
  const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
  expect(html).not.toContain('Inter');
  expect(html).toContain('./fonts/fonts.css');
  expect(html).not.toContain('fonts.googleapis.com');
  expect(html).not.toContain('fonts.gstatic.com');
  const fontsCss = readFileSync(join(process.cwd(), 'public/fonts/fonts.css'), 'utf8');
  expect(fontsCss).toContain("font-family: 'Archivo'");
  expect(fontsCss).toContain("font-family: 'IBM Plex Mono'");
  expect(html).not.toContain('vortex.redesign.v1');

  // The idea box takes focus on load, so the first keypress starts typing. The skip link stays reachable.
  await expect(page.locator('#v3-raw')).toBeFocused();
  await page.locator('.v3-skip').focus();
  await expect(page.locator('.v3-skip')).toBeFocused();
  await page.locator('#v3-raw').focus();

  // Upload a markdown brief: it fills the idea box and is read only after extraction.
  await page.locator('#v3-file').setInputFiles({
    name: 'night-notes.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      '# Night Notes\n\nA notes app called Night Notes for one person who writes after dark. Done when a note saves and shows up on reload. No accounts, no cloud. Dark instrument look.',
      'utf8',
    ),
  });
  await expect(page.locator('#v3-raw')).toHaveValue(/# Night Notes/);
  await expect(page.locator('.v3-sr[role="status"]')).toContainText('Loaded night-notes.md');
  await expectFits(page, 'dump after upload');
  await page.getByRole('button', { name: /Extract the brief|Read my idea back/ }).click();
  await expect(page.locator('#v3-brief-name')).toHaveValue('Night Notes');
  await expect(page.locator('#v3-brief-goal')).not.toHaveValue('');

  // Ctrl/Cmd+Enter confirms the brief and moves to Shape.
  await page.locator('#v3-brief-name').press('Control+Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What does it do?');
  await expect(page.locator('.v3-stepbtn[data-step="shape"]')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.v3-stepbtn[data-step="ship"]')).toBeDisabled();

  // Cmd/Ctrl+K opens the command palette; disabled steps are listed as disabled.
  await page.keyboard.press('Control+k');
  await expect(page.locator('.v3-palette')).toBeVisible();
  await expect(page.locator('.v3-cmd__item[data-disabled="true"]').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.v3-palette')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('keyboard only: idea to copied prompt without a mouse', async ({ page, context }) => {
  test.setTimeout(90_000);
  const chromium = test.info().project.name === 'chromium';
  if (chromium) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
  const errors = trackErrors(page);
  const h1 = page.getByRole('heading', { level: 1 });
  await reset(page);
  await expect(page.locator('#v3-raw')).toBeFocused();
  await page.keyboard.type('booking page for my one-chair barber shop Chair & Comb, clients book a cut and pay a deposit on their phone, the barber gets a reminder, no ads, done when a client books and pays in under two minutes');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.v3-confirm')).toBeVisible();
  await page.keyboard.press('Control+Enter');
  await expect(h1).toHaveText('What does it do?');
  // Switch to Pro depth with the keyboard only.
  await page.keyboard.press('Control+k');
  await expect(page.locator('.v3-cmd__input')).toBeFocused();
  await page.keyboard.type('Switch depth');
  await page.keyboard.press('Enter');
  await expect(page.locator('.v3-app')).toHaveAttribute('data-depth', 'pro');
  await page.keyboard.press('Control+Enter');
  await expect(h1).toHaveText('Pick the look.');
  await page.keyboard.press('Control+Enter');
  await expect(h1).toHaveText('Decide the rest.');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.v3-lintbar .v3-tag').first()).toHaveText('0 open');
  await page.keyboard.press('Control+Enter');
  await expect(h1).toHaveText('Ship it.');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.v3-sr[role="status"]')).toContainText('Copied prompt for');
  if (chromium) {
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('## Part 12 — Delivery and response format');
    expect(copied).toContain('Chair & Comb');
  }
  expect(errors).toEqual([]);
});

test('reliability: clear errors, undo on choices, back on every step, bad import rejected and reload resumes', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  const h1 = page.getByRole('heading', { level: 1 });
  const status = page.locator('.v3-sr[role="status"]');
  await reset(page);

  // Bad input: too short for extraction gives a plain message instead of doing nothing.
  await page.locator('#v3-raw').fill('hi');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.v3-dump .v3-error')).toContainText('Add a few more words so Vortex has something to read.');
  await expect(h1).toHaveText('What should Vortex build?');

  // A real idea: two Ctrl+Enter presses go from typing to Shape.
  await page.locator('.v3-dump__examples').getByRole('button', { name: /Chair & Comb/ }).click();
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.v3-confirm')).toBeVisible();
  await page.keyboard.press('Control+Enter');
  await expect(h1).toHaveText('What does it do?');

  // Undo steps back the last change.
  const searchCard = page.locator('.v3-functions [role="checkbox"]', { hasText: 'Search and filter' });
  await expect(searchCard).toHaveAttribute('aria-checked', 'false');
  await searchCard.click();
  await expect(searchCard).toHaveAttribute('aria-checked', 'true');
  await page.locator('.v3-topbar').getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(searchCard).toHaveAttribute('aria-checked', 'false');
  await expect(status).toContainText('Undid the last change.');

  // Back on every step, then forward again.
  await page.getByRole('button', { name: 'Back: your idea' }).click();
  await expect(h1).toHaveText('What should Vortex build?');
  await page.getByRole('button', { name: /Confirm and shape|Looks right/ }).click();
  await expect(h1).toHaveText('What does it do?');
  await page.getByRole('button', { name: /Continue to Look|Next: pick how it looks/ }).click();
  await expect(h1).toHaveText('Pick the look.');
  await page.getByRole('button', { name: 'Back: what it does' }).click();
  await expect(h1).toHaveText('What does it do?');
  await page.getByRole('button', { name: /Continue to Look|Next: pick how it looks/ }).click();
  await page.getByRole('button', { name: /Lock tokens and continue|Use this look and go on/ }).click();
  await expect(h1).toHaveText('Decide the rest.');
  await page.getByRole('button', { name: 'Back: how it looks' }).click();
  await expect(h1).toHaveText('Pick the look.');
  await page.getByRole('button', { name: /Lock tokens and continue|Use this look and go on/ }).click();
  await expect(h1).toHaveText('Decide the rest.');

  // Ctrl+Enter accepts the suggested answers; a second press goes to Ship.
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.v3-lintbar .v3-tag').first()).toHaveText('0 open');
  await expect(status).toContainText('Suggested answers filled in.');

  // Undo on a choice puts the suggested answer back.
  const platformCard = page.locator('.v3-question', { hasText: 'Where does this run?' });
  const phoneOption = platformCard.getByRole('button', { name: /Phone first/ });
  await phoneOption.click();
  await expect(phoneOption).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.v3-topbar').getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(platformCard.getByRole('button', { name: /Phone first/ })).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('Control+Enter');
  await expect(h1).toHaveText('Ship it.');
  await page.locator('.v3-ship__side').getByRole('button', { name: 'Back: your choices' }).click();
  await expect(h1).toHaveText('Decide the rest.');
  await page.getByRole('button', { name: /Continue to Ship|Next: get my prompt/ }).click();
  await expect(h1).toHaveText('Ship it.');

  // Bad import files show clear errors and keep the session behind the dialog.
  await page.locator('.v3-topbar').getByRole('button', { name: 'Session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Session' });
  await dialog.locator('#v3-import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{not json', 'utf8') });
  await expect(dialog.locator('.v3-error')).toHaveText('That file is not valid JSON.');
  await dialog.locator('#v3-import').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}', 'utf8') });
  await expect(dialog.locator('.v3-error')).toHaveText('That file is not a Vortex v3 session.');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(h1).toHaveText('Ship it.');

  // Reload resumes on the same step with the same answers.
  await page.reload();
  await expect(h1).toHaveText('Ship it.');
  await page.locator('.v3-stepbtn[data-step="decide"]').click();
  await expect(h1).toHaveText('Decide the rest.');
  await expect(page.locator('.v3-lintbar .v3-tag').first()).toHaveText('0 open');
  await expect(page.locator('.v3-consent').first()).toContainText('NO · SAFE DEFAULT');

  expect(errors).toEqual([]);
});
