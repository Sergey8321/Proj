export interface Questionnaire {
	id: string;
	title: string;
	description?: string;
	questions: Question[];
	link: string;
}

export interface Question {
	id?: string;
	text: string;
	type: string;
	options?: { optionText: string }[];
	answers?: Answer[];
	leftScaleValue?: string | null;
	rightScaleValue?: string | null;
	divisions?: number | null;
	userHint?: string | null;
	isRequired?: boolean;
	subQuestions?: {
		id?: string;
		text: string;
		leftScaleValue?: string | null;
		rightScaleValue?: string | null;
		divisions?: number | null;
	}[];
}

export interface Answer {
	userId?: string;
	userName?: string;
	isAnonymous?: boolean;
	selectedOptionText?: string;
	text?: string;
	createdAt: string;
	SubQuestionId?: number;
	SubQuestionText?: string;
}

export interface Attempt {
	attemptId: string;
	userId: string;
	userName: string;
	isAnonymous: boolean;
	startTime: Date;
	answers: Record<string, AnswerGroup>;
	groupedAnswers: AnswerGroup[];
	lastAnswerTimestamp: number;
	attemptNumber: number;
}

export interface AnswerGroup {
	questionRealId?: string;
	questionText: string;
	questionType: string;
	answerTexts: string[];
	firstAnswerTime: number;
	subQuestionText?: string;
	subQuestionId?: string;
}

export interface UserAttempts {
	userId: string;
	userName: string;
	isAnonymous: boolean;
	attempts: Attempt[];
	firstAttemptTime: number;
	lastAttemptTime: number;
}
