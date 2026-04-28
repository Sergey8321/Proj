export interface LoginRequestBody {
	Login: string;
	Password: string;
}

export interface RegisterRequestBody {
	Username: string;
	Email: string;
	Password: string;
	AccessLevelId: number;
}

export interface AuthUserDto {
	Id: number;
	Username: string;
	Email: string;
	PhotoUrl?: string | null;
	Role: string;
	RoleId: number;
	CanCreate?: boolean;
	IsAdmin?: boolean;
}

export interface AuthTokenResponseDto {
	access_token: string;
	refresh_token: string;
	user?: AuthUserDto;
}

export interface RefreshTokenRequestBody {
	AccessToken: string;
	RefreshToken: string;
}
