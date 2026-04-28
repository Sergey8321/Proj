import { httpClient } from './httpClient';
import { CurrentUserDto } from './types/user';

/** Role claim helper (JWT payload). */
export const getRoleFromToken = ():
	| 'Admin'
	| 'Creator'
	| 'Respondent'
	| null => {
	const token = localStorage.getItem('access_token');
	if (!token) return null;

	try {
		const payload = token.split('.')[1];
		const decoded = JSON.parse(atob(payload)) as Record<string, unknown>;
		const roleClaim =
			(decoded[
				'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
			] as string | undefined) ?? (decoded.role as string | undefined);
		if (
			roleClaim === 'Admin' ||
			roleClaim === 'Creator' ||
			roleClaim === 'Respondent'
		) {
			return roleClaim;
		}
	} catch {
		return null;
	}
	return null;
};

export interface QuestionnaireListItem {
	id: number;
	title: string;
	createdAt: string;
	isPublished: boolean;
}

export const createQuestionnaire = async (
	title: string
): Promise<{ questionnaireId: number }> => {
	const response = await httpClient.post<{ questionnaireId: number }>(
		'/questionnaire/create',
		{
			Title: title,
		}
	);
	return response.data;
};

export const addQuestion = async (
	questionnaireId: number,
	questionData: {
		text: string;
		type:
			| 'Открытый'
			| 'Закрытый'
			| 'Множественный выбор'
			| 'Шкала'
			| 'Выпадающий список';
		answers?: { text: string }[];
	}
): Promise<{ questionId: number }> => {
	const getQuestionTypeId = (type: string): number => {
		switch (type) {
			case 'Открытый':
				return 1;
			case 'Закрытый':
				return 2;
			case 'Множественный выбор':
				return 3;
			case 'Шкала':
				return 4;
			case 'Выпадающий список':
				return 5;
			default:
				throw new Error(`Неизвестный тип вопроса: ${type}`);
		}
	};

	const response = await httpClient.post<{ questionId: number }>(
		`/questionnaire/${questionnaireId}/questions/add-question`,
		{
			Text: questionData.text,
			QuestionType: getQuestionTypeId(questionData.type),
			Options: questionData.answers?.map((a) => ({ OptionText: a.text })) ?? [],
		}
	);
	return response.data;
};

export const getUserSurveys = async (): Promise<
	Array<{
		id: number;
		title: string;
		createdAt: string;
		isPublished: boolean;
		link?: string;
		isFavorite?: boolean;
	}>
> => {
	const response = await httpClient.get<{
		questionnaires: Array<{
			id: number;
			title: string;
			createdAt: string;
			isPublished: boolean;
			link: string;
			isFavorite: boolean;
		}>;
	}>('/user/questionnaires');
	return response.data.questionnaires;
};

export const deleteSurvey = async (questionnaireId: number): Promise<void> => {
	await httpClient.delete(`/questionnaire/${questionnaireId}`);
};

export const updateSurveyTitle = async (
	questionnaireId: number,
	newTitle: string
): Promise<void> => {
	await httpClient.put(`/questionnaire/${questionnaireId}/title`, {
		NewTitle: newTitle,
	});
};

export const updateSurveyStatus = async (
	questionnaireId: number,
	isPublished: boolean
): Promise<void> => {
	await httpClient.put(`/questionnaire/${questionnaireId}/status`, {
		IsPublished: isPublished,
	});
};

// === Shared user API ===

/** Получить данные текущего пользователя */
export const getCurrentUser = async (): Promise<CurrentUserDto> => {
	const { data } = await httpClient.get<CurrentUserDto>('/user/current');
	return data;
};

/** Загрузить фото пользователя */
export const uploadUserPhoto = async (
	file: File
): Promise<{ photoUrl: string }> => {
	const formData = new FormData();
	formData.append('file', file);
	const { data } = await httpClient.post<{ photoUrl: string }>(
		'/user/upload-photo',
		formData
	);
	return data;
};

// === Favorite question types API ===

export interface FavoriteQuestionTypeDto {
	id: number;
	questionTypeId: number;
	questionTypeName: string;
}

export const getFavoriteQuestionTypes = async (): Promise<
	FavoriteQuestionTypeDto[]
> => {
	const { data } = await httpClient.get<FavoriteQuestionTypeDto[]>(
		'/user/favorite-question-types'
	);
	return data;
};

export const toggleFavoriteQuestionType = async (
	questionTypeId: number,
	isFavorite: boolean
): Promise<void> => {
	await httpClient.put('/user/favorite-question-types', {
		questionTypeId,
		isFavorite,
	});
};

// === Question required API ===

export const updateQuestionRequired = async (
	questionnaireId: number,
	questionId: number,
	isRequired: boolean
): Promise<void> => {
	await httpClient.put(
		`/questionnaire/${questionnaireId}/questions/${questionId}/required`,
		{
			IsRequired: isRequired,
		}
	);
};

// === Question options reorder API ===

export const reorderQuestionOptions = async (
	questionnaireId: number,
	questionId: number,
	options: { optionId: number; newOrder: number }[]
): Promise<void> => {
	await httpClient.put(
		`/questionnaire/${questionnaireId}/questions/${questionId}/options/reorder`,
		options
	);
};

export const bulkUpdateQuestionnaire = async (
	questionnaireId: number,
	data: any
): Promise<void> => {
	await httpClient.put(`/questionnaire/${questionnaireId}/bulk-update`, data);
};

export default httpClient;
