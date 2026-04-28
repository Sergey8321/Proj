# E2E тесты

Здесь лежат Playwright-тесты для фронта.

Сейчас основной сценарий — создание анкеты и простая проверка валидации.

## Перед запуском

Нужно, чтобы были подняты:
- фронт на `http://localhost:3000`
- бэкенд

И нужен тестовый пользователь.

## Установка

```bash
npm install
npx playwright install chromium
```

## Запуск

```bash
npm run test:e2e
```

Если нужен браузер на экране:

```bash
npm run test:e2e:headed
```

Если нужен интерфейс playwright:

```bash
npm run test:e2e:ui
```

