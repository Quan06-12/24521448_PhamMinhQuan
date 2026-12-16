import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';

const API = 'http://api.e2e.test';
const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
const crisis = fixture('summary') as { recent: Array<{ id: string }>; standings: unknown[] };
const afterDraw = fixture('summary-after-draw');

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });

const future = new Date(Date.now() + 3_600_000).toISOString();
const past = new Date(Date.now() - 60_000).toISOString();
const reactions = [
  { _id: 'r1', matchId: crisis.recent[0]?.id, username: 'redfan', mood: 'furious', text: 'Four in a row. Sack the board.', createdAt: past, expiresAt: future },
  { _id: 'r0', matchId: crisis.recent[0]?.id, username: 'oldfan', mood: 'hopeful', text: 'expired story', createdAt: past, expiresAt: past },
];

async function mockApi(page: Page, tracker: unknown | (() => unknown), status = 200) {
  await page.route(`${API}/api/v3/tracker`, (route) => json(route, typeof tracker === 'function' ? tracker() : tracker, status));
  await page.route(`${API}/api/v3/reactions`, (route) => json(route, reactions));
}

test('shows the 4-match losing streak and Man Dan FC 2nd from bottom', async ({ page }) => {
  await mockApi(page, crisis);
  await page.goto('/');

  await expect(page.getByTestId('streak-count')).toHaveText('4');
  await expect(page.getByText('4 defeats in a row')).toBeVisible();
  await expect(page.getByTestId('position')).toHaveText('9th');
  await expect(page.getByTestId('position-change')).toContainText('Down 1 place since the last match');
  await expect(page.getByTestId('relegation-gap')).toHaveText('Man Dan FC is 2nd from bottom');

  const row = page.getByTestId('row-9');
  await expect(row).toContainText('Man Dan FC');
  await expect(row).toContainText('2nd from bottom');
  await expect(page.getByRole('table')).toHaveCount(1);
  await expect(page.locator('tbody tr')).toHaveCount(crisis.standings.length);

  await expect(page.getByTestId('recent-results').getByRole('listitem')).toHaveCount(5);
});

test('a draw resets the streak when the tracker refetches (tab visible again)', async ({ page }) => {
  let current: unknown = crisis;
  await mockApi(page, () => current);
  await page.goto('/');
  await expect(page.getByTestId('streak-count')).toHaveText('4');

  current = afterDraw;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

  await expect(page.getByTestId('streak-count')).toHaveText('0');
  await expect(page.getByText('No current losing streak')).toBeVisible();
  await expect(page.getByText('Longest this season: 4')).toBeVisible();
  await expect(page.getByTestId('recent-results').getByRole('listitem').first()).toContainText('Draw');
});

test('shows only reactions that have not expired', async ({ page }) => {
  await mockApi(page, crisis);
  await page.goto('/');
  const list = page.getByTestId('reactions');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('Four in a row. Sack the board.');
  await expect(list).not.toContainText('expired story');
  await expect(page.getByText('Sign in to post a reaction')).toBeVisible();
});

test('reports an API failure instead of a blank page', async ({ page }) => {
  await mockApi(page, { error: 'Database unavailable' }, 503);
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Could not load the tracker: Database unavailable');
});

test('has no WCAG 2.2 AA violations (axe)', async ({ page }) => {
  await mockApi(page, crisis);
  await page.goto('/');
  await expect(page.getByTestId('streak-count')).toHaveText('4');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});
