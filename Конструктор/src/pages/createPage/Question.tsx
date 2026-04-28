import React, { FC, DragEvent } from 'react';

export type QuestionType =
	| 'Открытый'
	| 'Закрытый'
	| 'Множественный выбор'
	| 'Шкала'
	| 'Выпадающий список'
	| 'Множественная шкала';

export interface Answer {
	id: string | null;
	uniqueId: string;
	text: string;
	isNew: boolean;
	isDeleting: boolean;
}

export interface Explanation {
	uniqueId: string;
	text: string;
}

export interface SubQuestion {
	id?: number | null;
	uniqueId: string;
	text: string;
	leftScaleValue: string;
	rightScaleValue: string;
	divisions: number;
	isNew: boolean;
	isDeleting: boolean;
}

export interface Question {
	id: number | null;
	uniqueId: string;
	displayId: number;
	type: QuestionType;
	text: string;
	answers: Answer[];
	explanations: Explanation[];
	subQuestions?: SubQuestion[];
	leftScaleValue: string;
	rightScaleValue: string;
	divisions: number;
	isRequired: boolean;
	isNew: boolean;
	isDeleting: boolean;
	animationState: string | null;
}

export interface QuestionErrors {
	[key: string]: string;
}

interface QuestionComponentProps {
	question: Question;
	questionErrors: QuestionErrors;
	deleteError: string | null;
	firstErrorKey: string | null;
	errorFields: { [questionId: string]: string[] };
	pageId: string;
	dropdownsOpen: { [key: string]: boolean };
	onDropdownToggle: (uniqueId: string) => void;
	onOptionSelect: (uniqueId: string, option: QuestionType) => void;
	onTextChange: (uniqueId: string, newText: string) => void;
	onAnswerChange: (
		questionUniqueId: string,
		answerId: string,
		newText: string
	) => void;
	onAddAnswer: (questionUniqueId: string) => void;
	onDeleteAnswer: (questionUniqueId: string, answerId: string) => void;
	onReorderAnswers: (
		questionUniqueId: string,
		fromIndex: number,
		toIndex: number
	) => void;
	onScaleChange: (
		uniqueId: string,
		field: 'leftScaleValue' | 'rightScaleValue' | 'divisions',
		value: string | number
	) => void;
	onDuplicate: (uniqueId: string) => void;
	onMove: (uniqueId: string, direction: 'up' | 'down') => void;
	onDelete: (uniqueId: string) => void;
	onToggleRequired: (uniqueId: string, isRequired: boolean) => void;
	onAddExplanation: (uniqueId: string) => void;
	onDeleteExplanation: (
		questionUniqueId: string,
		explanationId: string
	) => void;
	onExplanationChange: (
		questionUniqueId: string,
		explanationId: string,
		newText: string
	) => void;
	onQuestionDragStart: (
		e: DragEvent<HTMLElement>,
		questionId: string,
		pageId: string
	) => void;
	onQuestionDragOver: (
		e: DragEvent<HTMLDivElement>,
		questionId: string
	) => void;
	onQuestionDrop: (e: DragEvent<HTMLDivElement>, questionId: string) => void;
	onQuestionDragEnd: () => void;
	onQuestionDragLeave: (
		e: DragEvent<HTMLDivElement>,
		questionId: string
	) => void;
	isQuestionDragged: boolean;
	isQuestionDragOver: boolean;
	setQuestionRef: (id: string, element: HTMLDivElement | null) => void;
	isLastQuestion: boolean;
	canAddMoreQuestions: boolean;
	onAddSubQuestion?: (questionUniqueId: string) => void;
	onDeleteSubQuestion?: (
		questionUniqueId: string,
		subQuestionId: string
	) => void;
	onSubQuestionChange?: (
		questionUniqueId: string,
		subQuestionId: string,
		field: keyof SubQuestion,
		value: any
	) => void;
}

const getTypeLabel = (type: QuestionType): string => {
	switch (type) {
		case 'Открытый':
			return 'Открытый';
		case 'Закрытый':
			return 'Закрытый';
		case 'Множественный выбор':
			return 'Множественный';
		case 'Шкала':
			return 'Шкала';
		case 'Выпадающий список':
			return 'Выпадающий';
		case 'Множественная шкала':
			return 'Множественная шкала';
		default:
			return type;
	}
};

const QuestionComponent: FC<QuestionComponentProps> = ({
	question,
	questionErrors,
	deleteError,
	firstErrorKey,
	errorFields,
	pageId,
	dropdownsOpen,
	onDropdownToggle,
	onOptionSelect,
	onTextChange,
	onAnswerChange,
	onAddAnswer,
	onDeleteAnswer,
	onScaleChange,
	onDuplicate,
	onMove,
	onDelete,
	onToggleRequired,
	onAddExplanation,
	onDeleteExplanation,
	onExplanationChange,
	onQuestionDragStart,
	onQuestionDragOver,
	onQuestionDrop,
	onQuestionDragEnd,
	onQuestionDragLeave,
	isQuestionDragged,
	isQuestionDragOver,
	setQuestionRef,
	isLastQuestion,
	canAddMoreQuestions,
	onReorderAnswers,
	onAddSubQuestion,
	onDeleteSubQuestion,
	onSubQuestionChange,
}) => {
	const questionErrorFields = errorFields[question.uniqueId] || [];
	const hasTextError = questionErrorFields.includes('text');
	const errorMessage = questionErrors[question.uniqueId];

	const [draggedAnswerIndex, setDraggedAnswerIndex] = React.useState<
		number | null
	>(null);
	const [dragOverAnswerIndex, setDragOverAnswerIndex] = React.useState<
		number | null
	>(null);

	const handleAnswerDragStart = (
		e: DragEvent<HTMLDivElement>,
		index: number
	) => {
		setDraggedAnswerIndex(index);
		e.dataTransfer.effectAllowed = 'move';
	};

	const handleAnswerDragOver = (
		e: DragEvent<HTMLDivElement>,
		index: number
	) => {
		e.preventDefault();
		e.dataTransfer.dropEffect = 'move';
		setDragOverAnswerIndex(index);
	};

	const handleAnswerDrop = (e: DragEvent<HTMLDivElement>, toIndex: number) => {
		e.preventDefault();
		if (draggedAnswerIndex !== null && draggedAnswerIndex !== toIndex) {
			onReorderAnswers(question.uniqueId, draggedAnswerIndex, toIndex);
		}
		setDraggedAnswerIndex(null);
		setDragOverAnswerIndex(null);
	};

	const handleAnswerDragEnd = () => {
		setDraggedAnswerIndex(null);
		setDragOverAnswerIndex(null);
	};

	const handleQuestionDragStart = (e: DragEvent<HTMLElement>) => {
		const target = e.target as HTMLElement;
		if (!target.classList.contains('question-drag-btn')) {
			e.preventDefault();
			return;
		}
		onQuestionDragStart(e, question.uniqueId, pageId);
	};

	const getQuestionContainerClassName = (q: Question): string => {
		const classes = ['question-card'];
		if (q.isDeleting) classes.push('question-exit-active');
		if (q.animationState) classes.push(q.animationState);
		if (isQuestionDragged) classes.push('dragging');
		if (isQuestionDragOver) classes.push('drag-over');
		return classes.join(' ');
	};

	return (
		<div
			ref={(el) => setQuestionRef(question.uniqueId, el)}
			className={getQuestionContainerClassName(question)}
			key={question.uniqueId}
			id={`question-cont-${question.uniqueId}`}
			onDragOver={(e) => onQuestionDragOver(e, question.uniqueId)}
			onDrop={(e) => onQuestionDrop(e, question.uniqueId)}
			onDragLeave={(e) => onQuestionDragLeave(e, question.uniqueId)}>
			<div className='card-header'>
				<div className='header-left'>
					<span className='question-type-badge'>
						{getTypeLabel(question.type)}
					</span>
					<div
						className='question-drag-btn'
						draggable={!question.isDeleting}
						onDragStart={handleQuestionDragStart}
						onDragEnd={onQuestionDragEnd}
						title='Перетащить вопрос'>
						<svg
							width='16'
							height='16'
							viewBox='0 0 24 24'
							fill='none'
							stroke='currentColor'
							strokeWidth='2.5'>
							<circle cx='9' cy='5' r='1.5' fill='currentColor' />
							<circle cx='15' cy='5' r='1.5' fill='currentColor' />
							<circle cx='9' cy='12' r='1.5' fill='currentColor' />
							<circle cx='15' cy='12' r='1.5' fill='currentColor' />
							<circle cx='9' cy='19' r='1.5' fill='currentColor' />
							<circle cx='15' cy='19' r='1.5' fill='currentColor' />
						</svg>
					</div>
				</div>
				<div className='toolbar'>
					<button
						type='button'
						className='toolbar-btn'
						title='Добавить пояснение'
						onClick={() => onAddExplanation(question.uniqueId)}>
						<svg
							width='18'
							height='18'
							viewBox='0 0 24 24'
							fill='none'
							stroke='currentColor'
							strokeWidth='2'
							strokeLinecap='round'
							strokeLinejoin='round'>
							<circle cx='12' cy='12' r='10' />
							<path d='M12 16v-4' />
							<path d='M12 8h.01' />
						</svg>
					</button>
					<button
						type='button'
						className='toolbar-btn'
						title='Дублировать'
						onClick={() => onDuplicate(question.uniqueId)}>
						<svg
							width='18'
							height='18'
							viewBox='0 0 24 24'
							fill='none'
							stroke='currentColor'
							strokeWidth='2'
							strokeLinecap='round'
							strokeLinejoin='round'>
							<rect x='9' y='9' width='13' height='13' rx='2' ry='2'></rect>
							<path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'></path>
						</svg>
					</button>
					<div className='toolbar-divider'></div>
					<button
						type='button'
						className='toolbar-btn toolbar-btn-delete'
						onClick={() => onDelete(question.uniqueId)}
						disabled={!!question.animationState}
						title='Удалить вопрос'>
						<svg
							width='18'
							height='18'
							viewBox='0 0 24 24'
							fill='none'
							stroke='currentColor'
							strokeWidth='2'
							strokeLinecap='round'
							strokeLinejoin='round'>
							<polyline points='3 6 5 6 21 6'></polyline>
							<path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'></path>
						</svg>
					</button>
				</div>
			</div>

			<div className='card-body'>
				<input
					type='text'
					placeholder={
						question.type === 'Шкала'
							? 'Текст вопроса (необязательно)'
							: 'Текст вопроса'
					}
					value={question.text}
					onChange={(e) => onTextChange(question.uniqueId, e.target.value)}
					maxLength={200}
					id={`question-text-${question.uniqueId}`}
					aria-label={`Текст вопроса ${question.displayId}`}
					className={`q-input ${hasTextError ? 'input-error' : ''}`}
				/>

				{question.explanations && question.explanations.length > 0 && (
					<div className='explanations-list'>
						{question.explanations.map((explanation, index) => (
							<div key={explanation.uniqueId} className='desc-box'>
								<textarea
									className='desc-input'
									placeholder={`Пояснение ${index + 1}...`}
									value={explanation.text}
									onChange={(e) =>
										onExplanationChange(
											question.uniqueId,
											explanation.uniqueId,
											e.target.value
										)
									}
									maxLength={250}
									rows={1}
								/>
								<button
									type='button'
									className='desc-delete-btn'
									onClick={() =>
										onDeleteExplanation(question.uniqueId, explanation.uniqueId)
									}
									title='Удалить пояснение'>
									<svg
										width='14'
										height='14'
										viewBox='0 0 24 24'
										fill='none'
										stroke='currentColor'
										strokeWidth='2'>
										<line x1='18' y1='6' x2='6' y2='18'></line>
										<line x1='6' y1='6' x2='18' y2='18'></line>
									</svg>
								</button>
							</div>
						))}
					</div>
				)}

				{question.type === 'Открытый' && errorMessage && (
					<p className='error-message-create'>{errorMessage}</p>
				)}

				{['Закрытый', 'Множественный выбор', 'Выпадающий список'].includes(
					question.type
				) && (
					<div className='answers-section'>
						{question.answers
							.filter((answer) => !answer.isDeleting)
							.map((answer, index) => (
								<div
									key={answer.uniqueId}
									className='answer-row'
									draggable
									onDragStart={(e) => handleAnswerDragStart(e, index)}
									onDragOver={(e) => handleAnswerDragOver(e, index)}
									onDrop={(e) => handleAnswerDrop(e, index)}
									onDragEnd={handleAnswerDragEnd}>
									<div
										className='answer-drag-handle'
										title='Перетащить для изменения порядка'>
										<svg
											width='16'
											height='16'
											viewBox='0 0 24 24'
											fill='none'
											stroke='currentColor'
											strokeWidth='2.5'>
											<circle cx='9' cy='6' r='1.5' fill='currentColor' />
											<circle cx='15' cy='6' r='1.5' fill='currentColor' />
											<circle cx='9' cy='12' r='1.5' fill='currentColor' />
											<circle cx='15' cy='12' r='1.5' fill='currentColor' />
										</svg>
									</div>
									<input
										type='text'
										placeholder={`Вариант ответа ${index + 1}`}
										value={answer.text}
										onChange={(e) =>
											onAnswerChange(
												question.uniqueId,
												answer.uniqueId,
												e.target.value
											)
										}
										maxLength={250}
										className={`answer-field ${
											questionErrorFields.includes(`answer-${answer.uniqueId}`)
												? 'input-error'
												: ''
										}`}
									/>
									{question.answers.filter((a) => !a.isDeleting).length > 2 && (
										<button
											type='button'
											onClick={() =>
												onDeleteAnswer(question.uniqueId, answer.uniqueId)
											}
											title='Удалить вариант'
											className='answer-delete-btn'>
											<svg
												width='14'
												height='14'
												viewBox='0 0 24 24'
												fill='none'
												stroke='currentColor'
												strokeWidth='2'>
												<line x1='18' y1='6' x2='6' y2='18'></line>
												<line x1='6' y1='6' x2='18' y2='18'></line>
											</svg>
										</button>
									)}
								</div>
							))}

						<div className='Error-transfer'>
							{errorMessage && (
								<p className='error-message-create'>{errorMessage}</p>
							)}
						</div>

						{deleteError && (
							<p className='error-message-create'>{deleteError}</p>
						)}

						<div className='add-answer-wrapper'>
							<button
								type='button'
								className='add-answer-btn'
								onClick={() => onAddAnswer(question.uniqueId)}
								disabled={question.answers.length >= 10}>
								<svg
									width='14'
									height='14'
									viewBox='0 0 24 24'
									fill='none'
									stroke='currentColor'
									strokeWidth='2'>
									<line x1='12' y1='5' x2='12' y2='19'></line>
									<line x1='5' y1='12' x2='19' y2='12'></line>
								</svg>
								{question.answers.length >= 10
									? 'Максимум'
									: 'Добавить вариант'}
							</button>
						</div>
					</div>
				)}

				{question.type === 'Шкала' && (
					<div className='scale-block'>
						<div className='scale-inputs'>
							<input
								type='text'
								placeholder='Левое значение'
								value={question.leftScaleValue}
								onChange={(e) =>
									onScaleChange(
										question.uniqueId,
										'leftScaleValue',
										e.target.value
									)
								}
								maxLength={50}
								className={`scale-input ${
									questionErrorFields.includes('scaleLeft') ? 'input-error' : ''
								}`}
							/>
							<input
								type='text'
								placeholder='Правое значение'
								value={question.rightScaleValue}
								onChange={(e) =>
									onScaleChange(
										question.uniqueId,
										'rightScaleValue',
										e.target.value
									)
								}
								maxLength={50}
								className={`scale-input ${
									questionErrorFields.includes('scaleRight')
										? 'input-error'
										: ''
								}`}
							/>
						</div>
						<div className='scale-divisions'>
							<label htmlFor={`divisions-${question.uniqueId}`}>
								Количество делений:
							</label>
							<input
								id={`divisions-${question.uniqueId}`}
								type='number'
								min='2'
								max='10'
								value={question.divisions}
								onChange={(e) =>
									onScaleChange(
										question.uniqueId,
										'divisions',
										parseInt(e.target.value, 10) || 2
									)
								}
								className='divisions-input'
							/>
						</div>
						{errorMessage && (
							<p className='error-message-create'>{errorMessage}</p>
						)}
					</div>
				)}

				{question.type === 'Множественная шкала' && (
					<div className='multiple-scale-block'>
						{(question.subQuestions ?? [])
							.filter((sq) => !sq.isDeleting)
							.map((subQuestion, index) => (
								<div key={subQuestion.uniqueId} className='sub-question-row'>
									<div className='sub-question-header'>
										<span className='sub-question-label'>
											Шкала {index + 1}
										</span>
										{(question.subQuestions ?? []).filter(
											(sq) => !sq.isDeleting
										).length > 1 && (
											<button
												type='button'
												className='sub-question-delete-btn'
												onClick={() =>
													onDeleteSubQuestion &&
													onDeleteSubQuestion(
														question.uniqueId,
														subQuestion.uniqueId
													)
												}
												title='Удалить шкалу'>
												<svg
													width='14'
													height='14'
													viewBox='0 0 24 24'
													fill='none'
													stroke='currentColor'
													strokeWidth='2'>
													<line x1='18' y1='6' x2='6' y2='18'></line>
													<line x1='6' y1='6' x2='18' y2='18'></line>
												</svg>
											</button>
										)}
									</div>
									<input
										type='text'
										placeholder='Название шкалы'
										value={subQuestion.text}
										onChange={(e) =>
											onSubQuestionChange &&
											onSubQuestionChange(
												question.uniqueId,
												subQuestion.uniqueId,
												'text',
												e.target.value
											)
										}
										maxLength={200}
										className={`sub-question-input ${
											errorFields[question.uniqueId]?.includes(
												`subText-${subQuestion.uniqueId}`
											)
												? 'input-error'
												: ''
										}`}
									/>
									<div className='scale-inputs'>
										<input
											type='text'
											placeholder='Левое значение'
											value={subQuestion.leftScaleValue}
											onChange={(e) =>
												onSubQuestionChange &&
												onSubQuestionChange(
													question.uniqueId,
													subQuestion.uniqueId,
													'leftScaleValue',
													e.target.value
												)
											}
											maxLength={50}
											className={`scale-input ${
												errorFields[question.uniqueId]?.includes(
													`subScaleLeft-${subQuestion.uniqueId}`
												)
													? 'input-error'
													: ''
											}`}
										/>
										<input
											type='text'
											placeholder='Правое значение'
											value={subQuestion.rightScaleValue}
											onChange={(e) =>
												onSubQuestionChange &&
												onSubQuestionChange(
													question.uniqueId,
													subQuestion.uniqueId,
													'rightScaleValue',
													e.target.value
												)
											}
											maxLength={50}
											className={`scale-input ${
												errorFields[question.uniqueId]?.includes(
													`subScaleRight-${subQuestion.uniqueId}`
												)
													? 'input-error'
													: ''
											}`}
										/>
									</div>
									<div className='scale-divisions'>
										<label htmlFor={`divisions-${subQuestion.uniqueId}`}>
											Количество делений:
										</label>
										<input
											id={`divisions-${subQuestion.uniqueId}`}
											type='number'
											min='2'
											max='10'
											value={subQuestion.divisions}
											onChange={(e) =>
												onSubQuestionChange &&
												onSubQuestionChange(
													question.uniqueId,
													subQuestion.uniqueId,
													'divisions',
													parseInt(e.target.value, 10) || 2
												)
											}
											className='divisions-input'
										/>
									</div>
								</div>
							))}
						<div className='Error-transfer'>
							{(question.subQuestions ?? []) &&
								Object.entries(questionErrors)
									.filter(([key]) =>
										key.startsWith(`${question.displayId}-sub-`)
									)
									.map(([key, error]) => (
										<p key={key} className='error-message-create'>
											{error}
										</p>
									))}
						</div>
						<button
							type='button'
							className='add-sub-question-btn'
							onClick={() =>
								onAddSubQuestion && onAddSubQuestion(question.uniqueId)
							}
							disabled={
								(question.subQuestions?.filter((sq) => !sq.isDeleting).length ??
									0) >= 10
							}>
							<svg
								width='14'
								height='14'
								viewBox='0 0 24 24'
								fill='none'
								stroke='currentColor'
								strokeWidth='2'>
								<line x1='12' y1='5' x2='12' y2='19'></line>
								<line x1='5' y1='12' x2='19' y2='12'></line>
							</svg>
							{(question.subQuestions?.filter((sq) => !sq.isDeleting).length ??
								0) >= 10
								? 'Максимум'
								: 'Добавить шкалу'}
						</button>
					</div>
				)}
			</div>

			<div className='card-footer'>
				<span className='toggle-label'>Обязательный</span>
				<label className='switch'>
					<input
						type='checkbox'
						checked={question.isRequired}
						onChange={(e) =>
							onToggleRequired(question.uniqueId, e.target.checked)
						}
					/>
					<span className='slider'></span>
				</label>
			</div>
		</div>
	);
};

export default QuestionComponent;
