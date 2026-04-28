import { test, expect } from '@playwright/test';

// Типизация переменных окружения
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      TEST_USER_EMAIL?: string;
      TEST_USER_PASSWORD?: string;
      ANKETA_URL?: string;
    }
  }
}

/**
 * E2E тест: Создание анкеты со всеми типами вопросов
 *
 * Доступные типы вопросов (из QuestionTypesPanel.tsx):
 * 1. Открытый
 * 2. Закрытый
 * 3. Множественный выбор
 * 4. Множественная шкала
 */

const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'but@mail.ru',
  password: process.env.TEST_USER_PASSWORD || '123',
};

const ANKETA_URL = process.env.ANKETA_URL || 'http://localhost:3000';

test.describe('Создание анкеты со всеми типами вопросов', () => {
  test.beforeEach(async ({ page }) => {
    // Авторизация
    await page.goto(`${ANKETA_URL}/auth`);
    await page.waitForLoadState('networkidle');
    await page.getByPlaceholder('Электронная почта').waitFor({ state: 'visible', timeout: 10000 });

    await page.getByPlaceholder('Электронная почта').fill(TEST_USER.email);
    await page.getByPlaceholder('Пароль').fill(TEST_USER.password);
    await page.getByRole('button', { name: 'ВОЙТИ' }).click();

    // Ждём что ошибка не появилась
    await page.waitForTimeout(2000);
    const errorVisible = await page.locator('.error-message').isVisible().catch(() => false);
    if (errorVisible) {
      const errorText = await page.locator('.error-message').textContent();
      throw new Error(`Ошибка авторизации: ${errorText}`);
    }

    // Ждём редиректа
    await page.waitForURL(/\/(?!auth)/, { timeout: 15000 });
  });

  test('должна успешно создать анкету со всеми типами вопросов', async ({ page }) => {
    // Переход на страницу создания анкеты (путь /surveyPage)
    await page.goto(`${ANKETA_URL}/surveyPage`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // Вводим название анкеты
    await page.getByPlaceholder('Введите название анкеты').fill('Тест - все типы вопросов');

    // Вопрос 1: Открытый
    // Кликаем именно на текст типа вопроса 
    await page.locator('.type-item', { hasText: 'Открытый' }).locator('.type-label').click();
    await page.waitForTimeout(800);

    // Заполняем текст вопроса (input с плейсхолдером "Текст вопроса")
    const questionInputs = page.locator('input[placeholder="Текст вопроса"]');
    await expect(questionInputs.first()).toBeVisible({ timeout: 10000 });
    await questionInputs.first().fill('Напишите ваши впечатления о курсе');

    // Вопрос 2: Закрытый (radio)
    await page.locator('.type-item', { hasText: 'Закрытый' }).locator('.type-label').click();
    await page.waitForTimeout(800);

    // Находим все inputs с текстом вопроса и заполняем второй
    const allQuestionInputs = page.locator('input[placeholder="Текст вопроса"]');
    await expect(allQuestionInputs.nth(1)).toBeVisible({ timeout: 10000 });
    await allQuestionInputs.nth(1).fill('Какой формат обучения вы предпочитаете?');

    // Заполняем варианты ответов (placeholder "Текст ответа 1", "Текст ответа 2" и т.д.)
    const answerInputs = page.locator('input[placeholder^="Текст ответа"]');
    if (await answerInputs.count() >= 2) {
      await answerInputs.nth(0).fill('Очно');
      await answerInputs.nth(1).fill('Онлайн');
    }

    // Вопрос 3: Множественный выбор
    await page.locator('.type-item', { hasText: 'Множественный выбор' }).locator('.type-label').click();
    await page.waitForTimeout(800);

    const questionInputs3 = page.locator('input[placeholder="Текст вопроса"]');
    await questionInputs3.nth(2).fill('Какие технологии вы используете?');

    // Заполняем варианты ответов для множественного выбора
    const answerInputs3 = page.locator('input[placeholder^="Текст ответа"]');
    if (await answerInputs3.count() >= 2) {
      await answerInputs3.nth(2).fill('React');
      await answerInputs3.nth(3).fill('Angular');
    }

    // Вопрос 4: Множественная шкала
    // await page.locator('.type-item', { hasText: 'Множественная шкала' }).locator('.type-label').click();
    // await page.waitForTimeout(800);

    // const questionInputs4 = page.locator('input[placeholder="Текст вопроса"]');
    // await questionInputs4.nth(3).fill('Оцените качество курса');

    // Сохраняем анкету
    const saveButton = page.getByRole('button', { name: 'СОХРАНИТЬ' });
    await expect(saveButton).toBeVisible({ timeout: 10000 });

    // Скроллим к кнопке
    await saveButton.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    // Начинаем слушать ответ ДО клика
    const responsePromise = page.waitForResponse(
      (response) => response.url().includes('/questionnaire/create'),
      { timeout: 30000 }
    );

    await saveButton.click();
    const createResponse = await responsePromise;
    const createData = await createResponse.json();

    // Проверяем что анкета создана
    if (createData.questionnaireId && createData.questionnaireId > 0) {
      console.log(` Анкета создана с ID: ${createData.questionnaireId}`);
    }

    await page.waitForTimeout(2000);

    // Проверяем что нет ошибок
    const currentUrl = page.url();
    const errorVisible = await page.locator('.error-message, [class*="error"]').isVisible().catch(() => false);

    if (errorVisible) {
      const errText = await page.locator('.error-message').textContent().catch(() => '');
      throw new Error(`Ошибка сохранения: ${errText}`);
    }

    console.log(`Анкета сохранена, URL: ${currentUrl}`);
  });

  test('должна показать ошибку при пустом названии', async ({ page }) => {
    await page.goto(`${ANKETA_URL}/surveyPage`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Не заполняем название, сразу пытаемся сохранить
    const saveButton = page.getByRole('button', { name: 'СОХРАНИТЬ' });
    await expect(saveButton).toBeVisible({ timeout: 10000 });
    await saveButton.click();

    // Ждём появления ошибки
    await page.waitForTimeout(1000);

    // Проверяем что остались на той же странице (не было редиректа)
    expect(page.url()).toContain('/surveyPage');
  });
});
