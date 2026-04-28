import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, QuestionType } from '../types';
import { Question, SubQuestion } from '../Question';
import {
	questionTypeMapping,
	toISODateTime,
	buildUserHintPayload,
} from './utils';
import { SurveySettings } from './types';
import {
	bulkUpdateQuestionnaire,
	updateSurveyStatus,
	updateQuestionRequired,
} from '../../../api/apiClient';
import { httpClient } from '../../../api/httpClient';

interface UseSurveyAPIParams {
	surveyId?: string;
	isEditMode: boolean;
	title: string;
	pages: Page[];
	surveySettings: SurveySettings;
	deletedQuestionIds: string[];
	deletedPageIds: string[];
	isLoading: boolean;
	setLoading: (loading: boolean) => void;
	setError: (error: string | null) => void;
}

interface QuestionPayload {
	id: number | null;
	text: string;
	userHint: string | null;
	questionType: number;
	isRequired: boolean;
	order: number;
	deletedOptionIds: number[];
	leftScaleValue?: string;
	rightScaleValue?: string;
	divisions?: number;
	options: Array<{
		id: string | number | null;
		optionText: string;
		order: number;
	}>;
	subQuestions: Array<{
		id: number | null;
		content: string;
		leftScaleValue: string | null;
		rightScaleValue: string | null;
		divisions: number;
		order: number;
	}>;
	deletedSubQuestionIds: number[];
}

interface BulkUpdatePayload {
	title: string;
	settings: {
		publishedAt: string | null;
		closedAt: string | null;
		timerMinutes: number | null;
		isAnonymous: boolean;
	};
	deletedQuestionIds: number[];
	questions: QuestionPayload[];
}

/*
 * Хук для взаимодействия с API опросников
 */
export const useSurveyAPI = ({
	surveyId,
	isEditMode,
	title,
	pages,
	surveySettings,
	deletedQuestionIds,
	deletedPageIds,
	isLoading,
	setLoading,
	setError,
}: UseSurveyAPIParams) => {
	const navigate = useNavigate();

	/*
	 * Построение payload для вопроса
	 */
	const buildQuestionPayload = useCallback(
		(q: Question, qIndex: number): QuestionPayload => {
			const isScaleType =
				q.type === 'Шкала' || q.type === 'Множественная шкала';

			return {
				id: q.id,
				text: q.text,
				userHint: buildUserHintPayload(q),
				questionType:
					questionTypeMapping[q.type as keyof typeof questionTypeMapping],
				isRequired: q.isRequired,
				order: qIndex + 1,
				deletedOptionIds: [],
				leftScaleValue: isScaleType ? q.leftScaleValue || undefined : undefined,
				rightScaleValue: isScaleType
					? q.rightScaleValue || undefined
					: undefined,
				divisions: isScaleType ? q.divisions || undefined : undefined,
				options: q.answers
					.filter((a) => !a.isDeleting)
					.map((a, aIndex) => ({
						id: a.id != null && Number(a.id) > 0 ? Number(a.id) : null,
						optionText: a.text,
						order: aIndex + 1,
					})),
				subQuestions:
					q.type === 'Множественная шкала' && q.subQuestions
						? q.subQuestions
								.filter((sq) => !sq.isDeleting)
								.map((sq, sqIndex) => ({
									id: null,
									content: sq.text,
									leftScaleValue: sq.leftScaleValue || null,
									rightScaleValue: sq.rightScaleValue || null,
									divisions: sq.divisions || 5,
									order: sqIndex + 1,
								}))
						: [],
				deletedSubQuestionIds: [],
			};
		},
		[]
	);

	/*
	 * Создание payload для bulk update
	 */
	const buildBulkUpdatePayload = useCallback((): BulkUpdatePayload => {
		const allQuestions = pages.flatMap((p) =>
			p.questions.filter((q) => !q.isDeleting)
		);

		return {
			title,
			settings: {
				publishedAt: surveySettings.publishedAt
					? toISODateTime(surveySettings.publishedAt)
					: null,
				closedAt: surveySettings.closedAt
					? toISODateTime(surveySettings.closedAt)
					: null,
				timerMinutes: surveySettings.timerMinutes,
				isAnonymous: surveySettings.isAnonymous,
			},
			deletedQuestionIds: deletedQuestionIds.map(Number),
			questions: allQuestions.map((q, qIndex) =>
				buildQuestionPayload(q, qIndex)
			),
		};
	}, [title, pages, surveySettings, deletedQuestionIds, buildQuestionPayload]);

	/*
	 * Загрузка данных анкеты
	 */
	const fetchSurveyData = useCallback(async () => {
		if (!surveyId || !isEditMode) return;

		setLoading(true);
		setError(null);

		try {
			const { data } = await httpClient.get(`/questionnaire/${surveyId}`);

			if (!data || !Array.isArray(data.questions)) {
				throw new Error('Некорректный формат данных анкеты.');
			}

			// Группировка вопросов по страницам (пока все в одну страницу)
			const processedQuestions = data.questions.map((q: any, index: number) => {
				const typeId =
					q.questionType ??
					q.questionTypeId ??
					questionTypeMapping[q.type as keyof typeof questionTypeMapping];
				const displayType =
					(Object.keys(questionTypeMapping).find(
						(key) =>
							questionTypeMapping[key as keyof typeof questionTypeMapping] ===
								typeId && isNaN(parseInt(key))
					) as QuestionType) || 'Открытый';

				const baseQuestion: Question = {
					id: q.id,
					uniqueId:
						q.uniqueId ||
						`client_${q.id || Date.now()}_${Math.random()
							.toString(36)
							.substr(2, 5)}`,
					displayId: index + 1,
					type: displayType,
					text: q.text || '',
					answers: [],
					explanations: [],
					subQuestions: [],
					leftScaleValue: '',
					rightScaleValue: '',
					divisions: 5,
					isRequired: q.isRequired ?? true,
					isNew: false,
					isDeleting: false,
					animationState: null,
				};

				// Обработка шкалы
				if (displayType === 'Шкала' || displayType === 'Множественная шкала') {
					if (q.leftScaleValue !== undefined && q.leftScaleValue !== null) {
						baseQuestion.text = q.text || '';
						baseQuestion.leftScaleValue = q.leftScaleValue || '';
						baseQuestion.rightScaleValue = q.rightScaleValue || '';
						baseQuestion.divisions = q.divisions || 5;
					}

					if (
						displayType === 'Множественная шкала' &&
						q.subQuestions &&
						Array.isArray(q.subQuestions)
					) {
						baseQuestion.subQuestions = q.subQuestions.map(
							(sq: any, sqIdx: number) => ({
								uniqueId: sq.uniqueId || `sq_${q.id}_${sqIdx}`,
								text: sq.content || sq.text || '',
								leftScaleValue: sq.leftScaleValue || '',
								rightScaleValue: sq.rightScaleValue || '',
								divisions: sq.divisions || 5,
								isNew: false,
								isDeleting: false,
							})
						);
					}
				} else {
					baseQuestion.text = q.text || '';
					// Парсинг user_hint в explanations
					if (q.userHint) {
						baseQuestion.explanations = q.userHint
							.split('||')
							.filter((t: string) => t.trim())
							.map((t: string, i: number) => ({
								uniqueId: `expl_${q.id}_${i}`,
								text: t.trim(),
							}));
					}
				}

				// Обработка вариантов ответов
				if (
					['Закрытый', 'Множественный выбор', 'Выпадающий список'].includes(
						displayType
					)
				) {
					baseQuestion.answers =
						q.options?.map((o: any) => ({
							id: o.id ?? o.Id ?? null,
							uniqueId: `temp_opt_${
								o.id ?? o.Id ?? Math.random().toString(36).slice(2)
							}`,
							text: (o.optionText ?? o.OptionText ?? o.text ?? '').toString(),
							isNew: false,
							isDeleting: false,
						})) || [];
				}

				return baseQuestion;
			});

			return {
				title: data.title,
				questions: processedQuestions,
				isPublished: !!data.isPublished,
				settings: {
					publishedAt: data.publishedAt || '',
					closedAt: data.closedAt || '',
					timerMinutes: data.timerMinutes ?? null,
					isAnonymous: data.isAnonymous ?? false,
				},
			};
		} catch (err: any) {
			console.error('Ошибка при загрузке анкеты:', err);
			setError(
				`Не удалось загрузить анкету: ${
					err.response?.data?.message || err.message
				}`
			);
			throw err;
		} finally {
			setLoading(false);
		}
	}, [surveyId, isEditMode, setLoading, setError]);

	/*
	 * Сохранение анкеты (создание или обновление)
	 */
	const saveSurvey = useCallback(async () => {
		setLoading(true);
		setError(null);

		try {
			let questionnaireId: number;

			const payload = buildBulkUpdatePayload();

			if (isEditMode && surveyId) {
				// Обновление существующей анкеты
				questionnaireId = Number(surveyId);
				await bulkUpdateQuestionnaire(questionnaireId, payload);
			} else {
				// Создание новой анкеты
				const createRes = await httpClient.post('/questionnaire/create', {
					Title: title,
				});
				questionnaireId = createRes.data.questionnaireId;

				await bulkUpdateQuestionnaire(questionnaireId, payload);
			}

			return { success: true, questionnaireId: String(questionnaireId) };
		} catch (err: any) {
			console.error('Ошибка при сохранении анкеты:', err);
			const errorMessage =
				err.response?.data?.message || err.message || 'Неизвестная ошибка';
			setError(`Ошибка при сохранении: ${errorMessage}`);
			return { success: false, error: errorMessage };
		} finally {
			setLoading(false);
		}
	}, [
		isEditMode,
		surveyId,
		title,
		buildBulkUpdatePayload,
		setLoading,
		setError,
	]);

	/*
	 * Публикация/снятие с публикации
	 */
	const togglePublish = useCallback(
		async (isPublished: boolean) => {
			if (!surveyId) return;

			try {
				await updateSurveyStatus(Number(surveyId), isPublished);
				return true;
			} catch (err: any) {
				console.error('Ошибка при изменении статуса публикации:', err);
				return false;
			}
		},
		[surveyId]
	);

	/*
	 * Обновление обязательности вопроса
	 */
	const updateQuestionRequiredField = useCallback(
		async (questionId: number, isRequired: boolean) => {
			if (!surveyId) return;

			try {
				await updateQuestionRequired(Number(surveyId), questionId, isRequired);
				return true;
			} catch (err: any) {
				console.error('Ошибка при сохранении обязательности вопроса:', err);
				return false;
			}
		},
		[surveyId]
	);

	/*
	 * Удаление анкеты
	 */
	const deleteSurvey = useCallback(async () => {
		if (!surveyId) return;

		setLoading(true);
		try {
			await httpClient.delete(`/questionnaire/${surveyId}`);
			navigate('/account');
		} catch (err: any) {
			console.error('Ошибка при удалении анкеты:', err);
			setError(
				`Ошибка при удалении: ${err.response?.data?.message || err.message}`
			);
		} finally {
			setLoading(false);
		}
	}, [surveyId, navigate, setLoading, setError]);

	return {
		fetchSurveyData,
		saveSurvey,
		togglePublish,
		updateQuestionRequiredField,
		deleteSurvey,
		buildBulkUpdatePayload,
	};
};
