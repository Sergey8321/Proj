import axios, {
	AxiosError,
	AxiosInstance,
	InternalAxiosRequestConfig,
} from 'axios';
import { getApiBaseUrl } from '../config/env';

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';
const SESSION_KEY = 'session_id';

const REFRESH_HEADER = 'x-skip-refresh';

/**
 * Получает или создаёт ID анонимной сессии.
 * Хранится в sessionStorage (удаляется при закрытии вкладки).
 */
function getOrCreateSessionId(): string {
	let sessionId = sessionStorage.getItem(SESSION_KEY);
	if (!sessionId) {
		sessionId = crypto.randomUUID();
		sessionStorage.setItem(SESSION_KEY, sessionId);
	}
	return sessionId;
}

function createClient(): AxiosInstance {
	const instance = axios.create({
		baseURL: getApiBaseUrl(),
		headers: {
			'Content-Type': 'application/json',
		},
	});

	instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
		const token = localStorage.getItem(ACCESS_KEY);
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}

		// X-Session-Id для анонимных сессий (бэкенд требует для всех запросов)
		config.headers['X-Session-Id'] = getOrCreateSessionId();

		if (config.data instanceof FormData) {
			delete config.headers['Content-Type'];
		}
		return config;
	});

	instance.interceptors.response.use(
		(response) => {
			// Если бэкенд вернул новый X-Session-Id — обновляем
			const newSessionId = response.headers['x-session-id'];
			if (newSessionId) {
				sessionStorage.setItem(SESSION_KEY, newSessionId);
			}
			return response;
		},
		async (error: AxiosError) => {
			const original = error.config;
			if (!original || error.response?.status !== 401) {
				return Promise.reject(error);
			}

			if (original.headers[REFRESH_HEADER] === '1') {
				return Promise.reject(error);
			}

			const refreshToken = localStorage.getItem(REFRESH_KEY);
			const accessToken = localStorage.getItem(ACCESS_KEY);
			if (!refreshToken || !accessToken) {
				localStorage.removeItem(ACCESS_KEY);
				localStorage.removeItem(REFRESH_KEY);
				return Promise.reject(error);
			}

			try {
				const { data } = await axios.post<{
					access_token: string;
					refresh_token: string;
				}>(
					`${getApiBaseUrl()}/auth/refresh`,
					{
						accessToken,
						refreshToken,
					},
					{ headers: { [REFRESH_HEADER]: '1' } }
				);

				localStorage.setItem(ACCESS_KEY, data.access_token);
				localStorage.setItem(REFRESH_KEY, data.refresh_token);

				original.headers.Authorization = `Bearer ${data.access_token}`;
				return instance(original);
			} catch {
				localStorage.removeItem(ACCESS_KEY);
				localStorage.removeItem(REFRESH_KEY);
				return Promise.reject(error);
			}
		}
	);

	return instance;
}

export const httpClient = createClient();

export function attachSessionExpiredHandler(client: AxiosInstance): void {
	client.interceptors.response.use(
		(r) => r,
		(error: AxiosError) => {
			if (error.response?.status === 401) {
				localStorage.removeItem(ACCESS_KEY);
				localStorage.removeItem(REFRESH_KEY);
				window.alert('Сессия истекла. Пожалуйста, войдите снова.');
			}
			return Promise.reject(error);
		}
	);
}
