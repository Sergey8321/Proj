import { Question, Answer, QuestionType } from './Question';

export type { Question, Answer, QuestionType };

export interface Page {
	id: string | null;
	uniqueId: string;
	displayId: number;
	title: string;
	questions: Question[];
	isNew: boolean;
	isDeleting: boolean;
	animationState:
		| 'page-enter'
		| 'page-exit-active'
		| 'make-space-up'
		| 'make-space-down'
		| null;
}

export interface PageState {
	pages: Page[];
	currentPageIndex: number;
}

export interface PageAction {
	type:
		| 'ADD_PAGE'
		| 'DELETE_PAGE'
		| 'DUPLICATE_PAGE'
		| 'MOVE_PAGE'
		| 'SET_CURRENT_PAGE'
		| 'ADD_QUESTION_TO_PAGE'
		| 'UPDATE_PAGE_QUESTION';
	payload?: any;
}
