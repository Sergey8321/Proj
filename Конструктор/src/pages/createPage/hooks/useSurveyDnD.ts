import { useCallback, DragEvent } from 'react';
import { Page } from '../types';

interface UseSurveyDnDParams {
	pages: Page[];
	draggedId: string | null;
	dragOverId: string | null;
	questionDraggedId: string | null;
	questionDragOverId: string | null;
	setDragState: (
		type: 'page' | 'question',
		draggedId: string | null,
		dragOverId: string | null
	) => void;
	clearAnimation: (uniqueId: string) => void;
	setPages: (pages: Page[]) => void;
	moveQuestion: (
		pageId: string,
		questionId: string,
		direction: 'up' | 'down'
	) => void;
}

/**
 * Хук для управления Drag & Drop для страниц и вопросов
 */
export const useSurveyDnD = ({
	pages,
	draggedId,
	dragOverId,
	questionDraggedId,
	questionDragOverId,
	setDragState,
	clearAnimation,
	setPages,
	moveQuestion,
}: UseSurveyDnDParams) => {
	const pageIndices = useCallback(() => {
		const indices: Record<string, number> = {};
		pages.forEach((p, index) => {
			indices[p.uniqueId] = index;
		});
		return indices;
	}, [pages]);

	const draggedIndex = useCallback(() => {
		return draggedId ? pageIndices()[draggedId] ?? -1 : -1;
	}, [draggedId, pageIndices]);

	// ========== Drag & Drop для страниц ==========

	const handlePageDragStart = useCallback(
		(e: DragEvent<HTMLDivElement>, uniqueId: string) => {
			e.dataTransfer.effectAllowed = 'move';
			setDragState('page', uniqueId, null);
			setTimeout(() => {
				const element = document.querySelector(`[data-page-id="${uniqueId}"]`);
				if (element) element.classList.add('dragging');
			}, 0);
		},
		[setDragState]
	);

	const handlePageDragOver = useCallback(
		(e: DragEvent<HTMLDivElement>, targetUniqueId: string) => {
			e.preventDefault();
			e.dataTransfer.dropEffect = 'move';

			if (targetUniqueId === draggedId) {
				if (dragOverId && dragOverId !== targetUniqueId) {
					clearAnimation(dragOverId);
				}
				setDragState('page', null, null);
				return;
			}

			if (targetUniqueId !== dragOverId) {
				if (dragOverId) clearAnimation(dragOverId);
				setDragState('page', draggedId, targetUniqueId);

				const targetIndex = pageIndices()[targetUniqueId];
				const currentDraggedIndex = draggedIndex();

				if (currentDraggedIndex !== -1 && targetIndex !== -1) {
					const direction =
						currentDraggedIndex < targetIndex
							? 'make-space-down'
							: 'make-space-up';
					setPages(
						pages.map((p) =>
							p.uniqueId === targetUniqueId
								? { ...p, animationState: direction }
								: p
						)
					);
				}
			}
		},
		[
			draggedId,
			dragOverId,
			pageIndices,
			draggedIndex,
			clearAnimation,
			setDragState,
			setPages,
		]
	);

	const handlePageDragLeave = useCallback(
		(e: DragEvent<HTMLDivElement>, uniqueId: string) => {
			const container = document.querySelector(`[data-page-id="${uniqueId}"]`);
			if (container && !container.contains(e.relatedTarget as Node)) {
				if (uniqueId === dragOverId) {
					clearAnimation(uniqueId);
					setDragState('page', draggedId, null);
				}
			}
		},
		[dragOverId, draggedId, clearAnimation, setDragState]
	);

	const handlePageDrop = useCallback(
		(e: DragEvent<HTMLDivElement>, targetUniqueId: string) => {
			e.preventDefault();

			if (!draggedId || draggedId === targetUniqueId) {
				if (dragOverId) clearAnimation(dragOverId);
				setDragState('page', null, null);

				if (draggedId) {
					const element = document.querySelector(
						`[data-page-id="${draggedId}"]`
					);
					if (element) element.classList.remove('dragging');
				}
				return;
			}

			const targetIndex = pageIndices()[targetUniqueId];
			const currentDraggedIndex = draggedIndex();

			if (currentDraggedIndex === -1 || targetIndex === -1) return;

			clearAnimation(targetUniqueId);

			const updatedPages = [...pages];
			const [draggedItem] = updatedPages.splice(currentDraggedIndex, 1);
			const cleanDraggedItem = {
				...draggedItem,
				animationState: null,
				isNew: false,
				isDeleting: false,
			};
			updatedPages.splice(targetIndex, 0, cleanDraggedItem);

			// Обновляем displayId
			setPages(
				updatedPages.map((p, index) => ({ ...p, displayId: index + 1 }))
			);

			if (draggedId) {
				const element = document.querySelector(`[data-page-id="${draggedId}"]`);
				if (element) element.classList.remove('dragging');
			}

			setDragState('page', null, null);
		},
		[
			draggedId,
			pageIndices,
			draggedIndex,
			clearAnimation,
			setDragState,
			setPages,
		]
	);

	const handlePageDragEnd = useCallback(() => {
		if (draggedId) {
			const element = document.querySelector(`[data-page-id="${draggedId}"]`);
			if (element) element.classList.remove('dragging');
		}
		if (dragOverId) clearAnimation(dragOverId);
		setDragState('page', null, null);
	}, [draggedId, dragOverId, clearAnimation, setDragState]);

	// ========== Drag & Drop для вопросов ==========

	const handleQuestionDragStart = useCallback(
		(e: DragEvent<HTMLElement>, questionId: string, pageId: string) => {
			e.dataTransfer.effectAllowed = 'move';
			e.dataTransfer.setData('questionId', questionId);
			e.dataTransfer.setData('pageId', pageId);
			setDragState('question', questionId, null);

			setTimeout(() => {
				const element = document.querySelector(
					`[data-question-id="${questionId}"]`
				);
				if (element) element.classList.add('dragging');
			}, 0);
		},
		[setDragState]
	);

	const handleQuestionDragOver = useCallback(
		(e: DragEvent<HTMLDivElement>, targetQuestionId: string) => {
			e.preventDefault();
			e.dataTransfer.dropEffect = 'move';

			if (targetQuestionId === questionDraggedId) {
				setDragState('question', null, null);
				return;
			}

			setDragState('question', questionDraggedId, targetQuestionId);
		},
		[questionDraggedId, setDragState]
	);

	const handleQuestionDragLeave = useCallback(
		(e: DragEvent<HTMLDivElement>, targetQuestionId: string) => {
			const container = document.querySelector(
				`[data-question-id="${targetQuestionId}"]`
			);
			if (container && !container.contains(e.relatedTarget as Node)) {
				if (targetQuestionId === questionDragOverId) {
					setDragState('question', questionDraggedId, null);
				}
			}
		},
		[questionDragOverId, questionDraggedId, setDragState]
	);

	const handleQuestionDrop = useCallback(
		(e: DragEvent<HTMLDivElement>, targetQuestionId: string) => {
			e.preventDefault();

			const draggedQuestionId = e.dataTransfer.getData('questionId');
			const sourcePageId = e.dataTransfer.getData('pageId');

			if (!draggedQuestionId || draggedQuestionId === targetQuestionId) {
				if (questionDraggedId) {
					const element = document.querySelector(
						`[data-question-id="${questionDraggedId}"]`
					);
					if (element) element.classList.remove('dragging');
				}
				setDragState('question', null, null);
				return;
			}

			// Анимация drop
			const targetElement = document.querySelector(
				`[data-question-id="${targetQuestionId}"]`
			);
			if (targetElement) {
				targetElement.classList.add('drop-animation');
				setTimeout(() => {
					targetElement.classList.remove('drop-animation');
				}, 300);
			}

			setPages(
				pages.map((p) => {
					if (p.uniqueId !== sourcePageId) return p;

					const questions = [...p.questions];
					const draggedIdx = questions.findIndex(
						(q) => q.uniqueId === draggedQuestionId
					);
					const targetIdx = questions.findIndex(
						(q) => q.uniqueId === targetQuestionId
					);

					if (draggedIdx === -1 || targetIdx === -1) return p;

					const [draggedItem] = questions.splice(draggedIdx, 1);
					questions.splice(targetIdx, 0, draggedItem);

					return { ...p, questions };
				})
			);

			if (questionDraggedId) {
				const element = document.querySelector(
					`[data-question-id="${questionDraggedId}"]`
				);
				if (element) element.classList.remove('dragging');
			}

			setDragState('question', null, null);
		},
		[questionDraggedId, setDragState, setPages]
	);

	const handleQuestionDragEnd = useCallback(() => {
		if (questionDraggedId) {
			const element = document.querySelector(
				`[data-question-id="${questionDraggedId}"]`
			);
			if (element) element.classList.remove('dragging');
		}
		setDragState('question', null, null);
	}, [questionDraggedId, setDragState]);

	return {
		// Page DnD handlers
		handlePageDragStart,
		handlePageDragOver,
		handlePageDragLeave,
		handlePageDrop,
		handlePageDragEnd,
		// Question DnD handlers
		handleQuestionDragStart,
		handleQuestionDragOver,
		handleQuestionDragLeave,
		handleQuestionDrop,
		handleQuestionDragEnd,
	};
};
