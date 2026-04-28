/**
 * Извлекает сообщение об ошибки из Axios/Fetch error.
 * Заменяет повторяющийся паттерн: err.response?.data?.message || err.message
 */
export function extractErrorMessage(
	error: unknown,
	fallback = 'Произошла ошибка'
): string {
	if (error && typeof error === 'object' && 'response' in error) {
		// Axios error
		const axiosError = error as {
			response?: { data?: { message?: string } };
			message?: string;
		};
		return axiosError.response?.data?.message ?? axiosError.message ?? fallback;
	}
	if (error instanceof Error) {
		return error.message || fallback;
	}
	if (typeof error === 'string') {
		return error;
	}
	return fallback;
}
