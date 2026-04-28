import React from 'react';
import {
	Question,
	AnswerValue,
	ValidationErrors,
} from '../../pages/answers/useAnswersLogic';

interface QuestionsListProps {
	questions: Question[];
	answers: Record<number, AnswerValue>;
	validationErrors: ValidationErrors;
	handleInputChange: (questionId: number, value: AnswerValue) => void;
	handleCheckboxChange: (questionId: number, optionId: number) => void;
	readOnly?: boolean;
}

const QuestionTitle: React.FC<{
	text: string;
	isRequired: boolean;
	className?: string;
}> = ({ text, isRequired, className }) => (
	<div className={`question-title-row${className ? ` ${className}` : ''}`}>
		<span className='question-title-text'>{text}</span>
		{isRequired ? (
			<span className='required-star'>*</span>
		) : (
			<span className='optional-text'>необязательный</span>
		)}
	</div>
);

const ExplanationBlock: React.FC<{ userHint?: string | null }> = ({
	userHint,
}) => {
	if (!userHint || !userHint.trim()) return null;
	// Парсим userHint разделённый
	const explanations = userHint.split('||').filter((t: string) => t.trim());
	if (explanations.length === 0) return null;
	return (
		<div className='answers-explanations'>
			{explanations.map((text, i) => (
				<div key={i} className='answers-explanation-item'>
					{text}
				</div>
			))}
		</div>
	);
};

export const QuestionsList: React.FC<QuestionsListProps> = ({
	questions,
	answers,
	validationErrors,
	handleInputChange,
	handleCheckboxChange,
	readOnly = false,
}) => {
	const renderQuestionInput = (question: Question, isRequired: boolean) => {
		const hasError = !!validationErrors[question.id];
		const errorMessage = validationErrors[question.id];
		const questionType = parseInt(question.questionTypeId.toString(), 10);
		const getOptionText = (option: {
			optionText?: string;
			OptionText?: string;
			text?: string;
		}) => option.optionText ?? option.OptionText ?? option.text ?? '';

		switch (questionType) {
			case 1:
				return (
					<div className={`otv-title ${hasError ? 'error' : ''}`}>
						<QuestionTitle text={question.text} isRequired={isRequired} />
						<ExplanationBlock userHint={question.userHint} />
						<input
							placeholder={hasError ? `${errorMessage}` : ''}
							className={hasError ? 'error-message-create' : ''}
							type='text'
							value={(answers[question.id] as string) || ''}
							onChange={(e) => handleInputChange(question.id, e.target.value)}
							aria-invalid={hasError}
							readOnly={readOnly}
						/>
						{/* {hasError && <p className="inline-error">{errorMessage}</p>} */}
					</div>
				);

			case 2:
				return (
					<div className={`rad-title ${hasError ? 'error' : ''}`}>
						<QuestionTitle text={question.text} isRequired={isRequired} />
						<ExplanationBlock userHint={question.userHint} />
						{(question.options || []).map((option) => (
							<label key={option.id}>
								<input
									type='radio'
									name={`question-${question.id}`}
									value={option.id}
									checked={answers[question.id] === option.id}
									onChange={() => handleInputChange(question.id, option.id)}
									aria-invalid={hasError}
									disabled={readOnly}
								/>
								{getOptionText(option)}
							</label>
						))}
						{hasError && <p className='inline-error'>{errorMessage}</p>}
					</div>
				);

			case 3:
				return (
					<div className={`checkbox-title ${hasError ? 'error' : ''}`}>
						<QuestionTitle
							text={question.text}
							isRequired={isRequired}
							className='text-qw'
						/>
						<ExplanationBlock userHint={question.userHint} />
						{(question.options || []).map((option) => (
							<label key={option.id} className='custom-checkbox'>
								<input
									type='checkbox'
									name={`question-${question.id}`}
									value={option.id}
									checked={((answers[question.id] as number[]) || []).includes(
										option.id
									)}
									onChange={() => handleCheckboxChange(question.id, option.id)}
									aria-invalid={hasError}
									disabled={readOnly}
								/>
								<span>{getOptionText(option)}</span>
							</label>
						))}
						{hasError && <p className='inline-error'>{errorMessage}</p>}
					</div>
				);

			case 4:
				const divisions = question.divisions || 5;
				let currentValue = parseInt(answers[question.id] as string, 10);
				if (
					isNaN(currentValue) ||
					currentValue < 1 ||
					currentValue > divisions
				) {
					currentValue = Math.ceil(divisions / 2);
				}

				return (
					<div className={`slider-title ${hasError ? 'error' : ''}`}>
						<div className='scale-title'>
							<QuestionTitle
								text={question.text}
								isRequired={isRequired}
								className='text-slider'
							/>
							<ExplanationBlock userHint={question.userHint} />
							<div className='scale-endpoints'>
								<p className='scale-endpoint-left'>
									{question.leftScaleValue || 'Минимум'}
								</p>
								<p className='scale-endpoint-right'>
									{question.rightScaleValue || 'Максимум'}
								</p>
							</div>

							<div className='scale-grid'>
								{Array.from({ length: divisions }, (_, i) => {
									const value = i + 1;
									const isActive = currentValue === value;
									return (
										<button
											key={value}
											type='button'
											className={`scale-button ${isActive ? 'active' : ''}`}
											onClick={() =>
												!readOnly && handleInputChange(question.id, value)
											}
											aria-pressed={isActive}
											disabled={readOnly}>
											{value}
										</button>
									);
								})}
							</div>
						</div>
						{hasError && <p className='inline-error'>{errorMessage}</p>}
					</div>
				);

			case 5:
				return (
					<div className={`select-title ${hasError ? 'error' : ''}`}>
						<QuestionTitle text={question.text} isRequired={isRequired} />
						<ExplanationBlock userHint={question.userHint} />
						<select
							value={answers[question.id]?.toString() ?? ''}
							onChange={(e) =>
								handleInputChange(question.id, parseInt(e.target.value, 10))
							}
							aria-invalid={hasError}
							className={`dropdown-select${
								readOnly ? ' dropdown-select-readonly' : ''
							}`}>
							<option value='' disabled>
								-- Выберите вариант --
							</option>
							{(question.options && question.options.length > 0
								? question.options
								: []
							).map((option) => (
								<option key={option.id} value={option.id}>
									{getOptionText(option)}
								</option>
							))}
						</select>
						{question.options && question.options.length === 0 && (
							<p className='inline-error'>Нет доступных вариантов ответа</p>
						)}

						{hasError && <p className='inline-error'>{errorMessage}</p>}
					</div>
				);

			case 6: // Множественная шкала
				const divisions6 = question.divisions || 5;
				return (
					<div className={`multiple-scale-block ${hasError ? 'error' : ''}`}>
						<QuestionTitle text={question.text} isRequired={isRequired} />
						<ExplanationBlock userHint={question.userHint} />
						{(question.subQuestions || []).map((subQ) => {
							const subDivisions = subQ.divisions || divisions6;
							let subCurrentValue = answers[question.id]
								? ((answers[question.id] as Record<number, number>)[
										subQ.id
								  ] as number)
								: undefined;
							if (
								subCurrentValue === undefined ||
								isNaN(subCurrentValue) ||
								subCurrentValue < 1 ||
								subCurrentValue > subDivisions
							) {
								subCurrentValue = Math.ceil(subDivisions / 2);
							}
							const subHasError = validationErrors[question.id]?.includes(
								`sub-${subQ.id}`
							);

							return (
								<div
									key={subQ.id}
									className={`sub-scale-block ${subHasError ? 'error' : ''}`}>
									<div className='sub-scale-title'>
										{subQ.content || subQ.text || 'Шкала'}
									</div>
									<div className='scale-endpoints'>
										<p className='scale-endpoint-left'>
											{subQ.leftScaleValue || 'Минимум'}
										</p>
										<p className='scale-endpoint-right'>
											{subQ.rightScaleValue || 'Максимум'}
										</p>
									</div>
									<div className='scale-grid'>
										{Array.from({ length: subDivisions }, (_, i) => {
											const value = i + 1;
											const isActive = subCurrentValue === value;
											return (
												<button
													key={value}
													type='button'
													className={`scale-button ${isActive ? 'active' : ''}`}
													onClick={() =>
														!readOnly &&
														handleInputChange(question.id, {
															...((answers[question.id] as Record<
																number,
																number
															>) || {}),
															[subQ.id]: value,
														})
													}
													aria-pressed={isActive}
													disabled={readOnly}>
													{value}
												</button>
											);
										})}
									</div>
								</div>
							);
						})}
						{hasError && <p className='inline-error'>{errorMessage}</p>}
					</div>
				);

			default:
				return (
					<div key={question.id}>
						Неизвестный тип вопроса: {question.questionTypeId}
					</div>
				);
		}
	};

	return (
		<div className='borderAnswers'>
			{questions.map((question) => {
				const isRequired = question.isRequired !== false;

				return (
					<div
						key={question.id}
						id={`question-${question.id}`}
						className={`question-block question-type-${
							question.questionTypeId
						}${validationErrors[question.id] ? ' has-error' : ''}`}
						role='group'>
						{renderQuestionInput(question, isRequired)}
					</div>
				);
			})}
		</div>
	);
};
