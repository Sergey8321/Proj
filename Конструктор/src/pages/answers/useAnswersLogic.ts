import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { httpClient } from '../../api/httpClient';
import { isAxiosError } from 'axios';

function getErrorStatus(err: unknown): number | undefined {
	return isAxiosError(err) ? err.response?.status : undefined;
}

const normalizeOptions = (rawOptions: unknown): Option[] => {
	if (!Array.isArray(rawOptions)) return [];

	return rawOptions.map((opt: any, idx: number) => ({
		id: Number(opt?.id ?? opt?.Id ?? idx + 1),
		optionText: String(opt?.optionText ?? opt?.OptionText ?? opt?.text ?? ''),
		order: Number(opt?.order ?? opt?.Order ?? idx + 1),
	}));
};

// Типы
interface Author {
	firstName: string;
	lastName: string;
}

interface Option {
	id: number;
	optionText: string;
	order: number;
}

export interface SubQuestion {
	id: number;
	content: string;
	text?: string;
	leftScaleValue?: string;
	rightScaleValue?: string;
	divisions?: number;
	order?: number;
}

export interface Question {
	id: number;
	text: string;
	questionTypeId: number;
	options?: Option[];
	leftScaleValue?: string;
	rightScaleValue?: string;
	divisions?: number;
	isRequired?: boolean;
	userHint?: string | null;
	subQuestions?: SubQuestion[]; // Для множественной шкалы (type 6)
}

interface QuestionnaireData {
	title: string;
	questions: Question[];
	author: Author;
}

export type AnswerValue =
	| string
	| number
	| number[]
	| Record<number, number>
	| null;

export interface ValidationErrors {
	[key: number]: string;
}

interface AnswersLogicState {
	author: Author;
	ansTitle: string;
	questions: Question[];
	answers: { [key: number]: AnswerValue };
	isLoading: boolean;
	apiError: string;
	validationErrors: ValidationErrors;
	isLoginModalOpen: boolean;
	isRegisterModalOpen: boolean;
	popup: PopupState;
}

interface AnswersLogicActions {
	handleSubmit: () => void;
	handleInputChange: (questionId: number, value: AnswerValue) => void;
	handleCheckboxChange: (questionId: number, optionId: number) => void;
	setLoginModalOpen: (open: boolean) => void;
	setRegisterModalOpen: (open: boolean) => void;
	submitAnswers: () => Promise<void>;
	validateAnswers: () => boolean;
	showPopup: (text: string, event: React.MouseEvent | null) => void;
}

export interface PopupState {
	visible: boolean;
	text: string;
	x: number;
	y: number;
}

export const useAnswersLogic = (): [AnswersLogicState, AnswersLogicActions] => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();

	const [author, setAuthor] = useState<Author>({ firstName: '', lastName: '' });
	const [ansTitle, setAnsTitle] = useState<string>('');
	const [questions, setQuestions] = useState<Question[]>([]);
	const [answers, setAnswers] = useState<{ [key: number]: AnswerValue }>({});
	const [isLoading, setIsLoading] = useState<boolean>(true);
	const [apiError, setApiError] = useState<string>('');
	const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
		{}
	);
	const [isLoginModalOpen, setLoginModalOpen] = useState<boolean>(false);
	const [isRegisterModalOpen, setRegisterModalOpen] = useState<boolean>(false);
	const [popup, setPopup] = useState<PopupState>({
		visible: false,
		text: '',
		x: 0,
		y: 0,
	});

	useEffect(() => {
		const checkAndLoad = async () => {
			if (!id) {
				setApiError('Не указан идентификатор анкеты.');
				setIsLoading(false);
				return;
			}

			const token = localStorage.getItem('access_token');

			// Если нет токена — перенаправляем на /auth с сохранением пути
			if (!token) {
				const returnTo = `/Answers/${id}`;
				navigate(`/auth?returnTo=${encodeURIComponent(returnTo)}`, {
					replace: true,
				});
				return;
			}

			// Проверяем, отвечал ли пользователь
			try {
				const hasAnsweredResponse = await httpClient.get<{
					hasAnswered: boolean;
				}>(`/questionnaire/access/${id}/has-answered`, {
					headers: {
						Authorization: `Bearer ${token}`,
					},
				});

				if (hasAnsweredResponse.data.hasAnswered) {
					navigate('/RepeatedResponse', { replace: true });
					return;
				}
			} catch (err: unknown) {
				const status = getErrorStatus(err);
				if (status === 404) {
					setApiError('Анкета не найдена или закрыта.');
				} else if (status === 401) {
					// Токен недействителен — перенаправляем на авторизацию
					const returnTo = `/Answers/${id}`;
					navigate(`/auth?returnTo=${encodeURIComponent(returnTo)}`, {
						replace: true,
					});
					return;
				} else {
					setApiError('Ошибка при проверке, отвечал ли пользователь.');
				}
				setIsLoading(false);
				return;
			}

			// Загружаем данные анкеты
			try {
				const response = await httpClient.get<QuestionnaireData>(
					`/questionnaire/access/${id}`,
					{
						headers: {
							Authorization: `Bearer ${token}`,
						},
					}
				);

				const {
					title,
					questions: fetchedQuestions,
					author: fetchedAuthor,
				} = response.data;

				if (!fetchedQuestions || !Array.isArray(fetchedQuestions)) {
					setApiError('Не удалось загрузить структуру вопросов.');
					return;
				}

				setAuthor(fetchedAuthor || { firstName: '', lastName: '' });
				setAnsTitle(title);

				// Обработка вопросов 
				const processedQuestions = fetchedQuestions.map((q) => {
					
					console.log('Загружен вопрос:', {
						id: q.id,
						text: q.text,
						questionTypeId: q.questionTypeId,
						optionsCount: q.options?.length || 0,
						options: q.options,
					});

					if (q.questionTypeId === 4) {
						// Новый формат: параметры приходят в отдельных полях
						if (q.leftScaleValue !== undefined && q.leftScaleValue !== null) {
							return {
								...q,
								text: q.text || '',
								leftScaleValue: q.leftScaleValue || 'Минимум',
								rightScaleValue: q.rightScaleValue || 'Максимум',
								divisions: q.divisions || 5,
								userHint: q.userHint ?? null,
							};
						}
						
						const parts = q.text.split('|');
						if (parts.length >= 4) {
							return {
								...q,
								text: parts[0] || '',
								leftScaleValue: parts[1] || 'Минимум',
								rightScaleValue: parts[2] || 'Максимум',
								divisions: parseInt(parts[3], 10) || 5,
								userHint: q.userHint ?? null,
							};
						}
						return {
							...q,
							text: q.text,
							leftScaleValue: 'Минимум',
							rightScaleValue: 'Максимум',
							divisions: 5,
							userHint: q.userHint ?? null,
						};
					}
					return {
						...q,
						options: normalizeOptions((q as any).options),
						userHint: q.userHint ?? null,
					};
				});

				setQuestions(processedQuestions);

				// Инициализация ответов
				const initialAnswers: { [key: number]: AnswerValue } = {};
				processedQuestions.forEach((q) => {
					if (q.questionTypeId === 3) {
						initialAnswers[q.id] = [];
					} else if (q.questionTypeId === 4) {
						if (q.isRequired !== false) {
							const divisions = q.divisions || 5;
							initialAnswers[q.id] = Math.ceil(divisions / 2);
						} else {
							initialAnswers[q.id] = null; // Необязательный вопрос
						}
					} else if (q.questionTypeId === 6) {
						// Для множественной шкалы инициализируем как объект
						if (q.isRequired !== false) {
							const subAnswers: Record<number, number> = {};
							(q.subQuestions || []).forEach((sq) => {
								const divisions = sq.divisions || q.divisions || 5;
								subAnswers[sq.id] = Math.ceil(divisions / 2);
							});
							initialAnswers[q.id] = subAnswers;
						} else {
							initialAnswers[q.id] = {};
						}
					} else {
						initialAnswers[q.id] = '';
					}
				});
				setAnswers(initialAnswers);
			} catch (err: unknown) {
				const status = getErrorStatus(err);
				if (status === 401) {
					// Неавторизован — снова редирект на /auth
					const returnTo = `/Answers/${id}`;
					navigate(`/auth?returnTo=${encodeURIComponent(returnTo)}`, {
						replace: true,
					});
					return;
				} else if (status === 403) {
					setApiError('Доступ к анкете запрещён.');
				} else if (status === 404) {
					setApiError('Анкета не найдена, закрыта или удалена.');
				} else {
					setApiError('Произошла ошибка при загрузке анкеты.');
				}
			} finally {
				setIsLoading(false);
			}
		};

		checkAndLoad();
	}, [id, navigate]);

	const validateAnswers = (): boolean => {
		const errors: ValidationErrors = {};
		let firstErrorId: number | null = null;

		for (const question of questions) {
			// Пропускаем необязательные вопросы
			if (question.isRequired === false) continue;

			const answer = answers[question.id];
			let isEmpty = false;
			let errorMsg = 'Пожалуйста, ответьте на этот вопрос';
			const questionType = parseInt(question.questionTypeId.toString(), 10);

			switch (questionType) {
				case 1:
					isEmpty = !answer || !String(answer).trim();
					errorMsg = 'Пожалуйста, заполните это поле';
					break;
				case 2:
					isEmpty = answer === '' || answer === null || answer === undefined;
					errorMsg = 'Пожалуйста, выберите один вариант';
					break;
				case 3:
					isEmpty = !Array.isArray(answer) || answer.length === 0;
					errorMsg = 'Пожалуйста, выберите хотя бы один вариант';
					break;
				case 4:
					isEmpty =
						answer === null ||
						answer === undefined ||
						isNaN(parseInt(answer as string, 10));
					errorMsg = 'Пожалуйста, выберите значение на шкале';
					break;
				case 5:
					isEmpty = answer === '' || answer === null || answer === undefined;
					errorMsg = 'Пожалуйста, выберите один вариант из списка';
					break;
				case 6: // Множественная шкала
					if (
						answer === null ||
						answer === undefined ||
						typeof answer !== 'object'
					) {
						isEmpty = true;
						errorMsg = 'Пожалуйста, выберите значения на шкалах';
					} else {
						const subAnswers = answer as Record<number, number>;
						const unansweredSubs = (question.subQuestions || []).filter(
							(sq) => !subAnswers[sq.id] || isNaN(subAnswers[sq.id])
						);
						isEmpty = unansweredSubs.length > 0;
						errorMsg = 'Пожалуйста, выберите значения на всех шкалах';
					}
					break;
				default:
					break;
			}

			if (isEmpty) {
				errors[question.id] = errorMsg;
				if (firstErrorId === null) firstErrorId = question.id;
			}
		}

		setValidationErrors(errors);

		if (firstErrorId !== null) {
			const element = document.getElementById(`question-${firstErrorId}`);
			if (element) {
				element.scrollIntoView({ behavior: 'smooth', block: 'center' });
			}
		}

		return Object.keys(errors).length === 0;
	};

	const showPopup = (text: string, event: React.MouseEvent | null): void => {
		const xPos = event ? event.clientX : window.innerWidth / 2;
		const yPos = event ? event.clientY : window.innerHeight / 2;
		setPopup({ visible: true, text, x: xPos, y: yPos });
		setTimeout(() => {
			setPopup((prev) => ({ ...prev, visible: false }));
		}, 1800);
	};

	const submitAnswers = async () => {
		setApiError('');
		setValidationErrors({});

		if (!validateAnswers()) {
			showPopup('Заполните все поля', null);
			return;
		}

		setIsLoading(true);

		try {
			for (const question of questions) {
				const answer = answers[question.id];
				let payload: Record<string, unknown> | null = null;
				const questionType = parseInt(question.questionTypeId.toString(), 10);

				console.log('Отправка ответа:', {
					questionId: question.id,
					questionType,
					isRequired: question.isRequired,
					answer,
				});

				switch (questionType) {
					case 1: // Открытый вопрос
						const textAnswer = String(answer).trim();
						if (!textAnswer && question.isRequired === false) {
							// Пропускаем необязательный пустой вопрос
							console.log('Пропуск необязательного открытого вопроса');
							continue;
						}
						payload = { AnswerText: textAnswer };
						break;

					case 2: // Закрытый вопрос (radio)
						if (answer === '' || answer === null || answer === undefined) {
							if (question.isRequired === false) {
								console.log('Пропуск необязательного закрытого вопроса');
								continue;
							}
						}
						const selectedSingle = question.options?.find(
							(opt) => opt.id === parseInt(answer as string, 10)
						);
						if (!selectedSingle) {
							console.error(
								'Не найден выбранный вариант для закрытого вопроса'
							);
							continue;
						}
						payload = { AnswerClose: selectedSingle.order };
						break;

					case 3: // Множественный выбор (checkbox)
						if (!Array.isArray(answer) || answer.length === 0) {
							if (question.isRequired === false) {
								console.log(
									'Пропуск необязательного вопроса с множественным выбором'
								);
								continue;
							}
						}
						if (!Array.isArray(answer)) {
							console.error(
								'Ответ для множественного выбора не является массивом'
							);
							continue;
						}
						const orders = answer
							.map(
								(id: number) =>
									question.options?.find((opt) => opt.id === id)?.order
							)
							.filter(
								(order: number | undefined): order is number =>
									order !== undefined
							);
						if (orders.length === 0) {
							if (question.isRequired === false) {
								console.log(
									'Пропуск необязательного вопроса с множественным выбором (пустые order)'
								);
								continue;
							}
						}
						payload = { AnswerMultiple: orders };
						break;

					case 4: // Шкала
						if (answer === null || answer === undefined) {
							if (question.isRequired === false) {
								console.log('Пропуск необязательного вопроса со шкалой');
								continue;
							}
							console.error('Пустое значение шкалы для обязательного вопроса');
							continue;
						}
						const scaleValue = parseInt(answer as string, 10);
						if (
							isNaN(scaleValue) ||
							scaleValue < 1 ||
							scaleValue > (question.divisions || 5)
						) {
							console.error('Некорректное значение шкалы');
							continue;
						}
						payload = { AnswerScale: scaleValue };
						break;

					case 5: // Выпадающий список
						const dropdownValue = parseInt(answer as string, 10);
						if (isNaN(dropdownValue) || answer === '') {
							if (question.isRequired === false) {
								console.log(
									'Пропуск необязательного вопроса с выпадающим списком'
								);
								continue;
							}
						}
						const selectedDropdown = question.options?.find(
							(opt) => opt.id === dropdownValue
						);
						if (!selectedDropdown) {
							console.error(
								'Выбранный вариант для выпадающего списка не найден'
							);
							continue;
						}
						payload = { AnswerClose: selectedDropdown.id };
						break;

					case 6: // Множественная шкала
						if (!answer || typeof answer !== 'object') {
							if (question.isRequired === false) {
								console.log(
									'Пропуск необязательного вопроса с множественной шкалой'
								);
								continue;
							}
							console.error('Пустое значение для множественной шкалы');
							continue;
						}
						const subAnswers = answer as Record<number, number>;
						const multipleScalePayload = (question.subQuestions || [])
							.filter(
								(sq) =>
									subAnswers[sq.id] !== undefined && !isNaN(subAnswers[sq.id])
							)
							.map((sq) => ({
								SubQuestionId: sq.id,
								Value: subAnswers[sq.id],
							}));

						if (multipleScalePayload.length === 0) {
							if (question.isRequired === false) {
								console.log(
									'Пропуск необязательного вопроса с множественной шкалой (пустые ответы)'
								);
								continue;
							}
							console.error('Нет валидных ответов для множественной шкалы');
							continue;
						}
						payload = { AnswerMultipleScale: multipleScalePayload };
						break;

					default:
						console.warn('Неизвестный тип вопроса:', questionType);
						continue;
				}

				if (payload) {
					console.log('Отправка payload:', payload);
					await httpClient.post(
						`/questionnaire/access/${id}/questions/${question.id}/answer`,
						payload
					);
				}
			}

			// Успешная отправка
			navigate('/Thanks', { state: { questionnaireId: id } });
		} catch (err: unknown) {
			console.error('Ошибка при отправке ответов:', err);
			const status = getErrorStatus(err);
			if (status === 404) {
				setApiError('Анкета не найдена или закрыта.');
			} else if (status === 401 || status === 403) {
				setApiError('Ошибка доступа. Возможно, нужно войти.');
			} else {
				setApiError('Ошибка отправки. Попробуйте позже.');
			}
		} finally {
			setIsLoading(false);
		}
	};

	const handleSubmit = () => {
		submitAnswers();
	};

	const handleInputChange = (questionId: number, value: AnswerValue) => {
		setAnswers((prev) => ({ ...prev, [questionId]: value }));
		if (validationErrors[questionId]) {
			setValidationErrors((prev) => {
				const newErrors = { ...prev };
				delete newErrors[questionId];
				return newErrors;
			});
		}
	};

	const handleCheckboxChange = (questionId: number, optionId: number) => {
		setAnswers((prev) => {
			const current = (prev[questionId] as number[]) || [];
			const updated = current.includes(optionId)
				? current.filter((id) => id !== optionId)
				: [...current, optionId];
			return { ...prev, [questionId]: updated };
		});
		if (validationErrors[questionId]) {
			setValidationErrors((prev) => {
				const newErrors = { ...prev };
				delete newErrors[questionId];
				return newErrors;
			});
		}
	};

	return [
		{
			author,
			ansTitle,
			questions,
			answers,
			isLoading,
			apiError,
			validationErrors,
			isLoginModalOpen,
			isRegisterModalOpen,
			popup,
		},
		{
			handleSubmit,
			submitAnswers,
			validateAnswers,
			handleInputChange,
			handleCheckboxChange,
			setLoginModalOpen,
			setRegisterModalOpen,
			showPopup,
		},
	];
};
