export interface CreateQuestionnaireBody {
	Title: string;
}

export interface CreateQuestionnaireResponseDto {
	message: string;
	questionnaireId: number;
	link: string;
}

export interface QuestionnaireDetailQuestionOptionDto {
	Id: number;
	OptionText: string;
	Order: number;
}

export interface QuestionnaireDetailAnswerDto {
	Id: number;
	Text?: string | null;
	SelectedOptionText?: string | null;
	CreatedAt: string;
	UserId?: number | null;
	UserName: string;
	IsAnonymous: boolean;
}

export interface QuestionnaireDetailQuestionDto {
	Id: number;
	Text: string;
	Type: string;
	Options: QuestionnaireDetailQuestionOptionDto[];
	Answers: QuestionnaireDetailAnswerDto[];
}

export interface QuestionnaireDetailDto {
	Id: number;
	Title: string;
	CreatedAt: string;
	IsPublished: boolean;
	Questions: QuestionnaireDetailQuestionDto[];
}

export interface RespondentQuestionOptionDto {
	id: number;
	optionText: string;
	order: number;
}

export interface RespondentQuestionDto {
	id: number;
	text: string;
	userHint?: string | null;
	questionTypeId: number;
	options: RespondentQuestionOptionDto[];
	isRequired?: boolean;
}

export interface RespondentQuestionnaireDto {
	title: string;
	questions: RespondentQuestionDto[];
}

export interface HasAnsweredDto {
	hasAnswered: boolean;
}
