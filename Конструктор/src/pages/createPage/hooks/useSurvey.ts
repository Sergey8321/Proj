import { useEffect, useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSurveyState } from './useSurveyState';
import { useSurveyDnD } from './useSurveyDnD';
import { useSurveyValidation } from './useSurveyValidation';
import { useSurveyAPI } from './useSurveyAPI';
import { usePublishToggle } from '../../../hook/usePublishToggle';
import { toLocalDateTime } from './utils';
import { Page, QuestionType } from '../types';
import { Question, Answer } from '../Question';

const ANIMATION_DURATION = 450;

/**
 * Главный хук для управления конструктором анкет
 * Координирует работу специализированных хуков
 */
export const useSurvey = (surveyId?: string) => {
	const navigate = useNavigate();
	const isEditMode = !!surveyId;

	// Основной хук состояния
	const {
		state,
		setTitle,
		setLoading,
		setError,
		setPages,
		setCurrentPageIndex,
		addPage,
		deletePage,
		deleteQuestion,
		duplicateQuestion,
		updateQuestion,
		moveQuestion,
		addAnswer,
		deleteAnswer,
		updateAnswer,
		reorderAnswers,
		addExplanation,
		deleteExplanation,
		updateExplanation,
		addSubQuestion,
		deleteSubQuestion,
		updateSubQuestion,
		updateScale,
		toggleRequired,
		setQuestionErrors,
		setDropdown,
		setDragState,
		clearAnimation,
		setModalState,
		setDeletedIds,
		setSettings,
		setPublished,
		loadSurveyData,
	} = useSurveyState();

	// Хук валидации
	const { validatePages, scrollToError } = useSurveyValidation({
		title: state.title,
		pages: state.pages,
	});

	// Хук API
	const {
		fetchSurveyData,
		saveSurvey,
		togglePublish: apiTogglePublish,
		updateQuestionRequiredField,
	} = useSurveyAPI({
		surveyId,
		isEditMode,
		title: state.title,
		pages: state.pages,
		surveySettings: state.surveySettings,
		deletedQuestionIds: state.deletedQuestionIds,
		deletedPageIds: state.deletedPageIds,
		isLoading: state.isLoading,
		setLoading,
		setError,
	});

	// Хук публикации
	const { isPublished, setIsPublished, handleTogglePublish } = usePublishToggle(
		state.isPublished,
		surveyId
	);

	// Состояние для модального окна подтверждения
	const [pendingQuestions, setPendingQuestions] = useState<Question[] | null>(
		null
	);
	const [isModalOpen, setIsModalOpen] = useState(false);

	// Refs для скролла
	const questionRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
	const pageRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

	// Хук DnD
	const {
		handlePageDragStart,
		handlePageDragOver,
		handlePageDragLeave,
		handlePageDrop,
		handlePageDragEnd,
		handleQuestionDragStart,
		handleQuestionDragOver,
		handleQuestionDragLeave,
		handleQuestionDrop,
		handleQuestionDragEnd,
	} = useSurveyDnD({
		pages: state.pages,
		draggedId: state.draggedId,
		dragOverId: state.dragOverId,
		questionDraggedId: state.questionDraggedId,
		questionDragOverId: state.questionDragOverId,
		setDragState,
		clearAnimation,
		setPages,
		moveQuestion,
	});

	// Загрузка данных при монтировании
	useEffect(() => {
		if (isEditMode && surveyId) {
			fetchSurveyData().then((data) => {
				if (data) {
					const page: Page = {
						id: null,
						uniqueId: `page_${Date.now()}`,
						displayId: 1,
						title: 'Страница 1',
						questions: data.questions,
						isNew: false,
						isDeleting: false,
						animationState: null,
					};

					loadSurveyData({
						title: data.title,
						pages: [page],
						settings: {
							publishedAt: data.settings.publishedAt
								? toLocalDateTime(data.settings.publishedAt)
								: '',
							closedAt: data.settings.closedAt
								? toLocalDateTime(data.settings.closedAt)
								: '',
							timerMinutes: data.settings.timerMinutes,
							isAnonymous: data.settings.isAnonymous,
						},
						isPublished: data.isPublished,
					});
				}
			});
		} else {
			// Создаем первую страницу по умолчанию для новой анкеты
			addPage();
		}
	}, [surveyId, isEditMode]);

	// Обработка анимаций новых страниц
	useEffect(() => {
		state.pages.forEach((p) => {
			if (p.isNew) {
				const element = pageRefs.current[p.uniqueId];
				if (element) {
					element.classList.add('page-enter');
					requestAnimationFrame(() => {
						element.classList.remove('page-enter');
					});
				}
				const timer = setTimeout(() => {
					setPages(
						state.pages.map((pp) =>
							pp.uniqueId === p.uniqueId ? { ...pp, isNew: false } : pp
						)
					);
				}, ANIMATION_DURATION);
				return () => clearTimeout(timer);
			}
		});
	}, [state.pages]);

	// Очистка анимаций при завершении drag
	useEffect(() => {
		if (state.dragOverId === null) {
			state.pages.forEach((p) => {
				if (p.animationState?.startsWith('make-space')) {
					clearAnimation(p.uniqueId);
				}
			});
		}
	}, [state.dragOverId, state.pages]);

	// ========== Публичные методы ==========

	/*
	 * Сохранение анкеты
	 */
	const handleSaveOrUpdate = useCallback(() => {
		const validation = validatePages();
		setQuestionErrors(
			validation.errors,
			validation.fields,
			validation.firstError
		);

		if (!validation.isValid) {
			scrollToError(validation.firstError);
			return;
		}

		saveSurvey().then((result) => {
			if (result.success) {
				navigate('/account');
			}
		});
	}, [validatePages, setQuestionErrors, scrollToError, saveSurvey, navigate]);

	/*
	 * Добавление страницы
	 */
	const handleAddPage = useCallback(
		(afterPageId?: string) => {
			addPage(afterPageId);
		},
		[addPage]
	);

	/*
	 * Удаление страницы с анимацией
	 */
	const handleDeletePage = useCallback(
		(pageId: string) => {
			deletePage(pageId, false);
			setTimeout(() => {
				deletePage(pageId, true);
			}, ANIMATION_DURATION);
		},
		[deletePage]
	);

	/*
	 * Дублирование страницы
	 */
	const handleDuplicatePage = useCallback(
		(pageId: string) => {
		
			const pageToDuplicate = state.pages.find((p) => p.uniqueId === pageId);
			if (!pageToDuplicate) return;

			const duplicatedPage: Page = {
				...pageToDuplicate,
				id: null,
				uniqueId: `page_${Date.now()}_${Math.random()
					.toString(36)
					.substring(2, 7)}`,
				title: `${pageToDuplicate.title} (копия)`,
				questions: pageToDuplicate.questions.map((q) => ({
					...q,
					id: null,
					uniqueId: `q_${Date.now()}_${Math.random()
						.toString(36)
						.substring(2, 7)}`,
					answers: q.answers.map((a) => ({
						...a,
						id: null,
						uniqueId: `a_${Date.now()}_${Math.random()
							.toString(36)
							.substring(2, 7)}`,
					})),
					explanations: q.explanations.map((e) => ({
						...e,
						uniqueId: `expl_${Date.now()}_${Math.random()
							.toString(36)
							.substring(2, 7)}`,
					})),
				})),
				isNew: true,
				isDeleting: false,
				animationState: null,
			};

			const index = state.pages.findIndex((p) => p.uniqueId === pageId) + 1;
			const updated = [...state.pages];
			updated.splice(index, 0, duplicatedPage);
			setPages(updated.map((p, i) => ({ ...p, displayId: i + 1 })));
		},
		[state.pages, setPages]
	);

	/**
	 * Перемещение страницы
	 */
	const handleMovePage = useCallback(
		(pageId: string, direction: 'up' | 'down') => {
			const index = state.pages.findIndex((p) => p.uniqueId === pageId);
			const targetIndex = direction === 'up' ? index - 1 : index + 1;

			if (targetIndex >= 0 && targetIndex < state.pages.length) {
				const updated = [...state.pages];
				[updated[index], updated[targetIndex]] = [
					updated[targetIndex],
					updated[index],
				];
				setPages(updated.map((p, i) => ({ ...p, displayId: i + 1 })));
			}
		},
		[state.pages, setPages]
	);

	/**
	 * Добавление вопроса на страницу
	 */
	const handleAddQuestionToPage = useCallback(
		(pageId: string, type: QuestionType = 'Открытый') => {
			// Логика добавления вопроса
			setPages(
				state.pages.map((p) => {
					if (p.uniqueId !== pageId) return p;

					const newQuestion: Question = {
						id: null,
						uniqueId: `q_${Date.now()}_${Math.random()
							.toString(36)
							.substring(2, 7)}`,
						displayId: p.questions.length + 1,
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

					if (
						['Закрытый', 'Множественный выбор', 'Выпадающий список'].includes(
							type
						)
					) {
						newQuestion.answers = [
							{
								id: null,
								uniqueId: `a_${Date.now()}_1`,
								text: '',
								isNew: true,
								isDeleting: false,
							},
							{
								id: null,
								uniqueId: `a_${Date.now()}_2`,
								text: '',
								isNew: true,
								isDeleting: false,
							},
						];
					}

					if (type === 'Множественная шкала') {
						newQuestion.subQuestions = [
							{
								uniqueId: `sq_${Date.now()}_1`,
								text: '',
								leftScaleValue: '',
								rightScaleValue: '',
								divisions: 5,
								isNew: true,
								isDeleting: false,
							},
							{
								uniqueId: `sq_${Date.now()}_2`,
								text: '',
								leftScaleValue: '',
								rightScaleValue: '',
								divisions: 5,
								isNew: true,
								isDeleting: false,
							},
						];
					}

					return { ...p, questions: [...p.questions, newQuestion] };
				})
			);
		},
		[state.pages, setPages]
	);

	/**
	 * Удаление вопроса с анимацией
	 */
	const handleDeleteQuestionFromPage = useCallback(
		(pageId: string, questionId: string) => {
			const questionToDelete = state.pages
				.find((p) => p.uniqueId === pageId)
				?.questions.find((q) => q.uniqueId === questionId);

			if (questionToDelete?.id) {
				setDeletedIds([String(questionToDelete.id)], undefined);
			}

			deleteQuestion(pageId, questionId, false);

			setTimeout(() => {
				deleteQuestion(pageId, questionId, true);
			}, ANIMATION_DURATION);
		},
		[state.pages, setDeletedIds, deleteQuestion]
	);

	/**
	 * Дублирование вопроса
	 */
	const handleDuplicateQuestion = useCallback(
		(pageId: string, questionId: string) => {
			const questionToDuplicate = state.pages
				.find((p) => p.uniqueId === pageId)
				?.questions.find((q) => q.uniqueId === questionId);

			if (!questionToDuplicate) return;

			const timestamp = Date.now();
			const duplicatedQuestion: Question = {
				...questionToDuplicate,
				id: null,
				uniqueId: `q_${timestamp}_${Math.random()
					.toString(36)
					.substring(2, 7)}`,
				text: `${questionToDuplicate.text} (копия)`,
				answers: questionToDuplicate.answers.map((a, idx) => ({
					...a,
					id: null,
					uniqueId: `a_${timestamp + idx}_${Math.random()
						.toString(36)
						.substring(2, 7)}`,
				})),
				explanations: questionToDuplicate.explanations.map((e, idx) => ({
					...e,
					uniqueId: `expl_${timestamp + idx}_${Math.random()
						.toString(36)
						.substring(2, 7)}`,
				})),
				isNew: true,
				isDeleting: false,
				animationState: null,
			};

			setPages(
				state.pages.map((p) => {
					if (p.uniqueId !== pageId) return p;
					return { ...p, questions: [...p.questions, duplicatedQuestion] };
				})
			);
		},
		[state.pages, setPages]
	);

	/**
	 * Обновление вопроса
	 */
	const handleUpdateQuestionInPage = useCallback(
		(pageId: string, questionId: string, updates: Partial<Question>) => {
			updateQuestion(pageId, questionId, updates);
		},
		[updateQuestion]
	);

	/*
	 * Переключение обязательности вопроса
	 * Сохранение происходит через bulk update при сохранении анкеты
	 */
	const handleToggleRequired = useCallback(
		(pageId: string, questionId: string, isRequired: boolean) => {
			// Локальное обновление состояния
			toggleRequired(pageId, questionId, isRequired);

			if (isEditMode && surveyId) {
				const question = state.pages
					.find((p) => p.uniqueId === pageId)
					?.questions.find((q) => q.uniqueId === questionId);

				if (question?.id) {
					updateQuestionRequiredField(question.id, isRequired).catch((err) => {
						console.error('Ошибка при сохранении обязательности:', err);
					});
				}
			}
		},
		[
			toggleRequired,
			isEditMode,
			surveyId,
			state.pages,
			updateQuestionRequiredField,
		]
	);

	/*
	 * Подтверждение сохранения с вопросами
	 */
	const confirmSave = useCallback(
		async (publish: boolean) => {
			if (!pendingQuestions || state.isLoading) return undefined;

			setLoading(true);
			try {
				// Создание анкеты с вопросами
				const result = await saveSurvey();

				if (result.success && publish) {
					await apiTogglePublish(true);
				}

				setIsModalOpen(false);
				setPendingQuestions(null);

				if (result.success) {
					return { link: '', id: result.questionnaireId! };
				}
			} catch (err: any) {
				console.error('Ошибка при создании анкеты:', err);
			} finally {
				setLoading(false);
			}

			return undefined;
		},
		[
			pendingQuestions,
			state.isLoading,
			saveSurvey,
			apiTogglePublish,
			setLoading,
		]
	);

	/*
	 * Отмена сохранения
	 */
	const cancelSave = useCallback(() => {
		setIsModalOpen(false);
		setPendingQuestions(null);
	}, []);

	/*
	 * Установка ref для вопроса
	 */
	const setQuestionRef = useCallback(
		(id: string, element: HTMLDivElement | null) => {
			if (element) {
				questionRefs.current[id] = element;
			} else {
				delete questionRefs.current[id];
			}
		},
		[]
	);

	/*
	 * Установка ref для страницы
	 */
	const setPageRef = useCallback(
		(id: string, element: HTMLDivElement | null) => {
			if (element) {
				pageRefs.current[id] = element;
			} else {
				delete pageRefs.current[id];
			}
		},
		[]
	);

	/*
	 * Получение идентификатора вопроса
	 */
	const getQuestionIdentifier = useCallback(
		(q: Question): string => q.uniqueId,
		[]
	);

	/*
	 * Получение идентификатора ответа
	 */
	const getAnswerIdentifier = useCallback(
		(a: { uniqueId: string }): string => a.uniqueId,
		[]
	);

	/*
	 * Получение идентификатора страницы
	 */
	const getPageIdentifier = useCallback(
		(p: { uniqueId: string }): string => p.uniqueId,
		[]
	);

	return {
		// State
		isEditMode,
		title: state.title,
		setTitle,
		pages: state.pages,
		currentPageIndex: state.currentPageIndex,
		isLoading: state.isLoading,
		error: state.error,
		questionErrors: state.questionErrors,
		deleteError: state.deleteError,
		firstErrorKey: state.firstErrorKey,
		errorFields: state.errorFields,
		dropdownsOpen: state.dropdownsOpen,
		setDropdownsOpen: setDropdown,
		draggedId: state.draggedId,
		dragOverId: state.dragOverId,
		questionDraggedId: state.questionDraggedId,
		questionDragOverId: state.questionDragOverId,
		isModalOpen,
		setIsModalOpen,
		pendingQuestions,
		setPendingQuestions,
		isPublished,
		setIsPublished,
		surveySettings: state.surveySettings,
		setSurveySettings: setSettings,

		// Handlers
		handleSaveOrUpdate,
		addPage: handleAddPage,
		deletePage: handleDeletePage,
		duplicatePage: handleDuplicatePage,
		movePage: handleMovePage,
		setCurrentPage: setCurrentPageIndex,
		addQuestionToPage: handleAddQuestionToPage,
		deleteQuestionFromPage: handleDeleteQuestionFromPage,
		duplicateQuestion: handleDuplicateQuestion,
		updateQuestionInPage: handleUpdateQuestionInPage,
		moveQuestion,
		toggleRequired: handleToggleRequired,
		addExplanation,
		deleteExplanation,
		updateExplanation,
		addAnswer,
		deleteAnswer,
		updateAnswer,
		reorderAnswers,
		addSubQuestion,
		deleteSubQuestion,
		updateSubQuestion,
		updateScale,
		setQuestionRef,
		setPageRef,

		// DnD handlers
		handlePageDragStart,
		handlePageDragOver,
		handlePageDrop,
		handlePageDragEnd,
		handlePageDragLeave,
		handleQuestionDragStart,
		handleQuestionDragOver,
		handleQuestionDrop,
		handleQuestionDragEnd,
		handleQuestionDragLeave,

		scrollToError,
		confirmSave,
		cancelSave,
		handleTogglePublish,

		// Helper functions
		getQuestionIdentifier,
		getAnswerIdentifier,
		getPageIdentifier,
	};
};
