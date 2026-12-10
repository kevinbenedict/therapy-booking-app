import { defineConfig, devices } from '@playwright/test';

// Load .env.local so tests can read Supabase and E2E settings (the dev server loads it itself).
try {
  process.loadEnvFile('.env.local');
} catch {
  // No local env file; tests that need Supabase will skip.
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 5'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
