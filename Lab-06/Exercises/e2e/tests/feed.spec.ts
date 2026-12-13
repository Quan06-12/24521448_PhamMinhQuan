import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const POSTS = [
  {
    _id: '675c0f0e1a2b3c4d5e6f7a8b',
    authorUid: 'uid-e2e',
    username: 'ABCD',
    caption: 'Handcam POV, round 12',
    mediaUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
    createdAt: '2026-12-13T14:51:00.000Z',
  },
];

// 1x1 PNG served instead of the real CDN image, so tests do not depend on the network.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

// Mock GET /api/v2/posts and the CDN so the feed renders without the Express/Mongo backend.
async function openFeed(page: Page) {
  await page.route('**/api/v2/posts', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(POSTS) }),
  );
  await page.route('https://res.cloudinary.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }),
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Social Evidence Feed' })).toBeVisible();
}

// WCAG 2.2 AA scan: fail on serious or critical issues only.
async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
}

test('feed renders the Zod-validated post with semantic action buttons', async ({ page }) => {
  await openFeed(page);
  const card = page.getByRole('article', { name: 'ABCD' });
  await expect(card).toBeVisible();
  await expect(card.getByRole('img', { name: /Handcam POV/ })).toBeVisible();

  const like = card.getByRole('button', { name: 'Like evidence' });
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await like.click();
  await expect(card.getByRole('button', { name: 'Unlike evidence' })).toHaveAttribute('aria-pressed', 'true');
});

test('feed page has no serious WCAG 2.2 AA violations', async ({ page }) => {
  await openFeed(page);
  await expectNoSeriousA11yIssues(page);
});

test('skip link is the first Tab stop and jumps to main content', async ({ page }) => {
  await openFeed(page);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('story buttons expose aria-pressed and announce the opened story', async ({ page }) => {
  await openFeed(page);
  const story = page.getByRole('button', { name: /Moderator: Evidence review started/ });
  await story.click();
  await expect(story).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Moderator — Evidence review started')).toBeVisible();
});

test('auth dialog is a labelled modal, validates inline and closes with Escape', async ({ page }) => {
  await openFeed(page);
  await page.getByRole('button', { name: 'Sign in' }).click();

  const dialog = page.getByRole('dialog', { name: 'Sign in' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Email')).toBeVisible();
  await expect(dialog.getByLabel('Password')).toBeVisible();

  await dialog.getByRole('button', { name: 'Sign in' }).click();
  await expect(dialog.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByText('Enter a valid email')).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('upload form stays locked until the user signs in', async ({ page }) => {
  await openFeed(page);
  await expect(page.getByText('Sign in to submit evidence.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Post evidence' })).toBeDisabled();
});
