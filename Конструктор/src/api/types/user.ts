export interface CurrentUserDto {
	nick: string;
	email: string;
	photoUrl?: string | null;
	// password field removed from backend
}

export interface UserListItemDto {
	id: number;
	fullName: string;
	role: number;
}

export interface AdminUserDto {
	id: number;
	fullName: string;
	email: string;
}

export interface UserQuestionnaireDto {
	id: number;
	title: string;
	createdAt: string;
	isPublished: boolean;
	isFavorite: boolean;
	link: string;
	accessLinkToken: string;
}

export interface UserQuestionnairesResponseDto {
	questionnaires: UserQuestionnaireDto[];
}
