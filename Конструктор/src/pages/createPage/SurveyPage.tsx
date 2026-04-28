import React, { FC, ChangeEvent, useState, useMemo } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

import { useSurvey } from './useSurvey';
import { QuestionType } from './types';

import QuestionComponent from './Question';
import QuestionTypesPanel from './QuestionTypesPanel';
import { QuestionsList } from '../../component/AnswersComponent/QuestionRenderer';
import { Question as AnswersQuestion } from '../../pages/answers/useAnswersLogic';
import './createStyle.css';
import './testingStyles.css';
import './smallSwitches.css';
import './groupMode.css';
import './welcomePage.css';
import '../../pages/answers/Answers.css';

import ModalLink from '../../component/modal/modalLink/modalLink';
import TickIcon from '../../img/SurveyPage/TickIcon.png';

const SurveyPage: FC = () => {
	const { surveyId } = useParams<{ surveyId: string }>();
	const {
		title,
		setTitle,
		pages,
		currentPageIndex,
		isLoading,
		questionErrors,
		deleteError,
		firstErrorKey,
		errorFields,
		dropdownsOpen,
		setDropdownsOpen,
		questionDraggedId,
		questionDragOverId,
		getQuestionIdentifier,
		getAnswerIdentifier,
		handleSaveOrUpdate,
		addPage,
		duplicateQuestion,
		addQuestionToPage,
		deleteQuestionFromPage,
		updateQuestionInPage,
		setQuestionRef,
		handleQuestionDragStart,
		handleQuestionDragOver,
		handleQuestionDrop,
		handleQuestionDragEnd,
		handleQuestionDragLeave,
		moveQuestion,
		toggleRequired,
		addExplanation,
		deleteExplanation,
		updateExplanation,
		isModalOpen,
		confirmSave,
		cancelSave,
		setIsPublished,
		surveySettings,
		setSurveySettings,
	} = useSurvey(surveyId);
	const [isModalOpenLink, setIsModalOpenLink] = useState<boolean>(false);
	const [publishedLink, setPublishedLink] = useState<string | null>(null);
	const [activeTab, setActiveTab] = useState<'editor' | 'settings' | 'preview'>(
		'editor'
	);

	const navigate = useNavigate();
	const location = useLocation();
	const stateLink = (location.state as any)?.link;

	const currentPage = pages[currentPageIndex] || null;
	const notDeletedQuestions = currentPage
		? currentPage.questions.filter((q) => !q.isDeleting)
		: [];
	const [activeSettingsSection, setActiveSettingsSection] = useState('general');
	const [autoGradingEnabled, setAutoGradingEnabled] = useState(true);
	const [testingModeEnabled, setTestingModeEnabled] = useState(false);

	const [welcomePage, setWelcomePage] = useState({
		title: 'Заголовок',
		text: 'Основной текст',
		buttonText: 'Начать',
		image: null as string | null,
	});

	const [finalPage, setFinalPage] = useState({
		title: 'Заголовок',
		text: 'Основной текст',
		buttonText: 'Завершить',
		image: null as string | null,
		showResults: true,
	});

	const [mailingSettings, setMailingSettings] = useState({
		title: 'Приглашение пройти анкету',
		text: 'Уважаемый коллега! Приглашаем вас принять участие в опросе.',
		image: null as string | null,
	});

	const handleWelcomeImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			const reader = new FileReader();
			reader.onload = (event) => {
				setWelcomePage({
					...welcomePage,
					image: event.target?.result as string,
				});
			};
			reader.readAsDataURL(file);
		}
	};

	const handleFinalImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			const reader = new FileReader();
			reader.onload = (event) => {
				setFinalPage({ ...finalPage, image: event.target?.result as string });
			};
			reader.readAsDataURL(file);
		}
	};

	const handleMailingImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			const reader = new FileReader();
			reader.onload = (event) => {
				setMailingSettings({
					...mailingSettings,
					image: event.target?.result as string,
				});
			};
			reader.readAsDataURL(file);
		}
	};

	function onCloseModalLink() {
		navigate('/account');
		setIsModalOpenLink(false);
	}

	const mapQuestionTypeToId = (type: QuestionType): number => {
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
			case 'Множественная шкала':
				return 6;
			default:
				return 1;
		}
	};

	const previewQuestions: AnswersQuestion[] = useMemo(() => {
		if (!currentPage) return [];
		const result = currentPage.questions
			.filter((q) => !q.isDeleting)
			.map((q, idx) => ({
				id: q.id ?? idx + 1,
				text: q.text || '(без текста)',
				questionTypeId: mapQuestionTypeToId(q.type),
				options: [
					'Закрытый',
					'Множественный выбор',
					'Выпадающий список',
				].includes(q.type)
					? (q.answers?.length ? q.answers : (q as any).options || [])
							.filter((a: any) => !a.isDeleting)
							.map((a: any, aIdx: number) => ({
								id: a.id
									? parseInt(a.id, 10) || a.Id || aIdx + 1
									: a.Id || aIdx + 1,
								optionText:
									a.text ??
									a.optionText ??
									a.OptionText ??
									`Вариант ${aIdx + 1}`,
								order: a.order ?? a.Order ?? aIdx + 1,
							}))
					: [],
				divisions: q.divisions || 5,
				leftScaleValue: q.leftScaleValue || 'Минимум',
				rightScaleValue: q.rightScaleValue || 'Максимум',
				isRequired: q.isRequired,
				userHint:
					q.explanations
						?.map((e) => e.text)
						.filter(Boolean)
						.join('||') || null,
				subQuestions: q.subQuestions
					?.filter((sq) => !sq.isDeleting)
					.map((sq, sqIdx) => ({
						id: sq.id ?? sqIdx + 1,
						content: sq.text || `Шкала ${sqIdx + 1}`,
						text: sq.text || `Шкала ${sqIdx + 1}`,
						leftScaleValue: sq.leftScaleValue || 'Минимум',
						rightScaleValue: sq.rightScaleValue || 'Максимум',
						divisions: sq.divisions || q.divisions || 5,
						order: sqIdx + 1,
					})),
			}));

		return result;
	}, [currentPage]);

	return (
		<div className='survey-page-vh'>
			<div className='survey-page'>
				<form className='survey-form'>
					<div className='survey-tabs'>
						<div
							className={`tab-item ${activeTab === 'editor' ? 'active' : ''}`}
							onClick={() => setActiveTab('editor')}>
							Анкета
						</div>
						<div
							className={`tab-item ${activeTab === 'settings' ? 'active' : ''}`}
							onClick={() => setActiveTab('settings')}>
							Настройка анкеты
						</div>
						<div
							className={`tab-item ${activeTab === 'preview' ? 'active' : ''}`}
							onClick={() => setActiveTab('preview')}>
							Предпросмотр
						</div>
					</div>

					{activeTab === 'editor' && (
						<>
							<div
								className={`survey-title ${
									firstErrorKey === 'title' ? 'has-error' : ''
								}`}>
								<input
									type='text'
									value={title}
									onChange={(e) => setTitle(e.target.value)}
									placeholder='Введите название анкеты'
								/>
							</div>

							<div className='survey-content-wrapper'>
								{currentPage &&
									currentPage.questions.map((question) => (
										<QuestionComponent
											key={question.uniqueId}
											question={question}
											questionErrors={questionErrors}
											deleteError={deleteError}
											firstErrorKey={firstErrorKey}
											errorFields={errorFields}
											pageId={currentPage.uniqueId}
											dropdownsOpen={dropdownsOpen}
											onDropdownToggle={(id) => {
												const currentState = dropdownsOpen[id] || false;
												setDropdownsOpen(id, !currentState);
											}}
											onOptionSelect={(identifier, option) => {
												updateQuestionInPage(currentPage.uniqueId, identifier, {
													type: option,
												});
											}}
											onTextChange={(identifier, newText) => {
												updateQuestionInPage(currentPage.uniqueId, identifier, {
													text: newText,
												});
											}}
											onAnswerChange={(
												questionIdentifier,
												answerIdentifier,
												newText
											) => {
												const question = currentPage.questions.find(
													(q) => getQuestionIdentifier(q) === questionIdentifier
												);
												if (question) {
													const updatedAnswers = question.answers.map((a) =>
														getAnswerIdentifier(a) === answerIdentifier
															? { ...a, text: newText }
															: a
													);
													updateQuestionInPage(
														currentPage.uniqueId,
														questionIdentifier,
														{ answers: updatedAnswers }
													);
												}
											}}
											onDeleteAnswer={(
												questionIdentifier,
												answerIdentifier
											) => {
												const question = currentPage.questions.find(
													(q) => getQuestionIdentifier(q) === questionIdentifier
												);
												if (question) {
													const updatedAnswers = question.answers.map((a) =>
														getAnswerIdentifier(a) === answerIdentifier
															? { ...a, isDeleting: true }
															: a
													);
													const filteredAnswers = updatedAnswers.filter(
														(a) => !(a.isDeleting && !a.id)
													);
													updateQuestionInPage(
														currentPage.uniqueId,
														questionIdentifier,
														{ answers: filteredAnswers }
													);
												}
											}}
											onAddAnswer={(questionIdentifier) => {
												const question = currentPage.questions.find(
													(q) => getQuestionIdentifier(q) === questionIdentifier
												);
												if (question) {
													const newAnswer = {
														id: null,
														uniqueId: `a_${Date.now()}_${Math.random()
															.toString(36)
															.substring(2, 5)}`,
														text: '',
														isNew: true,
														isDeleting: false,
													};
													updateQuestionInPage(
														currentPage.uniqueId,
														questionIdentifier,
														{
															answers: [...question.answers, newAnswer],
														}
													);
												}
											}}
											onReorderAnswers={(
												questionIdentifier,
												fromIndex,
												toIndex
											) => {
												const question = currentPage.questions.find(
													(q) => getQuestionIdentifier(q) === questionIdentifier
												);
												if (question) {
													const updatedAnswers = [...question.answers];
													const [removed] = updatedAnswers.splice(fromIndex, 1);
													updatedAnswers.splice(toIndex, 0, removed);
													updateQuestionInPage(
														currentPage.uniqueId,
														questionIdentifier,
														{ answers: updatedAnswers }
													);
												}
											}}
											onScaleChange={(identifier, field, value) => {
												updateQuestionInPage(currentPage.uniqueId, identifier, {
													[field]: value,
												});
											}}
											onDuplicate={(uniqueId) => {
												duplicateQuestion(currentPage.uniqueId, uniqueId);
											}}
											onMove={(uniqueId, direction) => {
												moveQuestion(currentPage.uniqueId, uniqueId, direction);
											}}
											onDelete={(identifier) => {
												deleteQuestionFromPage(
													currentPage.uniqueId,
													identifier
												);
											}}
											onToggleRequired={(questionId, isRequired) => {
												toggleRequired(
													currentPage.uniqueId,
													questionId,
													isRequired
												);
											}}
											onAddExplanation={(questionId) => {
												addExplanation(currentPage.uniqueId, questionId);
											}}
											onDeleteExplanation={(questionId, explanationId) => {
												deleteExplanation(
													currentPage.uniqueId,
													questionId,
													explanationId
												);
											}}
											onExplanationChange={(
												questionId,
												explanationId,
												newText
											) => {
												updateExplanation(
													currentPage.uniqueId,
													questionId,
													explanationId,
													newText
												);
											}}
											onAddSubQuestion={(questionId) => {
												const question = currentPage.questions.find(
													(q) => getQuestionIdentifier(q) === questionId
												);
												if (question) {
													const newSubQuestion = {
														uniqueId: `sq_${Date.now()}_${Math.random()
															.toString(36)
															.substring(2, 5)}`,
														text: '',
														leftScaleValue: '',
														rightScaleValue: '',
														divisions: 5,
														isNew: true,
														isDeleting: false,
													};
													updateQuestionInPage(
														currentPage.uniqueId,
														questionId,
														{
															subQuestions: [
																...(question.subQuestions || []),
																newSubQuestion,
															],
														}
													);
												}
											}}
											onDeleteSubQuestion={(questionId, subQuestionId) => {
												const question = currentPage.questions.find(
													(q) => getQuestionIdentifier(q) === questionId
												);
												if (question && question.subQuestions) {
													const updatedSubQuestions =
														question.subQuestions.filter(
															(sq) => sq.uniqueId !== subQuestionId
														);
													updateQuestionInPage(
														currentPage.uniqueId,
														questionId,
														{ subQuestions: updatedSubQuestions }
													);
												}
											}}
											onSubQuestionChange={(
												questionId,
												subQuestionId,
												field,
												value
											) => {
												const question = currentPage.questions.find(
													(q) => getQuestionIdentifier(q) === questionId
												);
												if (question && question.subQuestions) {
													const updatedSubQuestions = question.subQuestions.map(
														(sq) =>
															sq.uniqueId === subQuestionId
																? { ...sq, [field]: value }
																: sq
													);
													updateQuestionInPage(
														currentPage.uniqueId,
														questionId,
														{ subQuestions: updatedSubQuestions }
													);
												}
											}}
											onQuestionDragStart={handleQuestionDragStart}
											onQuestionDragOver={(e, questionId) =>
												handleQuestionDragOver(e, questionId)
											}
											onQuestionDrop={(e, questionId) =>
												handleQuestionDrop(e, questionId)
											}
											onQuestionDragEnd={handleQuestionDragEnd}
											onQuestionDragLeave={(e, questionId) =>
												handleQuestionDragLeave(e, questionId)
											}
											isQuestionDragged={
												question.uniqueId === questionDraggedId
											}
											isQuestionDragOver={
												question.uniqueId === questionDragOverId
											}
											setQuestionRef={setQuestionRef}
											isLastQuestion={
												question.displayId === notDeletedQuestions.length
											}
											canAddMoreQuestions={notDeletedQuestions.length < 10}
										/>
									))}

								{currentPage && notDeletedQuestions.length < 10 && (
									<QuestionTypesPanel
										onAddQuestion={(type) => {
											const mappedType: QuestionType = type as QuestionType;
											addQuestionToPage(currentPage.uniqueId, mappedType);
										}}
										onAddPage={() => {
											addPage(currentPage.uniqueId);
										}}
									/>
								)}
							</div>
						</>
					)}

					{activeTab === 'settings' && (
						<div className='settings-container'>
							<div className='settings-sidebar'>
								<div
									className={`sidebar-item ${
										activeSettingsSection === 'general' ? 'active' : ''
									}`}
									onClick={() => setActiveSettingsSection('general')}>
									Общие настройки
								</div>
								<div
									className={`sidebar-item ${
										activeSettingsSection === 'testing' ? 'active' : ''
									}`}
									onClick={() => setActiveSettingsSection('testing')}>
									Тестирование
								</div>
								<div
									className={`sidebar-item ${
										activeSettingsSection === 'group' ? 'active' : ''
									}`}
									onClick={() => setActiveSettingsSection('group')}>
									Групповой режим
								</div>
								<div
									className={`sidebar-item ${
										activeSettingsSection === 'welcome' ? 'active' : ''
									}`}
									onClick={() => setActiveSettingsSection('welcome')}>
									Страница приветствия
								</div>
								<div
									className={`sidebar-item ${
										activeSettingsSection === 'final' ? 'active' : ''
									}`}
									onClick={() => setActiveSettingsSection('final')}>
									Страница завершения
								</div>
								<div
									className={`sidebar-item ${
										activeSettingsSection === 'mailing' ? 'active' : ''
									}`}
									onClick={() => setActiveSettingsSection('mailing')}>
									Рассылка
								</div>
							</div>

							<div className='settings-content'>
								{activeSettingsSection === 'general' && (
									<div className='settings-section-view'>
										<div className='setting-row'>
											<label>Дата и время открытия анкеты (Иркутск)</label>
											<input
												type='datetime-local'
												className='setting-input-date'
												value={surveySettings.publishedAt}
												onChange={(e) =>
													setSurveySettings({
														...surveySettings,
														publishedAt: e.target.value,
													})
												}
											/>
										</div>

										<div className='setting-row'>
											<label>Дата и время закрытия анкеты (Иркутск)</label>
											<input
												type='datetime-local'
												className='setting-input-date'
												value={surveySettings.closedAt}
												onChange={(e) =>
													setSurveySettings({
														...surveySettings,
														closedAt: e.target.value,
													})
												}
											/>
										</div>

										<div className='setting-row inline-row'>
											<div className='setting-label-with-sub'>
												<span>Ограничение по времени</span>
												<small>Время на прохождение (в минутах)</small>
											</div>
											<div className='setting-controls'>
												<input
													type='number'
													className='setting-input-small'
													min='1'
													placeholder='Не ограничено'
													value={surveySettings.timerMinutes || ''}
													onChange={(e) =>
														setSurveySettings({
															...surveySettings,
															timerMinutes: e.target.value
																? parseInt(e.target.value)
																: null,
														})
													}
												/>
											</div>
										</div>

										<div className='setting-row'>
											<label>Анонимный опрос</label>
											<label className='switch'>
												<input
													type='checkbox'
													checked={surveySettings.isAnonymous}
													onChange={(e) =>
														setSurveySettings({
															...surveySettings,
															isAnonymous: e.target.checked,
														})
													}
												/>
												<span className='slider'></span>
											</label>
										</div>
									</div>
								)}

								{activeSettingsSection === 'testing' && (
									<div className='settings-section-view'>
										<div className='setting-row'>
											<label>Включить режим тестирования</label>
											<label className='switch'>
												<input
													type='checkbox'
													checked={testingModeEnabled}
													onChange={(e) =>
														setTestingModeEnabled(e.target.checked)
													}
												/>
												<span className='slider'></span>
											</label>
										</div>

										{testingModeEnabled && (
											<>
												<div className='setting-row'>
													<label>Количество попыток</label>
													<input
														type='number'
														className='setting-input-small'
														min='1'
														defaultValue='1'
													/>
												</div>

												<div className='setting-row'>
													<label>Случайный порядок вопросов</label>
													<label className='switch'>
														<input type='checkbox' />
														<span className='slider'></span>
													</label>
												</div>

												<div className='setting-row'>
													<label>Случайный порядок ответов</label>
													<label className='switch'>
														<input type='checkbox' />
														<span className='slider'></span>
													</label>
												</div>

												<div className='setting-row'>
													<label>Ограничить пул вопросов</label>
													<label className='switch'>
														<input type='checkbox' />
														<span className='slider'></span>
													</label>
												</div>

												<div className='setting-row'>
													<label>Автоматический подсчет баллов</label>
													<label className='switch'>
														<input
															type='checkbox'
															checked={autoGradingEnabled}
															onChange={(e) =>
																setAutoGradingEnabled(e.target.checked)
															}
														/>
														<span className='slider'></span>
													</label>
												</div>

												{autoGradingEnabled && (
													<div className='grade-settings-panel'>
														<div className='grade-option'>
															<label className='grade-label'>
																<input type='radio' name='gradeMode' />
																Зачет/Незачeт
															</label>
															<input
																type='number'
																className='grade-input'
																min='1'
																defaultValue='1'
																placeholder='Проходной балл'
															/>
														</div>

														<div className='grade-option active'>
															<label className='grade-label'>
																<input
																	type='radio'
																	name='gradeMode'
																	defaultChecked
																/>
																Экзамен
															</label>

															<div className='grade-input-row'>
																<label>Баллов на 3</label>
																<input
																	type='number'
																	className='grade-input'
																	min='1'
																	defaultValue='1'
																/>
															</div>

															<div className='grade-input-row'>
																<label>Баллов на 4</label>
																<input
																	type='number'
																	className='grade-input'
																	min='1'
																	defaultValue='1'
																/>
															</div>

															<div className='grade-input-row'>
																<label>Баллов на 5</label>
																<input
																	type='number'
																	className='grade-input'
																	min='1'
																	defaultValue='1'
																/>
															</div>
														</div>
													</div>
												)}
											</>
										)}
									</div>
								)}

								{activeSettingsSection === 'group' && (
									<div className='group-mode-container'>
										<div className='group-left-panel'>
											<input
												type='text'
												className='group-search-input'
												placeholder='Поиск'
											/>

											<div className='group-table-section'>
												<div className='group-table-title'>Сотрудники</div>
												<div className='group-table'>
													<div className='group-table-header'>
														<div className='group-table-cell'>ФИО</div>
														<div className='group-table-cell'>Структура</div>
													</div>
												</div>
											</div>

											<div className='group-table-section'>
												<div className='group-table-title'>
													Сотрудники с доступом к анкете
												</div>
												<div className='group-table'>
													<div className='group-table-header'>
														<div className='group-table-cell'>ФИО</div>
														<div className='group-table-cell'>Структура</div>
													</div>
												</div>
											</div>
										</div>

										<div className='group-right-panel'>
											<div className='group-panel-title'>
												Структура для фильтрации
											</div>
											<input
												type='text'
												className='group-search-input'
												placeholder='Поиск по ФИО или отделу'
											/>

											<div className='group-tree'>
												<div className='tree-item'>
													<span className='tree-toggle'>▼</span>
													<label className='tree-label'>
														<input type='checkbox' />
														Холдинг
													</label>

													<div className='tree-item nested'>
														<span className='tree-toggle'>▼</span>
														<label className='tree-label'>
															<input type='checkbox' />
															Филиал
														</label>

														<div className='tree-item nested'>
															<span className='tree-toggle'>▼</span>
															<label className='tree-label'>
																<input type='checkbox' checked />
																Отдел
															</label>

															<div className='tree-item nested'>
																<label className='tree-label'>
																	<input type='checkbox' />
																	Фамилия И.О
																</label>
															</div>
														</div>
													</div>

													<div className='tree-item nested'>
														<span className='tree-toggle'>▼</span>
														<label className='tree-label'>
															<input type='checkbox' />
															Филиал
														</label>
													</div>

													<div className='tree-item nested'>
														<span className='tree-toggle'>▼</span>
														<label className='tree-label'>
															<input type='checkbox' />
															Филиал
														</label>
													</div>
												</div>
											</div>
										</div>
									</div>
								)}

								{activeSettingsSection === 'welcome' && (
									<div className='welcome-page-container'>
										<div className='welcome-left-panel'>
											<div className='welcome-left-column'>
												<div className='welcome-field'>
													<label className='welcome-label'>Заголовок</label>
													<input
														type='text'
														className='welcome-input'
														value={welcomePage.title}
														onChange={(e) =>
															setWelcomePage({
																...welcomePage,
																title: e.target.value,
															})
														}
													/>
												</div>

												<div className='welcome-field'>
													<label className='welcome-label'>
														Основной текст
													</label>
													<textarea
														className='welcome-textarea'
														value={welcomePage.text}
														onChange={(e) =>
															setWelcomePage({
																...welcomePage,
																text: e.target.value,
															})
														}
													/>
												</div>
											</div>

											<div className='welcome-right-column'>
												<div className='welcome-field'>
													<label className='welcome-label'>Текст кнопки</label>
													<input
														type='text'
														className='welcome-input'
														value={welcomePage.buttonText}
														onChange={(e) =>
															setWelcomePage({
																...welcomePage,
																buttonText: e.target.value,
															})
														}
													/>
												</div>

												<div className='welcome-field'>
													<label className='welcome-label'>
														Загрузить изображение
													</label>
													<input
														type='file'
														className='welcome-file-input'
														accept='image/*'
														onChange={handleWelcomeImageUpload}
													/>
												</div>
											</div>
										</div>

										<div className='welcome-right-panel'>
											<div className='welcome-preview-title'>
												Предпросмотр на ПК
											</div>
											<div className='welcome-preview'>
												<div className='welcome-preview-content'>
													<div className='preview-layout'>
														<div className='preview-text-side'>
															<h3 className='preview-title'>
																{welcomePage.title}
															</h3>
															<p className='preview-text'>{welcomePage.text}</p>
															<button className='preview-button'>
																{welcomePage.buttonText}
															</button>
														</div>
														<div className='preview-image-side'>
															{welcomePage.image ? (
																<img
																	src={welcomePage.image}
																	className='preview-image'
																	alt='Загруженное изображение'
																/>
															) : (
																<span className='preview-image-placeholder'>
																	Изображение
																</span>
															)}
														</div>
													</div>
												</div>
											</div>
										</div>
									</div>
								)}

								{activeSettingsSection === 'final' && (
									<div className='welcome-page-container'>
										<div className='welcome-left-panel'>
											<div className='welcome-left-column'>
												<div className='welcome-field'>
													<label className='welcome-label'>Заголовок</label>
													<input
														type='text'
														className='welcome-input'
														value={finalPage.title}
														onChange={(e) =>
															setFinalPage({
																...finalPage,
																title: e.target.value,
															})
														}
													/>
												</div>

												<div className='welcome-field'>
													<label className='welcome-label'>
														Основной текст
													</label>
													<textarea
														className='welcome-textarea'
														value={finalPage.text}
														onChange={(e) =>
															setFinalPage({
																...finalPage,
																text: e.target.value,
															})
														}
													/>
												</div>
											</div>

											<div className='welcome-right-column'>
												<div className='welcome-field'>
													<label className='welcome-label'>Текст кнопки</label>
													<input
														type='text'
														className='welcome-input'
														value={finalPage.buttonText}
														onChange={(e) =>
															setFinalPage({
																...finalPage,
																buttonText: e.target.value,
															})
														}
													/>
												</div>

												<div className='welcome-field'>
													<label className='welcome-label'>
														Загрузить изображение
													</label>
													<input
														type='file'
														className='welcome-file-input'
														accept='image/*'
														onChange={handleFinalImageUpload}
													/>
												</div>

												<div className='setting-row'>
													<label className='welcome-label'>
														Вывести результат тестирования
													</label>
													<label className='switch'>
														<input
															type='checkbox'
															checked={finalPage.showResults}
															onChange={(e) =>
																setFinalPage({
																	...finalPage,
																	showResults: e.target.checked,
																})
															}
														/>
														<span className='slider'></span>
													</label>
												</div>
											</div>
										</div>

										<div className='welcome-right-panel'>
											<div className='welcome-preview-title'>
												Предпросмотр на ПК
											</div>
											<div className='welcome-preview'>
												<div className='welcome-preview-content'>
													<div className='preview-layout'>
														<div className='preview-text-side'>
															<h3 className='preview-title'>
																{finalPage.title}
															</h3>
															<p className='preview-text'>{finalPage.text}</p>
															{finalPage.showResults && (
																<div className='preview-results'>
																	<p className='preview-result-text'>
																		Ваш результат: <strong>85%</strong>
																	</p>
																	<p className='preview-result-text'>
																		Оценка: <strong>4</strong>
																	</p>
																</div>
															)}
															<button className='preview-button'>
																{finalPage.buttonText}
															</button>
														</div>
														<div className='preview-image-side'>
															{finalPage.image ? (
																<img
																	src={finalPage.image}
																	className='preview-image'
																	alt='Загруженное изображение'
																/>
															) : (
																<span className='preview-image-placeholder'>
																	Изображение
																</span>
															)}
														</div>
													</div>
												</div>
											</div>
										</div>
									</div>
								)}

								{activeSettingsSection === 'mailing' && (
									<div className='mailing-container'>
										<div className='mailing-column'>
											<div className='mailing-column-header'>
												Структура для фильтрации
											</div>
											<input
												type='text'
												className='mailing-search-input'
												placeholder='Поиск по ФИО или отделу'
											/>
											<div className='mailing-tree-view'>
												<div className='mailing-tree-item'>
													<div className='mailing-tree-content'>
														<span className='mailing-tree-toggle'>▼</span>
														<input type='checkbox' />
														<span className='mailing-tree-text'>
															<b>Холдинг</b>
														</span>
													</div>
												</div>
												<div className='mailing-tree-item mailing-indent-1'>
													<div className='mailing-tree-content'>
														<span className='mailing-tree-toggle'>▼</span>
														<input type='checkbox' />
														<span className='mailing-tree-text'>Филиал</span>
													</div>
												</div>
												<div className='mailing-tree-item mailing-indent-2'>
													<div className='mailing-tree-content'>
														<span className='mailing-tree-toggle'>▼</span>
														<input type='checkbox' />
														<span className='mailing-tree-text'>
															<b>Отдел</b>
														</span>
													</div>
												</div>
												<div className='mailing-tree-item mailing-indent-3'>
													<div className='mailing-tree-content'>
														<span className='mailing-tree-toggle mailing-tree-toggle-hidden'>
															▼
														</span>
														<input type='checkbox' />
														<span className='mailing-tree-text'>
															Фамилия И.О.
														</span>
													</div>
												</div>
												<div className='mailing-tree-item mailing-indent-1'>
													<div className='mailing-tree-content'>
														<span className='mailing-tree-toggle'>▼</span>
														<input type='checkbox' />
														<span className='mailing-tree-text'>Филиал</span>
													</div>
												</div>
												<div className='mailing-tree-item mailing-indent-1'>
													<div className='mailing-tree-content'>
														<span className='mailing-tree-toggle'>▼</span>
														<input type='checkbox' />
														<span className='mailing-tree-text'>Филиал</span>
													</div>
												</div>
											</div>
										</div>

										<div className='mailing-column'>
											<div className='mailing-column-header'>
												Выбрано получателей : 2
											</div>
											<div className='mailing-selected-list'>
												<div className='mailing-card'>
													<p className='mailing-card-title'>Филиал</p>
													<p className='mailing-card-subtext'>Человек: 15</p>
													<span className='mailing-card-close'>&times;</span>
												</div>
												<div className='mailing-card'>
													<p className='mailing-card-title'>Отдел</p>
													<p className='mailing-card-subtext'>
														Филиал &nbsp;&nbsp; Человек: 8
													</p>
													<span className='mailing-card-close'>&times;</span>
												</div>
											</div>
											<div className='mailing-clear-all'>Очистить все</div>
										</div>

										<div className='mailing-column'>
											<div className='mailing-column-header'>
												Настройка письма
											</div>
											<div className='mailing-form-group'>
												<label className='mailing-label'>Заголовок</label>
												<input
													type='text'
													className='mailing-form-input'
													value={mailingSettings.title}
													onChange={(e) =>
														setMailingSettings({
															...mailingSettings,
															title: e.target.value,
														})
													}
												/>
											</div>
											<div className='mailing-form-group'>
												<label className='mailing-label'>Основной текст</label>
												<textarea
													className='mailing-form-textarea'
													value={mailingSettings.text}
													onChange={(e) =>
														setMailingSettings({
															...mailingSettings,
															text: e.target.value,
														})
													}
												/>
											</div>
											<div className='mailing-form-group'>
												<label className='mailing-label'>
													Загрузить изображение
												</label>
												<div className='mailing-upload-zone'>
													<input
														type='file'
														className='mailing-file-input'
														accept='image/*'
														onChange={handleMailingImageUpload}
													/>
													<span>Выбрать файл или перетащить</span>
												</div>
											</div>
											<button className='mailing-preview-btn'>
												Предпросмотр
											</button>
										</div>
									</div>
								)}
							</div>
						</div>
					)}

					{activeTab === 'preview' && (
						<div className='preview-anketa-container'>
							<div className='preview-anketa-inner'>
								{title && (
									<div className='answers-title'>
										<span className='ans-title'>{title}</span>
									</div>
								)}
								{previewQuestions.length > 0 ? (
									<QuestionsList
										questions={previewQuestions}
										answers={{}}
										validationErrors={{}}
										handleInputChange={() => {}}
										handleCheckboxChange={() => {}}
										readOnly={true}
									/>
								) : (
									<div className='no-questions-message'>
										В этой анкете пока нет вопросов
									</div>
								)}
							</div>
						</div>
					)}

					<div className='ButtonSaveContainer'>
						<button
							onClick={handleSaveOrUpdate}
							className='ButtonSave'
							type='button'
							disabled={isLoading}>
							<img src={TickIcon} alt='Сохранить' className='TickIcon' />
							{isLoading ? 'Отправка...' : 'СОХРАНИТЬ'}
						</button>
					</div>
				</form>

				{isModalOpen && (
					<div className='modal'>
						<div className='modal-content'>
							<div className='modal-text'>
								<div className='survey-created-title'>
									Анкета создана!
									<br />{' '}
								</div>
								Чтобы анкета стала доступной для <br />
								прохождения, её необходимо опубликовать
							</div>
							<div className='button-modal'>
								<button
									className='notPublishButton'
									onClick={async () => {
										const result = await confirmSave(false);
										if (result) {
											setPublishedLink(result.link);
											setIsPublished(false);
										}
										cancelSave();
									}}>
									Не публиковать
								</button>
								<button
									className='PublishButton'
									onClick={async () => {
										const result = await confirmSave(true);
										if (result) {
											setPublishedLink(result.link);
											setIsModalOpenLink(true);
										}
									}}>
									Опубликовать
								</button>
							</div>
						</div>
					</div>
				)}

				{isModalOpenLink && (
					<ModalLink
						isOpen={isModalOpenLink}
						onClose={() => onCloseModalLink()}
						link={publishedLink || stateLink || 'https://ссылкиНет.ru'}
					/>
				)}
			</div>
		</div>
	);
};

export default SurveyPage;
