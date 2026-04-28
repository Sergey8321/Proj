import React, { useEffect, useRef } from 'react';
import { Chart, registerables, ChartType } from 'chart.js';

Chart.register(...registerables);

interface GraphProps {
	questions: {
		id?: string;
		text: string;
		type: string;
		options?: { optionText: string }[];
		answers?: {
			userId?: string;
			selectedOptionText?: string;
			text?: string;
			createdAt: string;
			SubQuestionId?: number;
			SubQuestionText?: string;
		}[];
		subQuestions?: {
			id?: string;
			text: string;
			leftScaleValue?: string | null;
			rightScaleValue?: string | null;
			divisions?: number | null;
		}[];
		leftScaleValue?: string | null;
		rightScaleValue?: string | null;
		divisions?: number | null;
	}[];
}

const GraphComponent: React.FC<GraphProps> = ({ questions }) => {
	const chartRefs = useRef<(HTMLCanvasElement | null)[]>([]);
	const chartInstances = useRef<Chart[]>([]);
	const getAnswerValue = (answer: any, camelKey: string, pascalKey: string) =>
		answer?.[camelKey] ?? answer?.[pascalKey];

	// Фильтрация и подготовка данных
	const chartData = questions
		.filter(
			(q) =>
				['radio', 'checkbox', 'select', 'scale', 'multiple_scale'].includes(
					q.type
				) && q.answers?.length
		)
		.flatMap((question) => {
			// Для множественной шкалы создаём отдельный график для каждого подвопроса
			if (question.type === 'multiple_scale' && question.subQuestions?.length) {
				return question.subQuestions.map((subQ) => {
					const subAnswers =
						question.answers?.filter(
							(a) =>
								getAnswerValue(
									a,
									'subQuestionId',
									'SubQuestionId'
								)?.toString() === subQ.id?.toString()
						) || [];
					const answerCounts = subAnswers
						.map((a) => getAnswerValue(a, 'text', 'Text'))
						.filter((answer): answer is string => !!answer)
						.reduce((acc, answer) => {
							acc[answer] = (acc[answer] || 0) + 1;
							return acc;
						}, {} as Record<string, number>);

					// Получаем значения шкалы: сначала из подвопроса, затем из родителя
					const leftScale =
						subQ.leftScaleValue || question.leftScaleValue || 'Минимум';
					const rightScale =
						subQ.rightScaleValue || question.rightScaleValue || 'Максимум';

					return {
						question: {
							...question,
							text: `${question.text} — ${subQ.text}`,
							leftScaleValue: leftScale,
							rightScaleValue: rightScale,
						},
						labels: Object.keys(answerCounts),
						data: Object.values(answerCounts),
						type: 'bar' as ChartType,
						isSubQuestion: true,
						scaleInfo: { left: leftScale, right: rightScale },
					};
				});
			}

			// Для остальных типов вопросов - один график на вопрос
			const answerCounts = question
				.answers!.map(
					(a) =>
						getAnswerValue(a, 'selectedOptionText', 'SelectedOptionText') ??
						getAnswerValue(a, 'text', 'Text')
				)
				.filter((answer): answer is string => !!answer)
				.reduce((acc, answer) => {
					acc[answer] = (acc[answer] || 0) + 1;
					return acc;
				}, {} as Record<string, number>);

			return {
				question,
				labels: Object.keys(answerCounts),
				data: Object.values(answerCounts),
				type: (question.type === 'checkbox' ? 'bar' : 'pie') as ChartType,
				isSubQuestion: false,
			};
		});

	useEffect(() => {
		// Очистка предыдущих графиков
		chartInstances.current.forEach((chart) => chart.destroy());
		chartInstances.current = [];

		// Создание новых графиков
		chartData.forEach(({ question, labels, data, type }, index) => {
			const canvas = chartRefs.current[index];
			if (!canvas) return;

			const ctx = canvas.getContext('2d');
			if (!ctx) return;

			const total = data.reduce((sum, val) => sum + val, 0);
			const backgroundColors = [
				'rgba(0, 71, 70, 1)',
				'rgba(46, 105, 104, 1)',
				'rgba(102, 145, 144, 1)',
				'rgba(240, 73, 35, 1)',
				'rgba(244, 112, 82, 1)',
				'rgba(246, 146, 123, 1)',
				'rgba(57, 51, 48, 1)',
				'rgba(81, 76, 73, 1)',
				'rgba(136, 133, 131, 1)',
			].slice(0, labels.length);

			const chart = new Chart(ctx, {
				type,
				data: {
					labels,
					datasets: [
						{
							data,
							backgroundColor: backgroundColors,
							borderWidth: 1,
						},
					],
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					plugins: {
						title: {
							display: true,
							text: question.text,
							font: {
								size: window.innerWidth < 768 ? 12 : 14,
							},
						},
						tooltip: {
							callbacks: {
								label: (context) => {
									const value = context.raw as number;
									const percent = Math.round((value / total) * 100);
									return `${context.label}: ${value} (${percent}%)`;
								},
							},
						},

						legend: {
							display: question.type !== 'checkbox',
							position: 'bottom' as const,
							labels: {
								font: {
									size: window.innerWidth < 768 ? 10 : 12,
								},
							},
						},
					},
					scales:
						type === 'bar'
							? {
									y: {
										beginAtZero: true,
										ticks: {
											font: {
												size: window.innerWidth < 768 ? 10 : 12,
											},
										},
									},
									x: {
										ticks: {
											font: {
												size: window.innerWidth < 768 ? 10 : 12,
											},
										},
									},
							  }
							: undefined,
				},
			});

			chartInstances.current.push(chart);
		});

		return () => {
			chartInstances.current.forEach((chart) => chart.destroy());
		};
	}, [questions]);

	if (!chartData.length) {
		return (
			<div className='no-data-message'>Нет данных для отображения графиков</div>
		);
	}

	return (
		<div className='charts-list'>
			{chartData.map((item, index) => (
				<div
					key={index}
					className='chart-container'
					style={{
						height:
							item.type === 'bar'
								? Math.max(300, item.labels.length * 30) 
								: 300,
					}}>
					<canvas
						ref={(el) => (chartRefs.current[index] = el)}
						className='chart'
					/>
				</div>
			))}
		</div>
	);
};

export default GraphComponent;
