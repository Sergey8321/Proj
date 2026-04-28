import {
	Question,
	Answer,
	Explanation,
	SubQuestion,
	QuestionType,
} from '../Question';
import { Page } from '../types';

/**
 * Состояние опросника
 */
export interface SurveyState {
	title: string;
	pages: Page[];
	currentPageIndex: number;
	isLoading: boolean;
	error: string | null;
	questionErrors: Record<string, string>;
	errorFields: Record<string, string[]>;
	firstErrorKey: string | null;
	deleteError: string | null;
	dropdownsOpen: Record<string, boolean>;
	deletedQuestionIds: string[];
	deletedPageIds: string[];
	// DnD состояние
	draggedId: string | null;
	dragOverId: string | null;
	questionDraggedId: string | null;
	questionDragOverId: string | null;
	// Модальное окно
	isModalOpen: boolean;
	pendingQuestions: Question[] | null;
	// Настройки анкеты
	surveySettings: SurveySettings;
	// Публикация
	isPublished: boolean;
}

/**
 * Настройки анкеты
 */
export interface SurveySettings {
	publishedAt: string;
	closedAt: string;
	timerMinutes: number | null;
	isAnonymous: boolean;
}


export type SurveyAction =
	| { type: 'SET_TITLE'; payload: string }
	| { type: 'SET_LOADING'; payload: boolean }
	| { type: 'SET_ERROR'; payload: string | null }
	| { type: 'SET_PAGES'; payload: Page[] }
	| { type: 'SET_CURRENT_PAGE_INDEX'; payload: number }
	| { type: 'ADD_PAGE'; payload?: { afterPageId?: string } }
	| { type: 'DELETE_PAGE'; payload: { pageId: string; isImmediate?: boolean } }
	| { type: 'DUPLICATE_PAGE'; payload: { pageId: string } }
	| { type: 'MOVE_PAGE'; payload: { pageId: string; direction: 'up' | 'down' } }
	| {
			type: 'ADD_QUESTION_TO_PAGE';
			payload: { pageId: string; type: QuestionType };
	  }
	| {
			type: 'DELETE_QUESTION';
			payload: { pageId: string; questionId: string; isImmediate?: boolean };
	  }
	| {
			type: 'DUPLICATE_QUESTION';
			payload: { pageId: string; questionId: string };
	  }
	| {
			type: 'UPDATE_QUESTION';
			payload: {
				pageId: string;
				questionId: string;
				updates: Partial<Question>;
			};
	  }
	| {
			type: 'MOVE_QUESTION';
			payload: { pageId: string; questionId: string; direction: 'up' | 'down' };
	  }
	| { type: 'ADD_ANSWER'; payload: { pageId: string; questionId: string } }
	| {
			type: 'DELETE_ANSWER';
			payload: { pageId: string; questionId: string; answerId: string };
	  }
	| {
			type: 'UPDATE_ANSWER';
			payload: {
				pageId: string;
				questionId: string;
				answerId: string;
				text: string;
			};
	  }
	| {
			type: 'REORDER_ANSWERS';
			payload: {
				pageId: string;
				questionId: string;
				fromIndex: number;
				toIndex: number;
			};
	  }
	| { type: 'ADD_EXPLANATION'; payload: { pageId: string; questionId: string } }
	| {
			type: 'DELETE_EXPLANATION';
			payload: { pageId: string; questionId: string; explanationId: string };
	  }
	| {
			type: 'UPDATE_EXPLANATION';
			payload: {
				pageId: string;
				questionId: string;
				explanationId: string;
				text: string;
			};
	  }
	| {
			type: 'ADD_SUB_QUESTION';
			payload: { pageId: string; questionId: string };
	  }
	| {
			type: 'DELETE_SUB_QUESTION';
			payload: { pageId: string; questionId: string; subQuestionId: string };
	  }
	| {
			type: 'UPDATE_SUB_QUESTION';
			payload: {
				pageId: string;
				questionId: string;
				subQuestionId: string;
				field: keyof SubQuestion;
				value: any;
			};
	  }
	| {
			type: 'UPDATE_SCALE';
			payload: {
				pageId: string;
				questionId: string;
				field: 'leftScaleValue' | 'rightScaleValue' | 'divisions';
				value: string | number;
			};
	  }
	| {
			type: 'TOGGLE_REQUIRED';
			payload: { pageId: string; questionId: string; isRequired: boolean };
	  }
	| {
			type: 'SET_QUESTION_ERRORS';
			payload: {
				errors: Record<string, string>;
				fields: Record<string, string[]>;
				firstError: string | null;
			};
	  }
	| { type: 'SET_DROPDOWN'; payload: { uniqueId: string; isOpen: boolean } }
	| {
			type: 'SET_DRAG_STATE';
			payload: {
				type: 'page' | 'question';
				draggedId: string | null;
				dragOverId: string | null;
			};
	  }
	| { type: 'CLEAR_ANIMATION'; payload: { uniqueId: string } }
	| {
			type: 'SET_MODAL_STATE';
			payload: { isOpen: boolean; pendingQuestions?: Question[] | null };
	  }
	| {
			type: 'SET_DELETED_IDS';
			payload: { questionIds?: string[]; pageIds?: string[] };
	  }
	| { type: 'SET_SETTINGS'; payload: Partial<SurveySettings> }
	| { type: 'SET_PUBLISHED'; payload: boolean }
	| {
			type: 'LOAD_SURVEY_DATA';
			payload: {
				title: string;
				pages: Page[];
				settings: Partial<SurveySettings>;
				isPublished: boolean;
			};
	  }
	| { type: 'RESET_STATE' };
