# anketa

Фронтенд для работы с анкетами и опросами.

Что есть в проекте:
- авторизация
- личный кабинет с анкетами
- создание и редактирование анкеты
- прохождение анкеты
- просмотр ответов и аналитики
- админка

## Что нужно для запуска

- Node.js
- npm
- запущенный бэкенд

По умолчанию фронт работает на `http://localhost:3000`.

## Запуск

```bash
npm install
npm start
```

Сборка:

```bash
npm run build
```

## Полезные команды

```bash
npm run lint
npm run stylelint:fix
npm run format
npm run test
npm run test:e2e
```


## Технологии

- React
- TypeScript
- Redux Toolkit
- React Router
- Axios
- Webpack
- Playwright

## По папкам

- `src/pages` — страницы
- `src/component` — общие компоненты
- `src/api` — запросы и типы для API
- `src/store` — redux
- `src/hook` — хуки

## Если что-то не запускается

Что стоит проверить в первую очередь:
- установлен ли `npm install`
- поднят ли бэкенд
- не занят ли порт `3000`
- если API на https с локальным сертификатом, могут быть проблемы в локальной среде

## E2E

Тесты лежат в папке `tests`.

Запуск:

```bash
npm run test:e2e
```
```bash
npm run test:e2e:headed
```


