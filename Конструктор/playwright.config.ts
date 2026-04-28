import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config для тестирования создания анкет
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: 1,
  timeout: 120000, // 2 минуты общий таймаут
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'always' }],
    ['list'],
  ],

  use: {
    baseURL: process.env.ANKETA_URL || 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15000, // Таймаут на каждое действие
    navigationTimeout: 20000,
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Игнорируем ошибки HTTPS-сертификатов (самоподписанный cert для локальной разработки)
        ignoreHTTPSErrors: true,
        // Аргументы Chrome для обхода SSL
        launchOptions: {
          args: [
            '--ignore-certificate-errors',
            '--ignore-certificate-errors-spki-list',
            '--disable-web-security',
            '--allow-insecure-localhost',
          ],
        },
      },
    },
  ],

  // Сервер для запуска фронтенда во время тестов
  webServer: {
    command: 'npm start',
    url: 'http://localhost:3000',
    reuseExistingServer: true, // Не перезапускать если уже запущен
    timeout: 120000,
  },
});
