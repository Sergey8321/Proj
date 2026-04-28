/** Base URL of the ASP.NET API (no trailing slash). Set via webpack EnvironmentPlugin / REACT_APP_API_BASE_URL. */
export function getApiBaseUrl(): string {
	const fromEnv = process.env.REACT_APP_API_BASE_URL;
	if (typeof fromEnv === 'string' && fromEnv.length > 0) {
		return fromEnv.replace(/\/$/, '');
	}
	// В development используем HTTP чтобы избежать проблем с самоподписанным SSL сертификатом
	return 'http://localhost:5229';
}
