import { useCallback } from 'react';
import { Page } from '../types';
import { Question } from '../Question';

interface ValidationErrors {
	errors: Record<string, string>;
	fields: Record<string, string[]>;
	firstError: string | null;
	isValid: boolean;
}

interface UseSurveyValidationParams {
	title: string;
	pages: Page[];
}

/*
 * Хук для валидации опросника
 */
export const useSurveyValidation = ({
	title,
	pages,
}: UseSurveyValidationParams) => {
	/*
	 * Валидация всей анкеты
	 */
	const validatePages = useCallback((): ValidationErrors => {
		const errors: Record<string, string> = {};
		const fields: Record<string, string[]> = {};
		let isValid = true;
		let firstError: string | null = null;

		// Валидация названия
		if (!title.trim()) {
			errors['title'] = 'Название анкеты должно быть заполнено';
			isValid = false;
			firstError = 'title';
		} else if (title.length > 250) {
			errors['title'] = 'Название анкеты не может превышать 250 символов';
			isValid = false;
			firstError = 'title';
		}

		// Валидация страниц и вопросов
		pages.forEach((page) => {
			if (page.isDeleting) return;

			page.questions.forEach((question) => {
				if (question.isDeleting) return;

				const errorKey = question.uniqueId;
				const questionFields: string[] = [];

				// Валидация текста вопроса
				if (question.type !== 'Шкала' && !question.text.trim()) {
					errors[errorKey] = 'Текст вопроса не может быть пустым';
					isValid = false;
					questionFields.push('text');
					if (!firstError) firstError = `question-${question.uniqueId}`;
				} else if (question.text.length > 250) {
					errors[errorKey] = 'Текст вопроса не может превышать 250 символов';
					isValid = false;
					if (!firstError) firstError = `question-${question.uniqueId}`;
				}

				// Валидация шкалы
				if (question.type === 'Шкала') {
					const hasLeft = question.leftScaleValue.trim();
					const hasRight = question.rightScaleValue.trim();

					if (!hasLeft) {
						errors[errorKey] = 'Левое значение шкалы обязательно';
						isValid = false;
						questionFields.push('scaleLeft');
						if (!firstError) firstError = `question-${question.uniqueId}`;
					}
					if (!hasRight) {
						errors[errorKey] = 'Правое значение шкалы обязательно';
						isValid = false;
						questionFields.push('scaleRight');
						if (!firstError) firstError = `question-${question.uniqueId}`;
					}
					if (hasLeft && hasRight) {
						if (question.divisions < 2) {
							errors[errorKey] = 'Минимум 2 деления';
							isValid = false;
							if (!firstError) firstError = `question-${question.uniqueId}`;
						} else if (question.divisions > 10) {
							errors[errorKey] = 'Максимум 10 делений';
							isValid = false;
							if (!firstError) firstError = `question-${question.uniqueId}`;
						}
						if (
							question.leftScaleValue.length > 250 ||
							question.rightScaleValue.length > 250
						) {
							errors[errorKey] =
								'Значения шкалы не могут превышать 250 символов';
							isValid = false;
							if (!firstError) firstError = `question-${question.uniqueId}`;
						}
					}
				}

				// Валидация множественной шкалы
				if (question.type === 'Множественная шкала') {
					if (!question.subQuestions || question.subQuestions.length < 1) {
						errors[errorKey] = 'Необходима как минимум одна шкала';
						isValid = false;
						if (!firstError) firstError = `question-${question.uniqueId}`;
					} else {
						question.subQuestions.forEach((sq, sqIndex) => {
							if (!sq.text.trim()) {
								errors[`${errorKey}-sub-${sqIndex}`] =
									'Текст шкалы не может быть пустым';
								isValid = false;
								questionFields.push(`subText-${sq.uniqueId}`);
								if (!firstError) firstError = `question-${question.uniqueId}`;
							}
							const hasLeft = sq.leftScaleValue.trim();
							const hasRight = sq.rightScaleValue.trim();
							if (!hasLeft) {
								errors[`${errorKey}-sub-${sqIndex}`] =
									'Левое значение шкалы обязательно';
								isValid = false;
								questionFields.push(`subScaleLeft-${sq.uniqueId}`);
								if (!firstError) firstError = `question-${question.uniqueId}`;
							}
							if (!hasRight) {
								errors[`${errorKey}-sub-${sqIndex}`] =
									'Правое значение шкалы обязательно';
								isValid = false;
								questionFields.push(`subScaleRight-${sq.uniqueId}`);
								if (!firstError) firstError = `question-${question.uniqueId}`;
							}
						});
					}
				}

				// Валидация вариантов ответов
				if (
					['Закрытый', 'Множественный выбор', 'Выпадающий список'].includes(
						question.type
					)
				) {
					if (!question.answers || question.answers.length < 2) {
						errors[errorKey] = 'Необходимо как минимум два варианта ответа';
						isValid = false;
						if (!firstError) firstError = `question-${question.uniqueId}`;
					} else {
						const emptyAnswers = question.answers.filter((a) => !a.text.trim());
						if (emptyAnswers.length > 0) {
							errors[errorKey] = 'Варианты ответов не могут быть пустыми';
							isValid = false;
							emptyAnswers.forEach((a) =>
								questionFields.push(`answer-${a.uniqueId}`)
							);
							if (!firstError) firstError = `question-${question.uniqueId}`;
						} else {
							const invalidAnswers = question.answers.filter(
								(a) => a.text.length > 250
							);
							if (invalidAnswers.length > 0) {
								errors[errorKey] =
									'Варианты ответов не могут превышать 250 символов';
								isValid = false;
								if (!firstError) firstError = `question-${question.uniqueId}`;
							}
						}
					}
				}

				if (questionFields.length > 0) {
					fields[question.uniqueId] = questionFields;
				}
			});
		});

		return { errors, fields, firstError, isValid };
	}, [title, pages]);

	/*
	 * Скролл к первой ошибке
	 */
	const scrollToError = useCallback((firstErrorKey: string | null) => {
		if (!firstErrorKey) return;

		setTimeout(() => {
			if (firstErrorKey === 'title') {
				const titleInput = document.querySelector(
					'.survey-title input'
				) as HTMLElement;
				if (titleInput) {
					titleInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
					titleInput.focus();
				}
			} else if (firstErrorKey.startsWith('question-')) {
				const questionId = firstErrorKey.replace('question-', '');
				const questionElement = document.querySelector(
					`[data-question-id="${questionId}"]`
				);
				if (questionElement) {
					questionElement.scrollIntoView({
						behavior: 'smooth',
						block: 'center',
					});
					const firstInput = questionElement.querySelector(
						'input'
					) as HTMLElement;
					if (firstInput) {
						setTimeout(() => firstInput.focus(), 400);
					}
				}
			}
		}, 100);
	}, []);

	return {
		validatePages,
		scrollToError,
	};
};
