import { Question, Answer, Explanation, SubQuestion } from '../Question';
import { Page, QuestionType } from '../types';


export const generateUniqueId = (prefix = ''): string => {
	const randomId =
		typeof crypto !== 'undefined' && crypto.randomUUID
			? crypto.randomUUID()
			: `${Date.now().toString(36)}_${Math.random()
					.toString(36)
					.substring(2, 7)}`;

	return prefix ? `${prefix}${randomId}` : randomId;
};

/*
Генерация ID для ответов при копировании
 */
export const generateAnswerId = (): string => generateUniqueId('a_');

/*
Генерация ID для пояснений
 */
export const generateExplanationId = (): string => generateUniqueId('expl_');

/*
Генерация ID для подвопросов
 */
export const generateSubQuestionId = (): string => generateUniqueId('sq_');

/*
Преобразование локальной даты в формат для datetime-local input
 */
export const toLocalDateTime = (dateStr: string): string => {
	if (!dateStr) return '';
	const date = new Date(dateStr);
	const offset = date.getTimezoneOffset();
	const localDate = new Date(date.getTime() - offset * 60000);
	return localDate.toISOString().slice(0, 16);
};

/*
Преобразование даты из datetime-local в ISO формат для отправки на сервер
 */
export const toISODateTime = (localDateTime: string): string | null => {
	if (!localDateTime) return null;
	return new Date(localDateTime).toISOString();
};

/**
Создание страницы по умолчанию
 */
export const createDefaultPage = (): Page => ({
	id: null,
	uniqueId: generateUniqueId('page_'),
	displayId: 1,
	title: 'Страница 1',
	questions: [],
	isNew: true,
	isDeleting: false,
	animationState: null,
});

/**
Создание вопроса по умолчанию
 */
export const createDefaultQuestion = (
	type: QuestionType = 'Открытый'
): Question => {
	const newQuestion: Question = {
		id: null,
		uniqueId: generateUniqueId('q_'),
		displayId: 0,
		type,
		text: '',
		answers: [],
		explanations: [],
		subQuestions: [],
		leftScaleValue: '',
		rightScaleValue: '',
		divisions: 5,
		isRequired: true,
		isNew: true,
		isDeleting: false,
		animationState: null,
	};

	if (['Закрытый', 'Множественный выбор', 'Выпадающий список'].includes(type)) {
		newQuestion.answers = [
			{
				id: null,
				uniqueId: generateAnswerId(),
				text: '',
				isNew: true,
				isDeleting: false,
			},
			{
				id: null,
				uniqueId: generateAnswerId(),
				text: '',
				isNew: true,
				isDeleting: false,
			},
		];
	}

	if (type === 'Множественная шкала') {
		newQuestion.subQuestions = [
			{
				uniqueId: generateSubQuestionId(),
				text: '',
				leftScaleValue: '',
				rightScaleValue: '',
				divisions: 5,
				isNew: true,
				isDeleting: false,
			},
			{
				uniqueId: generateSubQuestionId(),
				text: '',
				leftScaleValue: '',
				rightScaleValue: '',
				divisions: 5,
				isNew: true,
				isDeleting: false,
			},
		];
	}

	return newQuestion;
};

/**
Обновление displayId для страниц
 */
export const updateDisplayIds = (pages: Page[]): Page[] => {
	return pages.map((p, index) => ({ ...p, displayId: index + 1 }));
};

/**
Сопоставление типов вопросов с числовыми ID для API
 */
export const questionTypeMapping: Record<QuestionType | string, number> = {
	Открытый: 1,
	Закрытый: 2,
	'Множественный выбор': 3,
	Шкала: 4,
	'Выпадающий список': 5,
	'Множественная шкала': 6,
	text: 1,
	radio: 2,
	checkbox: 3,
	scale: 4,
	select: 5,
	multiple_scale: 6,
};

/**
Обратное маппирование для получения названия типа из ID
 */
export const getQuestionTypeById = (typeId: number): QuestionType => {
	const entries = Object.entries(questionTypeMapping);
	const found = entries.find(
		([_, id]) => id === typeId && isNaN(parseInt(entries[0][0]))
	);
	return (found?.[0] as QuestionType) || 'Открытый';
};

/**
Формирует userHint из массива explanations
 */
export const buildUserHintPayload = (question: Question): string | null => {
	const explanationTexts = (question.explanations || [])
		.filter((e) => e.text.trim())
		.map((e) => e.text.trim());
	if (explanationTexts.length > 0) {
		return explanationTexts.join('||');
	}
	return null;
};
