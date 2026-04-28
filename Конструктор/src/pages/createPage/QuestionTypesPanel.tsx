import React, { useState, useEffect, useRef, useCallback } from 'react';
import './QuestionTypesPanel.css';
import Star from '../account/Star';
import {
	getFavoriteQuestionTypes,
	toggleFavoriteQuestionType,
} from '../../api/apiClient';

interface QuestionTypesPanelProps {
	onAddQuestion: (type: string) => void;
	onAddPage: () => void;
}

const QuestionTypesPanel: React.FC<QuestionTypesPanelProps> = ({
	onAddQuestion,
	onAddPage,
}) => {
	const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
	const [favorites, setFavorites] = useState<Set<number>>(new Set());
	const [addToTemplates, setAddToTemplates] = useState(false);
	const [isLoading, setIsLoading] = useState(true);

	const [position, setPosition] = useState({
		x: window.innerWidth - 1500,
		y: 250,
	});
	const [size, setSize] = useState({ width: 280, height: 450 });

	const [isDragging, setIsDragging] = useState(false);
	const [isResizing, setIsResizing] = useState(false);

	const dragStartPos = useRef({ x: 0, y: 0 });

	const questionTypes = [
		{ id: 1, name: 'Открытый' },
		{ id: 2, name: 'Закрытый' },
		{ id: 3, name: 'Множественный выбор' },
		{ id: 4, name: 'Шкала' },
		{ id: 5, name: 'Выпадающий список' },
		{ id: 6, name: 'Множественная шкала' },
	];

	useEffect(() => {
		const loadFavorites = async () => {
			try {
				const data = await getFavoriteQuestionTypes();
				const favIds = new Set(data.map((item) => item.questionTypeId));
				setFavorites(favIds);
			} catch (error) {
				console.error('Ошибка при загрузке избранного:', error);
				setFavorites(new Set([1, 2]));
			} finally {
				setIsLoading(false);
			}
		};
		loadFavorites();
	}, []);

	useEffect(() => {
		const handleMouseMove = (e: MouseEvent) => {
			if (isDragging) {
				setPosition({
					x: e.clientX - dragStartPos.current.x,
					y: e.clientY - dragStartPos.current.y,
				});
			}
			if (isResizing) {
				const newWidth = Math.max(250, e.clientX - position.x);
				const newHeight = Math.max(300, e.clientY - position.y);
				setSize({ width: newWidth, height: newHeight });
			}
		};

		const handleMouseUp = () => {
			setIsDragging(false);
			setIsResizing(false);
			document.body.style.userSelect = 'auto';
		};

		if (isDragging || isResizing) {
			window.addEventListener('mousemove', handleMouseMove);
			window.addEventListener('mouseup', handleMouseUp);
		}

		return () => {
			window.removeEventListener('mousemove', handleMouseMove);
			window.removeEventListener('mouseup', handleMouseUp);
		};
	}, [isDragging, isResizing, position]);

	const startDrag = (e: React.MouseEvent) => {
		if ((e.target as HTMLElement).classList.contains('drag-handle')) {
			setIsDragging(true);
			dragStartPos.current = {
				x: e.clientX - position.x,
				y: e.clientY - position.y,
			};
			document.body.style.userSelect = 'none';
		}
	};

	const startResize = (e: React.MouseEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsResizing(true);
		document.body.style.userSelect = 'none';
	};

	const toggleFavorite = useCallback(
		async (id: number) => {
			const nextFavorites = new Set(favorites);
			const isCurrentlyFavorite = nextFavorites.has(id);

			if (isCurrentlyFavorite) {
				nextFavorites.delete(id);
			} else {
				nextFavorites.add(id);
			}
			setFavorites(nextFavorites);

			try {
				await toggleFavoriteQuestionType(id, !isCurrentlyFavorite);
			} catch (error) {
				console.error('Ошибка при сохранении избранного:', error);
				setFavorites(new Set(favorites));
			}
		},
		[favorites]
	);

	const visibleTypes = showOnlyFavorites
		? questionTypes.filter((type) => favorites.has(type.id))
		: questionTypes;

	return (
		<div
			className='question-types-panel'
			style={{
				left: position.x,
				top: position.y,
				width: size.width,
				height: size.height,
			}}>
			<div className='drag-handle-zone drag-handle' onMouseDown={startDrag}>
				<div
					className='panel-row action-item drag-handle'
					onClick={(e) => {
						e.preventDefault();
						e.stopPropagation();
						onAddPage();
					}}>
					Добавить страницу
				</div>
				<div className='panel-divider' />
				<div className='panel-row action-item drag-handle'>
					Преднастроить вопросы
				</div>
				<div className='panel-divider' />
			</div>

			<div className='types-list'>
				{isLoading ? (
					<div className='loading-favorites'>Загрузка...</div>
				) : visibleTypes.length === 0 ? (
					<div className='empty-favorites'>Нет избранных типов</div>
				) : (
					visibleTypes.map((type) => (
						<div
							key={type.id}
							className='panel-row type-item'
							onClick={() => onAddQuestion(type.name)}>
							<span className='type-label'>{type.name}</span>
							<div
								className='star-wrapper'
								onClick={(e) => e.stopPropagation()}>
								<Star
									isFilled={favorites.has(type.id)}
									onToggle={() => toggleFavorite(type.id)}
								/>
							</div>
						</div>
					))
				)}
			</div>

			<div className='footer-zone'>
				<div className='panel-divider' />
				<div
					className='panel-row footer-item'
					onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}>
					<span>Отображать избранное</span>
					<Star
						isFilled={showOnlyFavorites}
						onToggle={() => setShowOnlyFavorites(!showOnlyFavorites)}
					/>
				</div>

				<div className='panel-row footer-item'>
					<span>Добавить анкету в пул шаблонов</span>
					<label className='switch'>
						<input
							type='checkbox'
							checked={addToTemplates}
							onChange={() => setAddToTemplates(!addToTemplates)}
						/>
						<span className='slider'></span>
					</label>
				</div>
			</div>

			<div className='resize-handle' onMouseDown={startResize} />
		</div>
	);
};

export default QuestionTypesPanel;
