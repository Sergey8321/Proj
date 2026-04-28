import { useState } from 'react';
import { SurveyState } from './types';
import {
	generateUniqueId,
	generateAnswerId,
	generateExplanationId,
	generateSubQuestionId,
	createDefaultPage,
	createDefaultQuestion,
	updateDisplayIds,
} from './utils';
import { Page, QuestionType } from '../types';
import { Question, SubQuestion } from '../Question';

const getInitialState = (): SurveyState => ({
	title: '',
	pages: [],
	currentPageIndex: 0,
	isLoading: false,
	error: null,
	questionErrors: {},
	errorFields: {},
	firstErrorKey: null,
	deleteError: null,
	dropdownsOpen: {},
	deletedQuestionIds: [],
	deletedPageIds: [],
	draggedId: null,
	dragOverId: null,
	questionDraggedId: null,
	questionDragOverId: null,
	isModalOpen: false,
	pendingQuestions: null,
	surveySettings: {
		publishedAt: '',
		closedAt: '',
		timerMinutes: null,
		isAnonymous: false,
	},
	isPublished: false,
});

export const useSurveyState = () => {
	const [state, setState] = useState<SurveyState>(getInitialState());

	const setTitle = (title: string) => {
		setState((prev) => ({ ...prev, title }));
	};

	const setLoading = (isLoading: boolean) => {
		setState((prev) => ({ ...prev, isLoading }));
	};

	const setError = (error: string | null) => {
		setState((prev) => ({ ...prev, error }));
	};

	const setPages = (pages: Page[]) => {
		setState((prev) => ({ ...prev, pages }));
	};

	const setCurrentPageIndex = (index: number) => {
		setState((prev) => ({ ...prev, currentPageIndex: index }));
	};

	const addPage = (afterPageId?: string) => {
		setState((prev) => {
			const newPage: Page = {
				id: null,
				uniqueId: generateUniqueId('page_'),
				displayId: 0,
				title: `Страница ${prev.pages.length + 1}`,
				questions: [],
				isNew: true,
				isDeleting: false,
				animationState: null,
			};

			const index =
				afterPageId !== undefined
					? prev.pages.findIndex((p) => p.uniqueId === afterPageId) + 1
					: prev.pages.length;

			const newPages = [...prev.pages];
			newPages.splice(index, 0, newPage);
			return { ...prev, pages: updateDisplayIds(newPages) };
		});
	};

	const deletePage = (pageId: string, isImmediate = false) => {
		setState((prev) => {
			const pageIndex = prev.pages.findIndex((p) => p.uniqueId === pageId);
			if (pageIndex === -1) return prev;

			const pageToDelete = prev.pages[pageIndex];
			const newDeletedPageIds = pageToDelete.id && !isImmediate
				? Array.from(new Set([...prev.deletedPageIds, String(pageToDelete.id)]))
				: prev.deletedPageIds;

			if (isImmediate) {
				return {
					...prev,
					pages: updateDisplayIds(prev.pages.filter((p) => p.uniqueId !== pageId)),
					deletedPageIds: newDeletedPageIds,
				};
			}

			const newPages = [...prev.pages];
			newPages[pageIndex] = {
				...pageToDelete,
				isDeleting: true,
				animationState: 'page-exit-active',
			};
			return { ...prev, pages: newPages, deletedPageIds: newDeletedPageIds };
		});
	};

	const duplicatePage = (pageId: string) => {
		setState((prev) => {
			const pageToDuplicate = prev.pages.find((p) => p.uniqueId === pageId);
			if (!pageToDuplicate) return prev;

			const duplicatedPage: Page = {
				...pageToDuplicate,
				id: null,
				uniqueId: generateUniqueId('page_'),
				title: `${pageToDuplicate.title} (копия)`,
				questions: pageToDuplicate.questions.map((q) => ({
					...q,
					id: null,
					uniqueId: generateUniqueId('q_'),
					answers: q.answers.map((a) => ({
						...a,
						id: null,
						uniqueId: generateAnswerId(),
					})),
					explanations: q.explanations.map((e) => ({
						...e,
						uniqueId: generateExplanationId(),
					})),
				})),
				isNew: true,
				isDeleting: false,
				animationState: null,
			};

			const index = prev.pages.findIndex((p) => p.uniqueId === pageId) + 1;
			const newPages = [...prev.pages];
			newPages.splice(index, 0, duplicatedPage);
			return { ...prev, pages: updateDisplayIds(newPages) };
		});
	};

	const movePage = (pageId: string, direction: 'up' | 'down') => {
		setState((prev) => {
			const index = prev.pages.findIndex((p) => p.uniqueId === pageId);
			if (index === -1) return prev;

			const targetIndex = direction === 'up' ? index - 1 : index + 1;
			if (targetIndex < 0 || targetIndex >= prev.pages.length) return prev;

			const newPages = [...prev.pages];
			const [movedPage] = newPages.splice(index, 1);
			newPages.splice(targetIndex, 0, movedPage);
			return { ...prev, pages: updateDisplayIds(newPages) };
		});
	};

	const addQuestionToPage = (pageId: string, type: QuestionType) => {
		setState((prev) => {
			const page = prev.pages.find((p) => p.uniqueId === pageId);
			if (!page) return prev;

			const newQuestion = createDefaultQuestion(type);
			return {
				...prev,
				pages: prev.pages.map((p) =>
					p.uniqueId === pageId
						? { ...p, questions: [...p.questions, newQuestion] }
						: p
				),
			};
		});
	};

	const deleteQuestion = (pageId: string, questionId: string, isImmediate = false) => {
		setState((prev) => {
			const page = prev.pages.find((p) => p.uniqueId === pageId);
			if (!page) return prev;

			const questionIndex = page.questions.findIndex((q) => q.uniqueId === questionId);
			if (questionIndex === -1) return prev;

			const questionToDelete = page.questions[questionIndex];
			const newDeletedQuestionIds = questionToDelete.id && !isImmediate
				? Array.from(new Set([...prev.deletedQuestionIds, String(questionToDelete.id)]))
				: prev.deletedQuestionIds;

			if (isImmediate) {
				return {
					...prev,
					pages: prev.pages.map((p) =>
						p.uniqueId === pageId
							? { ...p, questions: p.questions.filter((q) => q.uniqueId !== questionId) }
							: p
					),
					deletedQuestionIds: newDeletedQuestionIds,
				};
			}

			return {
				...prev,
				pages: prev.pages.map((p) =>
					p.uniqueId === pageId
						? {
								...p,
								questions: p.questions.map((q, i) =>
									i === questionIndex
										? { ...q, isDeleting: true, animationState: 'question-exit-active' }
										: q
								),
						  }
						: p
				),
				deletedQuestionIds: newDeletedQuestionIds,
			};
		});
	};

	const duplicateQuestion = (pageId: string, questionId: string) => {
		setState((prev) => {
			const page = prev.pages.find((p) => p.uniqueId === pageId);
			if (!page) return prev;

			const questionToDuplicate = page.questions.find((q) => q.uniqueId === questionId);
			if (!questionToDuplicate) return prev;

			const duplicatedQuestion: Question = {
				...questionToDuplicate,
				id: null,
				uniqueId: generateUniqueId('q_'),
				text: `${questionToDuplicate.text} (копия)`,
				answers: questionToDuplicate.answers.map((a) => ({
					...a,
					id: null,
					uniqueId: generateAnswerId(),
				})),
				explanations: questionToDuplicate.explanations.map((e) => ({
					...e,
					uniqueId: generateExplanationId(),
				})),
				isNew: true,
				isDeleting: false,
				animationState: null,
			};

			return {
				...prev,
				pages: prev.pages.map((p) =>
					p.uniqueId === pageId
						? { ...p, questions: [...p.questions, duplicatedQuestion] }
						: p
				),
			};
		});
	};

	const updateQuestion = (pageId: string, questionId: string, updates: Partial<Question>) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId ? { ...q, ...updates } : q
							),
					  }
					: p
			),
		}));
	};

	const moveQuestion = (pageId: string, questionId: string, direction: 'up' | 'down') => {
		setState((prev) => {
			const page = prev.pages.find((p) => p.uniqueId === pageId);
			if (!page) return prev;

			const index = page.questions.findIndex((q) => q.uniqueId === questionId);
			if (index === -1) return prev;

			const targetIndex = direction === 'up' ? index - 1 : index + 1;
			if (targetIndex < 0 || targetIndex >= page.questions.length) return prev;

			const newQuestions = [...page.questions];
			const [movedQuestion] = newQuestions.splice(index, 1);
			newQuestions.splice(targetIndex, 0, movedQuestion);

			return {
				...prev,
				pages: prev.pages.map((p) =>
					p.uniqueId === pageId ? { ...p, questions: newQuestions } : p
				),
			};
		});
	};

	const addAnswer = (pageId: string, questionId: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId
									? {
											...q,
											answers: [
												...q.answers,
												{ id: null, uniqueId: generateAnswerId(), text: '', isNew: true, isDeleting: false },
											],
									  }
									: q
							),
					  }
					: p
			),
		}));
	};

	const deleteAnswer = (pageId: string, questionId: string, answerId: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId
									? { ...q, answers: q.answers.filter((a) => a.uniqueId !== answerId) }
									: q
							),
					  }
					: p
			),
		}));
	};

	const updateAnswer = (pageId: string, questionId: string, answerId: string, text: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId
									? {
											...q,
											answers: q.answers.map((a) =>
												a.uniqueId === answerId ? { ...a, text } : a
											),
									  }
									: q
							),
					  }
					: p
			),
		}));
	};

	const reorderAnswers = (pageId: string, questionId: string, fromIndex: number, toIndex: number) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) => {
								if (q.uniqueId !== questionId) return q;
								const newAnswers = [...q.answers];
								const [movedAnswer] = newAnswers.splice(fromIndex, 1);
								newAnswers.splice(toIndex, 0, movedAnswer);
								return { ...q, answers: newAnswers };
							}),
					  }
					: p
			),
		}));
	};

	const addExplanation = (pageId: string, questionId: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId
									? { ...q, explanations: [...q.explanations, { uniqueId: generateExplanationId(), text: '' }] }
									: q
							),
					  }
					: p
			),
		}));
	};

	const deleteExplanation = (pageId: string, questionId: string, explanationId: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId
									? { ...q, explanations: q.explanations.filter((e) => e.uniqueId !== explanationId) }
									: q
							),
					  }
					: p
			),
		}));
	};

	const updateExplanation = (pageId: string, questionId: string, explanationId: string, text: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId
									? {
											...q,
											explanations: q.explanations.map((e) =>
												e.uniqueId === explanationId ? { ...e, text } : e
											),
									  }
									: q
							),
					  }
					: p
			),
		}));
	};

	const addSubQuestion = (pageId: string, questionId: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId
									? {
											...q,
											subQuestions: [
												...(q.subQuestions || []),
												{
													uniqueId: generateSubQuestionId(),
													text: '',
													leftScaleValue: '',
													rightScaleValue: '',
													divisions: 5,
													isNew: true,
													isDeleting: false,
												},
											],
									  }
									: q
							),
					  }
					: p
			),
		}));
	};

	const deleteSubQuestion = (pageId: string, questionId: string, subQuestionId: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId && q.subQuestions
									? { ...q, subQuestions: q.subQuestions.filter((sq) => sq.uniqueId !== subQuestionId) }
									: q
							),
					  }
					: p
			),
		}));
	};

	const updateSubQuestion = (
		pageId: string,
		questionId: string,
		subQuestionId: string,
		field: keyof SubQuestion,
		value: any
	) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) => {
								if (q.uniqueId !== questionId || !q.subQuestions) return q;
								return {
									...q,
									subQuestions: q.subQuestions.map((sq) =>
										sq.uniqueId === subQuestionId ? { ...sq, [field]: value } : sq
									),
								};
							}),
					  }
					: p
			),
		}));
	};

	const updateScale = (
		pageId: string,
		questionId: string,
		field: 'leftScaleValue' | 'rightScaleValue' | 'divisions',
		value: string | number
	) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId ? { ...q, [field]: value } : q
							),
					  }
					: p
			),
		}));
	};

	const toggleRequired = (pageId: string, questionId: string, isRequired: boolean) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === pageId
					? {
							...p,
							questions: p.questions.map((q) =>
								q.uniqueId === questionId ? { ...q, isRequired } : q
							),
					  }
					: p
			),
		}));
	};

	const setQuestionErrors = (
		errors: Record<string, string>,
		fields: Record<string, string[]>,
		firstError: string | null
	) => {
		setState((prev) => ({ ...prev, questionErrors: errors, errorFields: fields, firstErrorKey: firstError }));
	};

	const setDropdown = (uniqueId: string, isOpen: boolean) => {
		setState((prev) => ({
			...prev,
			dropdownsOpen: { ...prev.dropdownsOpen, [uniqueId]: isOpen },
		}));
	};

	const setDragState = (
		dragType: 'page' | 'question',
		draggedId: string | null,
		dragOverId: string | null
	) => {
		setState((prev) => ({
			...prev,
			...(dragType === 'page'
				? { draggedId, dragOverId }
				: { questionDraggedId: draggedId, questionDragOverId: dragOverId }),
		}));
	};

	const clearAnimation = (uniqueId: string) => {
		setState((prev) => ({
			...prev,
			pages: prev.pages.map((p) =>
				p.uniqueId === uniqueId && p.animationState
					? { ...p, animationState: null }
					: p
			),
		}));
	};

	const setModalState = (isOpen: boolean, pendingQuestions?: Question[] | null) => {
		setState((prev) => ({
			...prev,
			isModalOpen: isOpen,
			...(pendingQuestions !== undefined ? { pendingQuestions } : {}),
		}));
	};

	const setDeletedIds = (questionIds?: string[], pageIds?: string[]) => {
		setState((prev) => ({
			...prev,
			...(questionIds
				? { deletedQuestionIds: Array.from(new Set([...prev.deletedQuestionIds, ...questionIds])) }
				: {}),
			...(pageIds
				? { deletedPageIds: Array.from(new Set([...prev.deletedPageIds, ...pageIds])) }
				: {}),
		}));
	};

	const setSettings = (settings: Partial<SurveyState['surveySettings']>) => {
		setState((prev) => ({
			...prev,
			surveySettings: { ...prev.surveySettings, ...settings },
		}));
	};

	const setPublished = (isPublished: boolean) => {
		setState((prev) => ({ ...prev, isPublished }));
	};

	const loadSurveyData = (data: {
		title: string;
		pages: Page[];
		settings: Partial<SurveyState['surveySettings']>;
		isPublished: boolean;
	}) => {
		setState((prev) => ({
			...prev,
			title: data.title,
			pages: data.pages,
			isPublished: data.isPublished,
			surveySettings: { ...prev.surveySettings, ...data.settings },
		}));
	};

	const resetState = () => {
		setState(getInitialState());
	};

	return {
		state,
		setTitle,
		setLoading,
		setError,
		setPages,
		setCurrentPageIndex,
		addPage,
		deletePage,
		duplicatePage,
		movePage,
		addQuestionToPage,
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
		resetState,
	};
};
