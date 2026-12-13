import { defineConfig, devices } from '@playwright/test';

const PORT = 5174;

// Builds the real client and serves the production bundle (vite preview), and mocks the REST API and
// CDN inside each test, so the suite needs no MongoDB, Cloudinary or Firebase login (works in CI).
// The dev server is not used: its first-run dependency optimisation reloads the page mid-test.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2, // a few browsers at once keeps slower laptops stable
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // Optional: point at an already installed Chromium (e.g. CHROMIUM_PATH=/opt/...)
    ...(process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {}),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    cwd: '../client',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Public, fake values (they override .env.local) so the UI is enabled; tests never really sign in.
    env: {
      VITE_API_BASE_URL: 'http://localhost:5999',
      VITE_FIREBASE_API_KEY: 'e2e-fake-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'e2e.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'e2e-project',
      VITE_FIREBASE_APP_ID: '1:1:web:e2e',
      VITE_PUSHER_KEY: '',
      VITE_PUSHER_CLUSTER: 'ap1',
    },
  },
});
