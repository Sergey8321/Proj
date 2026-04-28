import React from 'react';
import { Page } from './types';
import './PageNavigationPanel.css';

interface PageNavigationPanelProps {
	pages: Page[];
	currentPageIndex: number;
	onPageSelect: (index: number) => void;
	onAddPage: (afterPageId?: string) => void;
	onDeletePage: (pageId: string) => void;
	onDuplicatePage: (pageId: string) => void;
	onPageDragStart: (
		e: React.DragEvent<HTMLDivElement>,
		uniqueId: string
	) => void;
	onPageDragOver: (
		e: React.DragEvent<HTMLDivElement>,
		targetUniqueId: string
	) => void;
	onPageDrop: (
		e: React.DragEvent<HTMLDivElement>,
		targetUniqueId: string
	) => void;
	onPageDragEnd: (e: React.DragEvent<HTMLDivElement>) => void;
	onPageDragLeave: (
		e: React.DragEvent<HTMLDivElement>,
		uniqueId: string
	) => void;
}

const PageNavigationPanel: React.FC<PageNavigationPanelProps> = ({
	pages,
	currentPageIndex,
	onPageSelect,
	onAddPage,
	onDeletePage,
	onDuplicatePage,
	onPageDragStart,
	onPageDragOver,
	onPageDrop,
	onPageDragEnd,
	onPageDragLeave,
}) => {
	return (
		<div className='page-navigation-panel'>
			<div className='page-list'>
				{pages.map((page, index) => (
					<div
						key={page.uniqueId}
						className={`page-item-wrapper ${
							index === currentPageIndex ? 'active' : ''
						}`}
						draggable
						onDragStart={(e) => onPageDragStart(e, page.uniqueId)}
						onDragOver={(e) => onPageDragOver(e, page.uniqueId)}
						onDrop={(e) => onPageDrop(e, page.uniqueId)}
						onDragEnd={onPageDragEnd}
						onDragLeave={(e) => onPageDragLeave(e, page.uniqueId)}>
						<div className='page-box' onClick={() => onPageSelect(index)}>
							{index + 1}
						</div>

						<div className='page-mini-actions'>
							<button
								type='button'
								className='action-btn duplicate'
								onClick={(e) => {
									e.preventDefault();
									e.stopPropagation();
									onDuplicatePage(page.uniqueId);
								}}>
								
							</button>

							<button
								type='button'
								className='action-btn delete'
								onClick={(e) => {
									e.preventDefault();
									e.stopPropagation();
									onDeletePage(page.uniqueId);
								}}>
								
							</button>
						</div>
					</div>
				))}

				<button
					type='button'
					className='add-page-btn-small'
					onClick={() => onAddPage()}
					title='Добавить страницу'>
					+
				</button>
			</div>
		</div>
	);
};

export default PageNavigationPanel;
